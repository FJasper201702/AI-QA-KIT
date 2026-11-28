---
name: qa-regression
description: Regress the whole app or one module using saved scripts and summarize the result cheaply. Use for "regress the app", "run regression", "smoke test after release".
---

# qa-regression

Regression = many saved scripts run by a bot. The AI builds and maintains scripts; the bot runs them; the AI reads only the summary.

## Run
1. `node bots/regress.mjs list` (what exists). Optional `--module <text>`, `--all-registry` (also replays every saved ticket script).
2. `node bots/regress.mjs run [--module x]`. Long runs: start it in the background and wait; do not poll.
3. Read the summary (`outbox\regression-<date>.md`, also printed). Investigate only non-PASS rows: look at that screenshot, decide stale selector vs real bug.
4. Retest each failure once. Real bugs: report them to the user (and, when asked, create/update a ticket); do not post to TFS unasked.
5. `node bots/memory.mjs add task "Regression <date>: P pass / F fail / N not verified; main issues ..."`.

## Build the suite (first time, then grow it)
1. List the modules/screens from `knowledge\digest\INDEX.md` and the existing manual cases (`butler tc <module>`).
2. For each module write ONE script in `tests\regression\<module>\` covering the critical path first: open screen, load data, search/filter, add/edit/save, validation messages, status transition, export/print if present, key computed values. Use skill `qa-automation-scripts`.
3. Order by business risk (money/inventory/auth first). Mark a module done in `memory.mjs` when its script is stable.
4. Keep scripts independent and re-runnable (create their own data with unique names, or only read).
5. After a release, run the modules touched by the release notes first, the full suite after.
