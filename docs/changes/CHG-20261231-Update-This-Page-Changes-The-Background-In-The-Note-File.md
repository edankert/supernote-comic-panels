---
type: "[[change]]"
id: CHG-20261231-Update-This-Page-Changes-The-Background-In-The-Note-File
title: "\"Update this page\" changes the background in the note file"
status: merged
owner: agent:claude
created: 2026-12-31
updated: 2026-12-31
source: ["TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File", "TASK-0195-Page-Set-Up-Puts-The-Backup-Back-As-A-New-Note"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]", "[[RISK-0018-Writing-The-Note-File-Can-Damage-A-Note]]"]
---

# "Update this page" changes the background in the note file

## Summary
"Template" with "Update this page" now keeps the page and gives it a new background by adding to the end of the note file. No page is added, copied or removed, and nobody has to tap a button in the lasso menu.

## Impact
- **What stays:** everything on the page, its key words and the links to it. Only the plugin's lines and the user's panel border lines leave the page, since they are now in the background.
- **Backup:** before each write the note file is copied to the plugin's own folder. One backup is kept, overwritten each time. While there is one, Page set-up has a row "Backup", and a tap puts it beside its note as a new note (TASK-0195).
- **Refused:** only for a note file of a version the plugin does not know (and, as before, while the Background Layer is hidden). Refusals for quote texts, twin pages and unknown items are gone.
- **Undo:** it cannot bring the old background back, and the band says so before Draw.
- **Held the other way from the note:** version 1.0.2 refused there, because the Supernote then gives the open page's thickness and boxes 4/3 larger. The run now compares only what the plugin wrote. Widths that the plugin reads from such a page are also the right ones now: the walls, "Width" under "This page", and where the Clear page says a partly erased stroke lies.
- **Empty panel layer:** a panel layer left empty by the delete stays.
- **Code gone:** copying a page to another one, with its sticker files and page comparison. The last commit that holds it has the tag `page-copying-last`.

## Verification
- `npm test`, the gradle unit tests and `npm run build:plugin`. The counts are in the commit's task note and report.
- Tests under "TASK-0194" in `__tests__/templateRun.test.ts` and `__tests__/templateDevice.test.ts`, against a stand-in Supernote; `__tests__/note-background.test.ts`; `__tests__/backup.test.ts`; `NoteAppendTest.kt`.
- Version 1.0.2 was tried on a Manta: held upright it worked, held sideways it refused. The repair of that refusal has not been tried on a Supernote.
