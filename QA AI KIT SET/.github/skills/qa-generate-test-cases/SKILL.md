---
name: qa-generate-test-cases
description: Create manual test cases in Azure DevOps/TFS from the HLD digest for a module or screen and file them under a module suite in the test plan. Use for "generate test cases for <module>".
---

# qa-generate-test-cases

Needs: `tfs.baseUrl`, `tfs.testPlanId`, `tfs.rootSuiteId` in `project.config.json`; env var from `tfs.patEnv` (PAT with Work Items + Test Management read/write). Never ask the user to paste the PAT in chat.

## Steps
1. `node bots/butler.mjs tcsync` (once, then to refresh) so existing cases can be searched. Then `node bots/butler.mjs tc <module words>` to find what already exists. Do not duplicate.
2. Get the spec: `node bots/butler.mjs doc <module heading> --max 6000` (add `find` for specific rules). Also check `knowledge\APP-DIFFERENCES.md`.
3. Derive cases from: each field (required, type, length, default, format, example), validation messages, logic blocks, buttons/flows (add, edit, delete, cancel, search, filter, export, print), status transitions, permissions, boundary and negative inputs, list/grid behavior. One behavior per case. Title pattern: `<MODULE-PREFIX>-<nnn> <verb phrase>`; keep the prefix consistent with existing cases (check via `tc`).
4. Each case: Title, Priority (1-4), Preconditions, numbered Steps each with Expected Result, Tags (module).
5. Show the user a compact table (ID, title, priority) and the plan/suite target. Create only after confirmation (see AGENTS.md rules).
6. Create in TFS (REST, API version from config):
   - Work item: `POST {base}/_apis/wit/workitems/$Test%20Case?api-version=5.0` with JSON-Patch: `/fields/System.Title`, `/fields/Microsoft.VSTS.TCM.Steps` (XML: `<steps id="0" last="N"><step id="1" type="ValidateStep"><parameterizedString isformatted="true">&lt;DIV&gt;action&lt;/DIV&gt;</parameterizedString><parameterizedString isformatted="true">&lt;DIV&gt;expected&lt;/DIV&gt;</parameterizedString><description/></step></steps>`), `/fields/Microsoft.VSTS.Common.Priority`.
   - Child suite named after the module under `tfs.rootSuiteId`: `POST {base}/_apis/test/Plans/{plan}/suites/{root}?api-version=5.0` body `{"suiteType":"StaticTestSuite","name":"<module>"}` (reuse if it exists).
   - Add cases to the suite: `POST {base}/_apis/test/Plans/{plan}/suites/{suite}/testcases/{id1,id2,...}?api-version=5.0`.
   - Use `Content-Type: application/json-patch+json` for work items. HTTP 401 = PAT scope missing; 403 = the user lacks "Manage test suites" on the plan.
7. Put the creation in a small reusable script `scratch\` first; if it works, save as `bots\` helper only if it will be reused.
8. Summarize: count, IDs, suite URL. `node bots/memory.mjs add task "Generated N cases for <module> (suite <id>)"`. Then `butler tcsync` to refresh the local snapshot.
