// Browser helpers for saved test scripts. Everything app-specific comes from project.config.json (app.*).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { cfg, ROOT } from './config.mjs';
import { record, ledgerRows } from './ledger.mjs';

export { ROOT };
export const BASE = process.env.QA_APP_URL || cfg.app.testUrl;

export async function launch() {
  const browser = await chromium.launch({ channel: cfg.app.browserChannel || undefined, headless: process.env.QA_HEADED !== '1' });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1300 }, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  return { browser, context, page };
}

// Generic login: fill user/pass, submit, then click any configured post-login buttons until the ready selector shows.
export async function login(page) {
  const L = cfg.app.login;
  const user = process.env[cfg.app.userEnv], pass = process.env[cfg.app.passEnv];
  if (!user || !pass) throw new Error(`Set ${cfg.app.userEnv} and ${cfg.app.passEnv} environment variables.`);
  if (!BASE) throw new Error('app.testUrl is empty in project.config.json.');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.locator(L.userSelector).first().fill(user);
  await page.locator(L.passSelector).first().fill(pass);
  await page.locator(L.submitSelector).first().click();
  const deadline = Date.now() + (L.maxWaitMs || 120000);
  while (Date.now() < deadline) {
    for (const name of L.afterLoginButtons || []) {
      const b = page.getByRole('button', { name, exact: true }).first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    }
    if (await page.locator(L.readySelector).first().isVisible().catch(() => false)
      && !(await page.locator(L.passSelector).first().isVisible().catch(() => false))) return;
    await page.waitForTimeout(700);
  }
  throw new Error('Login did not reach the ready selector (app down, bad credentials or wrong selectors).');
}

export function shotDir(ticket) {
  const dir = path.join(ROOT, 'evidence', String(ticket));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// Runs one test case: never aborts the run, screenshots, records to the ledger. fn returns {verdict?, note?}.
export async function runCase(ctx, tcId, title, fn) {
  const { page, ticket } = ctx;
  let verdict = 'PASS', note = '';
  try {
    const r = await fn();
    if (r && r.verdict) { verdict = r.verdict; note = r.note || ''; } else if (r && r.note) note = r.note;
  } catch (e) { verdict = 'NOT VERIFIED'; note = String(e.message).split('\n')[0]; }
  const shot = path.join(shotDir(ticket), `${tcId}.png`);
  await page.screenshot({ path: shot }).catch(() => {});
  record({ ticket, tc: tcId, title, verdict, note, evidence: path.relative(ROOT, shot) });
  console.log(`${tcId} ${verdict} ${note}`);
  return verdict;
}

export { record, ledgerRows };
