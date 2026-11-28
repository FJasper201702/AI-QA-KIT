---
name: qa-memory
description: Persistent memory and learning for every task. Use at the start of any task (recall) and the end (record), and whenever the user says "remember this", "save what you learned" or corrects a mistake.
---

# qa-memory

Memory lives on disk in `memory\MEMORY.jsonl` (+ readable `MEMORY.md`), so any AI account that opens this folder inherits it. Read it with the bot, never whole.

## Recall (start of task)
- `node bots/memory.mjs rules` (always obey), `recent 10`, `search <screen/module/ticket words>`.

## Record (end of task, or immediately on a correction)
`node bots/memory.mjs add <type> "<one fact, self-contained>"`
| type | use for |
|---|---|
| rule | user instructions/preferences ("never X", "always Y"). Highest priority |
| lesson | mistake and the fix, so it is not repeated |
| selector | stable locator or UI recipe for a screen/component |
| quirk | how the app really behaves (differs from HLD, slow screens, timings, data needs) |
| decision | project/process decisions and why |
| task | what was done (ticket, regression, QR) and outcome |
| verdict | ticket verdict one-liner |

Write facts, not stories: include screen name, what, and the working approach. One entry per fact. Skip trivia that is already in the HLD digest.

## Improve the bots
When a run teaches something a script or bot should do automatically (new login dialog, selector, verdict rule), update `bots/`, `tests/` or `project.config.json` in the same task, then add a `lesson`. The kit gets cheaper and smarter each task.
