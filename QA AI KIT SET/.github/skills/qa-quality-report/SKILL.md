---
name: qa-quality-report
description: Generate the quarterly Quality Report (Excel) from TFS ticket history using the Quality Report bot. Use for "create the Quality Report", "QR for Q4", "recurring bug report".
---

# qa-quality-report

The bot does everything (collect from TFS, classify, fill the Excel template). The AI only checks the config and reads the result.

## First time per project
1. `quality-report\config.json` is filled by `node bots/setup.mjs`. Review and complete: `qaMembers` (QA people's display names), `qaAliases` (alternate name spellings), `clientUsers`, `qaStatuses` (the Status values your process uses), `recurringStatus` (status meaning "fix failed"), `verifiedStatus`, `utcOffsetHours`, `categoryMap`/`moduleMap` (normalizing typos), `categoryActions`.
2. `qr-collect.mjs` reads these TFS fields by reference name: `Custom.Status`, `Custom.Type`, `Custom.Category`, `Custom.IssueSeverity`, `Custom.IssuePriority`, `Custom.Module`, `Custom.Source`, `Custom.TestingLevel`. If your process template uses other names, edit the `KEEP` list and field lookups in `qr-collect.mjs` once.
3. The Excel template is `quality-report\template\BAU_Quality Report Template.xlsx`. Replace it with your company's template if different, and adjust `qr-build.ps1` cell mappings.

## Each quarter
```powershell
$env:QA_ADO_PAT = '<token>'   # same command, never saved
node quality-report\qr-bot.mjs run --quarter 2026Q4 [--refresh] [--modified-by "Name"] [--no-publish]
node quality-report\qr-bot.mjs status
```
Output: `quality-report\output\QualityReport_<project>_Q?-YYYY.xlsx`. Root causes come from regex rules in `config.json` (`rootCauseRules`); tune them when rows land in the default bucket wrongly. Report to the user: file path, headline numbers, any ticket needing manual classification.

Then `node bots/memory.mjs add task "QR <quarter> generated"`.
