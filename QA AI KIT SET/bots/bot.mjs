// Servant bot: runs saved scripts, drafts verdicts, posts to TFS. The AI only reads the short summary.
//   node bots/bot.mjs execute   <id>             run saved script, draft FIX OK / NOT OK  (outbox\<id>.json)
//   node bots/bot.mjs replicate <id>             run saved replication, draft Bug replicated / Not replicated
//   node bots/bot.mjs post      <id> [--confirm] upload screenshots + write verdict to TFS (no --confirm = preview)
//   node bots/bot.mjs status    <id>             registry entry, last ledger rows, pending draft
// Exit codes: 0 ok, 2 no saved script / not configured, 3 login or app down, 1 other error.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cfg, ROOT, die, esc, tfsHeaders, tfsBase, apiV, requireConfigured } from './lib/config.mjs';
import { ledgerRows } from './lib/ledger.mjs';

const OUTBOX = path.join(ROOT, 'outbox');
const [cmd, id, ...flags] = process.argv.slice(2);
if (!['execute', 'replicate', 'post', 'status'].includes(cmd) || !id) die('Usage: node bots/bot.mjs <execute|replicate|post|status> <ticketId> [--confirm]');
const registry = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'registry.json'), 'utf8'));
const W = cfg.workflow;

function run(kind) {
  requireConfigured();
  const script = registry()[id];
  if (!script) die(`No saved script for ${id}. Ask the AI to build one and register it in tests\\registry.json.`, 2);
  const before = ledgerRows().length;
  const r = spawnSync('node', [path.join(ROOT, script), id], { cwd: ROOT, stdio: 'inherit', env: process.env });
  const rows = ledgerRows().slice(before).filter((x) => x.ticket === id);
  if (!rows.length) die(`Script produced no results (exit ${r.status}). App may be down or login failed.`, 3);
  const fails = rows.filter((x) => x.verdict === 'FAIL');
  const pick = kind === 'execute' ? (fails.length ? W.fixNotOk : W.fixOk) : (fails.length ? W.bugConfirmed : W.notReplicated);
  const draft = { id, kind, state: pick.state, status: pick.status, label: pick.label, script, rows };
  fs.mkdirSync(OUTBOX, { recursive: true });
  fs.writeFileSync(path.join(OUTBOX, `${id}.json`), JSON.stringify(draft, null, 2));
  console.log(`\n=== ${draft.label}: ${id} -> State ${draft.state}, Status ${draft.status} ===`);
  for (const x of rows) console.log(`${x.verdict.padEnd(12)} ${x.tc}  ${x.title}  [${x.note}]`);
  console.log(`\nDraft: outbox\\${id}.json. Review, then: node bots/bot.mjs post ${id} --confirm`);
}

const pickEvidence = (rows) => {
  const failed = rows.filter((x) => x.verdict === 'FAIL').map((x) => x.evidence);
  const all = rows.map((x) => x.evidence).filter(Boolean);
  return [...new Set([...failed, ...all])].filter((f) => fs.existsSync(path.join(ROOT, f))).slice(0, 4);
};

async function post() {
  requireConfigured();
  const file = path.join(OUTBOX, `${id}.json`);
  if (!fs.existsSync(file)) die(`No draft for ${id}. Run execute or replicate first.`);
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const shots = pickEvidence(d.rows);
  const body = d.rows.map((x) => `<li><b>${esc(x.verdict)}</b> ${esc(x.tc)}: ${esc(x.title)} (${esc(x.note)})</li>`).join('');
  if (!flags.includes('--confirm')) {
    console.log(`PREVIEW (nothing posted)\nTicket ${id}: State ${d.state}, Status ${d.status}, ${d.label}\nScreenshots: ${shots.join(', ') || 'none'}`);
    d.rows.forEach((x) => console.log(`${x.verdict.padEnd(12)} ${x.tc} ${x.title} [${x.note}]`));
    return;
  }
  const ops = []; let imgs = '';
  for (const rel of shots) {
    const name = path.basename(rel);
    const u = await fetch(`${tfsBase()}/_apis/wit/attachments?fileName=${id}-${name}&${apiV()}`, {
      method: 'POST', headers: tfsHeaders({ 'Content-Type': 'application/octet-stream' }), body: fs.readFileSync(path.join(ROOT, rel)),
    });
    if (!u.ok) die(`Attachment upload failed: ${u.status}`);
    const url = (await u.json()).url;
    ops.push({ op: 'add', path: '/relations/-', value: { rel: 'AttachedFile', url } });
    imgs += `<p>${esc(name)}<br><img src="${url}" style="max-width:900px"></p>`;
  }
  ops.push({ op: 'add', path: '/fields/System.History', value: `<div><b>${esc(d.label)}</b> (automated run, script <code>${esc(d.script)}</code>)</div><ul>${body}</ul>${imgs}` });
  ops.push({ op: 'add', path: '/fields/System.State', value: d.state });
  ops.push({ op: 'add', path: `/fields/${cfg.tfs.statusField}`, value: d.status });
  const r = await fetch(`${tfsBase()}/_apis/wit/workitems/${id}?${apiV()}`, {
    method: 'PATCH', headers: tfsHeaders({ 'Content-Type': 'application/json-patch+json' }), body: JSON.stringify(ops),
  });
  console.log(`HTTP ${r.status}`);
  if (!r.ok) die(await r.text());
  fs.renameSync(file, path.join(OUTBOX, `${id}.posted.json`));
}

function status() {
  console.log(`Saved script: ${registry()[id] || 'NONE'}`);
  ledgerRows().filter((x) => x.ticket === id).slice(-8).forEach((x) => console.log(`${x.date} ${x.verdict.padEnd(12)} ${x.tc} ${x.note}`));
  console.log(fs.existsSync(path.join(OUTBOX, `${id}.json`)) ? 'Pending draft: yes' : 'Pending draft: no');
}

if (cmd === 'execute' || cmd === 'replicate') run(cmd);
else if (cmd === 'post') await post();
else status();
