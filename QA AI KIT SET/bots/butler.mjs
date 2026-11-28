// Butler helper: cheap local lookups so the AI never reads big files or raw TFS payloads.
//   node bots/butler.mjs brief <ticketId> [--refresh]    ticket title/state/repro (trimmed, cached) + saved script + last results
//   node bots/butler.mjs doc   <heading words> [--max 3000]   one capped digest section (by heading)
//   node bots/butler.mjs find  <words...> [--limit 20]   lines across the whole digest containing all words
//   node bots/butler.mjs tcsync                          download the TFS test plan into knowledge\testcases.jsonl
//   node bots/butler.mjs tc    <words...> [--limit 10] [--steps]   search synced manual test cases
//   node bots/butler.mjs next                            scripted tickets that were never run
import fs from 'node:fs';
import path from 'node:path';
import { cfg, ROOT, read, walk, cut, strip, die, tfs, requireConfigured } from './lib/config.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const opt = { max: 3000, limit: 0, steps: false, refresh: false };
const words = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === '--max') opt.max = +rest[++i];
  else if (rest[i] === '--limit') opt.limit = +rest[++i];
  else if (rest[i] === '--steps') opt.steps = true;
  else if (rest[i] === '--refresh') opt.refresh = true;
  else words.push(rest[i]);
}
const lc = words.map((w) => w.toLowerCase());
const DIGEST = path.join(ROOT, 'knowledge', 'digest');
const TCFILE = path.join(ROOT, 'knowledge', 'testcases.jsonl');
const registry = () => JSON.parse(read(path.join(ROOT, 'tests', 'registry.json')));
const ledger = () => (fs.existsSync(path.join(ROOT, 'results-ledger.csv')) ? read(path.join(ROOT, 'results-ledger.csv')) : '');
const digestFiles = () => walk(DIGEST).filter((x) => x.endsWith('.md') && !/INDEX|PROJECT-BRIEF/.test(x));

async function brief() {
  requireConfigured();
  const id = words[0];
  if (!/^\d+$/.test(id || '')) die('ticket id required');
  const cf = path.join(ROOT, 'cache', `ticket-${id}.json`);
  fs.mkdirSync(path.dirname(cf), { recursive: true });
  let wi;
  if (!opt.refresh && fs.existsSync(cf)) wi = JSON.parse(read(cf));
  else {
    const f = (await tfs(`_apis/wit/workitems/${id}?api-version=${cfg.tfs.apiVersion}`)).fields;
    wi = { title: f['System.Title'], state: f['System.State'], status: f[cfg.tfs.statusField], type: f['System.WorkItemType'],
      repro: strip(f['Microsoft.VSTS.TCM.ReproSteps'] || f['System.Description']) };
    fs.writeFileSync(cf, JSON.stringify(wi));
  }
  console.log(`#${id} [${wi.type}] ${wi.title}\nState: ${wi.state} | Status: ${wi.status ?? '-'}\n--- repro (trimmed) ---\n${cut(wi.repro, opt.max)}`);
  const reg = registry();
  console.log(`--- saved script: ${reg[id] || 'NONE (AI must build one)'}`);
  const rows = ledger().split(/\r?\n/).filter((l) => l.includes(`"${id}"`)).slice(-6);
  console.log(rows.length ? `--- last results ---\n${rows.map((r) => cut(r, 200)).join('\n')}` : '--- no prior results');
  console.log(`Next: ${reg[id] ? `node bots/bot.mjs execute ${id}` : 'build script, register in tests\\registry.json'}`);
}

function doc() {
  let n = 0;
  for (const f of digestFiles()) {
    for (const sec of read(f).split(/^## /m).slice(1)) {
      const head = sec.split('\n', 1)[0].toLowerCase();
      if (!lc.every((w) => head.includes(w))) continue;
      console.log(`=== ${path.basename(f)} :: ${cut(sec, opt.max)}\n`);
      if (++n >= 2) return;
    }
  }
  if (!n) console.log('No section heading matches. See knowledge\\digest\\INDEX.md for headings, or use: butler find <words>.');
}

function find() {
  const lim = opt.limit || 20; let n = 0;
  for (const f of digestFiles()) {
    let head = '';
    for (const l of read(f).split('\n')) {
      if (l.startsWith('## ')) head = l.slice(3);
      if (lc.every((w) => l.toLowerCase().includes(w))) {
        console.log(`[${path.basename(f)} :: ${cut(head, 40)}] ${cut(l.trim(), 220)}`);
        if (++n >= lim) return;
      }
    }
  }
  if (!n) console.log('No match.');
}

async function tcsync() {
  requireConfigured();
  const { testPlanId: plan, apiVersion: v } = cfg.tfs;
  if (!plan) die('tfs.testPlanId is 0 in project.config.json');
  const suites = (await tfs(`_apis/test/Plans/${plan}/suites?api-version=${v}`)).value;
  const rows = []; const seen = new Set();
  for (const s of suites) {
    const items = (await tfs(`_apis/test/Plans/${plan}/Suites/${s.id}/testcases?api-version=${v}`)).value || [];
    const ids = items.map((t) => t.testCase.id).filter((i) => !seen.has(i));
    ids.forEach((i) => seen.add(i));
    for (let i = 0; i < ids.length; i += 200) {
      const b = await tfs(`_apis/wit/workitems?ids=${ids.slice(i, i + 200).join(',')}&fields=System.Title,Microsoft.VSTS.TCM.Steps,Microsoft.VSTS.Common.Priority&api-version=${v}`);
      for (const w of b.value) {
        const steps = (w.fields['Microsoft.VSTS.TCM.Steps'] || '').match(/<step[\s\S]*?<\/step>/g) || [];
        rows.push({ id: w.id, suite: s.name, title: w.fields['System.Title'], pri: w.fields['Microsoft.VSTS.Common.Priority'], steps: steps.map((x) => strip(x).replace(/\n/g, ' ')) });
      }
    }
    console.log(`suite ${s.name}: ${ids.length} new`);
  }
  fs.writeFileSync(TCFILE, rows.map((r) => JSON.stringify(r)).join('\n'));
  console.log(`Saved ${rows.length} test cases to knowledge\\testcases.jsonl`);
}

function tc() {
  if (!fs.existsSync(TCFILE)) die('No test cases synced yet. Run: node bots/butler.mjs tcsync');
  const rows = read(TCFILE).split('\n').filter(Boolean).map(JSON.parse);
  const hits = rows.filter((r) => lc.every((k) => (r.title + ' ' + r.suite).toLowerCase().includes(k)));
  console.log(`${hits.length} match(es)`);
  for (const r of hits.slice(0, opt.limit || 10)) {
    console.log(`#${r.id} [${r.suite}] ${r.title}`);
    if (opt.steps) r.steps.forEach((s, i) => console.log(`   ${i + 1}. ${cut(s, 300)}`));
  }
}

function next() {
  const led = ledger();
  const todo = Object.keys(registry()).filter((id) => !led.includes(`"${id}"`));
  console.log(todo.length ? `Scripted but never run: ${todo.join(', ')}` : 'All scripted tickets have results (or none registered yet).');
}

const fns = { brief, doc, find, tcsync, tc, next };
if (!fns[cmd]) die('Usage: node bots/butler.mjs <brief|doc|find|tcsync|tc|next> ...');
try { await fns[cmd](); } catch (e) { die(e.message); }
