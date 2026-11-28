// Results ledger (CSV). One row per test case run. No browser dependency.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.mjs';

export const LEDGER = path.join(ROOT, 'results-ledger.csv');
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function record({ ticket, screen = process.env.QA_SCREEN || '', tc, title, verdict, note, evidence }) {
  if (!fs.existsSync(LEDGER)) fs.writeFileSync(LEDGER, 'date,ticket,screen,tc,title,verdict,note,evidence\n');
  fs.appendFileSync(LEDGER, [new Date().toISOString().slice(0, 10), ticket, screen, tc, title, verdict, note, evidence].map(q).join(',') + '\n');
}

export function ledgerRows() {
  if (!fs.existsSync(LEDGER)) return [];
  return fs.readFileSync(LEDGER, 'utf8').trim().split(/\r?\n/).slice(1).map((l) => {
    const c = [...l.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => (m[1] ?? m[2]).replace(/""/g, '"'));
    return { date: c[0], ticket: c[1], screen: c[2], tc: c[3], title: c[4], verdict: c[5], note: c[6], evidence: c[7] };
  });
}
