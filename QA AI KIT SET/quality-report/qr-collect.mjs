// Quality Report collector: reads ISSUE work items + revisions from TFS and computes the quarter dataset.
//   node quality-report/qr-collect.mjs --quarter 2026Q3 [--refresh]
// Env: QA_ADO_PAT (never stored). Custom.* field names in KEEP below must match your TFS process template. Output: quality-report/data/<quarter>/dataset.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const DIR = import.meta.dirname;
const cfg = JSON.parse(fs.readFileSync(path.join(DIR, 'config.json'), 'utf8'));

export function parseQuarter(q) {
  const m = /^(\d{4})Q([1-4])$/i.exec(q || '');
  if (!m) throw new Error('Use --quarter YYYYQn, e.g. 2026Q3');
  const y = +m[1], n = +m[2];
  const sm = (n - 1) * 3 + 1;
  const pad = (x) => String(x).padStart(2, '0');
  const next = n === 4 ? { y: y + 1, m: 1 } : { y, m: sm + 3 };
  const prev = n === 1 ? `${y - 1}Q4` : `${y}Q${n - 1}`;
  return { key: `${y}Q${n}`, label: `Q${n} ${y}`, start: `${y}-${pad(sm)}-01`, end: `${next.y}-${pad(next.m)}-01`,
    months: [0, 1, 2].map((i) => ({ key: `${y}-${pad(sm + i)}`, name: new Date(Date.UTC(y, sm - 1 + i, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }) })), prev };
}

const authHeader = () => {
  if (!process.env.QA_ADO_PAT) throw new Error('QA_ADO_PAT is not set. Run: $env:QA_ADO_PAT = "<token>" in the same command.');
  return { Authorization: 'Basic ' + Buffer.from(':' + process.env.QA_ADO_PAT).toString('base64'), 'Content-Type': 'application/json' };
};
async function api(url, opts = {}) {
  for (let t = 0; t < 5; t++) {
    try {
      const r = await fetch(url, { ...opts, headers: authHeader() });
      if (r.status === 401 || r.status === 203) throw Object.assign(new Error('TFS rejected the PAT (401). Check the token and its Work Items Read scope.'), { fatal: true });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
      return await r.json();
    } catch (e) { if (e.fatal || t === 4) throw e; await new Promise((res) => setTimeout(res, 1500 * (t + 1))); }
  }
}

const localDT = (iso) => new Date(new Date(iso).getTime() + cfg.utcOffsetHours * 3600e3).toISOString().slice(0, 19);
const clean = (h) => (h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const nm = (v) => (v && typeof v === 'object' ? v.displayName : v) ?? '';
const isQA = (n) => cfg.qaMembers.includes(n);
const normQA = (n) => (cfg.qaAliases || {})[n] || n;

const KEEP = ['System.ChangedDate', 'System.ChangedBy', 'System.State', 'System.History', 'System.Tags', 'System.Title', 'System.CreatedDate',
  'System.CreatedBy', 'System.AssignedTo', 'Custom.Status', 'Custom.Type', 'Custom.Category', 'Custom.IssueSeverity', 'Custom.IssuePriority',
  'Custom.Module', 'Custom.Source', 'Custom.TestingLevel'];

async function loadTickets(sinceDate, refresh) {
  const cacheFile = path.join(DIR, 'data', 'cache', 'revisions.json');
  fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
  const cache = !refresh && fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
  const wq = `SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType]='${cfg.workItemType}' AND [System.ChangedDate] >= '${sinceDate}'`;
  const ids = (await api(`${cfg.tfsBase}/_apis/wit/wiql?api-version=5.0`, { method: 'POST', body: JSON.stringify({ query: wq }) })).workItems.map((w) => w.id);
  const revNo = {};
  for (let i = 0; i < ids.length; i += 200) {
    const b = await api(`${cfg.tfsBase}/_apis/wit/workitems?ids=${ids.slice(i, i + 200).join(',')}&fields=System.Rev&api-version=5.0`);
    for (const v of b.value) revNo[v.id] = v.fields['System.Rev'];
  }
  const todo = ids.filter((id) => cache[id]?.rev !== revNo[id]);
  console.log(`tickets changed since ${sinceDate}: ${ids.length} (fetching revisions for ${todo.length}, cached ${ids.length - todo.length})`);
  let i = 0, done = 0;
  const worker = async () => {
    while (i < todo.length) {
      const id = todo[i++];
      const r = await api(`${cfg.tfsBase}/_apis/wit/workitems/${id}/revisions?api-version=5.0`);
      cache[id] = { rev: revNo[id], revs: r.value.map((v) => Object.fromEntries(KEEP.filter((k) => v.fields[k] !== undefined).map((k) => [k, nm(v.fields[k])]))) };
      if (++done % 200 === 0) console.log(`  revisions ${done}/${todo.length}`);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  fs.writeFileSync(cacheFile, JSON.stringify(cache));
  return ids.map((id) => ({ id, revs: cache[id].revs }));
}

function buildEvents(t) {
  const ev = [];
  let prev = null;
  t.revs.forEach((r, idx) => {
    const s = r['Custom.Status'];
    if (s === undefined || s === prev) return;
    ev.push({ id: t.id, from: prev, to: s, at: localDT(r['System.ChangedDate']), by: r['System.ChangedBy'], revIdx: idx });
    prev = s;
  });
  return ev;
}

const topN = (arr, n) => Object.entries(arr.reduce((a, v) => ((a[v] = (a[v] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
const normModule = (m) => {
  const u = (m || '').trim().toUpperCase();
  if (!u) return '(none)';
  if (cfg.moduleMap[u]) return cfg.moduleMap[u];
  return u;
};
const severityOf = (s) => (s || '').replace(/^[A-Z]\.\s*/, '') || '(none)';

function classifyRoot(text) {
  const t = text.toLowerCase();
  for (const rule of cfg.rootCauseRules) if (new RegExp(rule.re, 'i').test(t)) return { cause: rule.cause, basis: 'keyword match in QA/dev comment' };
  return { cause: cfg.rootCauseDefault, basis: 'default (fix did not resolve the reported problem)' };
}

export function analyze(tickets, quarter) {
  const inWin = (at) => at.slice(0, 10) >= quarter.start && at.slice(0, 10) < quarter.end;
  const monthKey = (at) => at.slice(0, 7);
  const supported = [], recurring = [];
  const daily = {};
  const day = (d) => (daily[d] ??= { date: d, newCount: 0, resolved: 0, forDropped: 0, checkpoint: 0, fixInadequate: 0, recurring: 0, levels: [] });

  for (const t of tickets) {
    const last = t.revs[t.revs.length - 1];
    const created = localDT(last['System.CreatedDate']);
    const events = buildEvents(t);
    const inQ = events.filter((e) => inWin(e.at));
    const level = last['Custom.TestingLevel'] || 'Integration Testing';
    if (inWin(created)) { day(created.slice(0, 10)).newCount++; }
    for (const e of inQ) {
      const d = day(e.at.slice(0, 10));
      if (e.to === cfg.verifiedStatus) d.resolved++;
      if (e.to === cfg.dropStatus) d.forDropped++;
      if (e.to === cfg.checkpointStatus) d.checkpoint++;
      if (e.to === cfg.recurringStatus) { d.fixInadequate++; if (e.from === cfg.verifiedStatus) d.recurring++; }
      if (cfg.qaStatuses.includes(e.to)) d.levels.push(level);
    }
    const qaEv = inQ.filter((e) => cfg.qaStatuses.includes(e.to));
    if (!qaEv.length) continue;
    const base = {
      id: t.id, title: last['System.Title'], type: last['Custom.Type'] || '', category: ((k) => cfg.categoryMap[k] || k)(last['Custom.Category'] || cfg.defaultCategory),
      severity: severityOf(last['Custom.IssueSeverity']), priority: (last['Custom.IssuePriority'] || '').split(' ')[0] || '',
      module: normModule(last['Custom.Module']), source: last['Custom.Source'] || '', assignedTo: last['System.AssignedTo'] || '',
      createdBy: last['System.CreatedBy'], created: created.slice(0, 10), status: last['Custom.Status'] || '', state: last['System.State'] || '',
      tags: last['System.Tags'] || '', firstQaStatus: qaEv[0].to, firstQaAt: qaEv[0].at.slice(0, 10), month: monthKey(qaEv[0].at),
    };
    supported.push(base);

    const fi = inQ.filter((e) => e.to === cfg.recurringStatus);
    if (!fi.length) continue;
    const first = fi[0];
    const trueReopen = fi.find((e) => e.from === cfg.verifiedStatus);
    const before = events.filter((e) => e.at < first.at);
    const cands = [...before].reverse();
    const verifier = cands.find((e) => e.to === cfg.verifiedStatus && isQA(e.by)) || cands.find((e) => ['Confirmed Bug(For Fixing)', 'For Checking'].includes(e.to) && isQA(e.by));
    const qaOwner = normQA(verifier ? verifier.by : (isQA(base.createdBy) ? base.createdBy : first.by));
    const fiText = clean(t.revs[first.revIdx]['System.History']);
    let devText = '';
    for (let k = first.revIdx + 1; k < t.revs.length; k++) {
      const h = clean(t.revs[k]['System.History']);
      if (h && !isQA(t.revs[k]['System.ChangedBy'])) { devText = h; break; }
    }
    const rc = classifyRoot(`${fiText} ${devText}`);
    const release = [...base.tags.split(';').map((x) => x.trim())].filter((x) => /^release_v2_/i.test(x)).pop() || '';
    recurring.push({
      ...base, fiDate: first.at.slice(0, 10), fiMonth: monthKey(first.at), fiBy: normQA(first.by), fiFrom: first.from,
      trueReopen: !!trueReopen, trueReopenMonth: trueReopen ? monthKey(trueReopen.at) : '', qa: qaOwner,
      rootCause: rc.cause, rootCauseBasis: rc.basis, qaComment: fiText.slice(0, 400), devComment: devText.slice(0, 300), fixedInVersion: release,
    });
  }

  const supportedBy = Object.fromEntries(quarter.months.map((m) => [m.key, supported.filter((s) => s.month === m.key).length]));
  const recurringBy = Object.fromEntries(quarter.months.map((m) => [m.key, recurring.filter((r) => r.fiMonth === m.key).length]));
  const trueBy = Object.fromEntries(quarter.months.map((m) => [m.key, recurring.filter((r) => r.trueReopenMonth === m.key).length]));
  const dailyRows = Object.values(daily).sort((a, b) => a.date.localeCompare(b.date)).map((d) => ({ ...d, testingLevel: topN(d.levels, 1)[0]?.[0] || 'Integration Testing' }));
  return {
    supportedTotal: supported.length, recurringTotal: recurring.length, trueReopenTotal: recurring.filter((r) => r.trueReopen).length,
    supportedBy, recurringBy, trueBy, supported, recurring, daily: dailyRows,
  };
}

const pct = (r, s) => (s ? r / s : 0);
export function remarkFor(p, prev) {
  if (prev != null && p < prev && p <= cfg.allowableBackjobPct) return 'Achieved - Improved';
  if (p <= 0.045) return 'Achieved';
  if (p <= 0.05) return 'Near Threshold';
  if (p <= 0.06) return 'Minor Variance';
  return 'Significant Variance';
}
const f2 = (x) => (x * 100).toFixed(2);

function draftNarratives(cur, prev, quarter, ds) {
  const p = pct(cur.recurringTotal, cur.supportedTotal);
  const allow = cur.supportedTotal * cfg.allowableBackjobPct;
  const over = cur.recurringTotal - allow;
  const prevTxt = prev ? ` Compared with the previous quarter (${f2(prev.pct)}%), the result is ${p < prev.pct ? 'better' : 'higher'} by ${Math.abs((p - prev.pct) * 100).toFixed(2)} percentage points.` : ' No previous-quarter data was available for comparison.';
  const verdict = p <= cfg.allowableBackjobPct
    ? 'The result indicates that the quarter\'s quality objective was achieved.'
    : 'The result indicates that the quarter\'s quality objective was not met. Further analysis of the recurring bugs is recommended to identify the primary causes and define corrective and preventive actions for the succeeding quarter.';
  const conclusion = `During the quarter, the BAU team supported a total of ${cur.supportedTotal} tickets and recorded ${cur.recurringTotal} confirmed recurring bugs (tickets set to Fix Inadequate), resulting in an actual backjob percentage of ${f2(p)}% against the allowable target of ${f2(cfg.allowableBackjobPct)}%. Of the recurring bugs, ${cur.trueReopenTotal} were reopened after the fix had already been verified (Fixed Confirmed).\n\n`
    + (over > 0
      ? `The actual result exceeded the allowable threshold by ${((p - cfg.allowableBackjobPct) * 100).toFixed(2)} percentage points, equivalent to approximately ${over.toFixed(1)} tickets above the allowable ${allow.toFixed(1)} tickets.`
      : `The actual result is within the allowable threshold of ${allow.toFixed(1)} tickets.`)
    + `${prevTxt} ${verdict}`;
  const modules = topN(cur.recurring.map((r) => r.module), 3).map(([m, c]) => `${m} (${c})`).join(', ');
  const remarks = `Draft for team review. ${cur.recurringTotal} of ${cur.supportedTotal} supported tickets were set to Fix Inadequate (${f2(p)}%); ${cur.trueReopenTotal} of them were reopened after Fixed Confirmed. Modules with the most recurring bugs: ${modules}. Root causes were classified automatically from the QA/dev comments and need confirmation by the team.`;
  return { conclusion, remarks, p };
}

function tops(cur, key, n, describe) {
  const groups = topN(cur.recurring.map((r) => r[key]), n);
  return groups.map(([name, count]) => {
    const rows = cur.recurring.filter((r) => r[key] === name);
    return { name, count, ...describe(name, count, rows) };
  });
}

export async function collect(quarterKey, refresh = false) {
  const quarter = parseQuarter(quarterKey);
  const prevQ = parseQuarter(quarter.prev);
  const tickets = await loadTickets(prevQ.start, refresh);
  const cur = analyze(tickets, quarter);
  const pr = analyze(tickets, prevQ);
  const prev = pr.supportedTotal ? { quarter: prevQ.key, supported: pr.supportedTotal, recurring: pr.recurringTotal, pct: pct(pr.recurringTotal, pr.supportedTotal) } : null;
  const total = cur.recurringTotal;
  const share = (c) => (total ? ((c / total) * 100).toFixed(1) : '0');
  const mods = (rows) => topN(rows.map((r) => r.module), 2).map(([m, c]) => `${m} (${c})`).join(', ');
  const ex = (rows) => rows.slice(0, 2).map((r) => `#${r.id}`).join(', ');
  const dom = (rows, k) => topN(rows.map((r) => r[k]), 1)[0]?.[0] || '-';
  const draft = '[Draft - confirm with the dev team] ';

  const byCategory = topN(cur.recurring.map((r) => r.category), 50);
  const byRoot = topN(cur.recurring.map((r) => r.rootCause), 50);
  const bySeverity = topN(cur.recurring.map((r) => r.severity), 10);
  const byQA = topN(cur.recurring.map((r) => r.qa), 10);

  const ds = {
    generatedAt: new Date().toISOString(), project: cfg.project, quarter, previous: prev,
    totals: { supported: cur.supportedTotal, recurring: cur.recurringTotal, trueReopen: cur.trueReopenTotal },
    monthly: quarter.months.map((m) => ({ month: m.name, supported: cur.supportedBy[m.key], recurring: cur.recurringBy[m.key], trueReopen: cur.trueBy[m.key] })),
    byCategory, byRoot, bySeverity, byQA,
    topCategory: tops(cur, 'category', 3, (n, c, rows) => ({
      reason: `${draft}${c} of ${total} recurring bugs (${share(c)}%) fall under ${n}; mostly in ${mods(rows)}. Dominant root cause: ${dom(rows, 'rootCause')}. Examples: ${ex(rows)}.`,
      action: cfg.categoryActions[n] || cfg.defaultCategoryAction })),
    topRoot: tops(cur, 'rootCause', 3, (n, c, rows) => ({
      reason: `${draft}${c} of ${total} recurring bugs (${share(c)}%) were classified as ${n} from the QA/dev comments; mostly ${dom(rows, 'category')} in ${mods(rows)}. Examples: ${ex(rows)}.`,
      action: cfg.rootCauseActions[n] || cfg.rootCauseActions.Others })),
    topQA: tops(cur, 'qa', 3, (n, c, rows) => ({
      reason: `${draft}${c} of ${total} recurring bugs (${share(c)}%) were last verified/handled by ${n}; mostly ${dom(rows, 'category')} in ${mods(rows)}. Dominant root cause: ${dom(rows, 'rootCause')}.`,
      action: cfg.qaAction })),
    daily: cur.daily, recurring: cur.recurring, supported: cur.supported,
    lessons: [
      `${cur.trueReopenTotal} bugs were reopened after being verified as Fixed Confirmed; verify related scenarios and attach proof before confirming a fix.`,
      `Most recurring bugs were in ${mods(cur.recurring)}; prioritise regression coverage on these modules.`,
      `Document the confirmed root cause in each ticket so recurring bugs can be classified accurately instead of inferred from comments.`,
    ],
  };
  Object.assign(ds, draftNarratives(cur, prev, quarter, ds));
  ds.remark = remarkFor(ds.p, prev?.pct);
  return ds;
}

if (path.resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const qi = args.indexOf('--quarter');
  const key = qi >= 0 ? args[qi + 1] : null;
  try {
    const ds = await collect(key, args.includes('--refresh'));
    const out = path.join(DIR, 'data', ds.quarter.key);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'dataset.json'), JSON.stringify(ds, null, 1));
    console.log(`${ds.quarter.label}: supported ${ds.totals.supported}, recurring ${ds.totals.recurring} (${(ds.p * 100).toFixed(2)}%), true reopen ${ds.totals.trueReopen}, remark: ${ds.remark}`);
    console.log('previous:', JSON.stringify(ds.previous));
    console.log('monthly:', JSON.stringify(ds.monthly));
    console.log('category:', JSON.stringify(ds.byCategory.slice(0, 6)), '\nroot:', JSON.stringify(ds.byRoot), '\nqa:', JSON.stringify(ds.byQA), '\nsev:', JSON.stringify(ds.bySeverity));
    console.log('wrote', path.join(out, 'dataset.json'));
  } catch (e) { console.error(e.message); process.exit(e.fatal ? 3 : 1); }
}
