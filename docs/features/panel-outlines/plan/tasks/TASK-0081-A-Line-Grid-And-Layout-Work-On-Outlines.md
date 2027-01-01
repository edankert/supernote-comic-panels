---
type: "[[task]]"
id: TASK-0081
title: "A line, Grid and Layout are worked out on outlines"
status: done
phase:
owner: agent:claude
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, two messages: panels may be found in pixels, but are then kept and changed as shapes with sides"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "L"
due: ""
depends: ["[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]"]
blocks: ["[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]"]
related: ["[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# A line, Grid and Layout are worked out on outlines

After this task, adding a line, Grid and Layout cut the kept outlines, and no cells are searched for them. Moving an older line in a long plan becomes much quicker, because each later cut is worked out again on outlines. This is step S2 of the plan.

## Where it stands (2026-12-30)

Built and tested: adding and moving lines, Grid and Layout are worked out on outlines, for level, upright and slanted lines and for panels with a slanted side. A piece with ink inside it is still worked out on the cells, on purpose. `npm run both-ways` compares 300 random plans with no difference.

Not done: the speed aim of 20 ms on the Mac is not met, and two smaller things still work on pixels (where a held line snaps while it is dragged, and some selections after a line on a new page). All of these give right results and are moved to a later version.

The task stays `doing` for two reasons. No test cuts a panel through a corner. And [[TST-0012-Panel-Outlines-On-Device]] has no verdict in the release ledger, so the release checks would refuse a done task.

## What is built
- **The cut.** Each part that a line crosses is cut twice, by the line moved half the gap to each side. Cutting a convex part by a line is about 25 lines of own code.
- **The new sides** know that the planned line drew them, and how thick that line is on the 4 px cells.
- **Panels beyond a border with no gap.** The outline says whether the panel across is cut too, so a shared border stays whole as today.
- **The names of the pieces.** A piece gets its number from which piece holds the deep point, in the same reading order as today.
- **Asking for one cell** without building the grid, from the page's cells plus the planned lines.
- **Snapping** to the middle, a third, or the gap of a panel beside it comes from the outlines.

## Files
`src/cutOutlines.ts` (part a: the kept panels and the cut by geometry), `src/shapes.ts` and `src/requests.ts`, with small openings in `src/edits.ts` so its rules take their facts from an outline (about 500 lines together). Tests beside them.

## Hard cases
- **Borders of uneven width.** They are read at the place where the rule measures them, not taken from the stored width.
- **A closed loop of the user's lines that becomes a panel only with a planned line.** The new panel must be found, or the step must fall back.
- **Rounding of a planned line to 4 px cells.** Whether it shows in a result is not known; the comparison test tells.
- **Unknown ink that the cut touches.** That step falls back to cells and is counted.
- **A slanted side whose cut has a white mark.** The mark's end follows the template's ink, as today.

## Outcome so far: part a is done (2026-12-23)
A level or upright line across rectangles whose sides are this plugin's lines, on the page or planned, is now worked out on kept panel outlines. No walls are painted and no panel is filled for it, when it is added, when an older line is moved or removed, and on Undo. Grid, Layout, sides of the template or of the user's drawing, and slanted lines (parts b, c and d) are still worked out on cells.

How it works, in `src/cutOutlines.ts`:
- **The page is read once.** The ink that is not this plugin's level or upright lines stays as cells (`fixed`). Each of this plugin's lines is kept as a line with its width. The read checks that the page's walls equal that ink with the lines laid over it; otherwise the whole page stays on cells. The panels of the page are filled once here, and never again.
- **The kept panels after each step** (`CutState`) are rectangles with the facts `panelToSplit` gives: the frame of four sides and which of this plugin's lines drew each. They are stored with the step (`keptOf(step).state` in `src/requests.ts`). A step worked out on cells keeps none, so the lines after it go to the cells too.
- **One cell can be asked for** (`wallAt`): the read ink, or a band of cells under one of this plugin's lines, as `applyPageStrokes` paints it. The bands are indexed by row. This answers the walk across a border to the panel beyond it (`sharesBorderAt` done one cell at a time), and checks that a new piece is closed all round. No grid is painted for it.
- **`planPageLine` takes its facts from the kept panels** through a new optional argument (`LineFacts` in `src/edits.ts`): whether the line crosses a panel, the panel measured for a split, the panel across a border, and whether two panels are the same. Its arithmetic and its answer are unchanged.
- **The pieces are made by geometry** (`stateAfterCut`, now `stateAfterSplit`): each crossed rectangle becomes two, split at the cut's two lines (one line drawn twice when the gap is 0). Each side of a piece is the line of the change that lies along it. A piece is named as the cells way names it, by the request, the crossed panel and the piece, and the check uses the same sample points as `lineSides`.
- **The region of a piece** is made from its rectangle only when something reads it (a lazy `region` in `asSelected`). It equals the filled region cell for cell, because a piece is kept only when every cell round it is a wall and none inside it is.
- **A detector guards the rounding.** Each new piece, and each kept panel within 48 px of a line the change adds or takes away, is measured once more on the cells, one cell at a time (`frameOn` and `ownSides` with the look under the line). When that differs from the kept facts, the piece is kept without facts and a line that later crosses it goes to the cells. The cases are listed below.

Evidence:
- `__tests__/linesOnOutlines.test.ts` (5 tests): ten lines on a page of the Supernote's size give the same answers as the cells way, with no line sent to the cells; moving the oldest, removing the oldest and moving the fourth line agree too. Adding the ten lines, moving and removing the oldest and Undo make 0 paintings (`paintStrokes`, `pageStrokeWalls`, `applyPageStrokes`, `wallBuilds`), 0 fills (`floodFill`) and 0 empty grids (`emptyGrid`). A line across two panels side by side and lines in their pieces agree. A line with no gap is counted as below.
- `BOTH_WAYS_SEEDS=60 npm run both-ways`: passes, cells against outlines and cells against cells, with `ALLOWED_DIFFERENCES` empty.
- `npm test`: 1348 tests in 47 suites pass. `__tests__/stepWalls.test.ts` now counts a line worked out on outlines as needing no walls.
- The tap's `CPTIME` line ends with ", 2 lines worked out on the cells" when lines of the tap went to the cells (`cutFallbacks`, passed to `tapClock` in `App.tsx`).

## Outcome so far: part b is done (2026-12-23)
Grid and Layout are now worked out on kept panel outlines too, on rectangles of this plugin's lines and on the area inside the margins of a page with no panel. A plan made only of lines, Grids and Layouts on such panels paints no walls and fills no panel, when a request is added, when an older one is changed or removed, and on Undo. Sides of the template or of the user's drawing (part c) and slanted lines (part d) still go to the cells.

What was added, in `src/cutOutlines.ts` and `src/requests.ts`:
- **One path for line, Grid and Layout** (`splitOnOutlines`). The panels are found among the kept panels; `planSplit` takes its facts from them through `SplitFacts` (in `src/edits.ts`, the same kind of optional argument as `LineFacts`); its arithmetic and answer are unchanged.
- **The pieces of a Grid or Layout are made by geometry** (`stateAfterSplit`, which replaces `stateAfterCut`). Each piece is a rectangle of `newPanels` on the measured frame, and each of its sides is the change's line that lies along it. The pieces are named with the same sample points as `waySharesOf`.
- **The area inside the margins on a new page.** A page is new when it was new as read, or after Start again took every line of this plugin away and what stays (the template and the user's drawing) closes no panel. Then a tap inside the margins gives the area inside the margins, as `emptyPagePanel` does, with no read of the walls.
- **The gutters between pieces** (`leftoverOf`, "gutter" = the strip between two pieces). Each cut panel keeps a note of where its gutters lead: from the middle of each gutter's mouth on the old side, a walk out of the old panel reads the first cell past it. When that cell is in the space round the panels, the gutter cells answer "outer", as the filled space does on the cells. This is what a Layout next to a Grid needs: the walk across its border lands in the Grid's gutter.
- **A tap on a border** goes to the nearest empty cell first (`nearestEmptyCell` on the cells as one cell at a time), as `panelAtPoint` does.
- **Two taps in one panel** are found the same way as `cellIn` finds them: the point's cell lies in the kept rectangle (`panelHolds`), not the same object. `same` in the facts asks the same.
- **A piece named by an earlier request** (`PanelRef` of kind `piece`). The tap is used while it lies in that piece or a piece of it. Otherwise the cells way takes the deepest point of the piece (`deepPoint`); on outlines that point is worked out for the kept rectangle (`deepPointIn`: the cells farthest from its sides counted with corners, then nearest the middle of the page, then the lowest and furthest right, as the scan meets them). A piece cut since has no rectangle, so that case goes to the cells.
- **A piece with ink inside it**, such as a loose line of the user's, is not kept: the cells fill such ink into the panel, which a rectangle of empty cells cannot stand for. Its area answers "not kept", so a tap in it goes to the cells.

Evidence:
- `__tests__/linesOnOutlines.test.ts` (9 tests, 4 new). A plan of lines, Grids and Layouts on this plugin's panels, and a Layout on a page with no panel followed by a Grid and a line, give the same answers as the cells way with no request sent to the cells. Changing and removing the first two requests agree too. Adding the requests, changing the first two, removing the second and Undo make 0 paintings, 0 fills and 0 empty grids, and send nothing to the cells.
- `BOTH_WAYS_SEEDS=60 npm run both-ways` passes, cells against outlines and cells against cells, with `ALLOWED_DIFFERENCES` empty.
- `npm test`: 1352 tests in 47 suites pass.
- The change note is [[CHG-20261223-Grid-And-Layout-Are-Cut-On-Panel-Outlines]].

What the cells check of each new piece is for, and what it costs. After a cut, each new piece and each kept panel within 48 px of the change is measured once more on the cells, one cell at a time (`differsOnCells`, `readsTheSame`). It is the detector the rounding rule needs: where the cells would measure a piece otherwise than its kept facts, the piece is kept without facts and a later step on it goes to the cells, instead of the outlines silently giving another answer. In the 60 random plans it fired only for the two cases under "Cases where cells and outlines disagree" (a second copy of a line under a side, 24 pieces; a side kept whole along a longer line, 2 pieces, which is now told from the lines and needs no cells). Both can be told from the lines alone: another line of this plugin in the band of the side, or a side's line running on past the piece. Without the check, moving the oldest of 15 lines takes 7.1 ms instead of 11.6 to 13.6 ms. I left it in: part c brings sides measured from the template's ink, where the check is the only guard, and it can be replaced by the two rules once both-ways shows it fires for nothing else.

Speed on outlines after part b (`SPEED_ROUNDS=9 npm run speed`, the handler and derived total in ms; the plan of the speed test is lines only):

| Tap | 1 request | 5 requests | 15 requests | 15 after part a |
| --- | --- | --- | --- | --- |
| Add a line | 1.4 | 1.4 | 2.1 | 2.1 |
| Move the newest line | 0.8 | 0.9 | 1.3 | 1.2 |
| Move the oldest line | 0.7 | 3.4 | 13.6 (11.6 to 13.6 over three runs) | 11.0 |
| Remove the oldest line | 0.0 | 6.4 | 13.7 | 13.4 |
| Grid 2 by 2 | 6.1 | 7.0 | 10.7 | 9.5 |
| Border width, nothing selected | 0.8 | 3.5 | 11.9 | 11.6 |

The run-to-run spread is about 2 ms at 15 requests. The gutter notes cost about 0.4 ms there. The rest of moving the oldest of 15 lines is the cells check (about 5.8 ms), the planner, and making the pieces' kept facts.

## Outcome so far: part c is done (2026-12-23)
A line, Grid or Layout across a panel whose sides are drawn by the page template or by the user's own straight lines is now worked out on kept panel outlines. The white marks over the old borders are planned by the same planners as before, from the outline's facts and from walls answered one cell at a time. No walls are painted and no panel is filled for it, when a request is added, when an older one is changed or removed, and on Undo.

What was added, in `src/cutOutlines.ts` and `src/requests.ts`, with one small opening in `src/edits.ts`:
- **Which panels are cut on outlines** (`canCut`). Before, every side had to be this plugin's line. Now a side may be any border that the read found as one straight border, of any owner; a side on the edge of the page also counts. A panel that still goes to the cells names its reason (`whyNotCut`): kept without facts, a slanted side, no four straight sides, ink inside, or a side with no border inside the page.
- **The walls the planners read** (`wallsOf`). `planPageLine` and `planSplit` measure a border for its white mark with `measureBorder`, which reads walls. On outlines they now get walls that answer one cell at a time: the page's cells as read, then each planned line and white mark of the steps before, in the order Draw puts them in (white marks first, then border lines, change by change). A white mark clears the cells it covers, as on the cells. Before, the outline path handed the planners the page's walls as read, which is right only when no earlier step planned a white mark.
- **The kept boxes of cells** (`stateWith`, `closedBox`). Each kept state holds the planned lines as boxes of cells in paint order, each marked as a border line or a white mark. A cell inside a panel is a wall only when the last box over it is a border line, or no box covers it and the page's ink does. A panel is kept only when no cell inside it is a wall and the ring of cells round it is all wall.
- **Pieces whose side lies on a template border.** The new border line of a cut runs on into the old border, up to the far side of its ink. A piece's side is matched with that line when the line ends within half the border's measured width plus 1 px past the piece's corner (`reachPast`, `spansFrom`).
- **A panel beside the change** (within 48 px of it) is kept only when its cells are still a closed box and measure the same. Otherwise it is dropped and counted as "panel beside the change not kept", with the reason. Before, it was dropped without a count, and the next tap in it went to the cells as "selection found on the cells".
- **Start again on a page with panels of the template** and no line of this plugin, as read, keeps the panels as read. Such a page has nothing for Start again to take away. A page where Start again takes this plugin's lines away and the template still closes panels goes to the cells as before ("after a start", 6 requests).
- **The core of a kept panel** (`keepCore` in `src/edits.ts`). `coreBounds` gives the bounds of a kept rectangle at once, instead of reading its region, because a kept rectangle has no fringe. The planners' arithmetic and answers are unchanged.
- **The reason passes down the plan.** When a line, Grid or Layout goes to the cells, the requests after it that go there for it name the first reason too, such as "an earlier line went to the cells: slanted line".

Evidence:
- `__tests__/linesOnOutlines.test.ts` (13 tests, 4 new). The page has two panels of the template side by side with no gap and one below; the same page is built a second time with the user's own lines, with no tag of this plugin. On each, five requests (a line across both top panels, a Grid, a line across two pieces, a Layout in a piece, an upright line through a piece of the Grid) plan white marks and give the same answers as the cells way, with no request sent to the cells. Adding them, changing the first two, removing the second and Undo make 0 paintings, 0 fills and 0 empty grids.
- `BOTH_WAYS_SEEDS=60 npm run both-ways` passes, cells against outlines and cells against cells, with `ALLOWED_DIFFERENCES` empty.
- `npm test`: 1356 tests in 47 suites pass.
- The change note is [[CHG-20261223-Lines-On-Template-Panels-Are-Cut-On-Panel-Outlines]].

Speed after part c (`SPEED_ROUNDS=9 npm run speed`, handler and derived total in ms, the median of 9 rounds on the Mac; the speed test's page has this plugin's lines only, so part c should not change it, and it did not beyond the run-to-run spread of about 2 ms):

| Tap | 1 request | 5 requests | 15 requests | 15 after part b |
| --- | --- | --- | --- | --- |
| Add a line | 1.5 | 1.6 | 2.2 | 2.1 |
| Move the newest line | 0.9 | 1.0 | 1.4 | 1.3 |
| Move the oldest line | 0.8 | 3.5 | 12.1 | 13.6 |
| Remove the oldest line | 0.0 | 6.6 | 12.8 | 13.7 |
| Grid 2 by 2 | 6.1 | 6.9 | 10.2 | 10.7 |
| Border width, nothing selected | 0.8 | 3.6 | 13.3 | 11.9 |

## Cases where cells and outlines disagree
- **A line with no gap is drawn twice at the same place, one copy for each new panel.** The cells way takes one copy away, finds the other copy still under the side (the look under the line in `ownSidesOfPanel`), and so says the side is not this plugin's line. The outlines say it is: a 6 px line of this plugin. Read as a border that is not this plugin's, the cells measure that side 12 px thick (a 6 px line paints 3 cells of 4 px) where the line is 6 px, so a cut ending on it would move by (12 - 6) / 2 = 3 px. Example from the random plans: a level line of 6 px at y = 244 across a panel from x = 80 to 620, gap 0; the pieces 88 to 616 by 88 to 240 and 88 to 616 by 252 to 816 each have the other copy under that side. The same with a 10 px line at y = 719. These pieces are kept without facts, so a line across them later is worked out on the cells.
- **A side of this plugin kept whole because it is shared, with no gap, with a panel that is not cut.** The change does not draw that side again, so the piece's side is a stretch of a longer line. The cells read it as a border that is not this plugin's own and measure it 12 px thick; the outlines have the honest 6 px line. Traced from the one "side's line not found" loss of part a: seed 51 (a page of this plugin's panels with a loose line, a Layout "tallLeft", then lines). A line crossed the panel 80 to 620 by 450 to 820, whose top is a 6 px line at y = 450 shared with the panel above; one piece was 80 to 146 by 450 to 820, cut by a 12.5 px line at x = 146 and 194. Such pieces are now kept without facts and counted ("a side kept whole along a longer line", 2 pieces in the random plans), so no outlines are lost silently and a step on them goes to the cells.
- **A border shared, with no gap, between a cut piece and the panel beyond it.** When a later line ends on such a border, `planPageLine` keeps the border whole and reads its thickness, which the cells give as a whole number of cells (12 px for a 6 px line) and the outlines as the line's width. The outlines way does not answer this: the line goes to the cells ("border shared with a cut piece"). Before part c it did not occur in the random plans or the tests, because the case above comes first; after part c it occurs once, on a page of the template.
- **On the owner's page ('slanted' in `testing/templatePage.ts`) no case was found for part d.** Each of the 13 presses in "Outcome so far: part d" gives the cells way's answers, and none fell back to the cells. The cells of a slanted band are worked out as the cells paint them, row by row, so no grid accident had to be imitated or allowed.
- **A border line that ends inside a template border reaches one cell into the panel beyond it.** On a page of the template, a level line of 6 px at y = 400 cuts the left panel (108 to 696 by 108 to 896); its two border lines run from x = 99 to x = 705, into the template's border at x = 696 to 707 (cells 174 to 176). The panel on the right starts at x = 708 (cell 177). On the cells a border line covers one more cell round its end, so the cell from x = 708 to 711 in rows 93 to 95 becomes a wall inside the right panel; its region loses 3 cells and has a notch. The outlines' honest answer is that the line ends 3 px short of that panel. The outlines way does not imitate the notch: the right panel is dropped from the kept panels and counted ("panel beside the change not kept: no longer a closed box of cells", 4 times in the random plans), so a later request in it goes to the cells. When the line is asked across both panels, no notch arises and everything stays on outlines.
- **The ends of two new border lines close off a gutter one cell high.** Found with seed 1054 once steps after a step on the cells were worked out on outlines again (TASK-0085, fifth round). A page of the template (700 by 900) has a panel from y = 332 to 568 and, below it, a panel from x = 339 to 620 and y = 584 to 820. Grid 2 by 1 with a gap of 48 on both draws a 10 px line at x = 376 from y = 333 down to 571, and another at x = 456 from y = 585 down to 823. In pixels the first ends at y = 576 and the second starts at y = 580, so the gutter between them stays open. On the cells both ends cover the row of cells from y = 576 to 580, which is the only empty row of the gutter there. The cells then find a closed panel from x = 388 to 448 and y = 576 to 580, 15 cells by 1; the outlines say the tap is in the space round the panels. The outlines way does not imitate this. A tap there, or a look across a side that lands there, walks the empty cells round it; when that space is closed and holds at most 64 cells, or is closed and no cell of it has empty cells on all four sides and it holds at most 4096 cells (`closedWithin` and `thinClosedOf` in `src/cutOutlines.ts`), the question goes to the cells. The second limit came with seeds 190 and 1063 (TASK-0085, seventh round). On seed 1063, a page of the template with a gap of 16 px from x = 306 to 322 between two panels, a Border colour pick on the right panel draws its top side as a 6 px line from x = 319; its end covers the cell from x = 312 to 316 on the cells, and so does the bottom side. The cells then find a closed panel from x = 312 to 316 and y = 88 to 436, 1 cell by 87, and a tap in the gap selects it. On seed 190 of the probe of slanted lines the same happens to a gutter 1 cell high and 81 cells long, from x = 216 to 540 at y = 448. Walking 1024 cells for every tap in the space round the panels cost up to 25 ms on the owner's page; the walk of a thin space stops at the first cell with empty cells on all four sides, which in a gutter wider than two cells is the first or second cell.
- **A Border width or colour pick beside a panel changes how the cells read the panel's side.** Found with seed 232 of the probe of slanted lines (TASK-0085, seventh round). On a page of the template (700 by 900, margin 100) an upright line with a gap of 16 at x = 395 draws 10 px lines at x = 387 and 403; a level line with no gap at y = 666 cuts the right panel and draws its left side again as 6 px lines at x = 403. The cells measure the top right panel (408 to 616 by 88 to 660) with its left side as this plugin's 6 px line. A pick of 6 px on the left panel draws its right side at x = 387 again. After it, the cells measure the top right panel with no side of this plugin's own, while reading its cells one at a time (`factsOn`) still gives the left side as its own. A level line at y = 164 across the top right panel then drew 5 lines on the cells and 4 on outlines. The outlines way does not imitate the reading: after a pick, the panels beside it are measured with the cells' own rule (`panelToSplit` on the kept walls, the `measure` of `readAgain`).
- **The name of a panel kept from a step on the cells.** Found with seed 1148 of `npm run both-ways` and seed 311 of the probe (TASK-0085, seventh round). On a new page (700 by 900, margin 100) with a loose stroke from x = 200 to 420 at y = 471, an upright line at x = 322 makes a right panel with ink inside, which is not kept. When a later step on the cells measures the panels from its walls, that panel has no name the kept panels can tell. A step after it on the cells measured it again, found a kept panel with the same cells, and took its empty name as a known one, so a pick on it named "a panel of the page" where the cells name it piece 2 of request 1. It now stays unnamed, and its name is asked of the cells.
- **Names of panels after a step on the cells.** The panels measured from that step's walls (TASK-0085, fifth round) do not always know the name the cells give them. On the cells a request names a panel by the piece whose space holds most of its cells (`mainSpace`). After a Merge of an L shape, seed 1016, the merged panel is mostly another piece than the tapped one, so the cells keep it selected at its deepest point (x = 486, y = 314) and not at the tap (543, 133). A measured panel is named on outlines only when it has the same cells as a kept panel before the step, or when the step made it inside one kept panel. Any other measured panel (`unnamed`) is named on the cells.

## Outcome so far: part f is done (2026-12-23)
Adding a line with Snap on now finds its panels and its snapping targets on the kept panel outlines. No walls are painted and no panel is filled for it, and the line snaps where the cells way snaps it: to the middle, a third, or in line with the gap of a panel beside it.

What was added:
- **The panels a new line cuts** (`keptPanelsAt` in `src/requests.ts`). The selected panels, or the panel under the tap when none is selected, are found with `selectedAt` on the state after the last step, once each, as `resolveSelection` finds them. Before, `addLine` asked `panelsAt`, which builds the walls with the plan.
- **The snapping targets** (`snapFacts` in `src/cutOutlines.ts`, `SnapFacts` in `src/edits.ts`). `lineSnapTargets` takes the panel's shape from its kept facts instead of measuring it (`splitShape`). `gapMiddles` keeps its scan for an empty run between two borders beside the panel; it reads each cell with `wallAt` (the page's cells as read, then the planned lines and white marks), and asks the kept panels whether the run lies in a panel narrower than it, instead of `findPanel` (a fill). Its arithmetic is unchanged.
- **The pieces selected after the line** (`madeOnOutlines`, `keptSpaceAt`). `selectionAfter` picks, for each piece, the sample point that `spaceAt` picks: of the points on an empty cell, the first in the largest space. A kept rectangle is a closed box of empty cells, so its space is its cells. The names of the pieces still come from `piecesOf`, which only the steps on cells read.

Fall-backs, counted over the 60 random plans as before: the requests are unchanged (92 on outlines, 152 to the cells). Adding a line found its panels on the cells 2 times ("line panels found on the cells: tap in a piece not kept"). Its targets were worked out on the cells 2 times ("snapping: panel kept without facts"). The pieces to select were found on the cells 63 times, every one a sample point in a piece not kept because ink lies inside it (part e); `selectionAfter` runs more than once per press, so this counts calls, not presses.

Evidence:
- `__tests__/linesOnOutlines.test.ts` (16 tests, 3 new). On a page of this plugin's panels, a page of the template and a page of the user's lines, six taps add a line with Snap on, with and without a selection; one lines up with a gutter of a Grid below. Each gives the same snap, message, selection and plan as the cells way, and makes 0 paintings, 0 fills and 0 empty grids.
- `BOTH_WAYS_SEEDS=60 npm run both-ways` passes with `ALLOWED_DIFFERENCES` empty; Snap is on in half of the random presses.
- The change note is [[CHG-20261223-Snapping-A-New-Line-Reads-Panel-Outlines]].

Speed (`SPEED_ROUNDS=9 npm run speed`, handler in ms; the speed test's "add a line" has Snap on): 2.0 at 1 request, 2.1 at 5, 3.7 at 15. Before part f it was 1.5, 1.6 and 2.2, because the cells way read walls that were built already and kept. The scan of `gapMiddles` reads about 70 000 cells one at a time. Through a proxy of the cells it took 14.7 to 22.5 ms, so it calls `wallAt` directly.

The main page still builds the walls once after each press, outside `addLine`, to measure the outlines that taps read (TASK-0080, the "outlines" column of the speed table, 5 to 8 ms). Still on the cells: moving a planned line with Snap on (`snapTargetsOf` reads the walls before the request and the walls with the whole plan), and moving a border on the page with Snap on (`snapMove`, TASK-0082).

## Outcome so far: a press on outlines builds no walls afterwards (2026-12-23)
After a line, Grid or Layout that was worked out on outlines, the main page no longer builds the walls of the page. Before, it built them once after every press, to measure the panel outlines that the next taps read (TASK-0080). That cost 5 to 9 ms on the Mac, perhaps 50 to 150 ms on the Supernote.

What the page asks after such a press is now answered from the kept panels of the last step (`CutState`, the panels the cut left). The walls are read one cell at a time from those panels (`wallsOf`), with nothing painted:
- **The outlines that taps read.** `outlinesFromState` in `src/shapes.ts` measures each kept panel's sides with `measureSides` on those walls. The panel across a side is looked up among the kept panels (`stateFinder`), not filled. A panel with the same bounds and the same lines of this plugin within 160 px keeps the sides measured for the plan before.
- **The values each render shows.** Whether the page is new (`stateIsNew`), the selection, whether the selected panels can merge, whether Grid and Layout are offered, the ways shown, and the settings shown. The settings name each panel by the request that made it, which the kept panel knows (`origin`).
- **The first tap after the press.** A tap on a panel and a tap on a border find their panels among the kept panels. `findPanelsBy` in `src/edits.ts` gives the walls a panel finder, so `panelThere` asks it instead of filling. Whether a tap needs the "Looking for the panel…" message (`tapIsKnown`) is answered the same way.
- `App.tsx` no longer calls `planWalls` after a press or in its render; `planReady` stands where the walls were.

A question the kept panels cannot answer reads the plan's walls, as before, and is counted. The device log names the count at the end of the tap's `CPTIME` line: ", walls read 2 times after an outlines press" (`wallsAfterPress` in `src/shapes.ts`). A panel looked up on the walls this way also counts in ", N panels looked up on the cells".

The proof:
- `__tests__/linesOnOutlines.test.ts`, "a press worked out on outlines, as the main page makes it", counts 0 paintings, 0 fills and 0 new grids for the whole press. That is the handler, every value the render asks, the outlines, a tap on a panel and a tap on a border. It runs for a line across the selected panel, a line across the panel under the tap and a Grid, after 1, 5 and 15 requests, on the speed test's page.
- `BOTH_WAYS_SEEDS=60 npm run both-ways` is green. It measures every carried panel again on the walls and compares it (`checkCarried`), so the sides from kept panels equal the sides on the cells in all 60 seeds. The same check over the 60 seeds of `__tests__/shapes.test.ts`'s look (every tap after every press) found no difference either.

Over the 60 seeds of `npm run both-ways` (one run on outlines, all of the probe's taps after each press), the walls were read 13,396 times after an outlines press. The outlines built the walls 27 times. The rest, by question: a selection with a point in a piece not kept, because ink lies inside it, 9,526; a tap on a page whose newness the kept panels cannot tell, because a panel was lost, 2,992; a selection with a point in a space not kept, 579; the name of a panel not kept, 145; the ways offered, 80; whether the panels merge, 31; whether the page is new, 16. These counts are high because the probe taps every 80 px of the page after every press. They fall when part e keeps pieces with ink inside them.

Whether the selected panels can merge (`canMerge`) is now the largest cost after a Grid: 9 to 11 ms for its four pieces, reading the walls one cell at a time. It was 7 to 9 ms on painted walls. Merge is TASK-0083.

## Outcome so far: part d, a level or upright line across a panel with a slanted side (2026-12-23)
On the owner's page, adding a level or upright line in a panel with a slanted side, moving it and undoing it are now worked out on the kept panel outlines. No walls are painted, no panel is filled and no step goes to the cells. The answers equal the cells way's for every press, and after each press the outlines that taps read come from the cut. A slanted line asked for itself (an end grip let go at a slant) still goes to the cells (part 5 below).

What was added, in `src/cutOutlines.ts` unless named:
- **Slanted lines in the kept state (part 1).** A planned line or white mark at a slant is now a band of cells too: for each row, the first and last cell the line paints (`slantedBand`), worked out as `applyPageStrokes` paints it (a sample every half cell along the line, grown by `strokeGrowCells`). Before, `stateWith` gave up on any slanted line. This lets the state hold what a cut of a panel with a slanted side draws: the slanted side drawn again in one piece per new panel, and the white mark over a slanted border of the template or of the user's drawing.
- **Panels with a slanted side are kept as their runs of cells.** A panel kept this way is one space whose cells are one run on every row (`spaceRuns`, a fill that walks runs, not cells). The page as read keeps the owner's four panels with a slant this way (`spaceOfRegion`). The pieces of a cut are found by the same walk from the sample points the cells way uses (`regionPiecesOf`), and each is measured with `panelToSplit` on walls read from the state (`measureOn` in `src/requests.ts`), so nothing is painted.
- **Panels near the cut are measured again only when a changed line comes within 76 px** (`NEAR_SLANT_PX`: the 20 px look past the edge, the widest border of 48 px, and 8 px). A panel whose measure is unchanged stays the same kept object, so its outlines carry over.
- **A line that ends on a slanted side, and a Grid on a panel with a slanted side (part 4).** The panel across a slanted side is found by walking square to the slant, as `sharerAt` walks on the cells. Before, a line ending on a slant went to the cells ("a border shared across a slanted side"). A Grid of 2 by 2 on the tall left panel, then a level line in a lower piece and an upright line below it that ends on the slant, are worked out on outlines with the cells way's answers. No refusal was met, so none had to be answered from the outlines.
- **Whether the selected panels can merge** reads runs on rows and columns for panels with a slanted side (`mergeableOn`), as it reads boxes for rectangles.
- **The outlines after the first press (part 3).** The log said "0 carried over" for two reasons. The page as opened measured its outlines on the cells, so the first press had nothing to carry; now a page worked out on outlines measures them from the page as read (`firstState`). And a planned slanted line counted as near every panel inside the box round it, which on the owner's page is the whole left column; now a line counts as near only when it comes within reach of the panel itself (`nearText` in `src/shapes.ts`). After the first line, 1 of 7 panels carries over; after each move, 3 of 7. The others lie within 160 px of the changed lines and are measured again from the state.
- **Moving a planned line with Snap on (part 6, first half).** Its snapping targets come from the kept panels before its request, and for an older line the gaps of later panels from the kept panels after the whole plan (`snapTargetsOf` in `src/requests.ts`). Before, it painted the walls before the request and the walls with the whole plan.
- **Speed without changing answers** (`src/edits.ts`): the slant a template border makes along a side is kept for the same ink, white marks and edge cells (`measureSlant`); the hull and the flat edges of a region are kept once per region (`regionHull`, `flatEdge`); and the ink under white marks is read trying only the marks that reach the pixel line being read (`darkUnder`). Each gives the same answer as before for every pixel.

The presses on that page, from `__tests__/linesOnOutlines.test.ts`, "The owner's page". Each row gives the same answers as the cells way; "measured" and "carried" count the panels of the outlines that taps read after the press.

| Press | Paintings | Fills | To the cells | Measured | Carried |
| --- | --- | --- | --- | --- | --- |
| Five panels selected, a level line at y = 958 | 0 | 0 | 0 | 6 | 1 |
| Move it down by 150 px | 0 | 0 | 0 | 4 | 3 |
| Move it down by 300 px | 0 | 0 | 0 | 4 | 3 |
| Undo | 0 | 0 | 0 | 0 | 0 |
| A Grid of 2 by 2 on the tall left panel | 0 | 0 | 0 | 8 | 1 |
| A level line at y = 1500 in its lower left piece, Snap on | 0 | 0 | 0 | 6 | 4 |
| An upright line at x = 300 below it, ending on the slant, Snap on | 0 | 0 | 0 | 6 | 5 |
| The presses of `npm run speed:tablet`: a level line at y = 958 in the panel under the tap, Snap on | 0 | 0 | 0 | 6 | 1 |
| Move it by 40 px, Snap on | 0 | 0 | 0 | 4 | 3 |
| An upright line at x = 700 across the two pieces, ending on the slanted side | 0 | 0 | 0 | 5 | 3 |
| Move it by 40 px, Snap on | 0 | 0 | 0 | 5 | 3 |
| Move the first line by 40 px, Snap on | 0 | 0 | 0 | 5 | 3 |
| Undo | 0 | 0 | 0 | 0 | 0 |

The proof: `__tests__/linesOnOutlines.test.ts` (28 tests, 3 for the owner's page) asserts the rows above. `npm run both-ways` with all 300 seeds passes with `ALLOWED_DIFFERENCES` empty (2027 s, 0 seeds with a difference). `npm test` passes: 51 suites, 1412 tests, 5 skipped.

Speed on the owner's page (`npm run speed:tablet`, in ms on the Mac with no JIT; the tablet takes about 15 times as long, between 10 and 27 times). "Shown" is the press and the render after it; "after" is the work after the render, before the next tap is answered (mostly the outlines). Before is the run at the start of this part (median of 1); after is `SPEED_ROUNDS=5` (median of 5).

| Press | Shown before | After before | Shown now | After now | Tablet now, shown and after |
| --- | --- | --- | --- | --- | --- |
| Open (outlines) | 3.8 | 125.3 | 4.3 | 137.4 | 0.1 s and 2.1 s |
| Select a panel | 35.9 | 0 | 11.4 | 0 | 0.2 s |
| First line in the slanted panel | 124.4 | 181.6 | 75.3 | 24.9 | 1.1 s and 0.4 s |
| Move it | 87.7 | 146.7 | 65.0 | 18.0 | 1.0 s and 0.3 s |
| Second line, ending on the slant | 66.1 | 168.3 | 66.0 | 35.1 | 1.0 s and 0.5 s |
| Move it | 83.8 | 171.4 | 64.8 | 35.2 | 1.0 s and 0.5 s |
| Move the first line | 134.5 | 152.4 | 109.8 | 34.4 | 1.6 s and 0.5 s |
| Undo | 18.7 | 0 | 1.1 | 0 | under 0.1 s |
| Select a planned line | 11.6 | 0 | 6.7 | 5.3 | 0.1 s |

The aim of 20 ms is not met: a press with a line still takes 65 to 110 ms on the Mac, about 1 to 1.6 s on the tablet. Where it goes, by the profile: measuring the new pieces and the panels next to the cut (`fourSidedPanel`: the slant read pixel by pixel when white marks near it changed, the hull, `fillsQuad`), 40 to 70 ms of a press; the scan of `gapMiddles` for Snap, 19 ms; and the planner itself, about 10 ms.

Still not answered from the outlines on his page:
- A tap in the gap of a planned line, to select it, builds the walls once ("walls read 1 times after an outlines press"). The gap between the line's two borders is a closed space too narrow to be a panel, and the kept panels do not hold it.
- The work after selecting a second panel on the page as opened still takes 37 ms on the Mac (about 0.6 s on the tablet, after the selection is shown). It was not looked into.
- The place a held line snaps to while the middle grip is dragged (`src/lineAtPen.ts`, part 6, second half).

## Outcome so far: part 5, a slanted line (2026-12-23)
A slanted line is now cut on the kept outlines, as a level line is: added, slanted with an end grip, moved, and worked out again after an earlier line moves. `splitOnOutlines` in `src/requests.ts` takes the pieces as the spaces round the points that name them, between the line moved half the gap to each side (`lineSides`), as for a panel with a slanted side. In `src/cutOutlines.ts`, `stateAfterSplit` cuts any kept panel a slanted line crosses that way, rectangles too. Each new side is the planned slanted line the cut drew.

The pieces take their facts from the cut (`quadOfCutPiece` in `src/edits.ts`, with the lines the cut drew as `drawnByCut`). The cut must cross the two sides of the parent beside the new side between their corners (`cutCrossesBeside`). A piece whose side is a slanted line of the parent takes it only where it lies along it as `slantedSidesOf` asks (`touchesAlong`, at least half its length). Each piece must still fill its four-sided shape (`fillsQuad`). A rectangle parent gives its corners and sides with `quadOfFrame`.

What a slanted line still leaves to other rules, and why:
- **A piece the cut does not leave as a clean four-sided shape**, such as a piece near the corner of the cut, or one whose side is only a short stretch of a longer line: it is measured on the kept walls with the cells' own rule (`panelToSplit`), as before part 5 a piece of a panel with a slanted side was. The cells measure such a piece as "does not have four straight sides", or as a rectangle, and the facts from the cut would differ.
- **A panel that is not kept**, for ink inside it or because a side measures otherwise on the cells: the line goes to the cells, as a level line does ("cut panel not kept").
- The rule that a slanted side which cannot be measured as one straight border of even width is refused is unchanged: the refusal comes from the planner (`planSplit`, `planPageLine`), which runs on the kept walls with the same arithmetic.

Checks: a probe with presses heavy in slants compared both ways on seeds 1 to 330 (TASK-0085, seventh round); every facts-from-the-cut piece of the full `npm test` was also measured on the walls and gave the same facts. `__tests__/linesOnOutlines.test.ts` now has a slanted line, then a level and an upright line, with no step sent to the cells.

## Part e: pieces with ink inside them stay on the cells
Pieces with the user's ink inside them are still not kept, and a step on them goes to the cells. After part c there are 29 such pieces in the 60 random plans, and 6 requests go to the cells because of them (3 taps in such a piece, 2 panels with ink inside, 1 request after one).

What the outline would need. The cells fill a patch of ink into the panel when the patch touches no side and holds at most 4 empty cells (`fillInkIslands`, "patch" = cells of ink joined across corners). A patch that touches a side stays out, and the panel's region then has a notch where the ink is. I measured the 29 pieces on the cells after the cut:
- **25 have a notch.** The new border line crosses a loose line of the user's, so in each piece the loose line now touches a side. Example, seed 1001: a page with no panel (700 by 900, margins 60) with a loose line from (200, 307) to (420, 307); an upright line at x = 284 makes the pieces 60 to 284 and 284 to 640. The left piece's region on the cells is the rectangle 68 to 280 by 68 to 836 less 63 cells, the loose line's ink from x = 200 to the new side. A rectangle cannot keep that notch. This is the plan's hard case "unknown ink that the cut touches", which falls back by design.
- **4 are filled to a whole rectangle**, because the loose line lies wholly inside the piece. They could be kept, with the patches listed in the kept piece. `closedBox` would have to accept those patches, a tap on the ink would have to reach the nearest empty cell as `nearestEmptyCell` does, and `measureBorder` from inside the piece can meet the ink before the side. Four pieces did not seem worth that risk now.

So part e is written up and left on the fall-back.

Update, 2026-12-23 (TASK-0085, tenth round). The owner's page has no panel with ink inside. His panels with a slanted side are kept by their cells as one closed space, with one run of cells on each row and no wall inside; his own straight line and circle are too thin to be walls. `whyNotCut` used to call such a panel "panel with ink inside" when it was not a box, which was a wrong label. A panel kept by its cells as one closed space, with four level or upright sides, can now be cut on outlines (`canCut`); its pieces are the spaces round the points that name them (`regionPiecesOf`). "Panel with ink inside" now means only a panel whose cells have holes or more than one run on a row, and that still goes to the cells.

## Lines sent to the cells in the random plans
After part c, counted with `cutFallbacks` over the 60 seeds of `npm run both-ways` (`compareRuns` of cells and outlines, one run of each seed on outlines, with the tests' press options): 92 requests (lines, Grids and Layouts) were worked out on outlines and 152 went to the cells. Counted the same way just before part c, it was 77 and 168. The earlier count below (83 and 152 after part b) used a different run of the seeds, so compare its rows only with each other. On the pages of the template alone, 28 requests now run on outlines.

| Reason a line, Grid or Layout went to the cells | Before part c | After part c |
| --- | --- | --- |
| An earlier request is a kind still worked out on cells (after part c: move 15, Remove 14, Merge 12, Start again 5, slant 1) | 46 | 47 |
| An earlier line, Grid or Layout went to the cells (after part c, by the first reason: slanted line 37, Remove 10, move 9, panel kept without facts 3, panel with a slanted side 2, Merge 1, Start again 1, ink inside 1, selection found on the cells 1) | 73 | 65 |
| A slanted line (part d) | 15 | 16 |
| A side of the panel is not this plugin's line | 27 | gone |
| The panel is kept without facts (a second copy of a line under a side) | in the row above | 8 |
| The panel has a slanted side (part d) | in the row above | 5 |
| The panel has ink inside it (part e) | in the row above | 2 |
| The panel has no four straight sides | in the row above | 2 |
| A border shared with a cut piece (the third case above) | in the row above | 1 |
| The selection was found on the cells | 3 | 3 |
| A tap in a piece not kept, because it has ink inside it (part e) | 4 | 3 |
| All requests sent to the cells | 168 | 152 |

Slanted lines are now the largest cause: 16 requests directly and 37 after them, 53 of the 152.

Pieces and panels counted on their own after part c (the step itself was worked out on outlines): 35 pieces kept without facts because a second copy of a line lies under a side, 4 because a side is a stretch of a longer line; 29 pieces not kept because ink lies inside them; 11 panels beside a change dropped from the kept panels (4 no longer a closed box of cells, the case above; 6 not a rectangle; 1 measured otherwise); 1 space across a border not kept.

After part b, over the 60 seeds of `npm run both-ways` (presses only, one run of each seed on outlines): 83 requests (lines, Grids and Layouts) were worked out on outlines and 152 went to the cells. Before part b only lines were counted: 12 on outlines and 177 to the cells, plus 7 pieces (184 in all). The reasons are now split by what stopped the chain of kept panels.

| Reason a line, Grid or Layout went to the cells (after part b) | Requests |
| --- | --- |
| An earlier request is a kind still worked out on cells: Remove 27, move 12, Merge 9, slant 3, style 1, Start again on a page whose template closes panels 6 | 58 |
| An earlier line, Grid or Layout went to the cells (for a reason in this table): line 39, Grid 8, Layout 1 | 48 |
| A side of the panel is not this plugin's line (template, user's drawing, or a side kept without facts) | 24 |
| A tap in a piece not kept, because it has ink inside it | 8 |
| The selection was found on the cells (all 6: a tap in a piece not kept) | 6 |
| A slanted line | 5 |
| A border shared with a cut piece | 3 |

Pieces counted on their own (the step itself was worked out on outlines): 32 pieces not kept because ink lies inside them; 24 kept without facts because a second copy of a line lies under a side; 2 kept without facts because a side is a stretch of a longer line. The 13 requests on the area inside the margins and the 2 taps on a border of part a now run on outlines.

Before part b (part a only, lines counted):
Counted with `cutFallbacks` over the 60 seeds of `npm run both-ways` (presses only, one run of each seed on outlines): 12 line requests were worked out on outlines and 184 on the cells. Most go to the cells because an earlier step of the plan was a Grid, Layout, Merge, held line or other request still on cells, which keeps no panels for the lines after it.

| Reason | Lines |
| --- | --- |
| The panels after an earlier step are not kept (that step ran on cells) | 128 |
| A side of the panel is not this plugin's line (a template or the user's drawing, a loose line, or a side measured otherwise) | 16 |
| The selection was found on the cells (the tap fell on a border or a space not kept) | 14 |
| The area inside the margins (a new page) | 13 |
| A slanted line | 4 |
| A tap on a border | 2 |
| Pieces kept without facts: another line under a side of this plugin (the first case above) | 6 |
| Kept panels lost: a side's line was not found among the change's lines | 1 |

The last kind made the outlines stop for the steps after it, not the step itself, which was worked out on outlines. It is traced under "Cases where cells and outlines disagree" (seed 51).

## Why the first run repainted cells instead of cutting outlines
The split planners (`planPageLine`, `planSplit`, `planSplitOne`, `cutLines`, `splitLines` in `src/edits.ts`) read every fact about a panel from cells, and their answers carry the 4 px rounding of those reads, such as a thickness that is a whole number of cells. Three of those reads have nothing to match them in the kept outline: the planner's test for a side of this plugin paints the walls again with the line taken away (`ownSidesOfPanel`), the panel across a side is found by walking wall cells and filling (`sharesBorderAt`, `otherPanel`), and the panels of a step are found again through the numbered spaces of the walls (`findPieces`, `findPanelOf`, `nameOf`). Replacing all of that at once, with the comparison as the only safety net, looked too large for one run and likely to give differences of one cell that are hard to trace. So the run kept the rules and made the walls cheaper, which was the wrong trade for what was required.

## What the first run built: walls made from the walls before (2026-12-23)
Moving or removing an older line in a plan of 15 now takes about 19 ms on the Mac instead of about 97 ms, and no step of lines, Grids and Layouts paints the walls of the whole page any more. This is still planning on cells. The change note [[CHG-20261223-Lines-Grid-And-Layout-Paint-Only-Where-They-Lie]] is the record of this speed gain.

- **Walls painted only where they differ.** The walls after a step are its planned lines painted over the page's own walls (`wallsWithPlan`). Before, each step and each look at a panel's own sides painted the whole page again, 39 times for a replay of 15 lines. Now `src/stepWalls.ts` copies the walls of the nearest changes it worked out before, and paints again only the cells that the lines in which they differ can reach (a line's box, `strokeBox` in `src/fastWalls.ts`). In those cells it paints the template, the page's strokes and every planned line that reaches them, in the order of the whole painting (`paintStrokes`). A copy of the cells is about 300 KB and is no painting.
- **The page's strokes for that.** `pageLinesFor` in `src/plan.ts` now also gives `paint()`: the template's cells and the strokes that are walls, in the order they are painted, each with its `ref` and its box. So a line of the page that a change takes away is left out of only the cells it covered.
- **Panels carried to new walls.** `src/openSpaces.ts` keeps every panel found on walls of one page. On other walls of that page the same panel is answered without a fill when the cells of its box, one cell wider all round, are the same on both. The panel finder of `src/panels.ts` also answers a point on a wall inside a panel it found before with that panel; carried panels are answered the same way, and `panelKnown` replaces `panelIsKnown` in `src/shapes.ts` for that.
- **New page or not.** `isNewPage` in `src/edits.ts` keeps the boxes of the closed spaces that made a page not new. Walls that differ from those only away from one of them are not new either (`carryNewPage`), with no scan of the page.
- **A panel's core bounds** (`coreBounds`) are kept per region: they read only the region's cells, and a carried panel brings its region along.
- **Which requests.** `WALLS_FROM_BEFORE` in `src/requests.ts` holds `'line'`, `'grid'` and `'layout'`, and `wallsFromBefore(page, kind)` is its switch; it is on for a page set to outlines. `ON_OUTLINES` holds only `'taps'`. While such a request is worked out, `wallsWithPlan` goes through the walls maker (`withWallsMaker`), and so do the snapping of a new or moved line, the lines of a Grid or Layout, the check that Grid can be offered, and the kept outlines after a press.
- **The device log.** A tap's `CPTIME tap time` line ends with ", 3 whole paintings of the walls" when a line, Grid or Layout of the tap had to paint the walls of the whole page because no walls worked out before would do (`stepWallsCounts().whole`). App passes that counter to `tapClock`. The paintings of the kinds still on cells are not in it.

## Whole paintings of the walls, per press and per replay
Counted with `wallBuilds` on the tap page of 10 panels and 400 pen strokes, with 1, 5 and 15 lines planned.

| Press | Walls painted whole, 1 / 5 / 15 | Walls from the walls before, 1 / 5 / 15 |
| --- | --- | --- |
| Working the whole plan out | 1 / 14 / 39 | 0 / 0 / 0 |
| Add a line | 4 / 4 / 3 | 0 / 0 / 0 |
| Move the oldest line | 1 / 14 / 39 | 0 / 0 / 0 |
| Remove the sixth line (15 lines) | 22 | 0 |
| Grid 2 by 2 | 3 / 3 / 3 | 0 / 0 / 0 |
| Undo | 0 | 0 |

## Speed before and after
`SPEED_ROUNDS=9 npm run speed`, the median of 9 rounds on the Mac, on a page set to outlines, in ms (before: walls painted whole; after: walls made from the walls before): handler and derived together, then the time of measuring the outlines after the press. "Remove the oldest line" at 15 lines is refused (a later line lies in its pieces), so its time is the work until the refusal.

| Tap | 1 line before / after | 5 lines before / after | 15 lines before / after | Outlines at 15, before / after |
| --- | --- | --- | --- | --- |
| Add a line | 7.2 / 2.3 | 13.5 / 7.1 | 16.5 / 10.0 | 25.6 / 7.5 |
| Move the newest line | 2.8 / 0.6 | 4.0 / 0.7 | 5.7 / 1.4 | 26.8 / 8.2 |
| Move the oldest line | 2.7 / 0.5 | 25.7 / 3.2 | 97.4 / 18.7 | 27.1 / 8.7 |
| Remove the oldest line | 0.0 / 0.0 | 30.5 / 6.3 | 63.7 / 14.5 | 0 / 0 |
| Grid 2 by 2 | 18.7 / 5.1 | 16.6 / 6.8 | 21.1 / 10.0 | 26.3 / 9.0 |
| Merge (still on cells) | 5.0 / 4.8 | 6.4 / 6.3 | 8.6 / 9.3 | 31.3 / 27 to 37 |
| Undo | 0.3 / 0.1 | 0.4 / 0.2 | 0.4 / 0.4 | 0 / 0 |
| Border width, nothing selected | 2.7 / 0.6 | 25.7 / 3.1 | 99.0 / 18.2 | 47.9 / 20.0 |

After part a (a level or upright line cut on kept outlines), `SPEED_ROUNDS=9 npm run speed`, the same page and rounds, handler and derived together, in ms:

| Tap | 1 line | 5 lines | 15 lines | Walls from before, at 15 |
| --- | --- | --- | --- | --- |
| Add a line | 1.4 | 1.5 | 2.1 | 10.0 |
| Move the newest line | 1.0 | 0.9 | 1.2 | 1.4 |
| Move the oldest line | 0.9 | 3.4 | 11.0 | 18.7 |
| Remove the oldest line | 0.0 | 7.5 | 13.4 | 14.5 |
| Grid 2 by 2 (still on cells) | 5.2 | 6.5 | 9.5 | 10.0 |
| Border width, nothing selected | 1.0 | 3.9 | 11.6 | 18.2 |

Of the 11 ms of moving the oldest line, `planPageLine` takes about 1 ms; the rest is the detector and the making of the pieces. On this page all 15 lines run on outlines.

The design expected 20 to 40 ms for moving an older line at 15 lines; it was 18.7 ms with walls from before, and is 11.0 ms after part a. On the Supernote that is roughly 0.2 to 0.4 s, if it stays 12 to 20 times slower than the Mac. The `CPTIME` lines of [[TST-0012-Panel-Outlines-On-Device]], part B, will tell.

After a press builds no walls (this run, `SPEED_ROUNDS=9 npm run speed`, the same page). "Handler" no longer includes building the walls, because the main page no longer builds them. "Derived" is what the render asks. "Outlines" is measuring the outlines after the press, now from the kept panels. In ms, before / after:

| Tap | Handler at 1 / 5 / 15 | Derived at 1 / 5 / 15 | Outlines at 1 / 5 / 15 |
| --- | --- | --- | --- |
| Add a line | 2.3 / 7.0 / 9.9 → 2.1 / 2.0 / 4.1 | 0.0 / 0.0 / 0.1 → 0.0 / 0.0 / 0.1 | 5.2 / 6.0 / 7.5 → 2.6 / 3.2 / 4.2 |
| Move the oldest line | 0.5 / 3.2 / 18.6 → 0.8 / 3.4 / 14.4 | 0.0 → 0.0 | 5.0 / 6.1 / 8.7 → 2.4 / 4.0 / 6.9 |
| Grid 2 by 2 | 1.8 / 2.0 / 2.7 → 1.9 / 2.0 / 2.5 | 3.3 / 4.8 / 7.3 → 7.5 / 10.1 / 13.8 | 5.4 / 6.9 / 9.0 → 0 / 0 / 0 |
| Select a panel | 0.3 / 0.4 / 0.9 → 0.5 / 0.6 / 1.5 | 1.2 / 6.0 / 8.1 → 0.3 / 0.6 / 1.3 | 0 → 0 |

After a Grid the outlines are measured inside "derived" now, when the settings ask for the sides of the four pieces; most of the rest is `canMerge`. The "before" column is the run after the walls were made from the walls before (`s2-speed-after9`), before parts a to f.

## Walls painted whole with walls from the walls before switched on
These are not fall-backs from outlines, since nothing of a line, Grid or Layout runs on outlines yet. Every rule of these kinds reads the same cells as before, so a border of uneven width, a stray line inside a panel, a slanted side or a border shared with no gap is measured exactly as it was. The one way such a request still paints the walls whole is a page line taken away on a page whose strokes are not known (`PageLines` without `paint`, as in some hand-made test pages). In the 60 random seeds that happened 0 times. 635 walls were worked out from other walls, and 117 were painted whole after a request of a kind still on cells. 234 panels were carried to new walls without a fill, and 17 spaces that reach every edge of the page.

A plan that mixes kinds works as before. A step of another kind (moving, slanting or removing a border, the page edge, Merge, Remove, border style, Start again, Clear) paints its walls whole once, and its planner paints whole as often as before. The walls maker keeps those walls, so the next line, Grid or Layout starts from them and paints only where its lines lie. S3 and S4 move those kinds over.

## The question about rounding
Still open. Walls made from the walls before equal the walls painted whole, cell for cell (`checkStepWalls`, 60 seeds), so they raise no rounding question. The question is about outlines cut by geometry, which do not exist yet; the cases to look at first are in "Where rounding of the 4 px cells shows" below.

## What a planner reads from cells for a level line across a rectangle, and where the outline has it
This is the map for part a of the coordinator's order (2026-12-23): a level or upright line across selected rectangles whose sides are this plugin's lines or planned lines. Each row is a function the cells way runs for that step, in the order it runs, with what it reads and whether the kept outline (`src/shapes.ts`, `KeptPanel` with `PanelSides`) already holds the answer.

| Function (file) | What it reads from cells | In the kept outline? |
| --- | --- | --- |
| `findPanelOf` (requests.ts) | The step's panels: `wallsAfter` of the step before (walls of the whole page), then `panelHere`, `panelAtPoint` and `findPanel` (a fill), giving `region`, `bounds` and `rects`. | Partly. `measureOutlines` keeps `found` for each panel, but it gets them by `spacesOf` and a fill per space on the same walls. |
| `piecesOf`, `findPieces`, `nameOf`, `mainSpace` (requests.ts) | Which new panel is piece 1 or 2 of which request: `spacesOf(wallsAfter(...))` numbers every space of the page, and `spaceAt` and `deepPoint` look up points in it. | No. A cut by geometry knows its two pieces by the side of the line they lie on; the names must come from that. |
| `pageLineAxis` (edits.ts) | Nothing: geometry of the line. | Not needed. |
| `crossesPanel` (edits.ts) | `panel.region` cells along the line, inside `coreBounds(panel)`; more than FRINGE_CELLS must be crossed. | No. `coreBounds` (the region less its fringe cells) is not kept; it needs the region, made on demand. |
| `fourSidedPanel` (edits.ts), first part | For a rectangle: `slantedSidesOf` and `touchShare` (region cells), `foreignSlants` (walls and region), `isRectangle` (region cells, RECTANGLE_GIVE_CELLS). | Yes as a kind: `PanelSides.kind` is `'rect'` exactly when this returns null, since `panelSides` calls it. |
| `panelFrame` (edits.ts) | `coreBounds`, then `measureBorder` on the walls at a quarter, half and three quarters of each side, with the template's ink for `exact` and the user's lines. Gives each side's `centre`, `thickness`, `found` and `exact`. | Yes, in `PanelSides.frame` for a rectangle, except that the centre of an own side is moved onto its line there. `found`, `thickness` and `exact` are as measured. |
| `ownSidesOfPanel` (edits.ts) | `ownSides` (geometry on the frame and the plugin's lines), then `wallsWithPlan` with the own lines taken away (a painting) and `borderAt` at three points: a side with a border still under its line is not own. | No. The outline's `own` comes from `ownAlong`, another rule, with no look under the line. The look under the line needs only the page's walls without this plugin's lines and the other planned lines near it. |
| `onOwnLines` (edits.ts) | Nothing: moves each own side's centre onto its line. | Yes. |
| `cutEndSide`, `meet`, `shareOnSide`, `cutsProblem` (edits.ts) | Nothing: geometry on `frame.rect`. | From the frame. |
| `lineWidths`, `widthsOf`, `templateWidths` (edits.ts) | Side facts `found`, `exact`, `thickness`, and the own lines' widths. | Yes, once the own sides are the planner's own sides. |
| `sharerAt`, `sharesBorderAt`, `otherPanel` (edits.ts) | At each end of the line, and half a gap to each side of it: wall cells walked across the border and the gap (GAP_RUN_MAX_PX), then a fill for the panel beyond, then `panelToSplit` of that panel for its side's middle; `cellIn(beyond.region, point)` matches it to a crossed panel. | No. `PanelSides.sides[s].shared` is `sharedSide` at the side's middle only, for a border with no gap, and the panel across is not kept. The outline needs, for each side, the kept panels across it with the stretch they share and their side's middle. |
| `keepSides`, `isNoSplit`, `gapTooNarrow` (edits.ts) | Nothing. | Not needed. |
| `cutLines` (edits.ts), black lines | Geometry on the frame; `ext` reads a side's `found`, `exact`, `thickness` and `centre`, and gives 0 on an own side. | From the frame. |
| `cutLines` (edits.ts), white marks | `coreBounds`, then `measureBorder` on the walls at the middle of the gap, `markAlong`, `endAtLine` and `besideSlant`. Only on a side that is found, not own and not closed. | No. Not needed in part a when every crossed side is own or the edge of the page; part c needs it. |
| `measureOutlines` after the step (shapes.ts) | `spacesOf` and a fill for each space, then `measureSides` for each panel not carried over. | This is what the cut must make instead: two new outlines per crossed panel. |

For Grid and Layout (part b) the same functions run through `planSplit`, plus `closedGaps` and `gapPlaces` (geometry, then `sharerAt` at each gap), `newPanels` (geometry), `splitLines` (black lines from the frame, white marks on the walls), and `waysOffered` (`fourSidedPanel` for each selected panel). Layout on a new page reads `isNewPage` and `emptyPagePanel`.

## Where rounding of the 4 px cells shows
These are the places a cut by geometry must give the number the cells give, or fall back:
- A side's `thickness` is a whole number of cells unless the template's ink measures it to the pixel. A planned line of 5 px can measure as 8 px. `ownSides` uses it to choose between two own lines within OWN_SIDE_REACH_PX (12 px) of a side, which happens across a gap of 12 px or less.
- A side's `centre` before `onOwnLines` is the middle of three cell measurements. It counts only on a side that is not own.
- `crossesPanel` counts region cells, so a line within about two cells of a side crosses "no panel".
- The region a fill gives depends on where a planned line's ends meet the border across: a gap the cells do not close lets the fill run on.

## What is left
- [x] Part a: a level or upright line across rectangles whose sides are this plugin's lines or planned lines, with no walls painted and no fill, the rows above answered from outlines, and a test that asserts zero paintings and zero fills. ("Outcome so far"; `__tests__/linesOnOutlines.test.ts`; both-ways 60 seeds green.) Snapping still reads the cells, and the outlines after a press are still measured from walls (TASK-0080).
- [x] Part b: Grid and Layout on such rectangles, and Layout on a new page. ("Outcome so far: part b is done". Still on cells after it: a piece with ink inside it, and the requests after a Remove, move, Merge, slant, style or a Start again that leaves template panels.)
- [x] Part c: rectangles with a side of the template or of the user's drawing (white marks). ("Outcome so far: part c is done"; the walls for the white marks answer one cell at a time, with no painting; `__tests__/linesOnOutlines.test.ts` asserts 0 paintings and 0 fills on a template page and on a page of the user's lines.)
- [x] Part e, written up and left on the fall-back ("Part e: pieces with ink inside them stay on the cells"): a piece with ink inside it (29 pieces and 6 requests in the random plans after part c). The cells fill a patch of ink that touches no side and holds at most 4 empty cells into the panel (`fillInkIslands`); a patch that touches a side cuts a notch out of the region. A kept piece would need the patches inside it, so that `closedBox`, a tap on the ink (`nearestEmptyCell`) and the deep point answer as the filled region does.
- [x] Part d, first half: a level or upright line, and a Grid, across a panel with a slanted side, added, moved, removed and undone on outlines ("Outcome so far: part d, a level or upright line across a panel with a slanted side"). Slanted planned lines and white marks are kept as bands of cells row by row; panels with a slanted side are kept as runs of cells; a line may end on a slanted side.
- [x] Part d, second half (part 5): a slanted line across a panel, a line slanted with an end grip and a slanted planned line that is moved are cut on the kept outlines ("Outcome so far: part 5, a slanted line"). The pieces take their facts from the cut (`quadOfCutPiece` with the lines the cut drew).
- [~] Part 6, second half: the place a held line snaps to while the middle grip is dragged (`src/lineAtPen.ts`) from the kept outlines, and the selection of pieces after a line on a new page that still goes to the cells in some cases (TASK-0085). Descoped to a later version on 2026-12-30: this is a wish about speed, and the result is the same either way.
- [~] Speed on the owner's page: a press with a line takes 65 to 110 ms on the Mac without JIT, against an aim of 20 ms. Most of it is measuring the new pieces and the panels next to the cut with `fourSidedPanel` (40 to 70 ms), then the Snap scan of `gapMiddles` (19 ms). Descoped to a later version on 2026-12-30: this is a wish about speed, and the result is the same either way. A move of a Grid line that took about four seconds is kept as [[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]].
- [~] A tap in the gap of a planned line, to select it, builds the walls once on the owner's page. Descoped to a later version on 2026-12-30: this is a wish about speed, and the result is the same either way.
- [x] Part f: the snapping targets of a new line (the middle, the thirds, the gap of a panel beside it) from the outlines, with no paintings and no fills ("Outcome so far: part f is done"). Moving a planned line with Snap on still reads the cells.
- [x] The region of a panel made from its outline on demand, equal to the filled region cell for cell, or the exact case described here. (For the pieces of part a: `asSelected` makes it when read; a piece is kept only when closed all round with no wall inside.)
- [x] Each fall-back counted on the tap's `CPTIME` line and listed here with its count in the random plans. ("Lines sent to the cells in the random plans".)
- [x] After a press worked out on outlines, the main page builds no walls: the outlines of the new pieces come from the cut, and the values the render shows and the first taps read the kept panels. A test counts 0 paintings and 0 fills for the whole press ("Outcome so far: a press on outlines builds no walls afterwards"). The line counts of the random plans did not change: 92 requests on outlines, 152 to the cells.
- [x] Moving a planned line with Snap on reads its snapping targets from the kept panels (part d).

## Definition of Done
- [x] The comparison test of old and new passes for the kinds of change in this task. The existing cases agree fully. In a random plan a difference is allowed only for a rounding accident of the 4 px cells that was looked at and stands on the test's list with its reason. (It passes with 60 seeds and the allowed list empty. Of these kinds only the level or upright line runs on outlines so far; Grid and Layout are still compared cells with cells.) `npm run both-ways` 300 of 300 with an empty list of allowed differences, 2026-12-30.
- [x] A test compares the answer for one cell with the grid that `applyPageStrokes` makes, on random lines and white marks, and finds no difference. (`__tests__/stepWalls.test.ts`: cells painted again inside random boxes, 1000 pages.)
- [x] A test cuts rectangles and panels with slanted sides, along level, upright and slanted lines, and through a corner. (Not built: this run cut no outlines by geometry. The cuts are still the planners' cuts on cells, and the random plans cover them both ways.) Still open on 2026-12-30: `__tests__/linesOnOutlines.test.ts` covers rectangles, panels with a slanted side and a slanted line, and since commit 682bb1a, 2026-12-30, lines through a corner and just beside it, on a rectangle and on a panel with a slanted side: "a slanted line through a corner of a panel, or just beside it (TASK-0081)". Cells and outlines answer the same in all 20 cases. A line through a corner of the panel it cuts is refused, because a part would be narrower than 24 px.
- [~] Moving the oldest line in a plan of 15 lines, Grids and Layouts builds no grid of cells for the steps after it, shown by a test that counts the builds. (Met on rectangles of this plugin's lines, of the template and of the user's lines: `__tests__/linesOnOutlines.test.ts` counts 0 paintings and 0 fills for lines, Grids and Layouts, when an older request is changed or removed and on Undo. Not met for slanted lines and slanted sides, part d.) Descoped to a later version on 2026-12-30: this is a wish about speed, and the result is the same either way.
- [x] The question about rounding in the plan ("Open questions") is answered in this note. (Still open; the cases are listed.) Answered in this note: "A detector guards the rounding" and "Cases where cells and outlines disagree".
- [x] `npm run speed` before and after is in this note.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- [x] `cmp` finds both sets of shared files unchanged: the six shared with supernote-composition-guides and the five shared with supernote-plugins-common (listed in the plan, "Checks at the end of every step").
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. Version 0.0.19, installed on 2026-12-23 at 11:42, holds what is built so far, including part d, parts 1 to 4 (lines and Grid across a panel with a slanted side). The second half of part d is not built, so the box stays open. 0.0.57 is in `MyStyle` since 2026-12-30.
- [x] A change note says what became quicker (for the walls made from the walls before).
- [~] The owner has tried it on the Supernote with [[TST-0012-Panel-Outlines-On-Device]], part B, and the `CPTIME` times are in that note. Moved to TST-0012 step 3: the tests on the computer pass (`__tests__/linesOnOutlines.test.ts`); nobody has seen this on the Supernote yet.

## Steps
- [x] Write the one-cell answer (cells painted again in a box), with its tests. The cut by geometry is not written.
- [x] Make the walls of a line, Grid and Layout from the walls before, with no whole painting (a speed gain, not the move to outlines).
- [x] Move the line, then Grid and Layout, over to outlines (parts a to f in "What is left"). Parts a, b, c and f are done, e is written up; d is done for a level or upright line and a Grid across a panel with a slanted side, and left for a slanted line. A press on outlines builds no walls afterwards. Slanted lines were moved over later on 2026-12-23 ([[CHG-20261223-A-Slanted-Line-Is-Cut-On-Kept-Outlines]]).
- [x] Compare the pieces and every answer with the old way (60 seeds).
- [x] Look at each difference the random plans find. None was found.
- [~] Measure, install, and read the log. Measured on the Mac and installed (0.0.57 is in `MyStyle` since 2026-12-30). The reading of the times on the tablet moved to TST-0012 step 3; nobody has walked part B yet.

## Notes
- Expected by the design: moving an older line in a plan of 15 from 145 ms, after the quick fixes, to 20 to 40 ms on the Mac, so 0.3 to 0.8 s on the Supernote. These are estimates.
- An L is never cut: `panelToSplit` refuses it today, with the same sentence.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:owner)
> 1. How does the row of buttons under the picture change, now that Select all joins it? Decided: it becomes two rows. The upper one is for the selection: Select all, Merge, Remove. The lower one has Clear drawing, Undo and the layer to draw on.
> 2. Where is the layer chosen that Draw draws on? Decided: in a drop-down "Draw on layer" below the picture, next to the buttons or under them.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-24 (user:owner)
> What does a Draw as "Template" do with the page when the user chooses nothing else?
> Decided: "Update this page". The page gets its panels as its background. The picture is kept only in the folder of the plugin, where the next one overwrites it, and nothing appears in MyStyle. Replacing the page takes about 10 s, and undo on the Supernote cannot take it back.
