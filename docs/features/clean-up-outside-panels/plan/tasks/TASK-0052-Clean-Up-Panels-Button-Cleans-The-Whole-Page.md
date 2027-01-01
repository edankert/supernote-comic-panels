---
type: "[[task]]"
id: TASK-0052
title: "The \"Clean up panels\" button cleans the whole page with one press"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-21
updated: 2027-01-01
source: ["Chat, 2026-12-21", "A plan file outside the repo, Part 1"]
parent:
origin: "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"
effort: "L"
due: ""
depends: ["[[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]", "[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]", "[[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]"]
blocks: []
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[RISK-0008-The-Clean-Up-Press-Changes-The-Note-With-No-Preview]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]"]
---

# The "Clean up panels" button cleans the whole page with one press

After this task, Comic Panels has a second button in the side toolbar, "Clean up panels". One press reads the open page, plans the clean-up with [[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]] and the settings of [[TASK-0051-Clean-Up-Settings-On-The-Main-Page]], and changes the page, with no screen.

## The button
- `index.js` registers it with `PluginManager.registerButton(1, ['NOTE'], {...})`, `showType: 0` (no screen), a new id in `src/buttons.ts` (102; ids are remembered by the device, so the two existing ids stay).
- The press handler reads the page, finds the panels (the template's and this plugin's lines on the Panel layers, as the main page does), plans, and applies.

## Applying, with the same care as Clear
1. Read the page and plan.
2. Read the page again just before changing it, and change only when every planned stroke is still where the plan saw it (same number, same points). Otherwise change nothing and say so in the box: "The page changed while cleaning up. Nothing was changed."
3. A new piece is inserted and found on the page before the old stroke is shortened or deleted; when the new pieces are not found, the old strokes stay and the box says so.
4. Cut with `modifyPageElements`, delete with `deletePageElements`, in the way [[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]] chooses. Never `reloadFile` in the silent case.
5. When the run must insert pieces, reload, or holds more strokes than TASK-0049's limit: a plain full-screen cover with progress first (`showPluginView`), closed when the page is ready.
6. The message, only when there is something to say: a small box over the note, top right, as measured in supernote-plugins-common `docs/reference/REF-0014-Plugin-Buttons-And-How-A-Plugin-Opens.md` ("A box or popup over the live note"); a tap on it or outside it closes it.
7. Nothing to clean: nothing happens and nothing shows. Assumption: a short box "Nothing to clean up." would be noise during sketching.

## Definition of Done
- [ ] Screen and unit tests against the stand-in Supernote: the button registers with `showType` 0; a press with strokes across borders sends the planned cuts and deletes and no `reloadFile`; a page that changed between plan and change gets no change and the box's sentence; pieces not found after insert leave the old strokes; the cover shows above the limit; the box shows only with something to say.
- [ ] Every device call lives in `src/supernote.ts`; each press logs one `CPTIME cleanup:` line with counts and times.
- [ ] `CLAUDE.md` ("Project-specific notes"): the sentence "The plugin changes the note only when Draw is tapped on the main page." is replaced by the wording in [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]], "Rule that changes", limited to what is built; the plugin's buttons are named; the Clear rules stay. README describes the button. The sentences that say only the main page changes the note are brought up to date in [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] ("Goal") and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] ("What stays as it is").
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged.
- [ ] Install with `npm run install:device`, tell the owner the version, and walk [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]] with him on a copy of a page. The first items are the lasso, the eraser and reopening the note on cut strokes (plan file, "What is not known yet").

## Notes
- How the new button looks in the toolbar's list beside "Comic panels", and whether a user can hide one, is not known; note it in the Outcome.
- Learn from supernote-event-probe `src/window.ts` and `src/window-run.ts` (no-screen press, box over the note); never import.
