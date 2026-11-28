# START HERE: AI QA Kit (works for any project)

A blank, ready-to-use QA team in a folder: **skills** (know-how), **bots** (cheap legwork), **memory** (never forgets), **agent** (the head butler). It knows nothing about your project until you feed it documents.

## What it can do
| Need | Ask the AI | Servant that does the work |
|---|---|---|
| Understand the project from HLD/specs | "Learn this project" | `bots/ingest.mjs`, `butler.mjs doc/find` |
| Create test cases in TFS | "Generate test cases for <module>" | `butler.mjs tcsync/tc` |
| Execute a ticket | "Execute ticket 123" | `bots/bot.mjs execute/post` |
| Reproduce a bug | "Replicate ticket 123" | `bots/bot.mjs replicate` |
| Regress the whole app | "Run regression" | `bots/regress.mjs` |
| Quality Report | "Create QR for 2026Q4" | `quality-report/qr-bot.mjs` |
| Remember and learn | automatic | `bots/memory.mjs` |
| Clear garbage files (not modified for 3+ days) | "Clean up" | `bots/sweeper.mjs` (dry run; add `--apply` to delete) |

## Setup, step by step (about 15 minutes)

### 1. Get the folder
Copy this whole folder to the new project's machine (zip, share or git). Rename it if you like. Do NOT copy `node_modules` (reinstalled in step 3).

### 2. Install the basics (once per computer)
- Node.js LTS (nodejs.org)
- Google Chrome (or change `app.browserChannel` in `project.config.json`)
- An AI assistant that reads project folders: GitHub Copilot CLI or VS Code Copilot Chat (agent mode). It automatically loads `AGENTS.md`, `.github/skills/` and `.github/agents/`; nothing to install per skill.

### 3. Install the kit's packages
Open PowerShell in this folder:
```powershell
npm install
npx playwright install chromium
```

### 4. Describe the project (the wizard asks, you answer)
```powershell
node bots/setup.mjs
```
It asks: project name/type, TFS URL, test plan id, root suite id, ticket type, status field, app test URL. Unknown answers can be skipped and set later in `project.config.json`.
- Test Plan id: open Test Plans in TFS, the browser URL contains `planId=` and `suiteId=`.

### 5. Set secrets (this PowerShell window only; never saved in files)
```powershell
$env:QA_ADO_PAT  = '<Azure DevOps personal access token>'   # scopes: Work Items R/W, Test Management R/W
$env:QA_APP_USER = '<test account user>'
$env:QA_APP_PASS = '<test account password>'
```

### 6. Feed the documents
Copy the HLD, specs, process flows, manuals (xlsx, docx, pdf, md, txt, csv, html) into `knowledge\inbox\`, then:
```powershell
node bots/ingest.mjs
```
It converts them to small searchable digests in `knowledge\digest\` (the originals stay untouched). Password-protected files must be unlocked first.

### 7. Let the AI learn the project (spends tokens once)
Open the folder in your AI assistant and say:
> Follow skill qa-project-context and learn this project.

It writes `knowledge\digest\PROJECT-BRIEF.md`. From now on every session starts by reading that short brief.

### 8. Check everything
```powershell
node bots/setup.mjs check
```
Every line should say `[ok]`. Fix any `[MISSING]` using the hint printed next to it.

### 9. Start working
Say things like: "Generate test cases for the Login module", "Execute ticket 1234", "Run regression for Sales", "Create the Quality Report for 2026Q4".

## Another person / another AI account opens this folder
Nothing to install per skill. The assistant reads `AGENTS.md`, sees the skills, recalls `memory\` (rules, past tasks, selectors) and the project brief, and continues. They only repeat steps 2, 3 and 5 on their own computer.

## Why this saves tokens
The AI never reads big documents, raw ticket data or screenshots. Bots read, search, run and post; the AI only receives short summaries and makes decisions. Everything reusable (digests, scripts, caches, ledger, memory) is stored on disk once. See `AGENTS.md` for the exact rules.

## Folder map
| Path | Purpose |
|---|---|
| `AGENTS.md`, `.github\copilot-instructions.md` | Rules every AI follows automatically |
| `.github\skills\` | 8 skills: project-context, generate-test-cases, execute-ticket, replicate-ticket, automation-scripts, regression, quality-report, memory |
| `.github\agents\qa.agent.md` | The QA agent (head butler) |
| `project.config.json` | The only project-specific settings (no secrets) |
| `bots\` | setup, ingest, butler, bot, regress, memory + `lib\` |
| `knowledge\inbox\`, `knowledge\digest\` | Documents you feed, and their digests + project brief |
| `tests\` | Saved scripts (`regression\`, `replicate\`, per module) + `registry.json` |
| `evidence\`, `results-ledger.csv`, `outbox\` | Screenshots, result rows, drafts and regression summaries |
| `memory\` | Lessons, rules, task history |
| `quality-report\` | Quality Report bot + template |
| `docs\` | Beginner guides per script |

## Reset for yet another project
Delete the contents of: `knowledge\inbox`, `knowledge\digest`, `knowledge\testcases.jsonl`, `memory\`, `tests\` (except `lib` placeholders and `registry.json` -> `{}`), `evidence`, `outbox`, `cache`, `results-ledger.csv`, `quality-report\data`, and set `"configured": false` in `project.config.json`. Or just start from a fresh copy of the kit.
