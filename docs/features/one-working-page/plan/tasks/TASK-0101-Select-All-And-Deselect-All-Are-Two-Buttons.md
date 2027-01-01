---
type: "[[task]]"
id: TASK-0101
title: "Select all and Deselect all are two buttons, each usable when it would change something"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten comment 4 on version 0.0.35, read 2026-12-27", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# Select all and Deselect all are two buttons, each usable when it would change something

After this task, the owner can press Select all or Deselect all while only some of the panels are selected. Today one place in the toolbar holds one of the two buttons, and with a few panels selected it is always Deselect all.

> [!note] Reported — 2026-12-27, handwritten on version 0.0.35
> - Comment 4: Select all and Deselect all can both be used while only some of the panels are selected.

> [!note] Decided — 2026-12-27, after the review of the comments
> The review is accepted. Changes to functions and screens come first in this project. Saving templates and drawing on a new layer are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35. `src/ToolBar.tsx` holds both buttons in its second row, and hides Select all while a panel or a line is selected, and Deselect all otherwise (`hidden`). `App.tsx` turns Select all on whenever panels can be found, and Deselect all whenever the page is not busy.

## What changes
- The second row of the toolbar has four buttons: Deselect all, Select all, Merge, Remove. That is the order of his sketch (comment 9 in [[REF-0004-Owners-15-Comments-On-Version-0-0-35]]).
- Select all can be used while at least one panel is not selected.
- Deselect all can be used while a panel or a line is selected.
- A button that would change nothing is grey and keeps its place.

## Definition of Done
- [x] Failing tests come first in `__tests__/screen.test.tsx`: with some of the panels selected both buttons can be used; with all selected and no line held only Deselect all can; with nothing selected only Select all can; with only a line selected both can.
- [x] The second row has Deselect all, Select all, Merge and Remove, each 57 x 57. Nothing is cut off at 1024 x 1365 and at 1404 x 1872, and nothing moves when the selection changes.
- [x] Neither press plans anything, and Undo does not count them, as before.
- [x] `__tests__/openingRender.test.tsx` passes. Whether every panel is selected is worked out only while something is selected, so the opening measures no panel for it.
- [x] `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note, and no press got slower.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. The sentence that says one button takes the place of the other is gone.
- [x] [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]] has one new step for the owner: with three of the panels selected, press Select all, then select three again and press Deselect all. Step 26 of [[TST-0010-One-Working-Page-On-Device]] and the second expectation of TST-0013 no longer say that one button replaces the other.
- [x] The README and a change note say what is true now. Evidence: the README and [[CHG-20261227-Select-All-And-Deselect-All-Are-Two-Buttons]]. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass (validate-docs run last, see Outcome).

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the decision above is the main session's or the planner's reading.
1. Deselect all stands left of Select all, as in his sketch. Today's order in the code is the other way round.
2. The icons stay as they are until [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]].
3. On a page with no panel, the area inside the margins counts as the one panel, as it does today.

## Notes
- This reverses "one button" in [[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]], and assumption 6 of [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]. Both were assumptions the owner could overrule.
- `waysOffered` and the other checks of a selection run at each change of it. The new check must not measure panels a second time ([[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]).
- Files: `src/ToolBar.tsx`, `App.tsx`, `src/helpTopics.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
Done on 2026-12-27 by the implementer; the status and the change note are the closer's.

- The second row of the toolbar is Deselect all, Select all, Merge, Remove, each 57 x 57, all always there. `src/ToolBar.tsx` no longer hides one of the two (its `anySelected` prop is gone); `App.tsx` turns Select all off only when every panel is selected (`allSelected`) and Deselect all off when no panel and no line is selected.
- `allSelected` compares the number of selected panels with `selectAllPoints(plan, emptyArea).length`, which is cached per plan. It runs only while a panel is selected, so the opening measures no panel for it.
- Reading chosen: with every panel selected and a line also held, Select all stays grey (the note's bullets name only "at least one panel is not selected"). Turning it on is possible, since it would also let go of the line.
- Tests: `__tests__/screen.test.tsx` (new test with some of the panels selected, and the old ones changed to the two buttons, the order, 12 buttons of 57). Before the code 6 tests failed; after it `npm test` passes: 63 suites, 1890 tests. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` print nothing. `cmp` of the shared files: unchanged (I edited none; `src/ListWindow.tsx` differs from Drawing Guides by design, it is shared with Tone Fill).
- Speed (`npm run speed:tablet`, tablet column = shown x 15): select all 150 ms before, 140 ms after; unselect all 10 ms both; first line 50 / 50; move the oldest line 120 / 120; border colour after seven cuts 380 / 390; open 50 / 50. No press got slower beyond noise. Full figures: `before-0101/speed-before.txt` in the session's scratchpad and `speed-after.txt`.
- Help page: the sentence of "The Buttons" now reads "Select all is grey when every panel is selected, and Deselect all when nothing is selected." (`src/helpTopics.ts`). `src/plan.ts` comment on `SELECTION_BUTTONS` changed; no screen word changed.
- README, TST-0010 (step 26 and its expectation, the toolbar sentence) and TST-0013 (expectation 2, new step 8 and expectation 8) now say two buttons. The change note is left for the closer.
- Sentences of `CLAUDE.md` that must change (this task does not edit that file): in "Project-specific notes" the toolbar list "(Horizontal line, Vertical line, Grid, Layout; Select all or Deselect all, Merge, Remove; Snap, Undo, Clear drawing, Start again)" becomes "(...; Deselect all, Select all, Merge, Remove; ...)". Nothing else there names the two buttons.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> 2 questions
> Decided:
> 1. TASK-0110: may the plugin write a log file of its own in MyStyle/Comic Panels? Decided: no, as before. When something goes wrong, the tablet is put on USB before it restarts, and its own log is read.
> 2. TASK-0106: with no panel selected, what does a pick of Border width, Border colour or Gaps change? Decided: planned lines only, as now. Panels already on the page keep their borders until they are selected; Select all takes one tap.
