// First-run wizard + health check.
//   node bots/setup.mjs          ask a few questions, write project.config.json, sync quality-report\config.json, print next steps
//   node bots/setup.mjs check    doctor: what is ready, what is missing (safe to run any time, also by the AI)
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { ROOT, walk } from './lib/config.mjs';

const CFG = path.join(ROOT, 'project.config.json');
const ok = (b, msg, fix = '') => console.log(`${b ? '[ok]     ' : '[MISSING]'} ${msg}${b || !fix ? '' : `  ->  ${fix}`}`);

function check() {
  const c = JSON.parse(fs.readFileSync(CFG, 'utf8'));
  console.log(`Project: ${c.project.name || '(not set)'}\n`);
  ok(c.configured, 'project.config.json configured', 'node bots/setup.mjs');
  ok(!!c.tfs.baseUrl, 'TFS/Azure DevOps URL set (needed for tickets, test cases, QR)');
  ok(!!process.env[c.tfs.patEnv], `env ${c.tfs.patEnv} (PAT) set in this shell`, `$env:${c.tfs.patEnv}='<token>'`);
  ok(!!c.app.testUrl, 'app test URL set (needed for browser tests)');
  ok(!!process.env[c.app.userEnv] && !!process.env[c.app.passEnv], `env ${c.app.userEnv}/${c.app.passEnv} (test account) set`, `$env:${c.app.userEnv}='...'; $env:${c.app.passEnv}='...'`);
  ok(fs.existsSync(path.join(ROOT, 'node_modules', 'playwright')), 'npm packages installed', 'npm install ; npx playwright install chromium');
  const inbox = walk(path.join(ROOT, 'knowledge', 'inbox')).filter((f) => !/readme\.md$/i.test(f));
  ok(inbox.length > 0, `documents in knowledge\\inbox (${inbox.length})`, 'drop the HLD/specs there');
  const brief = path.join(ROOT, 'knowledge', 'digest', 'PROJECT-BRIEF.md');
  ok(fs.existsSync(brief) && !/Status: EMPTY/.test(fs.readFileSync(brief, 'utf8')), 'PROJECT-BRIEF.md written', 'node bots/ingest.mjs, then ask the AI to follow skill qa-project-context');
  const reg = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'registry.json'), 'utf8'))).length;
  console.log(`\nSaved ticket scripts: ${reg} | regression scripts: ${walk(path.join(ROOT, 'tests', 'regression')).filter((f) => f.endsWith('.mjs')).length}`);
}

async function init() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (q, d = '') => ((await rl.question(`${q}${d ? ` [${d}]` : ''}: `)).trim() || d);
  const c = JSON.parse(fs.readFileSync(CFG, 'utf8'));
  console.log('Answer what you know; press Enter to skip. You can rerun this any time.\n');
  c.project.name = await ask('Project name', c.project.name);
  c.project.type = await ask('Project type (web app / mobile / API / ERP / other)', c.project.type);
  c.project.description = await ask('One-line description', c.project.description);
  c.tfs.baseUrl = await ask('TFS/Azure DevOps project URL (https://host/tfs/Collection/Project)', c.tfs.baseUrl);
  c.tfs.testPlanId = +(await ask('Test plan id (planId= in the Test Plans URL)', String(c.tfs.testPlanId || ''))) || 0;
  c.tfs.rootSuiteId = +(await ask('Root suite id (suiteId=)', String(c.tfs.rootSuiteId || ''))) || 0;
  c.tfs.workItemType = await ask('Ticket work item type', c.tfs.workItemType);
  c.tfs.statusField = await ask('Custom status field reference name', c.tfs.statusField);
  c.tfs.allowSelfSignedTls = /^y/i.test(await ask('Server uses a self-signed/internal certificate? (y/n)', c.tfs.allowSelfSignedTls ? 'y' : 'n'));
  c.app.testUrl = await ask('Test environment URL of the app', c.app.testUrl);
  rl.close();
  c.configured = !!c.project.name;
  fs.writeFileSync(CFG, JSON.stringify(c, null, 2));
  const qf = path.join(ROOT, 'quality-report', 'config.json');
  const q = JSON.parse(fs.readFileSync(qf, 'utf8'));
  Object.assign(q, { project: c.project.name, tfsBase: c.tfs.baseUrl, workItemType: c.tfs.workItemType });
  fs.writeFileSync(qf, JSON.stringify(q, null, 2));
  console.log(`
Saved. Next steps:
 1. npm install ; npx playwright install chromium
 2. Set secrets for this shell only (never in files):
      $env:${c.tfs.patEnv} = '<Azure DevOps PAT>'
      $env:${c.app.userEnv} = '<test user>' ; $env:${c.app.passEnv} = '<test password>'
 3. Drop HLD/spec files into knowledge\\inbox\\ then: node bots/ingest.mjs
 4. Tell the AI: "Follow skill qa-project-context" (writes the project brief once).
 5. Optional: edit app.login selectors in project.config.json so browser login works, then: node bots/setup.mjs check`);
}

if (process.argv[2] === 'check') check(); else await init();
