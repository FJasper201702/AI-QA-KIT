// Memory bot: persistent task history + lessons, searchable cheaply. Plain files, survives any AI account/session.
//   node bots/memory.mjs add <type> "<text>"   type: lesson | selector | quirk | rule | decision | task | verdict
//   node bots/memory.mjs search <words...>     matching entries (capped)
//   node bots/memory.mjs recent [n]            last n entries (default 15)
//   node bots/memory.mjs rules                 user rules (always obey)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, cut, die } from './lib/config.mjs';

const DIR = path.join(ROOT, 'memory');
const FILE = path.join(DIR, 'MEMORY.jsonl');
fs.mkdirSync(DIR, { recursive: true });
const load = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map(JSON.parse) : []);
const show = (e) => `${e.date} [${e.type}] ${cut(e.text, 300)}`;
const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'add') {
  const [type, ...t] = args;
  if (!type || !t.length) die('Usage: node bots/memory.mjs add <type> "<text>"');
  const e = { date: new Date().toISOString().slice(0, 10), type, text: t.join(' ') };
  fs.appendFileSync(FILE, JSON.stringify(e) + '\n');
  fs.appendFileSync(path.join(DIR, 'MEMORY.md'), `- ${e.date} [${e.type}] ${e.text}\n`);
  console.log('saved');
} else if (cmd === 'search') {
  const w = args.map((a) => a.toLowerCase());
  const hits = load().filter((e) => w.every((k) => (e.type + ' ' + e.text).toLowerCase().includes(k)));
  console.log(hits.length ? hits.slice(-25).map(show).join('\n') : 'Nothing remembered for those words.');
} else if (cmd === 'recent') {
  console.log(load().slice(-(+args[0] || 15)).map(show).join('\n') || 'Memory is empty.');
} else if (cmd === 'rules') {
  console.log(load().filter((e) => e.type === 'rule').map(show).join('\n') || 'No user rules saved yet.');
} else die('Usage: node bots/memory.mjs <add|search|recent|rules>');
