---
type: "[[task]]"
id: TASK-0069
title: "Draw keeps the whole strokes hidden behind partly erased ones"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-22
updated: 2027-01-01
source: ["Chat, 2026-12-22: FEAT-0010 is to be reviewed and planned", "Cockpit card e33864f68f26, 2026-12-22: Draw changes before the walk of 0.0.16"]
parent:
origin: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "M"
due: ""
depends: ["[[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]]"]
blocks: ["[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]","[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]"]
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]","[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]","[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw keeps the whole strokes hidden behind partly erased ones

After this task, Draw no longer removes the whole strokes hidden behind partly erased ones when it cannot use the sticker. Decided 2026-12-22: this is done now, before the walk of the working page.

## What Draw does today (version 0.0.16)
Draw goes through the note file when the sticker cannot be used (`drawPlan` in `src/supernote.ts`). That is so when a clear is planned, when old lines lie on another layer than the new ones or on several layers, when the lasso cannot hold the old lines without a neighbour, and when the Supernote refuses a step of the sticker way. It then puts the new lines in with `PluginFileAPI.insertElements` (`src/supernote.ts:984`) and reloads. That removes every hidden stroke of the page. Whether its `deleteElements` calls do so too is what [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]] measures.

## The change
- The steps of the file way use the calls TASK-0068 found safe: the insert, and the deletes if they need it.
- The order stays: insert, reload, read back, then delete old lines by the numbers of that read. A save goes between the insert and the reload when TASK-0068 shows the lines are lost without it.

## What must not change
`CLAUDE.md`, "Project-specific notes", stays word for word on these points, and the existing tests of them stay as they are:
- Draw deletes an old line only when it carries this plugin's tag and lies where the plan saw it.
- The lasso takes old lines only when it holds exactly those lines.
- Old lines go only after the new lines are found on the page. When they are not found, the old lines stay and the page says so.
- When an old line has moved, or a planned clear counts another number than the page showed, Draw changes nothing.
- A refused insert or delete gives the same sentence as today.

If a safe call cannot meet one of these, stop and report it; do not reword the rule.

## Definition of Done
- [ ] Tests in `__tests__/drawPlan.test.ts` against the stand-in Supernote: on each road to the file way (a clear, old lines on another layer, on several layers, a neighbour in the lasso, a refused sticker), no call that TASK-0068 found harmful is made, and the lines land on the chosen layer.
- [ ] Tests that new lines not found leave the old lines, that a refused call changes nothing more, and that a delete uses the numbers of the read after the insert.
- [ ] The tests of the sticker way pass unchanged.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged.
- [ ] The comment above `drawPlan` describes the new steps. A change note says what Draw keeps now.
- [ ] `npm run install:device` has put the build in `MyStyle`, the owner is told the version, and [[TST-0010-One-Working-Page-On-Device]] names that version instead of 0.0.16.
- [ ] The owner has done part A of [[TST-0011-Partly-Erased-Strokes-On-Device]] on a copy of a note.

## Notes
- Files: `src/supernote.ts`, `__tests__/drawPlan.test.ts`, perhaps `src/plan.ts` (the log line of the way taken).
- The template steps (`src/template-run.ts`) also use `insertElements`, but on a page they made themselves and in their own copy of the note. They stay as they are.
- Strokes already hidden behind pieces on a page where an older build drew this way are gone for good. Nothing brings them back.
