---
name: qa-replicate-ticket
description: Reproduce a reported bug on the test environment and write clear Steps to Reproduce with screenshots. Use when the user says "replicate ticket N" for a ticket that has no usable steps.
---

# qa-replicate-ticket

Starts immediately when asked; no confirmation needed to reproduce (posting still follows the confirm rule).

1. `node bots/butler.mjs brief <id>` and `node bots/memory.mjs search <screen words>`.
2. `node bots/butler.mjs doc <screen>` for expected behavior (the HLD/app-differences decide what is a bug).
3. Reproduce with a script saved under `tests\replicate\<id>-<slug>.mjs` (use `bots/lib/app.mjs`: `launch`, `login`, `runCase`). Register it in `tests\registry.json` so the later fix verification replays the original steps with `bot.mjs execute <id>`.
4. Run `node bots/bot.mjs replicate <id>`. FAIL rows = bug reproduced.
5. Write Steps to Reproduce: environment/account/role, preconditions, numbered steps with exact data, Expected vs Actual, screenshot per key step. Annotate failing screenshots when useful.
6. Result: reproduced = State Ready / Status Confirmed Bug; not reproduced = For Checking with exactly what was tried (data, steps, time). Both are configurable in `project.config.json` workflow.
7. Preview with `bot.mjs post <id>`, post with `--confirm`. Record the lesson with `memory.mjs add`.
