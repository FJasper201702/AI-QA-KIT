// Quality Report Bot - orchestrates collect -> build -> publish.
// Usage:
//   $env:QA_ADO_PAT = "<token>"             (never written to disk)
//   node quality-report\qr-bot.mjs run --quarter 2026Q4 [--refresh] [--modified-by "Name"] [--no-publish]
//   node quality-report\qr-bot.mjs collect --quarter 2026Q4
//   node quality-report\qr-bot.mjs build   --quarter 2026Q4 [--modified-by "Name"]
//   node quality-report\qr-bot.mjs status
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseQuarter } from './qr-collect.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(fs.readFileSync(path.join(DIR, 'config.json'), 'utf8'));

const [cmd = 'help', ...rest] = process.argv.slice(2);
const opt = (name, def) => { const i = rest.indexOf('--' + name); return i < 0 ? def : (rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[i + 1] : true); };

function defaultQuarter() {
  const d = new Date();
  return `${d.getFullYear()}Q${Math.floor(d.getMonth() / 3) + 1}`;
}

function run(file, args, label) {
  console.log(`\n=== ${label} ===`);
  const r = spawnSync(file, args, { stdio: 'inherit', cwd: DIR, env: process.env });
  if (r.status !== 0) { console.error(`${label} failed (exit ${r.status})`); process.exit(r.status || 1); }
}

const quarter = String(opt('quarter', defaultQuarter()));
const q = cmd === 'status' || cmd === 'help' ? null : parseQuarter(quarter);
const dataset = path.join(DIR, 'data', quarter, 'dataset.json');
const outName = q ? `QualityReport_${cfg.project || 'Project'}_${q.key.slice(4)}-${q.key.slice(0, 4)}.xlsx` : '';
const outFile = path.join(DIR, 'output', outName);

function collect() {
  if (!process.env.QA_ADO_PAT) { console.error('QA_ADO_PAT is not set. Run: $env:QA_ADO_PAT = "<token>" in the same command.'); process.exit(2); }
  run(process.execPath, [path.join(DIR, 'qr-collect.mjs'), '--quarter', quarter, ...(opt('refresh', false) ? ['--refresh'] : [])], 'Collect TFS data');
}

function build() {
  if (!fs.existsSync(dataset)) { console.error(`No dataset for ${quarter}. Run collect first.`); process.exit(2); }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  run('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(DIR, 'qr-build.ps1'),
    '-Dataset', dataset, '-Template', path.join(DIR, 'template', 'BAU_Quality Report Template.xlsx'), '-Out', outFile,
    '-ModifiedBy', String(opt('modified-by', 'QA Bot'))], 'Build Excel report');
}

function publish() {
  if (opt('no-publish', false)) return;
  const dest = cfg.outputDir;
  try { fs.mkdirSync(dest, { recursive: true }); fs.copyFileSync(outFile, path.join(dest, outName)); console.log(`\nPublished: ${path.join(dest, outName)}`); }
  catch (e) { console.error(`Could not publish to ${dest}: ${e.message}. Report remains at ${outFile}`); }
}

switch (cmd) {
  case 'run': collect(); build(); publish(); console.log(`\nDone: ${outFile}\nReasons, action items, root causes, lessons and conclusion are DRAFTS - review before sending.`); break;
  case 'collect': collect(); break;
  case 'build': build(); publish(); break;
  case 'status': {
    const dd = path.join(DIR, 'data');
    const qs = fs.existsSync(dd) ? fs.readdirSync(dd).filter((n) => /^\d{4}Q[1-4]$/.test(n)) : [];
    for (const n of qs) { const d = JSON.parse(fs.readFileSync(path.join(dd, n, 'dataset.json'), 'utf8')); console.log(`${n}: supported ${d.supported?.length ?? '?'} recurring ${d.recurring?.length ?? '?'} ${d.remark || ''}`); }
    if (!qs.length) console.log('No datasets yet.');
    break;
  }
  default: console.log('Commands: run | collect | build | status   (--quarter YYYYQn, --refresh, --modified-by, --no-publish)');
}
