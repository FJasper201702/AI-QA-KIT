// Sweeper bot (kit): deletes garbage files not modified for N days (default 3).
//   node bots/sweeper.mjs                 dry run: lists what would be deleted
//   node bots/sweeper.mjs --apply         actually deletes
//   node bots/sweeper.mjs --days 7        change age threshold
//   node bots/sweeper.mjs --evidence      also sweep evidence\ (screenshots; off by default)
// Swept: scratch\, outbox\, cache\, stray *.tmp / *.log / *.bak in the root, tests and bots. Empty subfolders are removed.
// Never touches node_modules, .github, docs, quality-report, results-ledger.csv, knowledge, memory or source files.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const days = args.includes('--days') ? +args[args.indexOf('--days') + 1] : 3;
if (!(days >= 0)) throw new Error('--days needs a number');
const cutoff = Date.now() - days * 864e5;

const dirs = ['scratch', 'outbox', 'cache'];
if (args.includes('--evidence')) dirs.push('evidence');
const strayDirs = ['.', 'tests', 'bots'];
const strayExt = /\.(tmp|log|bak)$/i;

const files = [];
const walk = (d, any) => {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, any); }
    else if (any || strayExt.test(e.name)) files.push(p);
  }
};
for (const d of dirs) walk(path.join(ROOT, d), true);
for (const d of strayDirs) {
  const full = path.join(ROOT, d);
  if (!fs.existsSync(full)) continue;
  if (d === '.') {
    for (const e of fs.readdirSync(full, { withFileTypes: true })) if (e.isFile() && strayExt.test(e.name)) files.push(path.join(full, e.name));
  } else walk(full, false);
}

let n = 0, bytes = 0;
for (const f of new Set(files)) {
  const st = fs.statSync(f);
  if (st.mtimeMs > cutoff) continue;
  n++; bytes += st.size;
  console.log(`${apply ? 'deleted' : 'would delete'}  ${path.relative(ROOT, f)}`);
  if (apply) fs.rmSync(f, { force: true });
}

// remove emptied subfolders (never the top-level folders themselves)
const prune = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = path.join(d, e.name);
    prune(p);
    if (!fs.readdirSync(p).length) fs.rmdirSync(p);
  }
};
if (apply) for (const d of dirs) if (fs.existsSync(path.join(ROOT, d))) prune(path.join(ROOT, d));

console.log(`${apply ? 'Deleted' : 'Would delete'} ${n} file(s), ${(bytes / 1048576).toFixed(1)} MB (older than ${days} days).${apply ? '' : ' Re-run with --apply.'}`);
