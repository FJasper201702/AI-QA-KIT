---
name: qa-automation-scripts
description: Write reusable Playwright (Node ESM) test scripts and a beginner guide for each. Use when asked to automate test cases, create browser tests, or when a ticket has no saved script.
---

# qa-automation-scripts

One script = one screen/component/ticket. Build once, rerun for free (zero AI tokens).

## Rules
- Location: `tests\<module>\<name>.mjs`. Regression scripts go to `tests\regression\<module>\`. Replications to `tests\replicate\<id>-<slug>.mjs`.
- Use `bots/lib/app.mjs`: `launch()`, `login(page)`, `runCase(ctx, tcId, title, fn)`, `record`. They read URL/login selectors from `project.config.json` (`app.*`) and credentials from env vars. If login fails, fix `app.login` selectors/`afterLoginButtons` in the config once, for every script.
- Script skeleton:
```js
import { launch, login, runCase } from '../../bots/lib/app.mjs';
const ticket = process.argv[2] || 'ADHOC';
const { browser, page } = await launch();
try {
  await login(page);
  const ctx = { page, ticket };
  await runCase(ctx, 'TC-001', 'List opens with expected columns', async () => {
    await page.goto(/* screen URL */);
    // assert; throw or return { verdict: 'FAIL', note: 'actual vs expected' }
    return { note: 'what was seen' };
  });
} finally { await browser.close(); }
```
- Verdicts: `PASS` (default), `FAIL` (returned explicitly when the app is wrong), `NOT VERIFIED` (automatic when the script itself throws). Never weaken an assertion to pass.
- Selectors: prefer role/text/test-ids; avoid index-based and generated ids. Wait on conditions, not fixed sleeps. Credentials never in code.
- Discover selectors cheaply: write a throwaway probe in `scratch\` that prints a compact list (ids, roles, labels) instead of viewing screenshots; delete it after.
- Register: `tests\registry.json` `"<ticket id>": "tests/<module>/<name>.mjs"` (ticket scripts only).
- Guide: copy `assets\script-guide.template.md` to `docs\automation\<module>\<name>.md` and fill it for a reader with no prior experience (purpose, prerequisites, how to run, what it checks, how to read results, common errors).
- Smoke-run the script once (`node tests\...`), check `results-ledger.csv` got rows, then log selectors/quirks with `node bots/memory.mjs add selector "..."`.
- Reusable across projects? Put helper code in `bots\lib\`, not in the script.
