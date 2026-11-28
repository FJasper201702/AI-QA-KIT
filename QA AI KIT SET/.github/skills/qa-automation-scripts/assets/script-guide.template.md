# <Script name>: beginner guide

## What this script does
One or two plain sentences: which screen/feature, what it proves.

## Before you start (once)
1. Install Node.js (LTS).
2. In the kit folder run: `npm install` then `npx playwright install chromium`.
3. Set the test account for this PowerShell window only (never save it in a file):
   `$env:QA_APP_USER = '<user>'` and `$env:QA_APP_PASS = '<password>'`
4. Check everything with `node bots/setup.mjs check`.

## Run it
`node tests\<module>\<name>.mjs <ticket id>`
(or through the bot: `node bots/bot.mjs execute <ticket id>`).

## What you will see
| Case ID | What it checks | PASS means | FAIL means |
|---|---|---|---|
| TC-001 | ... | ... | ... |

Results are appended to `results-ledger.csv`; screenshots are in `evidence\<ticket id>\`.

## If something goes wrong
| Message | Meaning | What to do |
|---|---|---|
| Login did not reach the ready selector | App down, wrong account, or login selectors outdated | Check the URL/account, then `app.login` in `project.config.json` |
| NOT VERIFIED + short note | The script could not finish the step | Open the screenshot, check if the screen changed, then ask the AI to update the selector |

## Who to ask
The QA owner of this project.
