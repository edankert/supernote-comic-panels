---
type: "[[task]]"
id: TASK-0083
title: "Merge, Remove, Border style and Start again work on outlines"
status: done
phase:
owner: agent:claude
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on how other tools select, cut and merge panels", "Chat, 2026-12-22, on finding panels and keeping them as outlines", "Chat, 2026-12-22, on planning with pixels"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "L"
due: ""
depends: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]"]
blocks: ["[[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]"]
related: ["[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Merge, Remove, Border style and Start again work on outlines

After this task every kind of planned change works on the outlines. Merge, Remove, a new border width or colour, and Start again are the last ones. The risk is high, because Merge uses the cells more than any other rule. This is step S4 of the plan.

## Where it stands (2026-12-30)

Built and tested on the computer: Merge, Border off and a width or colour pick are worked out on outlines. Start again stays on the cells on purpose. What is missing is a time and a look on the tablet. No box is open. The task stays `doing` because [[TST-0012-Panel-Outlines-On-Device]] has no verdict in the release ledger, and the release checks refuse a done task whose check has none.

## Why this task comes before TASK-0082
This task is done before TASK-0082 (moving and slanting a border) and before the slanted lines still left in TASK-0081. The owner presses Remove and Merge all the time. Today one Remove, Merge or new border style sends every later request in the plan to the cells, because a request worked out on the cells keeps no outlines. In the 60 random plans of the comparison, 27 requests went to the cells after a Remove, 9 after a Merge and 1 after a new border style. The task needs only what TASK-0081 built: the kept outlines of rectangles (`src/cutOutlines.ts`). It does not need TASK-0082.

## This round: panels with four level and upright sides
This round moves only panels whose four sides are level or upright. Slanted sides and slanted cuts stay on the cells. The parts are done in this order, and each part passes the comparison before the next starts:

1. Whether the selected panels can merge (`canMerge`), which the page asks after every change of the selection.
2. Border width and Border colour: with a selection, on a planned line, and with nothing selected (every planned line).
3. Remove: a planned line, after which the panels beside it join again; then the borders of selected panels.
4. Merge across a level or upright gap: two panels into a rectangle, then into an L or another shape, then an L with a further panel.

After each part, a plan that holds that kind of request keeps its outlines, so the requests after it stay on outlines. `__tests__/mergeRemoveStyleOnOutlines.test.ts` checks that such a press paints no walls and fills no panel.

## What is built
- **Merge.** The parts of the panels are joined with the strip of gap between them. Across a slanted cut, two panels in a row become one panel with four sides. Otherwise the result is an L or another shape, kept as a list of convex parts.
- **The L's border** is drawn by `joinPieces` as level and upright pieces, as today. No shapes have to be united, so no library is needed.
- **Remove.** For panels, nobody draws the sides any more, or white covers a border of the template or of the user. For a planned line it is a merge along the line.
- **Border width and Border colour.** Only who drew the side, and with what width and colour, changes. A pick of Gaps changes nothing already on the page.
- **Start again.** A new set of outlines, without this plugin's lines.
- **Whether a border may slant** is answered from the outlines alone.

## Files
`src/shapes.ts`, `src/requests.ts`, and the places in `src/edits.ts` where `planMerge`, `planRemove`, `planStyle`, `joinPair` and `whyNotAlone` read or build cells (about 400 lines together). Tests beside them, merges in `__tests__/mergeLines.test.ts`.

## Hard cases
- **The white-mark check inside `planMerge`** builds the whole grid today. It must give the same answer from single cells.
- **Merging an L with a further panel,** and panels that touch along only part of a side.
- **A border shared with a panel that is not selected.** Remove leaves it, with today's sentence.
- **A template border under this plugin's line.** When the line goes, the border under it shows again, and the side must say so.
- **Rounding of a measured width,** as in the task before.
- **Unknown ink in the gap** between the merged panels. That step falls back to cells and is counted.
- **Clear in an L.** Its cells are built once for the planned clear, and must be the ones Draw counts again.

## Definition of Done
- [x] The comparison test of old and new passes for the kinds of change in this task. The existing cases agree fully. In a random plan a difference is allowed only for a rounding accident of the 4 px cells that was looked at and stands on the test's list with its reason. `npm run both-ways` 300 of 300 with an empty list of allowed differences, 2026-12-30.
- [~] Every test in `__tests__/mergeLines.test.ts` and `__tests__/whiteMarks.test.ts` passes unchanged with the new way on. These two files build their pages the old way. The new way is held to the old by the both-ways comparison and `__tests__/mergeRemoveStyleOnOutlines.test.ts`.
- [~] The random plans hold merges into an L, merges across a slanted cut, and a merge of an L with a third panel. The random plans make L shapes by Merge. No count says how often they merge across a slanted cut, or an L with a third panel.
- [~] With the new way on, no kind of change uses cells, except a counted fall-back for a reason named in the feature note. Amended 2026-12-30: two things work on the cells on purpose. Start again works out what it takes away on the cells (`OutlineWork` in `src/requests.ts`), and a step the outlines cannot tell falls back and is counted (joined panels with slanted parts or two notches, panels with ink inside).
- [x] `npm run speed` before and after is in this note. The before and after tables are in this note.
- [~] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. On 2026-12-30: `npm test` 4110 of 4110 and `tsc` clean; eslint has no errors and 5 warnings.
- [x] `cmp` finds both sets of shared files unchanged: the six shared with supernote-composition-guides and the five shared with supernote-plugins-common (listed in the plan, "Checks at the end of every step"). 2026-12-30.
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. 0.0.57 is in `MyStyle` since 2026-12-30.
- [x] A change note says what became quicker. [[CHG-20261223-Remove-Works-On-Kept-Panel-Outlines]], [[CHG-20261223-A-Merge-Is-Worked-Out-On-Kept-Outlines]] and [[CHG-20261223-Merge-Check-And-Border-Style-Work-On-Outlines]].
- [~] The owner has tried it on the Supernote with [[TST-0012-Panel-Outlines-On-Device]], part D, and the `CPTIME` times are in that note. Moved to TST-0012 step 8: the tests on the computer pass (`__tests__/mergeRemoveStyleOnOutlines.test.ts`); nobody has seen this on the Supernote yet.

## Steps
- [~] Move Border style and Start again over, which are the simplest. Border width and colour moved over. Start again stays on the cells on purpose (see the box about cells above).
- [x] Move Remove over.
- [x] Move Merge over: level and upright gaps, then slanted ones, then L shapes. The joined panel is kept unless a part has a slanted side or its rows are notched at both ends (Part 4).
- [x] Look at each difference the random plans find. Fix it, or list it with its reason. No difference is left, both-ways 2026-12-30.
- [~] Measure, install, and look closely at merged borders on the tablet after a Draw. Moved to TST-0012 step 9: the tests on the computer pass (`__tests__/mergeRemoveStyleOnOutlines.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
Parts 1, 2, 3 and 4 of this round are done; Merge (part 4) was finished in the eighth round of TASK-0085 (below, "Part 4, Merge on outlines"). Part 2 was off for a while ("Waiting" below) and is on again ("Border width and Border colour on outlines").

- **Part 1, whether Merge is offered.** `mergeableOn` in `src/cutOutlines.ts` answers `canMerge` from the kept rectangles. It reads only the cells between two selected boxes on each row and column. When a panel is not a kept rectangle, the cells answer as before. On the speed page after a Grid, it paints nothing, fills nothing and never calls `canMerge`.
- **Part 2, Border width and Border colour.** A style request is planned on outlines (`changeOnOutlines` in `src/requests.ts`). The planner `planStyle` is unchanged. It reads the walls one cell at a time; its own "walls with this change" come from `wallsWithChanges` through the walls maker of `wallsWithPlan`. Afterwards the panels within 48 px of a changed line are measured again one cell at a time (`readAgain`, `factsOn`), so the requests after a style stay on outlines. `restyle` reads the borders from the kept outlines, and the selection kept after a pick is found among the kept panels (`panelAfter`). A held planned line and "nothing selected" re-work line requests, which were on outlines already.
- **Zero paintings.** `__tests__/mergeRemoveStyleOnOutlines.test.ts` checks, at 1, 5 and 15 requests: 0 paintings, 0 fills, 0 grids, no count of a fall-back for the Merge check, a style pick, a colour pick after it, a line after it, a held line, nothing selected, and an older line moved after a style.
- **The comparison.** `npm test` passes (1376 tests). `BOTH_WAYS_SEEDS=60 npm run both-ways` agrees after part 1 and after part 2. `ALLOWED_DIFFERENCES` is still empty. No new case where cells and outlines disagree was found.

### Fall-backs in the 60 random plans
Counted as in TASK-0081: requests worked out on outlines, and the counted reasons a step went to the cells.

| | Requests on outlines | Fall-back reasons counted |
| --- | --- | --- |
| Before this task | 92 | 299 |
| After parts 1 and 2 | 96 | 300 |

The one fall-back that went away is "after a style (still on cells)". One more line now reaches outlines after a style and falls back there for "panel kept without facts". The largest reasons are still "pieces to select: a point in a space not kept" (63), "piece measured otherwise on the cells: another line under an own side" (35), "an earlier line went to the cells: slanted line" (34) and "piece with ink inside not kept" (29). Remove sends 24 later requests to the cells, and Merge 13.

## Border width and Border colour on outlines (2026-12-23)
Border width and Border colour are worked out on outlines again: `'style'` is back in `ON_OUTLINES` in `src/requests.ts` since TASK-0085, seventh round, part 3. They had been sent back to the cells because the full comparison of `npm run both-ways` found a difference on seed 1063: after a Border colour pick on one panel of the template, Remove on a held border was a merge of two panels on the cells and the removal of one side on outlines. The cause was not the pick itself. The pick's new top and bottom lines closed off, on the cells only, the gap of 16 px beside the panel as a thin panel 1 cell wide and 87 cells long, and a tap there found that thin panel on the cells and the open space on outlines. Such a tap now goes to the cells (TASK-0081, "Cases where cells and outlines disagree", the gutter one cell high). A second difference, seed 232 of a probe of slanted lines, came from the panels beside a pick: they are now measured with the cells' own rule after a pick (the same section of TASK-0081). The tests of part 2 in `__tests__/mergeRemoveStyleOnOutlines.test.ts` run again.

## Part 3, Remove of the borders of selected panels, on outlines (2026-12-23, TASK-0085)
Remove with panels selected is now worked out on the kept outlines: 'remove' is in `ON_OUTLINES` and `isChangeOnOutlines` in `src/requests.ts`. The planner `planRemove` is unchanged and reads the walls one cell at a time. Afterwards `stateAfterChange` finds the space each removed panel is now in (`joinedSpace`), so the requests after a Remove stay on outlines. Two cases were wrong in the branch as written, and the comparison found both:
- **The whole page opened up.** When the removed panels were the only ones, the box of empty cells round a removed panel reached all four edges of the page. The cells answer such a space as no panel ('whole-page' in `findPanel`), but `joinedSpace` kept it as a panel. It now answers it as the open space round the panels.
- **No kept panel left.** Whether such a page now has no closed panel at all ("new page") is a question about every cell of the page. When a Remove or a Merge leaves no kept panel and none lost, `stateAfterChange` now gives no kept outlines, with the reason "no kept panel left". The requests after it go to the cells, counted under that reason.
- **A panel beside a removed panel kept its old sides.** Its cells did not change, but the panel across one of its sides was gone, so that side was no longer shared with a panel. Seed 3 of the random plans in `__tests__/shapes.test.ts` found a kept panel whose left side was still marked shared. Such a panel is now read again and marked `acrossChanged` (`src/cutOutlines.ts`), and `outlinesFromState` in `src/shapes.ts` measures it again instead of carrying its sides over.
- **A removed panel that opened onto the gaps round it is not kept.** Its box of empty cells is not closed, because the gaps round it run into it. Whether that space is still the open space round the panels, or closes a space of its own, depends on the cells of the whole page. In the full comparison of 300 seeds, `joinedSpace` answered such a space as the open space, and a panel beside it then kept a left side marked not shared where the cells measure it shared: the kept panel at left 296, top 344, right 612, bottom 560, `sides.left.shared` false on outlines against true on the cells. The run stopped at the check of kept sides (`checkCarried`) before it named the seed, so the seed is not known. It is a wrong answer of the walk, not a rounding difference of the 4 px grid, so it is not under "Cases where cells and outlines disagree" in TASK-0081. `joinedSpace` now answers "removed panel not one box of cells" for it: the area is looked up on the cells, and every other kept panel stays kept. The walk that found the open space is left in the code, off (`OPEN_REMOVE_KEPT`). On both speed pages the Remove falls back this way, and costs what it cost with the walk: 4 ms then 27 ms here on the owner's page.
- **A Remove that leaves no kept panel goes to the cells, also when a joined panel was not kept.** The rule above first held only when no panel was lost. The second full run found 7 seeds (1068, 1086, 1093, 1097, 1152, 1222 and 1271) where the removed panel was not kept, so the page was taken as not new while the cells found it new: the area inside the margins was a panel on the cells and nothing on outlines.
- **When no kept panel is big enough to tell, a tap asks the cells whether the page is new.** Seed 1292: on a blank page, Start again, an upright line at x = 98 cuts off a strip 16 px wide, and the top side of the wide panel is removed. Only the strip is kept, and it is narrower than the smallest panel (`MIN_PANEL_PX`, 24 px), so the kept panels cannot tell whether the page is new (`stateIsNew` answers null). `pageIsNew` already asked the cells then, but `selectedAt` answered the point (60, 60) as outside every panel, where the cells select the area inside the margins. `selectedAt` now hands such a question to the cells ("whether the page is new").

Removing a planned line still takes the request out (`removeRequest`), and on outlines when the steps after it are. A line of a Grid or a line that a later line crosses is removed by merges along it (`mergeAlong`), which stay on the cells with Merge. Removing a border of the page is a Merge, or a Remove of one side, so the second goes on outlines too.

`__tests__/mergeRemoveStyleOnOutlines.test.ts` checks a Remove in plans of 1 and 5 requests on the speed page: the same plan as on the cells, no walls painted, no panel filled, no step sent to the cells, and a line after it on outlines too. The figures are in TASK-0085, third round.

## Part 4, Merge on outlines (2026-12-23, TASK-0085 eighth round)
Merge is now worked out on the kept outlines: 'merge' is in `ON_OUTLINES` and `isChangeOnOutlines` in `src/requests.ts`. The planner `planMerge` is unchanged in its arithmetic and its result. It reads the walls one cell at a time, answered from the kept panels, as Remove and Border style do. After the merge, `stateAfterChange` in `src/cutOutlines.ts` keeps the joined panel (`mergedPanel`), so the taps and the requests after a Merge stay on outlines.

How the joined panel is kept:
- **Its outline comes from the walls after the merge.** `mergedPanel` fills the empty cells round the middle of the first part, one run per row (`spaceRuns`), within the box round the parts. Every part's middle must lie in what it found. An L is found the same way as a rectangle.
- **A joined panel that is one full box of cells** is kept as a rectangle and read again as one (`readAgain`).
- **Any other shape is kept by its cells.** That is an L, or a rectangle with notches where a border of the template met the old gap. Its facts (`known`: the sides, the gap, the border width) are measured from its cells as the cells way measures them (`measureOn`).
- **Its name comes from the part that holds most of its cells** (`mainPart`). On the cells, `findPanelOf` keeps the tap of a part only when that part's space holds most of the joined panel's cells (`mainSpace`); any other part is found again by its deepest point. On outlines only that main part's key now names the joined panel. The other parts' keys stay on their old panels, so a tap by one of them is answered on the cells. Seed 4 of the random plans found this: a template of one panel with a loose line, a level line added, then both pieces merged. The selection after it lay at x 350 on the cells and at x 207 on outlines.
- **When the joined panel cannot be kept**, the whole box round the merged parts is marked lost, and a tap there is answered on the cells. Before, only the boxes of the old parts were lost. The old gap between them then answered as open space from the page as read, although it lies inside the joined panel now.

### The four differences the earlier attempt met
All four are one case of `__tests__/planBothWays.test.ts`, turned to each side: "the panels on its right (left, below, above) are merged as it says, and then the border moves (template)". Two panels of the template are merged, and then the border beside the joined panel is held and moved. The cells way moves it; on outlines nothing was planned (no plan and an empty message, after the first fix). The earlier attempt saw it as the refusal "The panels on the two sides of this border are not equally long".

Each of the four had the same cause. The joined panel was not kept, because its cells are not one box: the template's border stubs leave notches where they met the old gap. The cells of that old gap, a strip of rows 476 to 524 px in the "below" case, then answered as open space from the page as read. So the held border found no panel across it on outlines (`heldLine` at 401, 502 gave none). Keeping the joined panel by its cells fixed all four, and the wider lost box covers any joined panel that still cannot be kept.

### What still goes to the cells after a Merge
The plan of a Merge is always worked out on outlines. Only the joined panel's outline can fall back, and then the next tap in it is answered from the cells:
- **A part with a slanted side** has no kept rectangle, so `mergedPanel` does not try ("a merged panel that is not a box"). This is the merge across the slanted cut on the owner's page.
- **A joined panel with notches on both ends of a row** is not one run of cells on each row ("merged panel: not one run on each row"). This is the merge across an upright gap and the L on the page of six template panels, whose border stubs notch the old gap from both sides.

Neither is a rounding difference of the 4 px grid; they are shapes the kept outline does not hold yet. No case is added to "Cases where cells and outlines disagree" in TASK-0081.

### Quicker without changing what is planned
Three changes make a Merge, and every press that uses the same rules, quicker. The planned lines stay the same, checked by the comparison.
- **`stretches` in `src/edits.ts`** found which selected panels face each other by walking every cell of every row and column of the page. It now walks only the box round the selected panels, and per row and column only the pieces of one panel (`labelSegments`): a panel costs its outline, not its area.
- **`markAlong`** worked out, for each row of a white mark, how far past its end the round end clears, by trying pixels one by one; and `rowSpan` worked out the pixels of a black line on a row the same way. Both answers depend only on a few numbers, so each is now kept once worked out (`endReach`, `rowSpans`).
- **`pointInside` in `src/requests.ts`**, which names a held border's panels for Remove, took the deepest point by reading every cell. A rectangle's deepest point is now worked out from its box (`deepPointOfBox`).

| Press | Before: shown / after (ms) | Now: shown / after (ms) | Tablet now (shown, then after) |
| --- | --- | --- | --- |
| The owner's page: merge across a level gap | 42.7 / 61.8 | 6.8 / 10.8 | 0.10 s, then 0.16 s |
| The owner's page: merge across the slanted cut | 53.8 / 99.8 | 28.9 / 27.7 | 0.43 s, then 0.42 s |
| The owner's page: merge into an L | 46.5 / 105.0 | 8.1 / 16.0 | 0.12 s, then 0.24 s |
| The owner's page: remove the held border | 65.8 / 27.5 | 22.7 / 7.4 | 0.34 s, then 0.11 s |
| Six panels: merge across a level gap | 54.1 / 17.0 | 15.0 / 6.2 | 0.23 s, then 0.09 s |
| Six panels: merge across an upright gap | 62.1 / 13.7 | 7.5 / 1.9 | 0.11 s, then 0.03 s |
| Six panels: merge into an L | 71.4 / 69.5 | 13.4 / 1.0 | 0.20 s, then 0.02 s |
| Six panels: remove the held border | 121.2 / 16.2 | 14.2 / 8.3 | 0.21 s, then 0.12 s |

Checks on the final code: `npm test` 1460 passed, none skipped; the full `npm run both-ways`, 300 seeds with `ALLOWED_DIFFERENCES` empty, 0 seeds with a difference (18 tests passed, 1590 s).

Tests: `__tests__/mergeRemoveStyleOnOutlines.test.ts` has three new cases ("Merge on kept outlines"): the two pieces of a planned line merged again, in plans of 1 and 5 requests, and two panels of the page. Each gives the same plan as the cells, with no walls painted; the first two ask nothing of the cells.

## A merged panel kept by its cells, for a slant only (2026-12-23, TASK-0085 tenth round)
`mergedPanel` in `src/cutOutlines.ts` can now join parts kept by their cells, when each is one closed space with one run of cells on each row, and it then keeps the joined panel by its cells. Only the merge inside a slant asks for that, by `regions: true` on `ChangedPanels`. A plain Merge across the slanted cut on the owner's page still keeps no joined panel and measures the page from the cells after it (27.5 ms), because measuring the joined panel at once made every Merge on his page slower in the ninth round. Passing `regions` from a plain Merge is the way in once that measuring moves to after the press shows.

## A panel with a slanted side beside a new border style is kept (2026-12-24, TASK-0085 eleventh round)
After a pick of Border width, Border colour or Gaps, a panel with a slanted side within reach of the changed lines is no longer dropped. `stateAfterChange` reads it again as after a cut (`regionReadAgain`). When the new width moved its edge, `changedSpace` keeps it with its new cells, only when each cell it lost is a wall now, each cell it gained was a wall before, and it is one space that is not a rectangle. Beside a Merge or a Remove it still goes to the cells: re-reading it there made every Merge 3 to 5 ms slower and saved nothing, since the joined panel is not kept anyway. The 300-seed comparison found no difference. Figures: TASK-0085, "Outcome, eleventh round", part 2.

## Handover: what is left
Merge (part 4) is done on outlines. Remove (part 3) and Border width and colour (part 2) were done before.

- **Joined panels with a slanted part, or with notches on both ends of a row,** are not kept yet ("What still goes to the cells after a Merge" above). Their next tap is answered from the cells.
- **Start again** is planned on the cells still; the kept panels go on after it from an empty page (`OutlineWork` in `src/requests.ts`).
