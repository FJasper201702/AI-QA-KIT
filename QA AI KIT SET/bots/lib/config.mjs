// Shared config/TFS helpers for all bots. Secrets come from environment variables only.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'project.config.json'), 'utf8'));
if (cfg.tfs.allowSelfSignedTls) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

export const die = (msg, code = 1) => { console.error(msg); process.exit(code); };
export const read = (p) => fs.readFileSync(p, 'utf8');
export const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
export const cut = (s, n) => (s.length > n ? s.slice(0, n) + ` ...[+${s.length - n} chars]` : s);
export const strip = (h) => String(h ?? '').replace(/<br\s*\/?>|<\/(p|div|li|tr)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n\s*\n+/g, '\n').trim();
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function requireConfigured() {
  if (!cfg.configured || !cfg.tfs.baseUrl) die('Project is not configured. Run: node bots/setup.mjs', 2);
}

export const tfsBase = () => cfg.tfs.baseUrl.replace(/\/$/, '');
export const apiV = () => `api-version=${cfg.tfs.apiVersion}`;
export function tfsHeaders(extra = {}) {
  const pat = process.env[cfg.tfs.patEnv];
  if (!pat) die(`${cfg.tfs.patEnv} is not set. In PowerShell: $env:${cfg.tfs.patEnv} = '<token>' (same command, never saved to a file).`, 2);
  return { Authorization: 'Basic ' + Buffer.from(':' + pat).toString('base64'), ...extra };
}
export async function tfs(pathAndQuery, opts = {}) {
  const r = await fetch(`${tfsBase()}/${pathAndQuery}`, { ...opts, headers: tfsHeaders(opts.headers) });
  if (!r.ok) throw new Error(`TFS ${r.status} ${pathAndQuery.split('?')[0]}`);
  return r.json();
}
