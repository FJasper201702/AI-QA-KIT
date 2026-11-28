// Feed documents once; the AI then reads small digests instead of the originals.
//   node bots/ingest.mjs [--force]      digest everything in knowledge\inbox\ -> knowledge\digest\
// Supports: .xlsx .docx .pdf .md .txt .csv .json .html. Unchanged files are skipped (hash manifest).
// Output: knowledge\digest\<file>.md (sections start with "## "), INDEX.md (section list + sizes), PROJECT-BRIEF.md skeleton.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { ROOT, walk, strip } from './lib/config.mjs';

const require = createRequire(import.meta.url);
const IN = path.join(ROOT, 'knowledge', 'inbox');
const OUT = path.join(ROOT, 'knowledge', 'digest');
fs.mkdirSync(IN, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const force = process.argv.includes('--force');
const manifestFile = path.join(OUT, '.manifest.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};

const cellText = (v) => {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v !== 'object') return String(v).replace(/\s+/g, ' ').trim();
  if (v.richText) return v.richText.map((r) => r.text).join('').replace(/\s+/g, ' ').trim();
  if (v.result !== undefined) return cellText(v.result);
  if (v.text) return cellText(v.text);
  return '';
};

async function xlsx(file) {
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  let md = '';
  wb.eachSheet((ws) => {
    const lines = [];
    ws.eachRow((row) => {
      const cells = row.values.slice(1).map(cellText).filter((c, i, a) => i === 0 || c !== a[i - 1] || !c); // merged cells repeat
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      if (cells.some(Boolean)) lines.push(cells.join(' | '));
    });
    if (lines.length) md += `## ${ws.name}\n${lines.join('\n')}\n\n`;
  });
  return md;
}

async function docx(file) {
  const JSZip = require('jszip');
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const xml = await zip.file('word/document.xml').async('string');
  let md = '';
  for (const p of xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []) {
    const text = (p.match(/<w:t[^>]*>[^<]*<\/w:t>/g) || []).map((t) => strip(t)).join('').trim();
    if (!text) continue;
    md += /<w:pStyle w:val="(Heading|Title)/i.test(p) ? `\n## ${text}\n` : `${text}\n`;
  }
  return md.startsWith('\n## ') || md.includes('\n## ') ? md : `## Document\n${md}`;
}

async function pdf(file) {
  const data = await require('pdf-parse/lib/pdf-parse.js')(fs.readFileSync(file));
  const parts = []; let cur = '';
  for (const para of data.text.split(/\n\s*\n/)) {
    cur += para + '\n\n';
    if (cur.length > 4000) { parts.push(cur); cur = ''; }
  }
  if (cur.trim()) parts.push(cur);
  return parts.map((s, i) => `## Part ${i + 1}: ${s.trim().split('\n')[0].slice(0, 60)}\n${s.trim()}\n`).join('\n');
}

const plain = (file) => {
  const t = fs.readFileSync(file, 'utf8');
  const s = /\.html?$/i.test(file) ? strip(t) : t;
  return /^## /m.test(s) ? s : `## ${path.basename(file)}\n${s}`;
};

const handlers = { '.xlsx': xlsx, '.docx': docx, '.pdf': pdf, '.md': plain, '.txt': plain, '.csv': plain, '.json': plain, '.html': plain, '.htm': plain };
let done = 0;
for (const f of walk(IN)) {
  const ext = path.extname(f).toLowerCase();
  if (!handlers[ext]) { console.log(`skip (unsupported): ${path.relative(IN, f)}`); continue; }
  if (path.basename(f).toLowerCase() === 'readme.md') continue;
  const rel = path.relative(IN, f);
  const hash = crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
  if (!force && manifest[rel] === hash) continue;
  try {
    const md = await handlers[ext](f);
    fs.writeFileSync(path.join(OUT, rel.replace(/[\\/]/g, '__') + '.md'), `# ${rel}\n\n${md}`);
    manifest[rel] = hash; done++;
    console.log(`digested: ${rel} (${Math.round(md.length / 1024)} KB)`);
  } catch (e) { console.log(`FAILED: ${rel}: ${e.message.split('\n')[0]} (password-protected files must be unlocked and resaved)`); }
}
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));

const idx = ['# Digest index (generated). Look up a section with: node bots/butler.mjs doc <heading words>'];
for (const f of fs.readdirSync(OUT).filter((n) => n.endsWith('.md') && !['INDEX.md', 'PROJECT-BRIEF.md'].includes(n))) {
  const t = fs.readFileSync(path.join(OUT, f), 'utf8');
  idx.push(`\n## ${f} (${Math.round(t.length / 1024)} KB)`);
  for (const sec of t.split(/^## /m).slice(1)) idx.push(`- ${sec.split('\n', 1)[0]} (${sec.length}c)`);
}
fs.writeFileSync(path.join(OUT, 'INDEX.md'), idx.join('\n'));

const brief = path.join(OUT, 'PROJECT-BRIEF.md');
if (!fs.existsSync(brief)) {
  fs.writeFileSync(brief, '# PROJECT BRIEF\n\nStatus: EMPTY. To be written ONCE by the AI after the first ingest (skill qa-project-context): what the system is, users/roles, modules, main flows, tech, terms, test environment, risks. About one page.\n');
}
console.log(done ? `\nDone: ${done} file(s). Next: have the AI follow skill qa-project-context.` : '\nNothing new to ingest (drop files into knowledge\\inbox\\ or use --force).');
