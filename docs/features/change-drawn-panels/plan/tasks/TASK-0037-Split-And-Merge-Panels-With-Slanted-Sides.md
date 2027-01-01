---
type: "[[task]]"
id: TASK-0037
title: "Split and merge panels with slanted sides"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]"]
related: ["[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Split and merge panels with slanted sides

[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] keeps this rule whole and takes away the Split page it was shown on. The tablet check moves to [[TST-0010-One-Working-Page-On-Device]], step 10.

After this task, a panel with a slanted side can be split and merged like a rectangle. Today a slanted Manual cut is a dead end: the two panels it makes cannot be split, merged or put in a grid. This is item 3 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]], accepted on 2026-12-20 (see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]).

## Today
- A panel is a rectangle: `panelFrame` in `src/edits.ts` measures four level or upright sides (`Frame = {rect, sides}`).
- `planSplitOne` refuses a panel that is not a rectangle, or that has one of this plugin's slanted lines as a side (`hasSlantedSide` with `slantedLinesNow`), with `NOT_RECTANGLE_MESSAGE`.
- `planMerge` refuses such panels with `SLANTED_MERGE_MESSAGE`: "Panels with a slanted side cannot be merged yet."
- A slanted line of this plugin is never "own" (TASK-0020): `spanOf` returns null for it, so `ownSides` skips it.
- Within the Split page, "A slanted cut cannot be crossed" (`SLANTED_CROSS_MESSAGE`, TASK-0036) refuses a cut across a slanted cut of the same plan. That rule stays.

## What it does
- **A four-sided panel.** A panel counts as four-sided when its edge is four straight sides, each level, upright or slanted, and every slanted side is one of this plugin's black lines. A new type, a four-sided frame (four corners and, per side, the line it lies on, its thickness and whether it is this plugin's line), stands beside `Frame`. A rectangle is the case with no slant, so the rectangle code keeps working unchanged and is checked by today's tests.
- **Finding the sides.** The level and upright sides are measured as today. A slanted side is taken from the slanted line of this plugin that `hasSlantedSide` finds along the region, not measured from the cells: the line's ends and width are known exactly.
- **Grid** in a four-sided panel: each cut runs from one side to the opposite side, its two ends spaced evenly along those two sides. So the cuts follow the slant, as Clip Studio Paint's "Fit to Side Direction of Frame" does. Each gap keeps its width measured square to the cut.
- **Layout**: the layout's cells are mapped onto the four-sided panel in the same way (a share across and a share down become a point between the four corners). A level or upright line of the layout stays a straight line.
- **Manual**: a tap adds a cut from side to side as today. A handle slides along the side it lies on, also when that side is slanted. A cut's position is its share along each of the two sides.
- **What a split plans.** A slanted side of this plugin is taken away (`removes`) and drawn again in pieces, one for each new panel, with no white mark. A level or upright side keeps today's rules: an own side is redrawn, a template or user border gets a white mark where a new gap meets it (`markAlong`).
- **Merge** of panels that face each other across a slanted gap, which is two slanted lines of this plugin (the two lines of one slanted cut): both lines are taken away, and the outline of the merged panel is drawn as plain black lines, joined with the lines in a row with them, as TASK-0020 does for level and upright lines. Merging the two halves of a slanted cut gives back the panel as it was before the cut.

## What it refuses
- A slanted side that is not this plugin's line (a slanted template border, or a slanted line of the user's own): "This panel has a slanted side that Comic Panels did not draw, so it cannot be split or merged." (new `SLANTED_NOT_OWN_MESSAGE` in `src/plan.ts`). [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]] has ended this refusal.
- A panel with more than four sides, such as an L shape: `NOT_RECTANGLE_MESSAGE` as today. Its text changes to "This panel does not have four straight sides, so it cannot be split. It can be merged or cleared."
- A cut that leaves a new panel narrower than `MIN_PANEL_PX` (24 px) at any point along it: `PANEL_TOO_SMALL_MESSAGE` as today.
- `SLANTED_MERGE_MESSAGE` goes away.

## Assumptions the owner can overrule
- Only slanted sides this plugin drew are handled. The owner overruled this on 2026-12-22, and [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]] adds the others. Templates have upright and level borders, and a slanted line of the user's own is rare.
- A gap is measured square to the cut, not along the panel's side.
- A merge across a slanted gap may give a shape with more than four sides. It is allowed, like an L shape, and Split then refuses it.
- When the lasso cannot hold the slanted old lines alone (their box takes in other items), Draw takes the file way, as it does today for any lasso that would hold more (`lassoVerdict`). Draw itself does not change.

## Definition of Done
- [x] Unit tests in `__tests__/edits.test.ts`: the four-sided frame of a panel cut by one slanted Manual cut has the slanted line as a side, with the line's ends; Grid 2 across in that panel gives two four-sided panels whose middle cut joins the shares 0.5 of the top and bottom sides; Layout "2 x 2" gives four pieces whose lines are straight; a split takes away the slanted own line and plans one piece of it per new panel; a merge of the two halves of a slanted cut plans the outline the panel had before the cut, as plain black lines and no white mark; a slanted user line as a side is refused with the new sentence; an L shape is still refused.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts` (draw the plan by `coversPixel` and check pixel by pixel), on a page of 1920 x 2560: where a new level cut meets the slanted side, no page pixel stays white between the cut's black line and the slanted line, and no black pixel lies past the slanted line's outer edge; where a new gap meets a template border, the template's border pixels in the gap are white and no pixel of a border that stays is white (the same check as today's `check`).
- [x] Screen tests against the stand-in Supernote: a panel made by a slanted cut can be selected and split with Grid 2 across, and ‹ plans the lines; Merge is on for the two halves of a slanted cut and plans the outline; Draw receives the lines and the old lines to take away.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built. Checked 2026-12-30: README, `CLAUDE.md` and FEAT-0005.
- [~] Tablet check with the owner, on a copy of a note: a slanted cut, then Grid 2 across in one of its halves, then Draw. The new cut follows the slant, its ends meet the slanted line with no gap, and the Supernote's undo takes the Draw back. Then merge the two halves of the slanted cut and Draw: the panel is whole again. Moved to TST-0010 step 98: the tests on the computer pass (`__tests__/edits.test.ts`); nobody has seen this on the Supernote yet.

## Steps
1. The four-sided frame and its tests, with the rectangle as a special case.
2. Grid, Layout and Manual on it, with pixel tests.
3. Merge across a slanted gap.
4. The Split page: handles that slide along a slanted side.
5. The sentences, the log line, the notes.

## Notes
- Files: `src/edits.ts`, `src/plan.ts`, `src/SplitPage.tsx`, tests. `src/geometry.ts` and `src/panels.ts` are shared files; put the new geometry in `src/edits.ts`.
- Impact: FEAT-0004's "Split" and "Merge" sections and `ROADMAP.md` ("Slanted borders" under Later) change with this task. [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] and [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]] keep their statuses.
- Risk scan: no trigger applies. Slanted white marks are not planned, so [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] gains nothing new.

## Outcome
A panel with four straight sides can now be split (Grid, Layout, Manual) and merged when each slanted side is a line this plugin drew. The new model is `QuadFrame` in `src/edits.ts` (`fourSidedPanel`, `quadSplitLines`, `quadPoint`); a rectangle still takes the old code path, so today's tests are unchanged. `SLANTED_MERGE_MESSAGE` and `hasSlantedSide` are gone; `SLANTED_NOT_OWN_MESSAGE` is new and `NOT_RECTANGLE_MESSAGE` has the new text.

Evidence, 2026-12-20:
- `npx jest __tests__/edits.test.ts -t "TASK-0037"`: "Tests: 71 skipped, 9 passed, 80 total" (the describe "panels with a slanted side are split and merged as panels with four straight sides (TASK-0037)" and the two rewritten slanted tests).
- `npx jest __tests__/whiteMarks.test.ts -t "TASK-0037"`: "Tests: 51 skipped, 7 passed, 58 total". A level cut and Grid 2 across at Border width 3, 6 and 24 px: no black pixel past the redrawn slanted side's outer edge, each new panel's paper is closed off from both gaps (no crack), and today's `check` finds no pixel left, notched or stray where a gap meets a template border.
- `npx jest __tests__/screen.test.tsx -t "TASK-0037"`: "Tests: 53 skipped, 1 passed, 54 total" (Merge of the halves logs "CPTIME merge: 2 panels, 1 slanted gap, 2 black lines, 0 white marks, 6 taken away"; Grid 2 across in a half logs "… 1 split, 1 with a slanted side, 0 left, 8 black lines, 0 white marks, 4 taken away"; Draw receives 8 black lines and the half's four old lines, refs 50 to 53).
- `npx jest`: "Test Suites: 26 passed, 26 total; Tests: 591 passed, 591 total". `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. `cmp` finds the six shared files identical.
- CPTIME: `splitPreviewLogLine` adds "N with a slanted side"; the new `mergeLogLine` logs one line per merge, refused or planned (`__tests__/plan.test.ts`).

Readings chosen: Grid and Layout space each cut's ends evenly along the two sides it joins, with each gap measured square to the cut; a redrawn slanted side takes the current Border width and colour, as a redrawn rectangle side does; a slanted line counts as a side when the panel touches at least half of its length.

Fixed later, on 2026-12-22, under [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]: two faults in the search for a slanted side, which affected this plugin's own lines. A line near 45° could be taken for the wrong side. A line of 9 px or more was not recognised as a side.

Not done here: FEAT-0005 (and FEAT-0004 and `ROADMAP.md`, named under Notes) were not edited, because the brief allowed only this note, README.md and TST-0007; that DoD box stays open. TST-0007 needed no change: steps 1 and 2 already check this task. The tablet check is left for the owner.

## Device check moved
On 2026-12-30 the link to TST-0007 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
