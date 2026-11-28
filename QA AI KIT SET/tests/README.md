# Saved test scripts

| Path | Purpose |
|---|---|
| `registry.json` | `"<ticket id>": "tests/<module>/<script>.mjs"`; used by `bots/bot.mjs execute|replicate` |
| `regression\<module>\*.mjs` | Whole-app regression scripts; run by `bots/regress.mjs` |
| `replicate\<id>-<slug>.mjs` | Bug replication scripts (replayed to verify the fix) |
| `<module>\*.mjs` | Scripts per screen/component |

Helpers: `bots/lib/app.mjs` (`launch`, `login`, `runCase`). Run one: `node tests\<module>\<name>.mjs <ticket id>`. Build rules: skill `qa-automation-scripts`. Guides go to `docs\automation\<module>\`.
