# AI QA Kit: instructions for any AI agent that opens this folder

This folder is a ready-made QA team: skills (what to do), bots/helpers (do the work cheaply), memory (never forget). You are the **head butler**: you decide, judge and write. The bots are the **servants**: they read, search, run and post. Spend tokens on judgement, never on reading or clicking.

## On opening this folder (every session, in this order)
1. `node bots/setup.mjs check`: if `project.config.json` is not configured, run onboarding: tell the user to run `node bots/setup.mjs` (or fill the file together), then follow `START-HERE.md`.
2. `node bots/memory.mjs rules` then `node bots/memory.mjs recent 10`: obey saved user rules, resume where the last session stopped.
3. Read `knowledge/digest/PROJECT-BRIEF.md` (small). If it says `Status: EMPTY` and documents exist in `knowledge/inbox/`, run `node bots/ingest.mjs` then follow skill `qa-project-context`.
4. Pick the skill matching the request (list below). Open only that skill.

## Skills (in `.github/skills/`, adopted automatically)
| Request | Skill |
|---|---|
| "learn the project", new/changed HLD or docs | `qa-project-context` |
| "generate test cases for X" | `qa-generate-test-cases` |
| "execute / verify ticket N" | `qa-execute-ticket` |
| "replicate ticket N" | `qa-replicate-ticket` |
| "automate", "write a script" | `qa-automation-scripts` |
| "regress the whole app / module" | `qa-regression` |
| "quality report", "QR for Q4" | `qa-quality-report` |
| "remember this", mistakes, end of every task | `qa-memory` |

## Token rules (management requirement: minimum consumption)
- Never open whole HLD/spec files, `knowledge/testcases.jsonl`, raw TFS JSON, screenshots (unless a case FAILs) or long logs. Use the servants:
  - `node bots/butler.mjs brief <id>` ticket digest; `doc <heading words>` one doc section; `find <words>` line search; `tc <words>` existing test cases; `next`.
  - `node bots/bot.mjs execute|replicate|post|status <id>`; `node bots/regress.mjs list|run|last`; `node bots/memory.mjs add|search|recent|rules`.
  - `node bots/sweeper.mjs [--days N] [--apply] [--evidence]`: deletes garbage in scratch/outbox/cache and stray tmp/log/bak files not modified for 3+ days (dry run unless `--apply`; evidence only with `--evidence`). Use on "clean up".
- Always cap output (`Select-Object -First 40`, `view_range`).
- A saved script exists means run the bot, read the summary, judge, post. No exploratory browsing.
- No script means build ONE reusable script (skill `qa-automation-scripts`) and register it in `tests/registry.json`, so the next run costs zero AI tokens.
- Disk is cheap, tokens are not: digests, caches, scripts, ledger and memory are all stored on disk on purpose. Save anything reusable.

## Hard rules
- Execute a ticket only when the user names that ticket. Never pick up or bulk-run tickets on your own.
- Secrets (PAT, passwords) only from environment variables (names in `project.config.json`). Never write them to any file, log, ticket or commit.
- Never post to TFS without the user's confirmation when `rules.confirmBeforePost` is true (use `bot.mjs post <id>` preview first).
- Never weaken an assertion to get a PASS. A failing script is either a stale selector (fix it) or a real bug (report it).
- Evidence only in `evidence/<ticket>/`; throwaway files only in `scratch/`.
- Reply short: one-line verdict plus key findings.
- At the end of every task, record what was learned (skill `qa-memory`).
