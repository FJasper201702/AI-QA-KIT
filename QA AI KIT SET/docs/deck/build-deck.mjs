import pptxgen from 'pptxgenjs';

const p = new pptxgen();
p.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
p.title = 'AI QA Kit - Guide';

const C = { navy: '14213D', teal: '0FA3B1', gold: 'F5B700', light: 'F4F7FB', ink: '1F2937', grey: '6B7280', white: 'FFFFFF', red: 'D64550', green: '2E9E6B' };
const F = 'Calibri';
let n = 0;

function base(title, sub) {
  const s = p.addSlide();
  n++;
  s.background = { color: C.light };
  s.addShape(p.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 1.05, fill: { color: C.navy } });
  s.addShape(p.ShapeType.rect, { x: 0, y: 1.05, w: 13.33, h: 0.06, fill: { color: C.teal } });
  s.addText(title, { x: 0.5, y: 0.1, w: 12.3, h: 0.7, fontFace: F, fontSize: 30, bold: true, color: C.white, valign: 'middle' });
  if (sub) s.addText(sub, { x: 0.5, y: 0.66, w: 12.3, h: 0.35, fontFace: F, fontSize: 14, color: 'BFD7EA', valign: 'middle' });
  s.addText(`AI QA Kit  |  ${n}`, { x: 0.5, y: 7.05, w: 12.3, h: 0.3, fontFace: F, fontSize: 10, color: C.grey, align: 'right' });
  return s;
}

const bullets = (s, items, o = {}) =>
  s.addText(items.map((t) => ({ text: t, options: { bullet: { indent: 18 }, breakLine: true } })), {
    x: o.x ?? 0.6, y: o.y ?? 1.4, w: o.w ?? 12, h: o.h ?? 5.4, fontFace: F, fontSize: o.size ?? 20, color: C.ink, valign: 'top', paraSpaceAfter: 10,
  });

function card(s, x, y, w, h, head, body, color = C.teal) {
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, fill: { color: C.white }, line: { color: 'D5DCE6', width: 1 }, rectRadius: 0.1 });
  s.addShape(p.ShapeType.rect, { x, y: y + 0.12, w: 0.09, h: h - 0.24, fill: { color } });
  s.addText(head, { x: x + 0.25, y: y + 0.08, w: w - 0.4, h: 0.45, fontFace: F, fontSize: 17, bold: true, color: C.navy, valign: 'middle' });
  s.addText(body, { x: x + 0.25, y: y + 0.52, w: w - 0.4,   h: h - 0.6, fontFace: F, fontSize: 16.5, color: C.ink, valign: 'top', paraSpaceAfter: 4 });
  }

function step(s, x, y, w, num, head, body, color = C.teal) {
  s.addShape(p.ShapeType.ellipse, { x, y, w: 0.6, h: 0.6, fill: { color }, line: { color } });
  s.addText(String(num), { x, y, w: 0.6, h: 0.6, fontFace: F, fontSize: 20, bold: true, color: C.white, align: 'center', valign: 'middle' });
  s.addText(head, { x: x + 0.75, y: y - 0.05, w: w - 0.75, h: 0.4, fontFace: F, fontSize: 17, bold: true, color: C.navy, valign: 'middle' });
  s.addText(body, { x: x + 0.75, y: y + 0.33, w: w - 0.75, h: 0.75, fontFace: F, fontSize: 13, color: C.ink, valign: 'top' });
}

function code(s, text, x, y, w, h) {
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, fill: { color: '0B132B' }, line: { color: '0B132B' }, rectRadius: 0.08 });
  s.addText(text, { x: x + 0.15, y, w: w - 0.3, h, fontFace: 'Consolas', fontSize: 13, color: '9BE7C4', valign: 'middle' });
}

// 1. Title
{
  const s = p.addSlide(); n++;
  s.background = { color: C.navy };
  s.addShape(p.ShapeType.rect, { x: 0, y: 4.6, w: 13.33, h: 0.08, fill: { color: C.gold } });
  s.addText('AI QA Kit', { x: 0.8, y: 1.5, w: 11.5, h: 1.2, fontFace: F, fontSize: 60, bold: true, color: C.white });
  s.addText('One folder. Any project. Skills, bots and memory that are ready to use,\nat a fraction of the tokens.', { x: 0.8, y: 2.8, w: 11.5, h: 1.3, fontFace: F, fontSize: 24, color: 'BFD7EA' });
  s.addText('Setup and usage guide', { x: 0.8, y: 4.9, w: 8, h: 0.5, fontFace: F, fontSize: 20, color: C.gold, bold: true });
  s.addText('The AI is the head butler. The bots are the servants.', { x: 0.8, y: 5.5, w: 11, h: 0.5, fontFace: F, fontSize: 18, italic: true, color: C.white });
}

// 2. Why
{
  const s = base('Why this kit exists', 'Management goals');
  card(s, 0.6, 1.5, 3.9, 2.6, '1. Minimize tokens', 'Every task used up the AI budget. The AI should decide and write, not read big files or click through screens.', C.red);
  card(s, 4.7, 1.5, 3.9, 2.6, '2. Bots do the testing', 'Saved scripts and helper bots run tests, search documents and post results. The AI only reads short summaries.', C.teal);
  card(s, 8.8, 1.5, 3.9, 2.6, '3. Reusable everywhere', 'No project names inside. Feed a new project\'s documents and every skill works for it.', C.green);
  s.addText('We trade disk space for tokens: digests, caches, scripts and memory are stored once and reused forever.', {
    x: 0.6, y: 4.5, w: 12.1, h: 0.9, fontFace: F, fontSize: 20, bold: true, color: C.navy, align: 'center', valign: 'middle' });
  s.addText('Disk is cheap. Tokens are not.', { x: 0.6, y: 5.5, w: 12.1, h: 0.6, fontFace: F, fontSize: 24, color: C.teal, bold: true, align: 'center' });
}

// 3. Butler model
{
  const s = base('Head butler and servants', 'How the work is split');
  s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 1.5, w: 4.2, h: 4.9, fill: { color: C.navy }, rectRadius: 0.12 });
  s.addText('HEAD BUTLER (the AI)', { x: 0.8, y: 1.6, w: 3.8, h: 0.5, fontFace: F, fontSize: 20, bold: true, color: C.gold });
  s.addText([
    { text: 'Understands the request', options: { bullet: true, breakLine: true } },
    { text: 'Chooses the right skill', options: { bullet: true, breakLine: true } },
    { text: 'Judges results (real bug or stale script?)', options: { bullet: true, breakLine: true } },
    { text: 'Writes the verdict and the brief', options: { bullet: true, breakLine: true } },
    { text: 'Learns and records lessons', options: { bullet: true } },
  ], { x: 0.8, y: 2.2, w: 3.8, h: 4, fontFace: F, fontSize: 16, color: C.white, valign: 'top', paraSpaceAfter: 8 });
  s.addText('short\nsummaries', { x: 4.9, y: 2.6, w: 1.5, h: 0.9, fontFace: F, fontSize: 13, color: C.grey, align: 'center' });
  s.addShape(p.ShapeType.rightArrow, { x: 5.0, y: 3.4, w: 1.3, h: 0.5, fill: { color: C.teal }, line: { color: C.teal } });
  s.addShape(p.ShapeType.leftArrow, { x: 5.0, y: 4.0, w: 1.3, h: 0.5, fill: { color: C.gold }, line: { color: C.gold } });
  s.addText('requests', { x: 4.9, y: 4.55, w: 1.5, h: 0.4, fontFace: F, fontSize: 13, color: C.grey, align: 'center' });
  const sv = [['ingest', 'reads documents once'], ['butler', 'looks things up (ticket, docs, test cases)'], ['bot', 'runs scripts, drafts and posts verdicts'],
    ['regress', 'runs the whole-app regression'], ['memory', 'stores and recalls lessons and rules'], ['qr-bot', 'builds the Quality Report']];
  sv.forEach(([a, b], i) => {
    const y = 1.5 + i * 0.83;
    s.addShape(p.ShapeType.roundRect, { x: 6.5, y, w: 6.2, h: 0.72, fill: { color: C.white }, line: { color: 'D5DCE6' }, rectRadius: 0.08 });
    s.addText(a, { x: 6.65, y, w: 1.5, h: 0.72, fontFace: 'Consolas', fontSize: 16, bold: true, color: C.teal, valign: 'middle' });
    s.addText(b, { x: 8.15, y, w: 4.45, h: 0.72, fontFace: F, fontSize: 14, color: C.ink, valign: 'middle' });
  });
}

// 4. Capabilities
{
  const s = base('What the kit can do', 'Say it in plain words; the AI picks the skill');
  const rows = [['Need', 'Say to the AI', 'Skill'],
    ['Understand the project from HLD', '"Learn this project"', 'qa-project-context'],
    ['Create test cases in TFS', '"Generate test cases for Login"', 'qa-generate-test-cases'],
    ['Execute a ticket', '"Execute ticket 1234"', 'qa-execute-ticket'],
    ['Reproduce a bug', '"Replicate ticket 1234"', 'qa-replicate-ticket'],
    ['Write test scripts', '"Automate these cases"', 'qa-automation-scripts'],
    ['Regress the whole app', '"Run regression"', 'qa-regression'],
    ['Quarterly report', '"Create QR for 2026Q4"', 'qa-quality-report'],
    ['Remember and learn', 'automatic / "remember this"', 'qa-memory']];
  s.addTable(rows.map((r, i) => r.map((t) => ({ text: t, options: i === 0
    ? { bold: true, color: C.white, fill: { color: C.navy }, fontSize: 15 } : { fontSize: 14, color: C.ink, fill: { color: i % 2 ? C.white : 'EAF1F8' } } }))),
  { x: 0.6, y: 1.45, w: 12.1, colW: [4.2, 4.2, 3.7], rowH: 0.55, fontFace: F, valign: 'middle', border: { type: 'solid', color: 'D5DCE6', pt: 0.75 } });
}

// 5. Folder map
{
  const s = base('What is inside the folder', 'AI QA KIT');
  const items = [['AGENTS.md', 'Rules every AI follows automatically'], ['.github\\skills', '8 ready skills'], ['.github\\agents', 'The QA agent'],
    ['project.config.json', 'All project settings (no secrets)'], ['bots\\', 'setup, ingest, butler, bot, regress, memory'], ['knowledge\\', 'inbox (your documents) and digest (AI-ready)'],
    ['tests\\', 'Saved scripts, regression, registry'], ['memory\\', 'Lessons, rules, task history'], ['quality-report\\', 'Quality Report bot and template'],
    ['evidence\\ + ledger', 'Screenshots and result rows']];
  items.forEach(([a, b], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 1.45 + row * 1.08;
    s.addShape(p.ShapeType.roundRect, { x, y, w: 5.95, h: 0.92, fill: { color: C.white }, line: { color: 'D5DCE6' }, rectRadius: 0.08 });
    s.addText(a, { x: x + 0.15, y, w: 2.5, h: 0.92, fontFace: 'Consolas', fontSize: 14, bold: true, color: C.teal, valign: 'middle' });
    s.addText(b, { x: x + 2.65, y, w: 3.2, h: 0.92, fontFace: F, fontSize: 13.5, color: C.ink, valign: 'middle' });
  });
}

// 6. Setup 1-3
{
  const s = base('Setup, part 1: get it running', 'Do this once per computer');
  step(s, 0.6, 1.55, 12, 1, 'Copy the folder', 'Zip or share the whole kit folder to the new project\'s computer. Leave out node_modules.');
  step(s, 0.6, 2.85, 12, 2, 'Install the basics', 'Node.js (LTS), Google Chrome, and an AI assistant that reads project folders (GitHub Copilot CLI or VS Code Copilot agent mode).');
  step(s, 0.6, 4.15, 12, 3, 'Install the kit packages', 'Open PowerShell in the folder and run:');
  code(s, 'npm install\nnpx playwright install chromium', 1.35, 5.1, 7.5, 1.1);
}

// 7. Setup 4-6
{
  const s = base('Setup, part 2: describe the project', 'The wizard asks, you answer');
  step(s, 0.6, 1.55, 12, 4, 'Run the wizard', 'Project name and type, TFS URL, test plan id (planId= in the Test Plans URL), root suite id, ticket type, status field, app URL. Skip what you do not know.');
  code(s, 'node bots/setup.mjs', 1.35, 2.75, 5, 0.6);
  step(s, 0.6, 3.65, 12, 5, 'Set secrets (this window only)', 'Never saved in files, never typed into chat.');
  code(s, "$env:QA_ADO_PAT  = '<Azure DevOps token>'\n$env:QA_APP_USER = '<test user>'\n$env:QA_APP_PASS = '<test password>'", 1.35, 4.65, 7.5, 1.3);
  s.addText('PAT scopes: Work Items (read & write), Test Management (read & write)', { x: 1.35, y: 6.05, w: 11, h: 0.4, fontFace: F, fontSize: 13, italic: true, color: C.grey });
}

// 8. Feed documents
{
  const s = base('Setup, part 3: feed the documents', 'The AI learns the project once, cheaply');
  const boxes = [['Your HLD / specs\nflows / manuals', C.navy], ['knowledge\\inbox', C.teal], ['bots/ingest.mjs\n(servant converts)', C.gold], ['knowledge\\digest\nsmall, searchable', C.teal], ['PROJECT-BRIEF.md\n(AI writes once)', C.green]];
  boxes.forEach(([t, c], i) => {
    const x = 0.5 + i * 2.55;
    s.addShape(p.ShapeType.roundRect, { x, y: 1.7, w: 2.15, h: 1.3, fill: { color: c }, rectRadius: 0.1 });
    s.addText(t, { x, y: 1.7, w: 2.15, h: 1.3, fontFace: F, fontSize: 14, bold: true, color: c === C.gold ? C.navy : C.white, align: 'center', valign: 'middle' });
    if (i < 4) s.addShape(p.ShapeType.rightArrow, { x: x + 2.17, y: 2.2, w: 0.35, h: 0.3, fill: { color: C.grey }, line: { color: C.grey } });
  });
  code(s, 'node bots/ingest.mjs', 0.6, 3.4, 4.2, 0.6);
  bullets(s, ['Accepts xlsx, docx, pdf, md, txt, csv, html. Unlocks needed for password-protected files.',
    'Only new or changed files are re-processed.',
    'Then tell the AI: "Follow skill qa-project-context and learn this project."',
    'From then on every session starts with the one-page brief, not the full documents.'], { y: 4.2, h: 2.6, size: 18 });
}

// 9. Check
{
  const s = base('Check that everything is ready', 'One command');
  code(s, 'node bots/setup.mjs check', 0.6, 1.5, 5.5, 0.65);
  s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 2.45, w: 7.4, h: 3.7, fill: { color: '0B132B' }, rectRadius: 0.08 });
  s.addText([
    { text: '[ok]      project.config.json configured', options: { color: '9BE7C4', breakLine: true } },
    { text: '[ok]      TFS/Azure DevOps URL set', options: { color: '9BE7C4', breakLine: true } },
    { text: '[ok]      env QA_ADO_PAT (PAT) set', options: { color: '9BE7C4', breakLine: true } },
    { text: '[MISSING] app test URL set', options: { color: 'FF8A8A', breakLine: true } },
    { text: '[ok]      npm packages installed', options: { color: '9BE7C4', breakLine: true } },
    { text: '[ok]      documents in knowledge\\inbox (6)', options: { color: '9BE7C4', breakLine: true } },
    { text: '[ok]      PROJECT-BRIEF.md written', options: { color: '9BE7C4' } },
  ], { x: 0.8, y: 2.55, w: 7, h: 3.5, fontFace: 'Consolas', fontSize: 14, valign: 'middle', paraSpaceAfter: 6 });
  card(s, 8.4, 2.45, 4.3, 3.7, 'How to read it', 'Every line should say [ok].\n\n[MISSING] lines print the fix next to them.\n\nThe AI runs this at the start of every session, so a half-set-up project is caught immediately.', C.gold);
}

// 10. Execute flow
{
  const s = base('Executing a ticket: the cheap path', 'Only when you name the ticket');
  const flow = [['butler brief <id>', 'title, repro, saved script, old results'], ['memory search', 'quirks learned earlier'], ['bot execute <id>', 'runs the saved script, drafts verdict'],
    ['AI judges', 'real bug or stale selector?'], ['bot post <id>', 'preview, then --confirm']];
  flow.forEach(([a, b], i) => {
    const x = 0.5 + i * 2.55;
    s.addShape(p.ShapeType.roundRect, { x, y: 1.6, w: 2.3, h: 1.7, fill: { color: i === 3 ? C.navy : C.white }, line: { color: i === 3 ? C.navy : C.teal, width: 2 }, rectRadius: 0.1 });
    s.addText(a, { x, y: 1.7, w: 2.3, h: 0.7, fontFace: 'Consolas', fontSize: 13.5, bold: true, color: i === 3 ? C.gold : C.teal, align: 'center', valign: 'middle' });
    s.addText(b, { x: x + 0.1, y: 2.4, w: 2.1, h: 0.8, fontFace: F, fontSize: 12.5, color: i === 3 ? C.white : C.ink, align: 'center', valign: 'top' });
    if (i < 4) s.addShape(p.ShapeType.rightArrow, { x: x + 2.32, y: 2.3, w: 0.22, h: 0.3, fill: { color: C.grey }, line: { color: C.grey } });
  });
  card(s, 0.6, 3.7, 5.9, 2.9, 'Verdicts (configurable)', 'All pass: FIX OK, State Verified, Status Fixed Confirmed.\nAny fail: NOT OK, State Ready, Status Fix Inadequate.\nUnfinished: NOT VERIFIED, never turned into PASS.\nState and Status go in the same update as the comment.', C.green);
  card(s, 6.8, 3.7, 5.9, 2.9, 'No saved script yet?', 'The AI builds ONE reusable Playwright script, registers it in tests\\registry.json, then runs it through the bot. The next run of that ticket costs zero AI tokens.', C.gold);
}

// 11. Regression + QR
{
  const s = base('Regression and Quality Report', 'Bots run, AI reads the summary');
  card(s, 0.6, 1.5, 6.0, 4.9, 'Whole-app regression', 'node bots/regress.mjs list\nnode bots/regress.mjs run --module sales\nnode bots/regress.mjs last\n\n- Scripts live in tests\\regression\\<module>\\\n- Built from the project brief and existing test cases, riskiest modules first\n- Output: outbox\\regression-<date>.md with PASS / FAIL / NOT VERIFIED counts\n- The AI inspects only the non-PASS rows', C.teal);
  card(s, 6.8, 1.5, 5.9, 4.9, 'Quarterly Quality Report', "$env:QA_ADO_PAT = '<token>'\nnode quality-report\\qr-bot.mjs run --quarter 2026Q4\n\n- Collects ticket history from TFS\n- Classifies root causes by rules in config.json\n- Fills the Excel template\n- First time: set QA members, statuses and field names in quality-report\\config.json", C.gold);
}

// 12. Memory
{
  const s = base('Memory and learning', 'It remembers across sessions and across people');
  bullets(s, ['Every task ends with: node bots/memory.mjs add <type> "fact"',
    'Types: rule, lesson, selector, quirk, decision, task, verdict',
    'Every session starts with: rules, then the 10 most recent entries, then a search for the screen at hand',
    'Stored in plain files (memory\\), so any AI account that opens the folder inherits everything',
    'Corrections from the user become rules; mistakes become lessons, so they are not repeated',
    'Bots and scripts get updated when a run teaches something new: the kit gets cheaper each time'], { y: 1.5, h: 4.0, size: 19 });
  s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 5.55, w: 12.1, h: 1.2, fill: { color: C.navy }, rectRadius: 0.1 });
  s.addText('New person, new AI account? Open the folder. AGENTS.md, skills, memory and the project brief load automatically.', {
    x: 0.8, y: 5.55, w: 11.7, h: 1.2, fontFace: F, fontSize: 19, bold: true, color: C.white, valign: 'middle', align: 'center' });
}

// 13. Token rules
{
  const s = base('Token rules: how the saving happens', 'Management requirement');
  card(s, 0.6, 1.5, 5.9, 4.9, 'The AI never opens', '- Whole HLD or spec files\n- The full test-case snapshot\n- Raw TFS JSON\n- Screenshots (unless a case FAILs)\n- Long logs or full memory files\n\nIt caps output with Select-Object -First 40 and view ranges.', C.red);
  card(s, 6.8, 1.5, 5.9, 4.9, 'The AI uses instead', '- butler brief / doc / find / tc\n- bot execute / replicate / post\n- regress run / last\n- memory search / recent / rules\n\nSaved script exists: run, read summary, judge, post.\nNo script: build one once, reuse forever.', C.green);
}

// 14. Safety
{
  const s = base('Safety rules built in', 'Hard rules every AI follows');
  bullets(s, ['Execute a ticket only when the user names it. No scanning or bulk runs.',
    'Secrets only from environment variables. Never in files, logs, tickets or commits.',
    'Nothing is posted to TFS without a preview and the user\'s confirmation.',
    'Never weaken a test to get a PASS: fix the stale selector or report the bug.',
    'Evidence only in evidence\\<ticket>\\; throwaway files only in scratch\\.',
    'The live app wins over the documents; differences are logged in knowledge\\APP-DIFFERENCES.md.'], { y: 1.5, size: 20 });
}

// 15. Reset / reuse
{
  const s = base('Reusing the kit on the next project', 'Fresh copy is the easiest');
  step(s, 0.6, 1.6, 12, 1, 'Start from a clean copy of the kit', 'Or clear: knowledge\\inbox, knowledge\\digest, memory, evidence, outbox, cache, ledger, test scripts.');
  step(s, 0.6, 2.9, 12, 2, 'Set "configured": false and rerun the wizard', 'node bots/setup.mjs fills project.config.json for the new project.');
  step(s, 0.6, 4.2, 12, 3, 'Feed the new documents and let the AI learn once', 'node bots/ingest.mjs, then "Follow skill qa-project-context".');
  s.addText('Skills and bots stay exactly as they are. Only the project data changes.', { x: 0.6, y: 5.8, w: 12, h: 0.6, fontFace: F, fontSize: 20, bold: true, color: C.teal, align: 'center' });
}

// 16. Troubleshooting
{
  const s = base('Troubleshooting', 'Most problems are one of these');
  const rows = [['Symptom', 'Likely cause', 'Fix'],
    ['"not configured" (exit 2)', 'Wizard not run', 'node bots/setup.mjs'],
    ['"QA_ADO_PAT is not set"', 'New PowerShell window', 'Set the environment variable again'],
    ['Login did not reach ready selector', 'App down or login selectors differ', 'Check URL/account; edit app.login in project.config.json'],
    ['Ingest FAILED on a file', 'Password-protected or corrupt', 'Unlock, resave, rerun ingest'],
    ['TFS 401 / 403', 'PAT scope or plan permission', 'Add scopes; ask a plan admin for "Manage test suites"'],
    ['Bot says no saved script (exit 2)', 'First time for this ticket', 'AI builds and registers one']];
  s.addTable(rows.map((r, i) => r.map((t) => ({ text: t, options: i === 0
    ? { bold: true, color: C.white, fill: { color: C.navy }, fontSize: 15 } : { fontSize: 13.5, color: C.ink, fill: { color: i % 2 ? C.white : 'EAF1F8' } } }))),
  { x: 0.6, y: 1.5, w: 12.1, colW: [3.8, 3.6, 4.7], rowH: 0.65, fontFace: F, valign: 'middle', border: { type: 'solid', color: 'D5DCE6', pt: 0.75 } });
}

// 17. Close
{
  const s = p.addSlide(); n++;
  s.background = { color: C.navy };
  s.addShape(p.ShapeType.rect, { x: 0, y: 4.6, w: 13.33, h: 0.08, fill: { color: C.gold } });
  s.addText('Ready in 15 minutes', { x: 0.8, y: 1.3, w: 11.5, h: 1, fontFace: F, fontSize: 48, bold: true, color: C.white });
  s.addText('1 Install  >  2 Wizard  >  3 Secrets  >  4 Feed documents  >  5 "Learn this project"  >  6 Work', { x: 0.8, y: 2.6, w: 11.8, h: 0.8, fontFace: F, fontSize: 22, color: 'BFD7EA' });
  s.addText('Read START-HERE.md in the kit for the full written steps.', { x: 0.8, y: 4.9, w: 11, h: 0.5, fontFace: F, fontSize: 20, color: C.gold });
  s.addText('Questions?', { x: 0.8, y: 5.6, w: 11, h: 0.6, fontFace: F, fontSize: 24, bold: true, color: C.white });
}

await p.writeFile({ fileName: '../AI-QA-Kit-Guide.pptx' });
console.log('written');
