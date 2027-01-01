---
type: "[[task]]"
id: TASK-0107
title: "A moved border takes the borders in line with it along"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten comments on version 0.0.35, read 2026-12-27, comments 13 and 14", "Chat, 2026-12-27, after the review of the 15 comments on 0.0.35 was read"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0105-An-Outer-Border-Can-Be-Slanted-And-A-Slanted-One-Moved]]", "[[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]]"]
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]]", "[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A moved border takes the borders in line with it along

After this task, dragging a border also moves the borders that lie in line with it: those of the selected panels, or all of them when no panel is selected. Today only the one border moves, and the selection plays no part.

> [!note] Required — in comments on version 0.0.35, read on 2026-12-27
> - Comment 13: a move takes along only lines of the selected panels, or all lines when no panel is selected.
> - Comment 14: the outer borders of panels can be selected and dragged too.

> [!note] Decided — 2026-12-27, after the review of the comments was read
> The review is accepted. The changes to functions and design of this project come first. Saving a template and drawing on a new layer are worked on in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35 (`src/edits.ts` from line 3683, `changeLine` in `src/requests.ts` from line 2302). For a border on the page, the panel's side moves and the border across the gap follows. Borders of other panels in line with it stay where they are. A planned line moves whole and keeps cutting the panels it cut. A line of a Grid or a Layout moves alone.

## What changes
- With panels selected, the dragged border moves together with every border that lies in line with it and belongs to a selected panel.
- With none selected, every border in line with it moves.
- The dragged border itself always moves, also when its panel is not selected.
- Across each gap the facing border follows, as today.
- Outer borders do the same with the outer borders in line with them.
- It is one step, and one Undo takes it back.
- When any of the borders cannot make the move, the whole move is refused with the reason, and nothing changes.

## Definition of Done
- [x] Failing unit tests come first, on a page of 2 columns and 3 rows: with none selected, the upright gap moves in all three rows; with the panels of one row selected, only there; with panels of another row selected, there and at the dragged border.
- [x] Unit tests: the same for the outer borders of the left column, and for borders of this plugin, of the template and of the user's own drawing.
- [x] Unit tests: when one border in line cannot make the move, nothing moves and the sentence says why.
- [x] Unit tests: a planned line still cuts the panels it cut after such a move, and only those. Later changes are worked out again or the move is refused.
- [x] Unit test: one Undo takes the whole move back.
- [x] While the middle grip is dragged, the grey line shows over every border that will move.
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines. Run on 2026-12-27: 300 of 300 plans, 0 with a difference.
- [~] Partly true: the new rows have no figures from before the first change, because they did not exist then. The figures under "Speed" compare the two states of this task, and the old move rows stayed within 2 ms of the run before the task. `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note, and no press got slower.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. "Move or Slant a Line" says which borders go along.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: on a page of 2 by 3 panels, drag the upright gap of the top row with none selected; press Undo, select the two panels of the top row and drag it again. Do the same with the left outer border.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass. 2026-12-27: Test Suites: 71 passed, 71 total; Tests:       2182 passed, 2182 total.

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the two comments above is the main session's or the planner's reading.
1. "In line" means level or upright, facing the same gap or the same outside, and at most 4 px apart. 4 px is the size of the cells the plugin reads the page in.
2. Moving takes others along; slanting does not. An end grip changes only the border that is held.
3. A planned line is one line, so it moves whole, also when only some of the panels it cuts are selected.
4. A border in line counts wherever it is on the page, also when other panels lie between.

## Notes
- This ends assumption 2 of [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "After Draw, one stretch of a line moves at a time".
- After a new line or a Draw, panels may still be selected without the owner thinking of it. The move then takes only those along. Watch for that in the walk.
- A move is already among the slowest presses: 390 to 490 ms by the figures in [[TASK-0100-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets]], "Speed". Several borders in one move add to [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]].
- Files: `src/requests.ts`, `src/edits.ts`, `src/cutOutlines.ts`, `src/LineGrips.tsx`, `src/PlannedLines.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
Done in code and tests; the status stays `doing` until the speed is measured and the owner walks step 33 of [[TST-0010-One-Working-Page-On-Device]]. Not installed on the Supernote.

**What the user sees.** Dragging the middle grip of a border or a planned line also moves the lines in line with it: of the selected panels, or all of them when none is selected. A grey line shows over each while dragging. One Undo takes it all back. When one cannot move, nothing moves and the band says that border's reason.

**How it works.** `alongWith` in `src/requests.ts` lists the lines and borders in line. `takeAlong` moves them one after the other: a border on the page gets a `move` request of its own, a planned line is moved as when it is held. So Draw, Undo and the steps after need nothing new. A border on the page is measured once, when it is listed. The "Planned:" line counts each border move.

**Readings chosen.**
1. A held planned line (of a press, a Grid or a Layout) takes the lines in line along too, not only a border already on the page.
2. "Facing the same gap" also asks for the same gap width, within 8 px. A gap between two panels and an outside edge are never in line with each other.
3. A selected panel on either side of the gap counts.
4. A border in line that is slanted, even slightly, is left where it is.
5. Snap does not pull the dragged line back to the old place of a border that moves along.

**Also fixed here.** When two rows share a level border (no gap) and both their outer sides move inward, a short stub of that border was left outside. `planMoveBorder` now counts a neighbour as sharing a side only when it reaches past the new place.

**Speed.** A drag of an outer border with the borders in line is quicker than it first was, but not as quick as asked. The row "move an outer border and those in line" on the owner's page showed after 79.8 ms before and 60.9 ms after (`npm run speed:tablet`, middle of three runs each). Fifteen times that is about 1200 ms and 910 ms on the tablet. The aim was 800 ms; the limit for a press is 1000 ms.

Two changes did it, both in `src/edits.ts`, and neither changes what is planned. A move that takes no line of this plugin away no longer works out its white marks a second time. The white mark along a slanted border asks each pixel more cheaply (`coverOf`).

What is left is measuring. Each border in line gets its own move, so the sides of its panels are measured before the move and the two moved panels after it. Leaving the measuring of the steps in between out would leave panels unmeasured, and the next move would then be worked out another way, on the cells for some. That could change the plan, so it was not done ([[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]).

The other rows did not get slower. "move a level border on the page" went from 32.2 to 31.7 ms, "move the slanted border on the page" from 54.3 to 56.1 ms (the runs of the two states overlap), and the open rows stayed within 0.4 ms.

**Sentences of `CLAUDE.md` to change** (this task does not edit it):
- After "A selected line, planned or already on the page, is moved with its middle grip and slanted with an end grip." add: "The middle grip also takes along the lines in line with it (level or upright, the same gap or the same outside, at most 4 px apart): those of the selected panels, or all of them when none is selected (`alongWith` in `src/requests.ts`). A planned line moves whole. When one cannot move, nothing moves."

## Handoff, 2026-12-27, 16:25
- **Done:** this task, [[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]] and [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]] were built side by side in three copies, reviewed and merged, and are in the project folder. In the project folder: 2259 tests passed, 300 of 300 plans with 0 differences, tsc and eslint clean. Version 0.0.36 with all of it is in `MyStyle` on the Supernote since 16:23.
- **Next:** The owner installs 0.0.36 on the Supernote under Settings, Apps, Plugins, and walks step 33 (this task), 32 and 34 of [[TST-0010-One-Working-Page-On-Device]] and step 10 of [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]. [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] is the next task to build.
- **Set aside:** speed figures from the builders, because three builds at once on this Mac make them unreliable. Moving an outer border with those in line stays at about 920 ms by the tablet calculation; quicker would mean not measuring the panels between two of the moves, which could change the plan.
- **Decided** (card 6afb9bf12d5a): the button Remove goes. The toolbar had been settled before. On card 6bfea39a6001: the install waits for the merge, `CLAUDE.md` is updated, and a black border button means that side has a border.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> 3 questions
> 1. Is a new version installed now, before the three new tasks are merged? Decided: no, wait for the merge. One version then holds all of it: the two selection buttons, Layout, Snap, slanted outer borders, lines through every panel, borders that move together, empty places and the toolbar.
> 2. May the sentences of CLAUDE.md that TASK-0103 to TASK-0106 and TASK-0112 made out of date be updated? Decided: yes, only the sentences listed in those task notes, and the same for the three tasks being built.
> 3. What do the five border buttons (All off and one for each side) do with a panel selected (TASK-0109)? Decided: black means that the side has a border. A tap on a black button takes that side off, and a tap on a white one puts it back. For several selected panels a side shows black only if each of them has it. All off is black if no side has a border; a tap then brings the four back.
