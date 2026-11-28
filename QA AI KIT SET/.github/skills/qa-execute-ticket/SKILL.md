---
name: qa-execute-ticket
description: Execute the test cases for a TFS ticket (Issue/Bug) on the test environment, capture evidence, and post the verdict. Use only when the user names a ticket ("execute ticket 123", "verify the fix").
---

# qa-execute-ticket

Only run the ticket the user named. Never scan for or bulk-run tickets.

## Cheap path (always first)
1. `node bots/butler.mjs brief <id>`: title, state, trimmed repro, saved script, previous results. Read earlier discussion comments only if the repro is unclear (the brief is cached in `cache\`).
2. `node bots/memory.mjs search <screen or module words>`: quirks and selectors learned before.
3. Saved script (`tests\registry.json` or `tests\replicate\<id>*`)? Run `node bots/bot.mjs execute <id>`. Read only the summary lines. Look at a screenshot only for FAIL / NOT VERIFIED rows.
4. Judge: stale selector (fix script, rerun) vs real failure. Retest each failure once to rule out flakiness.
5. Preview: `node bots/bot.mjs post <id>`; after the user confirms: `node bots/bot.mjs post <id> --confirm`.

## No saved script
1. `node bots/butler.mjs doc <screen>` for the expected behavior, `butler tc <screen>` for existing cases to reuse (`--steps` for the few that matter).
2. Build one reusable Playwright script per skill `qa-automation-scripts`, register it as `"<id>": "tests/<module>/<name>.mjs"` in `tests\registry.json`, then run via the bot.
3. Anything the script cannot do (pure judgement, visual checks) is done manually in the browser, with a screenshot.

## Verdict rules (configurable in `project.config.json` workflow)
- All pass: FIX OK (default State Verified, Status Fixed Confirmed).
- Any fail: NOT OK (default State Ready, Status Fix Inadequate). Attach only failing-case screenshots and describe the mistake.
- Unfinished or blocked cases: mark NOT VERIFIED and say why; never turn it into PASS.
- No bug: attach 1-4 proof screenshots. Time box per ticket: `rules.minutesPerTicketMin..Max`; at the hard stop post what you have.
- State and Status are set in the same PATCH as the discussion comment (the bot does this).

## After
`node bots/memory.mjs add verdict "<id> <screen>: <FIX OK|NOT OK> - key finding"`; add selectors/quirks as `selector` / `quirk` entries.
