// Whole-app regression: runs every saved script under tests\regression\ (and optionally the registry) one by one,
// then writes outbox\regression-<date>.md. The AI reads only the summary.
//   node bots/regress.mjs list                       what would run
//   node bots/regress.mjs run [--module <text>] [--all-registry]
//   node bots/regress.mjs last                       summary of the latest run
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, walk, die } from './lib/config.mjs';
import { ledgerRows } from './lib/ledger.mjs';

const [cmd = 'list', ...rest] = process.argv.slice(2);
const mi = rest.indexOf('--module');
const module = mi >= 0 ? rest[mi + 1] : '';
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'registry.json'), 'utf8'));

function scripts() {
  let files = walk(path.join(ROOT, 'tests', 'regression')).filter((f) => f.endsWith('.mjs'));
  if (rest.includes('--all-registry')) files = [...files, ...Object.values(reg).map((p) => path.join(ROOT, p))];
  if (module) files = files.filter((f) => f.toLowerCase().includes(module.toLowerCase()));
  return [...new Set(files)];
}

if (cmd === 'list') {
  const s = scripts();
  console.log(s.length ? s.map((f) => path.relative(ROOT, f)).join('\n') : 'No regression scripts yet. Ask the AI to build them from the knowledge digest (skill qa-regression).');
} else if (cmd === 'run') {
  const s = scripts();
  if (!s.length) die('No regression scripts found in tests\\regression\\.', 2);
  const key = `REG-${new Date().toISOString().slice(0, 10)}`;
  const before = ledgerRows().length;
  const crashed = [];
  for (const f of s) {
    console.log(`>> ${path.relative(ROOT, f)}`);
    const r = spawnSync('node', [f, key], { cwd: ROOT, stdio: 'inherit', env: process.env });
    if (r.status !== 0) crashed.push(path.relative(ROOT, f));
  }
  const rows = ledgerRows().slice(before);
  const by = (v) => rows.filter((x) => x.verdict === v).length;
  const lines = [`# Regression ${key}`, `Scripts: ${s.length} | Cases: ${rows.length} | PASS ${by('PASS')} | FAIL ${by('FAIL')} | NOT VERIFIED ${by('NOT VERIFIED')}`,
    crashed.length ? `Crashed scripts: ${crashed.join(', ')}` : 'No crashed scripts.', '', '## Not passing',
    ...rows.filter((x) => x.verdict !== 'PASS').map((x) => `- ${x.verdict} ${x.screen} ${x.tc}: ${x.title} [${x.note}] ${x.evidence}`)];
  fs.mkdirSync(path.join(ROOT, 'outbox'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'outbox', `regression-${key.slice(4)}.md`), lines.join('\n'));
  console.log('\n' + lines.slice(0, 40).join('\n'));
} else if (cmd === 'last') {
  const dir = path.join(ROOT, 'outbox');
  const f = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.startsWith('regression-')).sort().pop() : null;
  console.log(f ? fs.readFileSync(path.join(dir, f), 'utf8') : 'No regression run yet.');
} else die('Usage: node bots/regress.mjs <list|run|last>');
