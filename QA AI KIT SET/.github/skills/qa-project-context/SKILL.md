---
name: qa-project-context
description: Learn a new project from its HLD/spec documents with minimal tokens. Use when the user feeds documents, says "learn this project", or PROJECT-BRIEF.md is EMPTY or outdated.
---

# qa-project-context

Goal: turn raw documents into (1) searchable digests and (2) one short project brief, spending AI tokens only once.

## Steps
1. Ask the user to copy HLD/specs/user manuals/process flows (xlsx, docx, pdf, md, txt, csv, html) into `knowledge\inbox\`. Subfolders are fine (e.g. `Sales\`, `Common\`).
2. Run `node bots/ingest.mjs`. Password-protected files fail: ask the user to remove the password and resave.
3. Read `knowledge\digest\INDEX.md` (headings only). If very long, use `Select-Object -First 80` and then `node bots/butler.mjs find <word>`.
4. Sample, do not read everything: `node bots/butler.mjs doc overview`, `doc common`, `doc glossary`, plus the 3-5 biggest/most central sections (`--max 2500`).
5. Write `knowledge\digest\PROJECT-BRIEF.md` (replace the EMPTY stub), max ~1 page:
   - What the system is, who uses it, tech stack (if stated)
   - Modules/screens list with one line each (from INDEX headings)
   - Main business flows and statuses (document sequence, approvals)
   - Common rules (field types, required marker, formats, naming) and glossary
   - Test environment, roles/accounts needed (names only, no passwords)
   - Risks and unknowns to confirm with the user
6. Update `project.config.json` `project.type/description` if blank.
7. `node bots/memory.mjs add decision "Project brief written from <files>"`.

## Later
- New or changed documents: drop in inbox, `node bots/ingest.mjs` (only changed files are redone), then refresh only the brief lines that changed.
- Whenever the live app differs from the docs, append to `knowledge\APP-DIFFERENCES.md` (screen, doc says, app does, date). The app wins; the docs get corrected by the owner.
- Lookups during work: `butler doc <screen name>` (one section) or `butler find <field/term>`. Never open digest files whole.
