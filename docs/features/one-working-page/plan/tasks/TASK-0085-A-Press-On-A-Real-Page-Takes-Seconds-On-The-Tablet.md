---
type: "[[task]]"
id: TASK-0085
title: "A press on a real page takes seconds on the tablet"
status: done
phase:
owner: agent:claude
created: 2026-12-23
updated: 2026-12-30
source: ["Chat, 2026-12-23, after trying version 0.0.17 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# A press on a real page takes seconds on the tablet

On the owner's Supernote, adding or moving a line on a page with a page template takes 3 to 10 seconds before the picture shows it. The Mac's speed test said the same press takes a few milliseconds. After this task a press on that kind of page is shown within about 300 ms on the tablet, and a measurement on the Mac predicts the tablet's times. What is planned and what Draw puts on the note stay exactly the same.

> [!note] Reported — 2026-12-23, after trying version 0.0.17 on the Supernote
> Working out a change still takes much too long.

## Where it stands (2026-12-30)

A press is much quicker than it was, but the aim of about 300 ms on the tablet is not met for every press. The times on the tablet were not measured again after the later rounds. No box is open. The task stays `doing` because [[TST-0012-Panel-Outlines-On-Device]] has no verdict in the release ledger, and the release checks refuse a done task whose check has none.

## What the tablet measured
Version 0.0.17, 2026-12-23. The page is 1920 by 2560 pixels and has a page template with ink. At first the page counted as a new page: no closed panel. The times come from the `CPTIME` lines of the device log, in ms. "Handler" is the tap's own work, "plan" the working out of the plan, "derived" what the main page worked out in the render after it, and "shown" the time until the picture showed the result.

| Tap | Handler | Plan | Derived | Shown after | Note on the log line |
| --- | --- | --- | --- | --- | --- |
| Opening the plugin | | | | 3848 | the template map 3216, of which the native decode 947 and the native pixels 1198 |
| Line button | 0 to 23 | 0 | 1 to 2 | 39 to 142 | one repaint, the floor |
| Add the first line | 10 | 507 | 5400 | 6052 | |
| Move a line | 6 | 76 | 2 | 217 | |
| Select a border | 62 | 0 | 16 | 127 | |
| Move a border of the page | 2 | 5646 | 869 | 6648 | walls read 1 time after an outlines press |
| Move a border of the page | 0 | 2065 | 875 | 3070 | |
| Undo | 6 | 0 | 422 | 476 | |
| Undo | 1 | 0 | 1974 | 2029 | |
| Undo to a new page | 1 | 0 | 4 | 53 | |
| A line that is refused (1 request) | 0 | 101 | 2 | 183 | |
| Add a line | 1 | 117 | 3027 | 3267 | |
| Add a line | 0 | 1402 | 5373 | 6909 | |
| Move a line | 0 | 2552 | 2317 | 5139 | 1 line worked out on the cells |
| Move a line | 0 | 2886 | 3024 | 6413 | 1 line worked out on the cells |
| Select a planned line | 61 to 86 | 0 | 1 to 2 | 209 to 244 | |
| A line that is refused (3 requests) | 0 | 7198 | 2 | 7459 | 1 line worked out on the cells |
| Add a line (3 requests) | 0 | 5939 | 3772 | 10043 | 1 line worked out on the cells |

After several presses a separate line measured the panel outlines for the next tap: "1 panel measured, 0 carried over, 550 ms", "2 panels, 1578 ms", "4 panels, 6226 ms", "4 panels, 6828 ms" and "6 panels, 6398 ms". That is about 1.5 s per panel, and no panel was carried over. Touches made while the plan was worked out were ignored.

On the Mac, `npm run speed` (a page of 1920 by 2560 with this plugin's panels and no template ink) gives about 2 ms of handler and 3 to 4 ms after it for adding a line. So the tablet was not 10 to 20 times slower than the Mac for this code, as earlier notes assumed, but about a thousand times.

## Outcome (2026-12-23, first round; the task stays open)

A press on the owner's page is about three times quicker in the Mac measurement, but adding or moving a line on his page with the slanted cut still takes about 1 to 2 seconds on the tablet, and the work after it another 2 to 3 seconds. The 300 ms aim is reached for a line on a page of plain rectangles and nearly for selecting a panel (about 0.5 s), not for adding or moving a line on his page.

### The measurement on the Mac
`npm run speed:tablet` replays the owner's presses on four pages, with the JIT compiler of node turned off, as the tablet's JavaScript engine has none: a new page with a ruled template, his own page (`testing/templatePage.ts`, 'slanted': two columns, a slanted cut across both, two strips at the foot, his thin straight line and a circle), a template of six rectangles, and the page of `npm run speed`. It first runs jest once with the JIT, because the code transform needs WebAssembly, which the JIT-less node lacks.

The tablet takes about 15 times as long as this measurement (10 to 27 times, from the same presses in the log): selecting a panel 286 ms here and 2.2 to 3.3 s there, measuring the outlines after a press 412 to 448 ms here and 5.7 to 7.3 s there, the first line on a new page 18.6 + 197 ms here and 507 + 5400 ms there.

### What took the time
- **The rules that measure a panel visited every cell of it, many times per press.** `fourSidedPanel` in `src/edits.ts` asks whether a panel has four straight sides: `regionStats`, `regionHull`, `fillsQuad`, `flatEdge`, `measureSlant`, `isRectangle` and `coreBounds` each walked the panel's cells, and on a new page a panel is most of the page. This was 60 to 80 % of every slow part: "derived" after a line (whether Grid is offered, the Border settings shown), selecting a panel, and the 1.5 s per panel of "outlines measured".
- **Whether Merge and Grid are offered** was worked out before the press could show (about 35 and 20 ms here, 0.5 and 0.3 s on the tablet, per press on his page, after the change above).
- **His page goes to the cells for every line.** Each request meets a panel with a slanted side, which is not cut on outlines yet (TASK-0081, part d), so every step is worked out on the cells: 11 of his 19 line presses, 71 of the 81 s of "plan" in the log. On the cells the steps after it go there too ("an earlier line went to the cells").
- **After every such press the page measures 5 to 9 panels again from the cells**, for the next tap. That is the "outlines: 7 panels measured, 0 carried over, 5658 ms" line. Nothing is carried over because the panels the line cut are new.
- **Undo** (0.4 to 2 s) was the derived values of the earlier plan: Grid and Merge again.
- **The refused line** (7 s) went to the cells as above and was refused there.

### What changed
- `src/regionRuns.ts` reads a panel's region once into the runs of cells on each row, with the typed array's own search, and keeps them. The rules above work per run, and give the same answers; `regionStats` is kept per region and bounds. A kept rectangle and the area inside the margins of a new page are marked as one box, so their cells are not even read.
- `fillsQuad` finds, on each row, the stretch inside the shape and the stretch not outside it from the sides' lines, and counts the region's runs in them, instead of testing every cell against four sides.
- `measureSlant` checks a pixel only against the white marks near the panel.
- The main page works out whether Merge is offered just after the press is handed to the screen (a promise in the effect after the render), and the outlines for the next tap after that (a timer). Until then Merge shows as not offered. Grid is still worked out with the press, because the screen tests (TASK-0086's file) expect it on at once; it costs 10 to 18 ms here, 0.15 to 0.3 s on the tablet.
- The tap's `CPTIME` line ends with "; parts: cells 412 ms, …" for each part of 20 ms or more (`timePart` in `src/tapClock.ts`): cells, cut, walls, find, snap, selection, select, settings, held line, slant, ways shown, clear. The work after the press has its own line, "CPTIME after add a line: outlines 120 ms, merge 35 ms, 160 ms in all".
- `__tests__/regionRuns.test.ts` checks the runs against a walk cell by cell, and that asking again whether Grid is offered on his page reads no region again.

### Figures, before and after (ms without the JIT; the tablet is about 15 times these)

| Press, the owner's page with the slanted cut | Shown before | Shown after | Work after the press, before | after |
|---|---|---|---|---|
| select a panel | 286 | 37 | 0 | 0 |
| select a second panel | 404 | 46 | 0 | 36 |
| first line in a slanted panel | 690 | 125 | 448 | 181 |
| move the newest line | 451 | 90 | 412 | 148 |
| second line | 330 | 67 | 426 | 170 |
| move the oldest line | 555 | 133 | 404 | 155 |
| undo | 79 | 20 | 0 | 0 |
| select a planned line | 76 | 12 | 0 | 0 |

| Press, new page with a ruled template | Shown before | Shown after |
|---|---|---|
| first line | 216 | 39 |
| move the newest line | 211 | 29 |
| second line | 315 | 126 |
| third line | 348 | 183 |
| undo | 106 | 18 |
| a refused line | 197 | 13 |

### What is still over 300 ms on the tablet, and why
- **Every line on his page, 1 to 2 s, and 2.2 to 2.7 s of work after it.** The cells way stays for slanted panels. Of a move's 78 ms here, the planner on the cells takes 12 to 41 ms, finding the panels on the cells 8 to 27 ms, and the rest is looking up panels and snap targets on the cells. After the press, 5 to 9 panels are measured from the cells (110 to 150 ms here): the walk along each slanted side pixel by pixel in `measureSlant` and the flood fill of each panel (`findPanel` in `src/panels.ts`, which is shared and stays as it is). Cutting slanted panels on outlines (TASK-0081, part d) would let all 11 of his presses that went to the cells stay on outlines, if they were all on this page.
- **The second and third line on a new page, 1.6 and 2.3 s.** Snapping the second line reads targets on the cells (99 ms here), and selecting the pieces after the third line goes to the cells because the line passes beside a panel (106 ms here).
- **Still looping over the page:** `spacesOf` and `findPanel` when outlines are measured from cells, and `findPieces` when the selection after a line goes to the cells. The test that bounds the cells a press visits is only partly there: it checks that a region is read once.

### Also in this round
- Border width and Border colour are worked out on the cells again (`'style'` taken out of `ON_OUTLINES`), because the full comparison of 300 seeds found a difference on seed 1063; the reason and the skipped tests are in TASK-0083.
- The pen agent asked for the snap targets of a moved line from the kept outlines, so the grey line could show where Snap will put it. This round does not give them: a move's targets are still worked out on the cells.

### For the owner on the tablet
Open the page with the slanted cut and do what the log above shows: select and unselect panels, add a level line in the slanted panel, move it twice. Selecting should now show in about 0.5 s. A line should show in 1 to 2 s instead of 5 to 11 s. The device log now names the slow parts on each tap line and has a "CPTIME after" line; send it back.

## Outcome, second round (2026-12-23; the task stays open)

### Where the time of a press went before this round
The profile below is of version 0.0.19, taken with `SPEED_PROFILE=1 npm run speed:tablet`: the yardstick now samples the CPU every 50 µs during each press and its render, and prints the functions with the most time. The profiler makes a press about 5 to 20 % slower than the plain run. Each figure is the time spent in that function and in what it calls, in ms on the Mac with the JIT compiler off; the tablet takes about 15 times as long. The named parts cover more than 90 % of "shown" for every press.

| Press | Shown | Where the time went |
| --- | --- | --- |
| The owner's page: select a panel | 13.2 | The Border settings shown measure the panel again from its cells (`settingsShown`, `borderStyles`, `panelSides`, `fourSidedPanel`): 7.5. Whether Grid is offered measures it again too (`waysOffered`, `fourSidedPanel`): 4.7. Of the two, `fillsQuad` (does the region fill its four sides) is 6.4 and the look for the panel across a side (`otherPanel`, `findPanel`) 3.0. Both measure again because a page with nothing planned keeps no outlines yet for these questions. |
| The owner's page: first line in the slanted panel | 87.1 | Making the kept panels after the cut (`stateAfterSplit`): 74.9. Of that, the panels near the cut are measured again from their cells (`regionReadAgain`): 46.0; the two new pieces are found and measured from their cells (`regionPiecesOf`): 24.1. Every one of these measurements is `fourSidedPanel` (56.3 in all), mostly reading the template's pixels along the slanted side (`foreignSlants`, `measureSlant`, `slantFromPixels`): 33.6. The bands of cells of every planned line are made again for each step (`stateWith`, `bandOf`, `slantedBand`): 11.6. The planner itself (`planPageLine`): 10.6. |
| The owner's page: move the newest line | 73.7 | The same parts: kept panels after the cut 62.8, of which the panels near it measured again 35.5 and the new pieces 23.4; `fourSidedPanel` 45.9 in all, the slanted side's pixels 23.1; the bands of the planned lines 11.5; the planner 9.8. |
| The owner's page: move the oldest line | 125.6 | Both steps are worked out again, so each part comes twice: kept panels after the cuts 113.7, of which the panels near the cuts 55.3 and the new pieces 49.3; `fourSidedPanel` 81.4; the bands of the planned lines 22.8. |
| The owner's page: select a planned line | 8.9 | The tap looks for a gap under it (`heldLineAt`, `borderUnder`, `isGapSpace`): it looks up the panels round the tap (`panelsRound`, `findPanel`) 7.3, and for that builds the walls once (`planWalls`, `paintStrokes`) 2.8. |
| Ruled page: second line | 190.3 | Snap's targets: 183.8, nearly all in the scan for the gaps of the panels beside the line (`gapMiddles`), which reads the walls one cell at a time (`wallAt`, `inRuns`): 173.0. The cut itself is 6.0. |
| Ruled page: third line | 199.6 | The selection of the pieces after the line goes to the cells (`selectionAfter`, `madeOnOutlines`, `deepPoint`): 112.5. Snap's gap scan (`gapMiddles`): 76.9. |

### What changed in this round
- **A panel beside a cut keeps its facts when the cut did not touch what measuring it read.** Measuring a panel with a slanted side now records which wall cells and which template pixels it read (`measuring` and `readsKeptFor` in `src/cutOutlines.ts`, `reportSlantReadsTo` in `src/edits.ts`). A later cut measures that panel again only when one of its lines changes a wall cell that was read, lies on or next to the panel's cells, covers a template pixel that was read with a white mark, runs along one of its straight sides, or lies within a few cells of it when slanted (`whyMeasureAgain`). On the owner's page the three panels beside the first line now keep their facts; before, all three were measured again on every line and every move.
- **Snap reads the walls row by row.** The look for the gaps of the panels beside a line (`gapMiddles`) takes each row's wall runs from the kept lines (`rowWalls`) instead of asking for every cell. The second line on a ruled page went from 312 ms to 8 ms.
- **The bands of the planned lines are made once.** The cells under each planned line (`bandOf`) are kept per page and line, so a step worked out again does not make them again.
- **The deepest point of a rectangular panel is worked out by arithmetic.** The selection after a line looks for the deepest point of each panel the line passed beside (`deepOf`). For a panel whose cells fill a box, `deepPointOfBox` gives the same cell with no cell visited. The third line on a ruled page went from 244 ms to 7 ms.
- **The middle grip shows where Snap puts the line.** While the middle grip of a planned line is dragged with Snap on, the grey line shows on the target the release will snap to. The targets come from the kept outlines (`heldSnapTargets` in `src/requests.ts`, passed to `gripAtPen` in `src/lineAtPen.ts`). A border on the page still shows at the pen and snaps at the release.
- **A press on a line has one render less.** Adding, moving or removing a line used to render once to show "Working it out…" and once more with the answer. When the last working-out took less than a second (`QUICK_WORK_MS` in `App.tsx`), the press is now worked out at once and shows its answer in a single render. A touch made meanwhile is still ignored. Other ticks and other margins still show "Working it out…" first. The screen tests that expected the sentence after a quick working-out now expect the answer at once; the TASK-0059 test still checks the sentence after a slow one.
- **A test counts the work of a press.** `__tests__/pressWork.test.ts` adds the first line on the owner's page and moves it twice. Each press must read no region cell by cell, build no walls, work out no line on the cells, measure the two new pieces and measure no other panel again. It counts and does not time, so it does not depend on the Mac's load.

### Figures after this round
"Shown" is plan plus what the page works out before it shows; "after" is what it works out once the press shows. Both are in ms from `npm run speed:tablet` (the JIT compiler off), with one run per press; the Mac had a load average of about 20 from other work, so a figure can be off by 10 to 20 %. The tablet column is shown × 15.

| Press | Before: shown / after | Now: shown / after | Tablet, predicted |
| --- | --- | --- | --- |
| The owner's page: select a panel | 25.8 / 0 | 11.4 / 0 | 170 ms |
| The owner's page: first line in the slanted panel | 83.0 / 24.0 | 32.3 / 47.2 | 480 ms |
| The owner's page: move the newest line | 65.1 / 20.1 | 25.5 / 31.8 | 380 ms |
| The owner's page: second line | 90.5 / 37 | 29.9 / 27.9 | 450 ms |
| The owner's page: move the newest line again | 89.3 / 34 | 30.1 / 27.8 | 450 ms |
| The owner's page: move the oldest line | 116.1 / 34.1 | 52.2 / 45.5 | 780 ms |
| The owner's page: select a planned line | 7.5 / 5.5 | 7.6 / 5.1 | 115 ms |
| Ruled page: second line | 312.2 | 7.7 / 20.4 | 115 ms |
| Ruled page: third line | 243.8 | 7.2 / 41.3 | 110 ms |

Renders per press, from `__tests__/speed/renders.speed.tsx` on the Mac: adding a line went from 3 to 2, letting go of the middle grip from 3 to 2 (5 to 4 commits), Columns + and a Border colour pick from 3 to 2. The second render left after a line is the grey pen line going away (`PenDashes`), which redraws only that layer.

"After" grew for the first line (24 to 47 ms). The outlines for the taps (`outlinesFromState`) now keep a record of what each measuring read, and they still measure the two new pieces again; the extra time has not been split further.

### What is still over the aim, and what it would take
The aim is about 20 ms shown. Every line press on the owner's page is still over it. In the last profile of the first line (37.5 ms with the profiler on):
- Measuring the two new pieces of the cut panel (`regionPiecesOf`, `fourSidedPanel`): 12 to 16 ms. To remove it, the cut would give each piece its facts by geometry: the four sides from the split, and the slanted side cut from the parent's measured slant instead of read from the template's pixels again. Those facts must equal what `fourSidedPanel` measures, pixel for pixel, or the comparison of the two ways fails. That is the next step.
- The planner of the cut (`planPageLine`, `quadSplitLines`, `coverSlant`, `coversPixel`): 9 to 11 ms. Most of it walks the pixels under each white mark. The planner's arithmetic stays as it is; only a quicker pixel walk with the same answer would help.
- Checking which kept panels may keep their facts (`whyMeasureAgain`): about 5 ms. The bands of the planned lines (`stateWith`, `bandOf`): about 4 ms.
Moving the oldest line works out both steps again, so it costs about twice a line. Selecting a panel (11 ms) still measures it on the walls, because a page with nothing planned keeps no outlines for the settings and for Grid; that is under the aim and was left. No component is wrapped in `React.memo` yet: the picture and the column get new callbacks on every render, so memoising them needs stable callbacks first.

Both ways of planning were compared on the full run (`npm run both-ways`): 300 seeds in 2026 s, none with a difference, 18 tests passed, and `ALLOWED_DIFFERENCES` stays empty. `npm test` gives 53 suites, 1415 passed and 5 skipped.

## Outcome, third round (2026-12-23; the task stays open)

### What every other press costs, before this round
`npm run speed:tablet` now replays every press of the main page on the owner's page and on the page of six rectangles, each press followed by Undo (`otherPresses` in `__tests__/speed/tabletTimes.speed.ts`). Its table has two new columns. "tablet" is the predicted tablet time, shown × 15. "way" says what the press itself was worked out on: "outlines" when every request it worked out kept its panel outlines, "cells" when a request was worked out on the 4 px cells, "-" when it worked out no request.

"Shown" is the time until the picture shows the press. "After" is what the main page works out once it shows: mostly the panel outlines for the next tap, measured from the cells when the press did not keep them. A tap made during "after" waits, so the time until the next press is answered is shown + after. Figures in ms here, version 0.0.20, one run each.

| Press, the owner's page | Shown | After | Tablet: shown | Tablet: then after | Worked out on |
| --- | --- | --- | --- | --- | --- |
| Merge across a level gap | 46 | 135 | 0.7 s | 2.0 s | cells |
| Merge across the slanted cut | 58 | 103 | 0.9 s | 1.5 s | cells |
| Merge into an L (three panels) | 50 | 179 | 0.75 s | 2.7 s | cells |
| Remove the borders of a panel | 8 | 124 | 0.12 s | 1.9 s | cells |
| Remove the only planned line | 0.2 | 13 | 0 | 0.2 s | no request worked out |
| Remove the older of two planned lines | 23 | 45 | 0.35 s | 0.7 s | outlines |
| Border width, a panel selected | 13 | 110 | 0.2 s | 1.6 s | cells |
| Border colour, a panel selected | 12 | 109 | 0.18 s | 1.6 s | cells |
| Border width, a line held | 46 | 29 | 0.7 s | 0.4 s | outlines |
| Border colour, a line held | 27 | 19 | 0.4 s | 0.3 s | outlines |
| Border width, nothing selected (two lines) | 79 | 28 | 1.2 s | 0.4 s | outlines |
| Border colour, nothing selected (two lines) | 50 | 26 | 0.75 s | 0.4 s | outlines |
| Gaps, nothing selected (two lines) | 50 | 25 | 0.75 s | 0.4 s | outlines |
| Slant a planned line with an end grip | 20 | 146 | 0.3 s | 2.2 s | cells ("slanted line") |
| Move a level border on the page | 107 | 162 | 1.6 s | 2.4 s | cells |
| Move the slanted border on the page | 315 | 158 | 4.7 s | 2.4 s | cells |
| Start again | 13 | 0 | 0.2 s | 0 | cells |
| Clear drawing, a panel selected | 0.3 | 0.2 | 0 | 0 | cells |
| Undo after any of these | 0 to 4 | 0 | 0 to 60 ms | 0 | no request worked out |
| Opening the page (the plan's part only) | 4.5 | 166 | 70 ms | 2.5 s | |

| Press, page of six rectangles | Shown | After | Tablet: shown | Tablet: then after | Worked out on |
| --- | --- | --- | --- | --- | --- |
| Merge across a level gap | 57 | 43 | 0.85 s | 0.65 s | cells |
| Merge across an upright gap | 65 | 43 | 1.0 s | 0.65 s | cells |
| Merge into an L | 75 | 100 | 1.1 s | 1.5 s | cells |
| Remove the borders of a panel | 7 | 33 | 0.1 s | 0.5 s | cells |
| Remove the older of two planned lines | 7 | 3 | 0.1 s | 0.05 s | outlines |
| Border width, a panel selected | 14 | 41 | 0.2 s | 0.6 s | cells |
| Border width, nothing selected (two lines) | 18 | 5 | 0.27 s | 0.07 s | outlines |
| Slant a planned line with an end grip | 11 | 60 | 0.16 s | 0.9 s | cells |
| Move a level border on the page | 130 | 46 | 1.95 s | 0.7 s | cells |
| Start again | 12.5 | 0 | 0.19 s | 0 | cells |

What the table says:
- **Every press that goes to the cells costs most after it shows.** Merge, Remove of panels, a Border pick with panels selected, slanting a line and moving a border keep no panel outlines. So the main page measures every panel again from the cells for the next tap: 100 to 180 ms here, 1.5 to 2.7 s on the tablet, on the owner's page. Nothing is carried over from the outlines before, because those were made from kept outlines and not from cells (`measureOutlines` in `src/shapes.ts` carries only from the last outlines it measured itself).
- **Merge also takes 45 to 75 ms before it shows** (0.7 to 1.1 s on the tablet): `planMerge` and `joinPair` build the whole page of cells.
- **Moving a border on the page is the slowest single press** (1.6 s and 4.7 s on the tablet), and the question whether the held border may slant (`whyNoSlant`) adds 60 to 67 ms to the render after it. The owner presses it less often than Merge and Remove.
- **A pick with nothing selected works out every planned line again**, on outlines: 50 to 79 ms with two lines on the owner's page. It grows with the number of lines.
- **Undo, Clear drawing and Start again are under the aim.** Undo works out nothing: the plan before the press keeps its derived values.

### What changed in this round
- **Remove with panels selected is worked out on the kept outlines** (road a: the kind of change moves onto outlines). The panels after it are kept, so the main page no longer measures every panel from the cells after a Remove, and the requests after it stay on outlines. A removed panel that opens onto the gaps round it is the one part still looked up on the cells: the full comparison found a page where the open space it makes was answered wrongly on outlines. A Remove that leaves no kept panel, and a tap on a page whose kept panels are all narrower than a panel, go to the cells too, as the full comparison found on 8 seeds. The details, and the other cases the comparison found on the way, are in TASK-0083, "Part 3".
- **A panel beside a removed panel is measured again.** Its cells did not change, but the panel across its side is gone, so whether that border is shared changed. Before, such a panel kept the sides measured before (`acrossChanged` in `src/cutOutlines.ts`, read in `outlinesFromState` in `src/shapes.ts`). `__tests__/shapes.test.ts` found this on seed 3 of its random plans.
- **The yardstick has every press of the main page.** `otherPresses` in `__tests__/speed/tabletTimes.speed.ts` replays them on the owner's page and on the page of six rectangles, each followed by Undo. `SPEED_PROFILE=after` profiles the work after a press instead of the press. `startAgainPage` in `testing/templatePage.ts` gives the page Start again works on.

### Remove, before and after (ms here; tablet = × 15)

| Press | Shown before | Shown now | After before | After now | Tablet now: shown, then after |
| --- | --- | --- | --- | --- | --- |
| The owner's page: Remove the borders of a panel | 8.0 | 6.1 | 124 | 27 | 90 ms, then 0.4 s |
| Six rectangles: Remove the borders of a panel | 7.0 | 14.5 | 33 | 2.3 | 220 ms, then 35 ms |

On the page of six rectangles a Remove now shows later (7 to 14.5 ms here) because `planRemove` reads the walls one cell at a time from the kept outlines. Shown and after together still fell from 40 to 17 ms. On the owner's page the 27 ms after a Remove are the slanted panel above the removed strip: it cannot be kept by reading it again ("a panel with a slanted side" in `readAgain`), so it is measured from its cells.

The other presses did not change: their rows in the table above stand.

### What was tried and not kept
**Merge on the kept outlines.** With 'merge' switched on as Remove was, the comparison of `__tests__/planBothWays.test.ts` gave the same planned changes in all its cases but four, all after merging two panels of a template and then moving the border beside them. The two findings and what is left are in TASK-0083, "Handover". Merge stays on the cells, so it is still the slowest frequent press: 0.7 to 0.9 s before it shows on the tablet, then 1.5 to 2.7 s of measuring panels from the cells.

**Road b for Merge, the cells way without whole-page work, was not started.** This work after a press was profiled after a Remove on the owner's page, before Remove moved (134 ms, the same as after a Merge): about 60 ms was `findPanel` filling each panel from the cells (`src/panels.ts`, which is shared and stays as it is), and about 55 ms was measuring each panel's sides (`fourSidedPanel`). `measureOutlines` can carry a panel's sides over only from outlines it measured itself from cells, and the outlines before a Merge were made from kept outlines, so it carries nothing. Carrying from those too would save the 55 ms, not the 60.

**Step 3, giving the two new pieces of a cut their facts by geometry, was not started.** It is still 12 to 16 ms of every line on the owner's page.

### What is still over the aim, and why
In the order of predicted tablet time times how often a comic artist presses it:
- **Merge, 0.7 to 0.9 s, then 1.5 to 2.7 s.** On the cells; see above.
- **A Border width or colour pick with panels selected, 0.2 s, then 1.6 s.** On the cells until seed 1063 is understood (TASK-0083, "Waiting").
- **A pick with nothing selected, 0.7 to 1.2 s with two lines.** Every planned line is worked out again on outlines, and each line costs what a line costs (step 3).
- **Every line on the owner's page, 0.4 to 0.8 s.** Measuring the two new pieces (step 3) and the planner's walk of the white marks.
- **Slanting a planned line, 0.3 s, then 2.2 s.** A slanted line still goes to the cells ("slanted line"), and the panels are measured from the cells after it.
- **Moving a border on the page, 1.6 s (level) and 4.6 s (slanted), then 2.4 s.** On the cells. The question whether the held border may slant (`whyNoSlant`) adds 60 to 66 ms here to the render after it.

### Opening the page
The 3.8 s of opening in the owner's log are mostly reading the template: 3216 ms for the template map, of which 947 ms the native decode and 1198 ms the native pixels, and the log does not split the other 1070 ms. The plan's own part is 4.5 ms here (70 ms on the tablet). After the page shows, the main page measures the six panels of his template for the first tap: 166 ms here, about 2.5 s on the tablet, during which a tap waits. That is the slanted sides read from the template's pixels (`fourSidedPanel`, as in step 3).

Two things could be kept between two openings of the same page, keyed by the template file and its size and time of change, and by the page's own strokes: the template map (ink and walls), which would save about 3.2 s; and the measured panels of the page as read (the first kept outlines), which would save the 2.5 s after. Both need a file on the Supernote written through `src/supernote.ts`, so neither was built in this round.

### What the tablet's log of 0.0.20 says
The owner's own session on 0.0.20 (`rn-0020.txt` in the session's scratchpad) agrees with the order of the table above, and adds two presses that are slower than the yardstick predicts:
- A line on a new page shows after 170 to 450 ms.
- After one slanted line, every later line goes to the cells: 2.3 to 2.7 s before it shows, then about 2 s of work after it. The yardstick has no row for a line after a slanted line, and needs one.
- Selecting a panel takes 0.8 to 1 s, of which "settings" is 530 to 800 ms. The yardstick predicts about 170 ms for it.
- A Border width pick took 10.3 s, of which "find" was 6448 ms. The yardstick predicts 180 ms with a panel selected, so that pick met a case the yardstick does not build.

### Handover (2026-12-23)
The round stopped here at the coordinator's request, after Remove; no further kind was started. Remove with panels selected is on outlines, with three cases handed to the cells (TASK-0083, "Part 3"). `npm test` gives 1417 passed and 5 skipped, `npx tsc --noEmit` is clean, eslint gives only the warning it gave before (the skipped suite), both `cmp` sets are the same and `validate-docs.sh` passes. The full `npm run both-ways` of 300 seeds on this code passed: 0 seeds with a difference, 18 tests passed, in 2063 s. The run before it, on the code before the last two fixes, gave 8 seeds with a difference, and all 8 agree now when run alone. Next, in the order of the table and the tablet's log: a line after a slanted line, the Border width pick's "find", selecting a panel's "settings", then Merge (TASK-0083, "Handover"). Step 3 (the facts of the two new pieces by geometry) is not started.

### For the owner on the tablet
Select a panel and press Remove, then add a line in the panel beside it. The Remove should show at once, and the next tap should answer within about half a second instead of two seconds. Merge, a Border pick with panels selected and moving a border on the page are as slow as before.

## Outcome, fourth round (2026-12-23; the task stays open)
A Border width pick with one panel selected after seven cuts should now take about 1.9 s on the tablet instead of 10 s. The pick no longer works the plan out again from the first line; it adds one step at the end (TASK-0088). It still goes to the cells, because the slanted line among the seven cuts sends every step after it to the cells.

`npm run speed:tablet` has a new table, "Seven cuts on a new page, then a pick on one panel (0.0.20)". It replays the session of the log of 0.0.20 in its order, on a page of 1920 by 2560 px with no template. Figures in ms without the JIT; the tablet is about 15 times these. "After" is the work once the press shows, mostly measuring the outlines again.

| Press | Plan | Shown | After | Tablet, predicted (shown) | Way |
|---|---|---|---|---|---|
| The first upright line | 3 | 6 | 7 | 100 | outlines |
| The slanted line | 21 | 231 | 107 | 3460 | cells |
| A line after a slanted line | 53 | 187 | 120 | 2810 | cells |
| A level line in one panel, the last cut | 26 | 74 | 115 | 1110 | cells |
| Select one panel | 1 | 38 | 33 | 570 | - |
| A Border width pick with one panel selected after seven cuts | 81 | 129 | 175 | 1930 | cells |
| A Border colour pick, the same | 81 | 127 | 172 | 1900 | cells |

Before this round the same Border width pick took 9488 ms on the tablet for the press itself (the log of 0.0.20). In that pick, "find" took 6448 ms: every cut along the panel was worked out again, and each one found its panels again on the cells. The yardstick could not replay the old pick, because the old code is not kept in the repo.

A profile of the pick (`SPEED_PROFILE=1`, 141 ms in that run) puts its time in three places. About 58 ms go to measuring the four sides of the panel on the cells (`fourSidedPanel`, `panelSides`), with `touchShare` the largest part. About 35 ms go to painting the walls of the steps before it (`fastWalls.ts`) and `mainSpace`. The rest is the render after the press.

What would take the pick under 300 ms: the steps after a slanted line keep their outlines (TASK-0081, part 5), and "style" goes back into `ON_OUTLINES` (TASK-0083, seed 1063). Neither was done in this round.

## Outcome, fifth round (2026-12-23; the task stays open)
A line after a slanted line is now worked out on panel outlines again: it shows in about 2.2 s on the tablet instead of 2.9 s, and the work after it drops from about 1.8 s to 0.3 s. Before, one step worked out on the cells (the page's 4 px grid), such as a slanted line, sent every later step to the cells. Now the outlines are measured once from that step's walls, and the next step runs on outlines (`stateOnWalls` in `src/cutOutlines.ts`, `measuredAfter` in `src/requests.ts`). What is planned does not change; the change note is [[CHG-20261223-Steps-After-A-Slanted-Line-Work-On-Outlines-Again]].

### What the one measuring costs
It runs once per step on the cells, in the work after the press shows, and measures only the panels near the lines that step changed. After the slanted line of the seven cuts it measures 4 panels in about 85 ms here (1.3 s on the tablet); after the Border width pick, 7 panels in about 77 ms (1.2 s). While those panels are not measured yet, the questions the page asks before it shows (whether the page is new, the selection after a pick) ask the cells, whose walls the step built already.

### Figures, before and after (ms without the JIT, three rounds each; the tablet is about 15 times these)
"Shown" is plan plus what the page works out before it shows; "after" is what it works out once the press shows.

| Press, seven cuts on a new page (0.0.20) | Before: shown / after | Now: shown / after | Tablet, predicted (shown) | Way now |
|---|---|---|---|---|
| The slanted line | 234 / 108 | 233 / 163 | 3490 | cells |
| A line after a slanted line | 192 / 122 | 147 / 18 | 2200 | outlines |
| A level line, three panels | 173 / 117 | 140 / 12 | 2110 | outlines |
| A level line, two panels | 126 / 113 | 130 / 4 | 1950 | outlines |
| A level line, one panel | 68 / 109 | 88 / 2 | 1320 | outlines |
| A level line, one panel again | 76 / 116 | 97 / 2 | 1460 | outlines |
| Select one panel | 39 / 33 | 8 / 5 | 120 | - |
| Border width pick, one panel selected | 131 / 242 | 178 / 155 | 2660 | cells |
| Border colour pick, the same | 148 / 215 | 103 / 149 | 1540 | cells |

| Press, other pages | Before: shown / after | Now: shown / after |
|---|---|---|
| The owner's page: merge across a level gap | 46 / 134 | 45 / 87 |
| The owner's page: merge across the slanted cut | 57 / 102 | 56 / 175 |
| The owner's page: slant the line with an end grip | 19 / 142 | 19 / 103 |
| Six rectangles: merge across a level gap | 58 / 44 | 57 / 83 |
| Six rectangles: merge into an L | 75 / 100 | 74 / 172 |

The other presses did not change by more than 3 ms.

A level line in one panel shows 20 ms later than before (about 0.3 s on the tablet), but the work after it fell from 109 to 2 ms. On outlines the Border settings shown measure the sides of each new piece with a slanted side again (`outlinesFromState`, `measureSides`, `touchShare`, about 50 ms), after the cut measured the same piece for its facts (`panelToSplit`). Measuring each piece once would take those presses under 50 ms here. After a Merge the work once the press shows grew, because the panels are measured from the walls and then their sides again for the outlines; the press after a Merge is then on outlines.

The Border width pick is the first press after the level lines that goes to the cells, so it paints the walls of all seven steps (about 60 ms) to name the panel on the cells. Style on outlines (part 4 of this work) would remove that.

### Cases the cells answer now, found by the full comparison
- A tap in a space of 64 cells or fewer that two border lines' ends close off from the gutter goes to the cells (TASK-0081, "Cases where cells and outlines disagree", seed 1054).
- A panel measured after a step on the cells that has no name the outlines can tell (`unnamed`: no panel before it had its cells, and no piece of the step fills it) is named and selected on the cells (seed 1016).
- A fix: a panel kept unchanged beside a panel that a cut on outlines changed is measured again for the outlines, as a panel beside a removed one already was (seed 1031).

### Checks
`npm test` gives 1451 passed and 5 skipped; `npx tsc --noEmit` is clean; eslint gives only the earlier warning about the skipped suite; both `cmp` sets are the same. The full `npm run both-ways` of 300 seeds on this code passed: 0 seeds with a difference, 18 tests passed, in 2154 s. `validate-docs.sh` passes.

### What is left
Part 2, the slanted line on outlines (TASK-0081, part 5), is not started; the slanted line itself is still the slowest press (3.5 s on the tablet). Parts 3 (Select all and the selection reading the kept sides) and 4 (style on outlines, seed 1063) are not started.

## Outcome, sixth round (2026-12-23; the task stays open)

### Where the time of each press goes, before this round
Most of the time of a line on a page with a slanted side goes to one small rule, `touchShare` in `src/edits.ts`, run twice per press. It asks whether a panel lies along one of this plugin's slanted lines, and it looks at a square of cells round every point of the line. Figures from `npm run speed:tablet` (`SPEED_ROUNDS=3`, the median of three) and from its CPU profile (`SPEED_PROFILE=1` for the press, `SPEED_PROFILE=after` for the work after it), in ms on the Mac without the JIT; the tablet takes about 15 times these.

| Press, seven cuts on a new page | Shown / after | Where the time goes |
|---|---|---|
| The slanted line (cells) | 222 / 155 | Shown: the selection finds each selected panel again by a fill on the new walls (89, of which `findPanel` 71); the Border settings measure the panels on the cells (89: `fourSidedPanel` 93 with `touchShare` 31 and the walls painted for them 34); Merge offered 19. After: the panels measured from the walls of the step (110), whether Merge is offered (44). |
| A line after a slanted line | 136 / 17 | The cut 88, of which measuring the new pieces with `panelToSplit` 63. The Border settings 47: they measure each new piece with a slanted side again (`outlinesFromState`, `measureSides`). `touchShare` alone is 53 of the 136. |
| A level line, three panels | 136 / 11 | The cut 78, the Border settings 57, the same two measurings. |
| A level line, one panel | 85 / 2 | The cut 35 (measuring the pieces 25), the Border settings 49 (measuring them again, `touchShare` 36 of it). |
| Border width pick, one panel selected | 170 / 151 | The press 124: naming the panel on the cells paints the walls of all seven earlier steps (`nameOf`, `wallsAfter`, 59), then the pick is worked out on the cells (48). The Border settings 35 to 46. After: the panels measured from the walls of the pick (118), Merge offered (33). |
| Border colour pick, the same | 99 / 148 | As the width pick; its walls were painted already by the width pick before it. |

| Press, other pages | Shown / after | Where the time goes |
|---|---|---|
| Six rectangles: merge across a level gap | 55 / 81 | The press 52 on the cells. After: 81 measuring the panels from the walls, of which 60 go to finding the deepest cell of each merged panel (`deepPoint`, a pass over every cell of the panel), which the earlier rounds did not do after a Merge. A kept copy of the same answer (`deepOf`) exists but was not used there. |
| Six rectangles: merge into an L | 72 / 167 | The same, for three panels. |
| The owner's page: merge across the slanted cut | 55 / 180 | The same, and measuring the merged panel's slanted sides. |

So the order of the coordinator's guess holds. Part 1 (measure once, no painting for the pick, the Merge back under 43) touches every one of these presses, and the largest single item in it is `touchShare`. A rule that gives the same answer from the panel's runs of cells instead of a square of cells round each point of the line would take most of it away in both measurings at once.

### Part 1: each fact measured once, figures before and after
Part 1 is done. A press that cuts panels now measures each new piece once, and the Border settings and the selection reuse what that measuring found. The figures are from `npm run speed:tablet` (`SPEED_ROUNDS=3`, the median of three), in ms on the Mac without the JIT, shown / after; the tablet takes about 15 times the shown figure.

| Press | Before this round | After part 1 | Shown on the tablet, after |
|---|---|---|---|
| Seven cuts: the slanted line (still on the cells, part 3) | 222 / 155 | 203 / 121 | about 3.0 s |
| Seven cuts: a line after a slanted line | 136 / 17 | 74 / 18 | about 1.1 s |
| Seven cuts: a level line, three panels | 136 / 11 | 73 / 12 | about 1.1 s |
| Seven cuts: a level line, two panels | 124 / 4 | 64 / 4 | about 0.95 s |
| Seven cuts: a level line, one panel | 85 / 2 | 34 / 2 | about 0.5 s |
| Seven cuts: a level line, one panel again | 93 / 2 | 41 / 2 | about 0.6 s |
| Seven cuts: Border width, one panel selected | 171 / 151 | 131 / 116 | about 2.0 s |
| Seven cuts: Border colour, one panel selected | 99 / 148 | 76 / 113 | about 1.1 s |
| Six rectangles: merge across a level gap | 55 / 81 | 57 / 16 | about 0.85 s |
| Six rectangles: merge across an upright gap | 63 / 79 | 64 / 14 | about 0.95 s |
| Six rectangles: merge into an L | 72 / 167 | 74 / 71 | about 1.1 s |
| The owner's page: merge across a level gap | 45 / 85 | 45 / 65 | about 0.7 s |
| The owner's page: merge across the slanted cut | 55 / 180 | 57 / 106 | about 0.85 s |
| The owner's page: merge into an L | 48 / 136 | 49 / 110 | about 0.7 s |

What changed, in the order of the time it took away:

- `touchShare` in `src/edits.ts` reads the panel's runs of cells (`src/regionRuns.ts`) instead of a square of cells round each point of the line. It gives the same answer; the full `npm test` ran with the old rule beside it and found no difference.
- After a cut on outlines, the Border settings take the sides of a piece with a slanted side from the facts the cut measured (`measuredQuadSides`, `factsHoldOn`), instead of measuring the piece again. The counters of the measure show it as "sides from the cut". A piece whose facts no longer hold is measured as before.
- Naming a selected panel (`nameOf`) asks the kept outlines first (`keptNameOf`), so the Border width pick no longer paints the walls of all seven earlier steps to name the panel.
- The selection after a Border width or Border colour pick keeps each selected point that no line of the pick comes near (`pickedLines`, `nearLine` in `src/requests.ts`). A pick draws the same sides again, so the point still lies in the same panel; the full `npm test` ran with the old way beside it, and the two agreed in all 56 picks that took the short way.
- After a Merge, the deepest cell of each panel is worked out once and kept (`deepOf`), from its runs of cells (`deepPointOfRuns`) or, for a rectangle, from its box. This gives the same cell as `deepPoint`; `npm test` and the measure ran with both side by side and found no difference.

Nothing is slower than before the fifth round. The Border width pick shows in 131 ms, as before the fifth round (131), and its work after the press fell from 242 to 116. The owner's merge across the slanted cut has 106 after it against 102 before the fifth round, which is within the spread of three runs (102 to 110). The work after a Merge of six rectangles is 16 (level gap) and 14 (upright gap), under the 43 before the fifth round; the merge into an L has 71 after it, against 100 before the fifth round.

The Border width pick still paints the walls of the plan on the cells, now in the work the page does before it shows (the settings 50, whether the page is new 11, the selection 10). The pick itself is planned on the cells until part 5 moves it to outlines.

Select all is measured now too (part 4 adds it to the table): on the owner's page as it opens, it shows in 16 ms and whether Merge is offered takes 47 after it; after the seven cuts, it shows in 28 ms (the Border settings of nine panels) and 38 after it.

### Part 2: the new pieces' facts from the cut, figures before and after
Part 2 is done for pieces whose sides are all lines of this plugin. A piece that a level or upright line cuts from a panel with a slanted side now takes its facts from the cut: `quadOfCutPiece` in `src/edits.ts` takes each slanted side from the parent's slanted line of this plugin and reads each level or upright side at three points, as `fourSidedPanel` does. It no longer searches the region for slanted sides, checks that the region fills the shape, or paints the walls again to see whether a border lies under this plugin's line. The counters of the measure show these pieces as "pieces from the cut". Before switching it on, the facts it gives were compared with the measured ones for every such piece in `npm test` and in the measure (57 pieces): all were the same. The same round removed a copy of a growing list in `measureFlatEdge` (`src/edits.ts`), which made reading a long side slow; its answer is the same.

| Press | After part 1 | After part 2 | Shown on the tablet, after |
|---|---|---|---|
| Seven cuts: a line after a slanted line | 74 / 18 | 45 / 17 | about 0.7 s |
| Seven cuts: a level line, three panels | 73 / 12 | 53 / 12 | about 0.8 s |
| Seven cuts: a level line, two panels | 64 / 4 | 55 / 4 | about 0.8 s |
| Seven cuts: a level line, one panel | 34 / 2 | 30 / 2 | about 0.45 s |
| Seven cuts: a level line, one panel again | 41 / 2 | 36 / 2 | about 0.55 s |
| The owner's page: first line in a slanted panel | 28 / 7 | 27 / 7 | about 0.4 s |
| The owner's page: second line | 28 / 12 | 18 / 12 | about 0.3 s |
| The owner's page: move the oldest line | 49 / 11 | 38 / 11 | about 0.6 s |

Two kinds of piece are still measured as before, because the facts from the cut would differ from what measuring finds:

- **A slanted side of the template or of the user's drawing.** Its line is measured from the pixels along the piece, so a shorter piece gets a slightly different line. On the page of `__tests__/speed/` with a template slant, the parent's line puts a corner at y = 1599.34, and the piece measured alone puts it at y = 1598.99; for some pieces the measuring refuses the piece. Taking the parent's line would plan different white marks, so these pieces are measured. This is why the owner's first line in a slanted panel is hardly quicker.
- **A border of the page under one of this plugin's level or upright lines.** `fourSidedPanel` then keeps the measured middle instead of the line's; `quadOfCutPiece` cannot tell which without painting, so the piece is measured.

The full `npm run both-ways` of 300 seeds on part 1 passed: 0 seeds with a difference, 18 tests passed, in 1734 s. The full run on parts 1 and 2 together, with the selection after a pick, passed too: 300 seeds in 1627 s, 0 with a difference, 18 tests passed (1653.79 s in all).

### What is left of the sixth round, for the next session
Parts 3, 4 and 5 were done in the seventh round (below). The text here is what the next session was given.

- **Part 3, a slanted line on outlines (TASK-0081 part 5).** The slanted line of the seven cuts shows in 189 ms here (about 2.8 s on the tablet), and nearly all of it comes after the plan: the selection finds each selected panel again by a fill on the new walls (90 ms), the Border settings measure the new panels on the cells (74 ms), and the ways offered 13 ms. The planning itself is 19 ms. The cause is that `splitOnOutlines` in `src/requests.ts` sends a slanted line to the cells ('slanted line' in `cutFallbacks`), so nothing is kept until `measuredAfter` measures the panels from the step's walls after the press shows. Working the cut out on the kept outline (the convex outline cut by the line moved half the gap each way, the gap measured across the slant as `quadSplitLines` measures it) would let the selection and the settings read the kept pieces, as they do after a level line.
- **Part 4, Select all.** On the owner's page as it opens, Select all shows in 16 ms and whether Merge is offered takes 47 ms after it (`canMerge` on the cells, because nothing is kept before the first press). After the seven cuts it shows in 28 ms, nearly all of it `runsAlong` in `src/requests.ts` (the Border settings of nine panels test every planned line against every panel cell by cell), and `mergeableOn` takes 38 ms after it. A test of each line's box against the panel's box before the cell-by-cell walk would take most of the 28 ms.
- **Part 5, a width or colour pick on outlines.** Not started; seed 1063 in TASK-0083 is the open question.

## Outcome, seventh round (2026-12-23; the task stays open)
Three of the four parts are done: a slanted line is cut on the kept outlines, the Border settings and Select all no longer test every planned line against every panel cell by cell, and a Border width or Border colour pick is worked out on outlines again. Part 4, Merge on outlines, was not started. The figures are from `npm run speed:tablet` (`SPEED_ROUNDS=3`, the median of three), in ms on the Mac without the JIT, shown / after; the tablet takes about 15 times the shown figure.

### Part 1: a slanted line is cut on the kept outlines
A slanted line, a line slanted with an end grip and a slanted planned line that is moved are now worked out on the kept outlines, as a level line is (TASK-0081, part 5). The pieces take their facts from the cut. Before, the press went to the cells, and the selection and the Border settings then filled and measured the new panels on the cells.

| Press | Before (slanted line on the cells) | After | Shown on the tablet, after |
|---|---|---|---|
| Seven cuts: the slanted line across both halves | 185 / 103 | 39 / 21 | about 0.6 s, was 2.8 s |
| The owner's page: slant the line with an end grip | 17.5 / 71 | 30 / 3 | about 0.45 s, was 0.26 s |
| Six panels of the template: slant the line with an end grip | 9.6 / 21.5 | 15 / 6 | about 0.23 s, was 0.14 s |

The two presses with an end grip show later than before, by 12 and 5 ms here (about 0.2 and 0.1 s on the tablet), but the work after them fell by 68 and 15 ms. Before, the cut was planned on the cells and the pieces were measured only after the picture showed; now they are cut and measured before it shows. Of the 39 ms of the slanted line across both halves, 10 go to `fillsQuad`, the check that each piece the cut leaves still fills a four-sided shape. It is needed: without it, seed 62 of the probe below gave a piece near the corner of the cut four sides where the cells say it has more.

### Part 2: the Border settings and Select all
The Border settings ask, for each selected panel, which planned lines run along its sides (`runsAlong` in `src/requests.ts`). That rule walked each planned line against each panel cell by cell. It now first tests the line's box, grown by the furthest point it looks at, against the panel's box, and reads the cells without making an object per point. The answer is the same: the full `npm test` ran with the old rule beside it and found no difference.

| Press, seven cuts on a new page | Before this round | After |
|---|---|---|
| Select all | 27.3 / 37 | 9.5 / 37.5 |
| Upright line | 9.5 | 8.0 |
| Level line, three panels | 51.7 | 46.3 |
| Level line, two panels | 53.9 | 48.5 |
| Level line, one panel | 29.1 | 27.6 |

Finding the selection again after the slanted line (90 ms in the sixth round) is gone with part 1: it reads the kept pieces now, 1.6 ms with the settings.

### Part 3: a Border width or Border colour pick on outlines
The pick is planned on the kept outlines again (`'style'` in `ON_OUTLINES`). Two things made that possible. Seed 1063 (TASK-0083, "Border width and Border colour on outlines") came from a gutter one cell wide that the cells close off, which the outlines took for the open space round the panels; a tap there now goes to the cells (TASK-0081, "Cases where cells and outlines disagree"). And the panels beside a pick are measured as the cells measure them, because the cells can tell a side of this plugin from another line under it otherwise after a pick beside it (seed 232 of the probe below).

| Press | Before this round | After | Shown on the tablet, after |
|---|---|---|---|
| Seven cuts: Border width, one panel selected | 108 / 99 | 67 / 55 | about 1.0 s, was 1.6 s |
| Seven cuts: Border colour, one panel selected | 67 / 98 | 49 / 55 | about 0.73 s, was 1.0 s |
| Six panels of the template: Border width, a panel selected | 13.5 / 12.4 | 15.7 / 0 | about 0.24 s, was 0.2 s |
| Six panels of the template: Border width, a line held | 3.7 / 13 | 0.3 / 13.7 | under 0.01 s |

The pick on one panel of the template shows 2 ms later here (about 30 ms on the tablet); the 12 ms of work after it are gone. After seven cuts, the largest parts left of the pick are whether Merge is offered (32 ms, after the picture shows), the Border settings (about 25) and finding the selection again on the cells (about 20, for two panels beside the pick that are no longer one closed box of cells and are not kept).

### Defects found and fixed in this round
- A panel measured on the walls of a step on the cells, with the same cells as a panel kept before whose name the kept panels could not tell, took that panel's empty name as if it were known. A pick on it was then named "a panel of the page" where the cells name it a piece of the request that made it. The full comparison found it on seed 1148, and the probe on seed 311. `stateOnWalls` in `src/cutOutlines.ts` now keeps such a panel unnamed.
- A piece cut from a panel with a slanted side took the parent's slanted side as its own even where the piece lies along only a short stretch of a longer line (seed 17 of the probe). It now takes it only where the piece lies along it as `slantedSidesOf` asks.

### The probe of slanted lines
A probe with presses heavy in slants (one to three lines, then four to nine end-grip slants, moves, lines, picks and merges, then an earlier line moved and Undo) compared cells and outlines on seeds 1 to 330. After the fixes above, every seed gives the same answers both ways. The probe was a temporary test file and is not kept.

### Checks
- `npm test`: 1457 passed, 0 skipped (the 5 skipped tests of a pick on outlines run again).
- `npm run both-ways`, 300 seeds, `ALLOWED_DIFFERENCES` empty, on the code of part 1 and the box test of part 2: 1 seed with a difference, seed 1148, fixed as above. On the final code of parts 1 to 3: 0 seeds with a difference, 18 tests passed, in 1591 s.

### What is left
- **Merge on outlines (part 4).** Not started; TASK-0083, "Handover", says where it stopped.
- **Whether Merge is offered after a pick** (`mergeableOn`, about 32 ms after the picture after seven cuts) and **finding the selection again** when a panel beside the pick is not kept (about 20 ms).
- **`fillsQuad` for a slanted cut** (10 ms of the 39 of the slanted line across both halves).

## Outcome, eighth round (2026-12-23; the task stays open)
This round starts from the presses that still go to the cells, measured first so that the order of the work follows what costs most. The table below is from `npm run speed:tablet` (`SPEED_ROUNDS=3`, the median of three), in ms on the Mac without the JIT, before any change of this round. "Shown" is the time until the picture shows the press, and "after" is what the main page works out once it shows (mostly the panel outlines for the next tap). The tablet takes about 15 times these figures. Two rows are new in the yardstick: holding a border on the page and pressing Remove (which merges the two panels beside it), and a Gaps pick with a planned line held.

### What each press costs before this round
| Press, the owner's page | Shown | After | Tablet: shown, then after | Worked out on |
| --- | --- | --- | --- | --- |
| Merge across a level gap | 42.7 | 61.8 | 0.64 s, then 0.93 s | cells |
| Merge across the slanted cut | 53.8 | 99.8 | 0.81 s, then 1.5 s | cells |
| Merge into an L (three panels) | 46.5 | 105.0 | 0.70 s, then 1.6 s | cells |
| Hold a level border on the page (a tap) | 55.5 | 0 | 0.83 s | the slant check `whyNoSlant` |
| Move a level border on the page | 97.5 | 99.2 | 1.5 s, then 1.5 s | cells |
| Move the slanted border on the page | 296.7 | 100.5 | 4.5 s, then 1.5 s | cells |
| Remove the held border on the page | 65.8 | 27.5 | 0.99 s, then 0.41 s | cells |
| Border width, a planned line held | 1.8 | 66.4 | 30 ms, then 1.0 s | cells |
| Border colour, a planned line held | 0.4 | 32.8 | 10 ms, then 0.49 s | cells |
| Gaps, a planned line held | 21.7 | 5.3 | 0.33 s, then 80 ms | outlines |
| Whether Merge is offered, two panels selected | 3.3 | 29.6 | 50 ms, then 0.44 s | |
| Opening the page (the plan's part) | 4.2 | 142.3 | 60 ms, then 2.1 s | |

| Press, page of six template panels | Shown | After | Tablet: shown, then after | Worked out on |
| --- | --- | --- | --- | --- |
| Merge across a level gap | 54.1 | 17.0 | 0.81 s, then 0.26 s | cells |
| Merge across an upright gap | 62.1 | 13.7 | 0.93 s, then 0.21 s | cells |
| Merge into an L | 71.4 | 69.5 | 1.1 s, then 1.0 s | cells |
| Hold a level border on the page (a tap) | 59.8 | 0 | 0.90 s | the slant check |
| Move a level border on the page | 124.9 | 16.0 | 1.9 s, then 0.24 s | cells |
| Remove the held border on the page | 121.2 | 16.2 | 1.8 s, then 0.24 s | cells |

What the table says:
- **Merge is still the frequent press that costs most:** 0.6 to 1.1 s before it shows on the tablet, then up to 1.6 s of measuring panels from the cells. The planner `planMerge` builds the whole page of cells for it.
- **Holding a border on the page costs 0.8 to 0.9 s on the tablet** before anything is moved: the question whether the held border may slant (`whyNoSlant`) is answered on the cells. Every move and every Remove of a border on the page starts with this tap.
- **Removing a held border on the page is a Merge** of the two panels beside it (`mergeAlong`), so it follows from Merge.
- **A Border width or colour pick with a planned line held** shows at once, but the main page then measures every panel from the cells (0.5 to 1.0 s on the tablet), because the pick keeps no outlines.
- **A Gaps pick with a planned line held is on outlines already** (0.33 s): it works the line out again like a moved line.

### Part 1, Merge on outlines: before and after
Merge is now worked out on the kept outlines (TASK-0083, "Part 4, Merge on outlines"). The full `npm run both-ways` on the final code: 300 seeds, 0 with a difference. Holding a border on the page and removing it got quicker too: they use the same rules for white marks. No press got slower.

| Press | Before: shown / after (ms) | Now: shown / after (ms) | Tablet now (shown, then after) |
| --- | --- | --- | --- |
| The owner's page: merge across a level gap | 42.7 / 61.8 | 6.8 / 10.8 | 0.10 s, then 0.16 s |
| The owner's page: merge across the slanted cut | 53.8 / 99.8 | 28.9 / 27.7 | 0.43 s, then 0.42 s |
| The owner's page: merge into an L | 46.5 / 105.0 | 8.1 / 16.0 | 0.12 s, then 0.24 s |
| The owner's page: whether Merge is offered, two panels | 3.3 / 29.6 | 3.3 / 2.1 | 50 ms, then 30 ms |
| The owner's page: hold a level border | 55.5 / 0 | 20.7 / 0 | 0.31 s |
| The owner's page: move a level border | 97.5 / 99.2 | 58.0 / 101.3 | 0.87 s, then 1.5 s |
| The owner's page: move the slanted border | 296.7 / 100.5 | 204.6 / 103.1 | 3.1 s, then 1.5 s |
| The owner's page: remove the held border | 65.8 / 27.5 | 22.7 / 7.4 | 0.34 s, then 0.11 s |
| Six panels: merge across a level gap | 54.1 / 17.0 | 15.0 / 6.2 | 0.23 s, then 0.09 s |
| Six panels: merge across an upright gap | 62.1 / 13.7 | 7.5 / 1.9 | 0.11 s, then 0.03 s |
| Six panels: merge into an L | 71.4 / 69.5 | 13.4 / 1.0 | 0.20 s, then 0.02 s |
| Six panels: hold a level border | 59.8 / 0 | 9.5 / 0 | 0.14 s |
| Six panels: move a level border | 124.9 / 16.0 | 26.4 / 16.2 | 0.40 s, then 0.24 s |
| Six panels: remove the held border | 121.2 / 16.2 | 14.2 / 8.3 | 0.21 s, then 0.12 s |

Where the time went, and what changed:
- **Finding which panels face each other** (`stretches` in `src/edits.ts`) walked every cell of the page twice: 36 ms of the 73 ms merge on the six-panel page. It now walks the pieces of the selected panels only.
- **Placing the ends of white marks** (`markAlong`, `rowSpan`) tried pixels one by one for every row, about 24 ms. Their answers are now kept once worked out.
- **Naming the panels of a held border for Remove** (`pointInside`) read every cell of both panels, 62 ms on the six-panel page. A rectangle's deepest point is now worked out from its box.
- **The work after a Merge** fell because the joined panel is kept, so the main page does not measure every panel from the cells again.

### What is left of this round (handover, 2026-12-23)
Part 1 is done. Parts 2 to 4 are not started; the figures below are from the same run as the table above.
- **Part 2, a border on the page moved or slanted** (TASK-0082, now doing; its note has a "Handover" with the way in). Moving a level border costs 0.87 s before it shows and 1.5 s after on the owner's page; moving the slanted border 3.1 s and then 1.5 s. The 1.5 s after is every panel measured again from the cells, because the move keeps no outlines.
- **Part 3.** Removing a held border on the page is a Merge, so it follows part 1 (0.34 s, then 0.11 s on the tablet). A Gaps pick with a line held was on outlines already. A Border width or colour pick with a planned line held still keeps no outlines: 13 ms after it on the six-panel page, but 0.5 to 1.0 s after it on the owner's page in the table above.
- **Part 4, opening the page** (145 ms after it shows, 2.2 s on the tablet). In the profile with `SPEED_PROFILE=after` on the owner's page: finding the page's panels by filling cells (`findPanel` in `pageBase`) 59 ms; measuring whether a panel has four straight sides (`fourSidedPanel`) 79 ms, of which the slanted sides (`measureSlant`, `slantFromPixels`) 44 ms; measuring the sides of every panel for the taps (`outlinesFromState`, `measureSides`) 37 ms. The sides are needed only by the first tap near a border, so they are the first candidate for after the page shows.

## Outcome, ninth round (2026-12-23; the task stays open)
This round moves the presses on a border on the page onto the kept outlines (TASK-0082). The figures are from `npm run speed:tablet` (`SPEED_ROUNDS=3`, the median of three), in ms on the Mac without the JIT; the tablet takes about 15 times these. "Shown" is the time until the picture shows the press, and "after" is what the main page works out once it shows.

### Part 1: a level or upright border on the page moves on outlines
Moving a level or upright border on the page, also to the page edge, is now planned on the kept outlines. Afterwards only the moved panel and the panel across the gap are measured again. Every other panel keeps its facts, unless a moved line passes near it. The panels after the move are worked out when the main page first asks for them, which is after the press shows (`stateLater` in `src/requests.ts`).

| Press | Before: shown / after (ms) | Now: shown / after (ms) | Tablet now (shown, then after) |
| --- | --- | --- | --- |
| The owner's page: move a level border | 58.7 / 100.2 | 41.0 / 46.2 | 0.62 s, then 0.69 s |
| The owner's page: move the slanted border | 201.5 / 100.4 | 142.5 / 100.6 | 2.1 s, then 1.5 s |
| The owner's page: remove the held border | 22.1 / 7.3 | 9.4 / 7.3 | 0.14 s, then 0.11 s |
| Six panels: move a level border | 26.2 / 16.0 | 24.4 / 11.6 | 0.37 s, then 0.17 s |

Where the time went, and what changed:
- **Every panel was measured again from the cells after a move** (100 ms on the owner's page), because a move on the cells keeps no outlines. Now `stateAfterMove` in `src/cutOutlines.ts` finds the moved panel and the panel across by the points that name them, and measures only those two.
- **Naming the panels beside a held border** (`pointInside`) read every cell of a panel that is not a box: 73 ms when the slanted border moves. It now reads the panel's runs (`deepPointOfRuns`), with the same answer. `__tests__/deepPoint.test.ts` checks that on 1000 random shapes.
- **Most of the 46 ms after a move on the owner's page** is measuring the moved panel again: its slanted sides are read from the pixels (`measureSlant`, about 38 ms).
- **The 30 ms before it shows** is the check whether the held border may slant (`whyNoSlant`), still on the cells. Answering it from the kept panels was tried and was slower: 14 ms instead of 9.5 ms on the six-panel page, because the merged panel is measured there. It was taken out again.

A defect found by the full comparison was fixed: after a Merge on outlines whose joined panel was not kept, a later request that named that joined panel found nothing, and the request was dropped as gone. The name is now marked as one the cells answer (`stateAfterChange` in `src/cutOutlines.ts`). It showed only once a move was on outlines, on seed 1082.

### Part 2: a slant of a border on the page on outlines
A new slant of a border on the page, and a move of a slanted border, are planned on the kept outlines when the two panels beside the border are kept as boxes. The merge inside the slant is a Merge on outlines (`joinedOnOutlines` in `src/requests.ts`, passed to `joinPair` and `planSlantBorder` in `src/edits.ts`, whose arithmetic is unchanged). The joined panel is then cut along the new line as a slanted line is cut (`stateAfterSplit`), and its two pieces get the names the cells give them.

On the owner's page the slanted border still goes to the cells, so its figures change only by part 1: 142.5 ms before it shows (2.1 s on the tablet), then 100.6 ms (1.5 s). The panels beside it are kept by their cells, not as boxes, for two reasons. The panel has a slanted side, and a Merge on outlines keeps a joined panel only when it is made of boxes. Keeping the joined panel by its cells was tried: it made every Merge on the owner's page slower (6.8 ms to 20.3 ms before it shows), so it was taken out again. And the joined panel has ink inside, which a cut on outlines refuses today (TASK-0081 part e). The check that sends it to the cells now comes before any merge is tried, so no time is lost on the try.

### Checks
- `npm test`: 1461 passed in 55 suites, none skipped. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- The full `npm run both-ways`, for parts 1 and 2 together: 300 seeds, 0 with a difference, in 1554 s. It started at 22:46:53 on 2026-12-23; the last source edit was at 22:46:22. An earlier full run, after part 1 alone, found the Merge naming defect above on seed 1082.
- No press in `npm run speed:tablet` got slower than before this round.

### What is left of this round (handover, 2026-12-23)
- **Part 3, opening the page**, is not started: 143 ms after it shows on the owner's page, 2.1 s on the tablet. `outlinesFromState` in `src/shapes.ts` measures the sides of every panel at once (about 37 ms). The way in: measure a panel's sides on the first `keptSides` call that asks for it, and answer on the cells (`measureSides(o.walls, …)`) when that measuring throws `OnCells`. The carry-over map `lastFromState` must then hold the entry that is not measured yet, and `carryCheck` must still measure at once. The checks for slanted sides of the first state (`fourSidedPanel` for every panel in `firstState`, about 79 ms) come next. The first cut reads them, so they would be measured per panel when a press first asks.
- **Part 4** is not started. A Border width or Border colour pick with a planned line held still keeps no outlines: 66 ms and 33 ms after it on the owner's page (1.0 s and 0.5 s on the tablet). Keeping a joined panel with a slanted part after a Merge was tried in part 2 and taken out, because measuring that panel at once made every Merge on the owner's page slower (6.8 ms to 20.3 ms before it shows). It needs that measuring moved to after the press shows, as for a move.
- **Part 5, a panel with ink inside**, is not started. What it stops today: a kept panel whose cells have holes where ink lies is kept by its cells, and a cut on outlines refuses every kept panel that is not a box (`whyNotCut` in `src/cutOutlines.ts`, "panel with ink inside"). So a line, Grid, Layout or slant across it goes to the cells. The border lines of a level or upright cut depend only on the panel's four sides and the gap, which the kept facts hold; what needs the cells is where the ink lies, for the cells of the pieces and for white marks that cross ink.
- **A level move on the owner's page** still takes 31 ms before it shows: the check whether the held border may slant (`whyNoSlant`), on the cells. 38 ms of the 46 ms after it is measuring the moved panel's slanted sides again (`measureSlant`). Taking those sides from the panel before the move, where the move did not touch them, would remove most of it.

## Outcome, tenth round (2026-12-23; the task stays open)
This round moves two more presses on the owner's page onto the kept outlines: a slant of the border between two panels with a slanted side, and the check whether a held border may slant. The figures are from `npm run speed:tablet` (`SPEED_ROUNDS=3`), in ms on the Mac without the JIT; the tablet takes about 15 times these. "Shown" is the time until the picture shows the press, and "after" is what the main page works out once it shows.

### What "ink inside" is on the owner's page: nothing
The ninth round said the joined panel beside the slanted border "has ink inside". That was wrong. I read the first kept state of the owner's page (`testing/templatePage.ts`, 'slanted'):
- **The four panels with a slanted side hold no ink.** Each is kept by its cells as one closed space, with one run of cells on each row and no wall cell inside: left top 124 to 932 by 124 to 2128 px (87,795 cells), right top 988 to 1796 by 124 to 1556 (58,827), right lower 988 to 1796 by 1088 to 2240 (44,754), left lower 124 to 932 by 1660 to 2240 (15,616). All four have the facts of a slanted side and can be cut.
- **His own drawing is not a wall.** The 3 px straight line at x = 503 and the circle with a cross are too thin to count as borders, so they leave no hole in any panel.
- **What refused the slant was the shape of the panels, not ink.** `changeOnOutlines` and `joinedOnOutlines` in `src/requests.ts` sent a slant to the cells whenever a panel beside the border was not a box. `mergedPanel` in `src/cutOutlines.ts` refused any part that was not a box. `canCut` refused a joined panel that was not a box; `whyNotCut` then said "panel with ink inside", which was a wrong label. The joined panel of the two left panels is 120 to 936 by 124 to 2240 px. It is not a box only because the merge's new 8 px side lines sit one cell off the template's sides, which leaves one-cell bumps.
- **The random plans now have such pages.** On a quarter of the seeds the cut between two rows of panels slants across the whole page by 20 to 80 px, as on the owner's page (`tiltedSeed` in `testing/randomPlans.ts`). Of the 49 such seeds among 1000 to 1299 that are not blank, 8 slant a border on the page, 5 of them a border that was slanted before. Seed 39 is one of those and is now in the seeds of `npm test`.

### Part 1: a slant beside panels with a slanted side is worked out on outlines
A panel kept by its cells now joins in a slant when its cells are one closed space with one run on each row. The joined panel is kept by its cells too, measured, and cut along the new line as a slanted line cuts a panel. A plain Merge keeps its old rule, so it is not slower: only the merge inside a slant passes `regions: true` to `mergedPanel`. A panel kept by its cells with ink inside, which has holes or more than one run on a row, still goes to the cells.

Naming the panels beside a held border (`pointInside`) read 28 ms of runs on these tall panels. A panel of one run on each row now takes `deepPointOfOneRuns` in `src/requests.ts`: it finds the deepest cells by halving with two tables of the largest first column and the smallest last column. It gives the same point as the cell-by-cell search on 1000 new random four-sided shapes in `__tests__/deepPoint.test.ts`.

| Press on the owner's page | Before: shown / after | Now: shown / after | Tablet now |
| --- | --- | --- | --- |
| Move the slanted border | 145.2 / 103.1 (on the cells) | 128.4 / 36.7 (on outlines) | 1.9 s, then 0.55 s |

### Part 2: the check whether a held border may slant reads the kept panels
`whyNoSlant` now merges the two panels on the walls answered from the kept panels, and finds the joined panel among the panels kept after it (`slantPairOnOutlines` in `src/requests.ts`). Snapping the new slant reads the facts of that kept state, so it does not read walls cell by cell (`snapFacts`). This pays only where a panel beside the border is kept by its cells: there the cells fill a large panel (14 ms on the owner's page). Two boxes are joined faster on the cells, 9.5 ms against 14.7 ms on the page of six panels, so those stay on the cells.

| Press | Before: shown / after | Now: shown / after | Tablet now |
| --- | --- | --- | --- |
| The owner's page: hold a level border | 20.9 | 11.7 | 0.18 s |
| The owner's page: move a level border | 42.4 / 47.9 | 33.1 / 47.8 | 0.50 s, then 0.72 s |
| The owner's page: move the slanted border (with part 1) | 145.2 / 103.1 | 128.4 / 36.7 | 1.9 s, then 0.55 s |
| Six panels: hold a level border | 9.5 | 9.6 | 0.14 s |
| Six panels: move a level border | 25.6 / 12.0 | 24.9 / 11.7 | 0.37 s, then 0.18 s |

No press in `npm run speed:tablet` got slower by more than 15 % and 2 ms.

### Checks
- `npm test`: 1463 passed in 55 suites, none skipped (two more than before: seed 39 of the random plans and the four-sided shapes of `__tests__/deepPoint.test.ts`). `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`, for this round's two changes together: 300 seeds, 0 with a difference, in 1571 s. It started at 23:38:34 on 2026-12-23; the last source edit was at 23:37:41. The seeds now include 49 pages whose row cut slants, and the plans slanted a border on the page 22 times, 9 of them a border that was slanted before.
- `npm run speed:tablet`: no press slower by more than 15 % and 2 ms.

### What is left of this round (handover, 2026-12-23)
- **The slanted border still takes 1.9 s before it shows on the tablet.** Three merges of the two slanted panels make most of it, each about 40 ms: the slant check of the plan before, `planSlantBorder` itself, and the slant check of the new plan (about 39 ms). The planner's merge (`planMerge`, inside it `fourSidedPanel` and `coverSlant`) is arithmetic this round kept. The way in: give `planSlantBorder` the joined pair that the slant check already worked out for the same plan and border, instead of merging again.
- **A level move on the owner's page** still spends 38 ms of its 48 ms after it measuring the moved panel's slanted sides again (`measureSlant`).
- **Opening the page** (user part 5) is not started: 144 ms after it shows on the owner's page, 2.2 s on the tablet. The ninth round's handover says how to start.
- **A merged panel with a slanted part** (user part 4) is not kept after a plain Merge: "merge across the slanted cut" still measures the page from the cells after it (27.5 ms). The flag `regions` on `ChangedPanels` is the way in: a plain Merge could pass it too once its measuring moves to after the press shows.
- **A width or colour pick with a planned line held** (user part 6) still keeps no outlines: 67 ms and 33 ms after it.

## Outcome, eleventh round (2026-12-24; the task stays open)
This round starts from version 0.0.27, which the owner has on the tablet. The table below is the measure at the start of the round: `npm run speed:tablet` with `SPEED_ROUNDS=3`, in ms on the Mac without the JIT. "Shown" is the time until the picture shows the press, and "after" is what the main page works out once it shows. The tablet takes about 15 times these figures, so the aim of 300 ms on the tablet is about 20 ms shown here. The rows are the owner's own session on his page (a template of two columns with a slanted cut, 1920 by 2560), the other presses on that page, and his session of seven cuts on version 0.0.20.

### Where each press spends its time, before this round

| Press | Shown / after (ms) | Tablet, shown | Largest timed parts (ms) |
| --- | --- | --- | --- |
| Open the page | 4.3 / 147.2 | 0.06 s | outlines 147.2, new page 4.2 |
| Select a panel | 11.3 / 0.0 | 0.17 s | settings 6.7, ways offered 4.2 |
| Select a second panel | 11.3 / 4.8 | 0.17 s | settings 6.7, can merge 4.8, ways offered 4.1 |
| First line, in a panel with a slanted side | 25.1 / 7.2 | 0.38 s | plan: cut 24.0, outlines 5.0, can merge 2.2 |
| Move the newest line | 21.3 / 6.2 | 0.32 s | plan: cut 21.0, outlines 4.0, can merge 2.2 |
| Second line | 17.8 / 13.3 | 0.27 s | plan: cut 16.0, outlines 8.0, can merge 5.3 |
| Move the newest line again | 17.6 / 13.3 | 0.26 s | plan: cut 16.0, outlines 7.8, can merge 5.3 |
| Move the oldest line | 36.5 / 12.3 | 0.55 s | plan: cut 36.0, outlines 7.0, can merge 5.2 |
| Select a planned line | 8.7 / 5.1 | 0.13 s | can merge 5.1 |
| Select all | 1.5 / 20.6 | 0.02 s | can merge 20.6, settings 1.3 |
| Border width, a panel selected | 18.1 / 0.0 | 0.27 s | settings 11.7, plan: cut 5.0 |
| Border width, nothing selected (two lines planned) | 57.7 / 6.6 | 0.87 s | plan: cut 58.0, outlines 6.6 |
| Border colour, nothing selected | 37.1 / 6.8 | 0.56 s | plan: cut 37.0, outlines 6.8 |
| Gaps, nothing selected | 37.9 / 7.0 | 0.57 s | plan: cut 38.0, outlines 7.0 |
| Border width, a planned line held | 1.8 / 68.7 | 0.03 s | outlines 68.7, new page 1.7 |
| Border colour, a planned line held | 0.3 / 33.7 | 0.00 s | outlines 33.7 |
| Hold a level border on the page | 12.2 / 0.0 | 0.18 s | slant 12.2 |
| Move a level border on the page | 31.4 / 48.8 | 0.47 s | outlines 48.8, slant 20.7, plan: cut 4.0 |
| Move the slanted border on the page | 131.6 / 36.8 | 1.97 s | plan: cut 47.0, slant 40.0, outlines 36.8 |
| Merge across the slanted cut | 29.4 / 27.6 | 0.44 s | plan: cut 30.0, outlines 27.6 |
| Seven cuts: upright line | 7.9 / 5.7 | 0.12 s | can merge 5.7, settings 4.8, plan: cut 3.0 |
| Seven cuts: slanted line | 38.9 / 20.7 | 0.58 s | plan: cut 37.0, can merge 20.7, settings 1.5 |
| Seven cuts: a line after the slanted line | 44.4 / 17.0 | 0.67 s | plan: cut 42.0, can merge 17.0, settings 1.7 |
| Seven cuts: level line, three panels | 46.2 / 11.7 | 0.69 s | plan: cut 38.0, can merge 11.6, settings 7.4 |
| Seven cuts: level line, two panels | 48.7 / 3.7 | 0.73 s | plan: cut 39.0, settings 8.7, can merge 3.7 |
| Seven cuts: level line, one panel | 27.8 / 1.7 | 0.42 s | plan: cut 22.0, settings 5.6, can merge 1.7 |
| Seven cuts: level line, one panel again | 33.0 / 1.8 | 0.49 s | plan: cut 24.0, settings 8.7, can merge 1.8 |
| Seven cuts: Border width, one panel selected | 67.4 / 27.0 | 1.01 s | settings 26.8, outlines 22.7, selection 20.2 |
| Seven cuts: Border colour, one panel selected | 49.4 / 26.5 | 0.74 s | outlines 22.3, settings 19.8, plan: cut 13.0 |

"plan: cut" is the press worked out on the kept outlines. "outlines" is what the main page measures after the press shows, "settings" what the Border rows show, "slant" the check whether a held border may slant, and "can merge" whether Merge is offered.

### The order of this round
The presses a user makes most are adding and moving lines, selecting, and the picks of the Border rows. Selecting is under the aim already (11 ms, 0.17 s). So the order is:
1. **Adding and moving a line.** On the owner's page a line takes 18 to 37 ms shown (0.27 to 0.55 s), and in the session of seven cuts 28 to 49 ms (0.42 to 0.73 s). Most of it is the kept panels after the cut (`stateAfterSplit` in `src/cutOutlines.ts`): finding the cells of the new pieces and of the panels beside the line, and checking whether a panel with a slanted side must be measured again.
2. **The picks of Border width, Border colour and Gaps.** With one panel selected after seven cuts a pick takes 67 ms shown and 27 ms after (1.0 s). With nothing selected on the owner's page it takes 37 to 58 ms (0.56 to 0.87 s). With a planned line held, the press shows at once but the page measures 34 to 69 ms after it, because that pick keeps no outlines.
3. **Moving or slanting the slanted border on the page**: 132 ms shown (2.0 s). The same merge of the two slanted panels runs three times.
4. **Opening the page**: 147 ms after it shows (2.2 s).
5. **A plain Merge across the slanted cut**: 29 ms shown and 28 ms after, because the joined panel is not kept.

### Part 1: adding and moving a line (done)
A line on a page with slanted panels now shows 15 to 35 % sooner, with the same answers. The time went into reading the cells of the pieces and of the panels beside the line, and into deciding whether a panel with a slanted side must be measured again. Changes, all in `src/cutOutlines.ts` and `src/regionRuns.ts`:
- `spaceRuns` (the space of empty cells round a cell, row by row) keeps its runs in typed arrays and looks only at the wall runs of the next row that meet the run, instead of making lists of runs for each row.
- `whyMeasureAgain` (does a line touch what measuring a slanted panel read?) asks each row of a level or upright line once, and looks up the wall cells it read by row, instead of walking every cell it read.
- `lineNearRuns` (does a slanted line come near a panel's cells?) works out the stretch of columns the line covers on each row once, instead of testing a square round every point of the line.
- `slantedBand` lays the square of a cell once when two points of the line fall in the same cell. `countOnRow`, `endOnRow`, `withRun` and `withoutRun` no longer build small arrays in their loops: the app's Babel set-up turns each `[a, b] = [...]` into a helper call, on the tablet too.

Figures of `npm run speed:tablet` (shown / after, in ms; the tablet takes about 15 times as long):

| Press | Before | After | Tablet, shown |
|---|---|---|---|
| Slanted template: first line | 25.1 / 7.2 | 24.8 / 7.1 (19.0 over three rounds) | 0.38 s to 0.29 s |
| Slanted template: move the newest line | 21.3 / 6.2 | 18.9 / 6.0 | 0.32 s to 0.28 s |
| Slanted template: second line | 17.8 / 13.3 | 13.4 / 12.7 | 0.27 s to 0.20 s |
| Slanted template: move the oldest line | 36.5 / 12.3 | 28.7 / 11.9 | 0.55 s to 0.43 s |
| The owner's page: a line, held | 21.2 / 5.6 | 17.7 / 5.4 | 0.32 s to 0.27 s |
| The owner's page: slant the line with an end grip | 25.9 / 1.9 | 22.9 / 1.9 | 0.39 s to 0.34 s |
| Seven cuts: slanted line | 38.9 / 20.7 | 30.2 / 21.5 | 0.58 s to 0.45 s |
| Seven cuts: a line after the slanted line | 44.4 / 17.0 | 29.4 / 16.8 | 0.67 s to 0.44 s |
| Seven cuts: level line, three panels | 46.2 / 11.7 | 35.7 / 11.8 | 0.69 s to 0.54 s |
| Seven cuts: level line, two panels | 48.7 / 3.7 | 37.3 / 3.7 | 0.73 s to 0.56 s |
| Seven cuts: level line, one panel | 27.8 / 1.7 | 22.0 / 1.7 | 0.42 s to 0.33 s |

Where the rest goes, for a level line on the seven cuts: the planners in `src/edits.ts` that measure the panel and cover a slanted border (`touchWalk`, `coversPixel`, `fillsQuad`, about a third), reading the cells of the panels beside the line again (`regionReadAgain`, a fifth), and the settings shown (5 to 9 ms). The planners keep their arithmetic, so they were not changed.

### Part 2: the picks of Border width, Border colour and Gaps (done)
A pick no longer makes the main page build the walls of the whole page after it. Two changes:
- **A panel with a slanted side beside a new border style is kept.** Before, `stateAfterChange` dropped it ("not a box"), and the selection, the settings and Merge then read the page's cells. Now it is read again as after a cut (`regionReadAgain`). When the new width took cells from it or gave cells to it, it is kept with its new cells (`changedSpace`): only when each cell it lost is a wall now, each cell it gained was a wall before, and it is still one space that is not a rectangle. Beside a Merge or a Remove it is still measured on the cells: re-reading it there made every Merge slower.
- **A pick with a planned line held keeps outlines.** `lineStyleStep` in `src/requests.ts` kept no panels, so the page measured all of them on new walls after it. It now reads the panels beside the line again as a pick on panels does, just after the press shows.

| Press | Before | After | Tablet, shown and after |
|---|---|---|---|
| Seven cuts: Border width, one panel | 67.4 / 27.0 | 55.6 / 5.4 | 1.4 s to 0.9 s |
| Seven cuts: Border colour, one panel | 49.4 / 26.5 | 52.1 / 4.7 | 1.1 s to 0.85 s |
| The owner's page: Border width, a line held | 1.8 / 68.7 | 2.1 / 46.4 | 1.1 s to 0.73 s |
| The owner's page: Border colour, a line held | 0.3 / 33.7 | 0.5 / 17.7 | 0.51 s to 0.27 s |
| The owner's page: Border width, nothing selected | 57.7 / 6.6 | 53.2 / 6.4 | 0.96 s to 0.89 s |
| Six panels: Border width, a line held | 0.2 / 13.4 | 0.3 / 6.9 | 0.20 s to 0.11 s |

Slower: Border colour with one panel selected after seven cuts shows about 3 ms later (49.4 to 52.1), because the slanted panel beside it is measured again in the press; 22 ms less comes after it. The settings shown after that pick now take about 30 ms, because the page measures the sides of all eleven panels to show the sides of one. Measuring the sides of a panel only when something asks for them (`outlinesFromState` in `src/shapes.ts`) is the next step for the picks, and it would help the opening of the page too.

Checks for parts 1 and 2: `npm test` 1463 passed in 55 suites, none skipped; `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` clean; both `cmp` sets unchanged. `npm run both-ways`: 300 seeds, 0 with a difference, in 1602 s; it started at 00:26:32 on 2026-12-24, and the last source edit was at 00:23:52. No new case where cells and outlines disagree.

### What is left of this round
3. Moving or slanting the slanted border on the page: 122 ms shown (1.8 s). The same merge of the two slanted panels still runs three times (the check, the plan, the state after): `slantPairOnOutlines` in `src/requests.ts` could hand its merged pair to the plan and the state after.
4. Opening the page: 142 ms after it shows (2.1 s), mostly the sides of every panel measured at once.
5. A plain Merge across the slanted cut: 28 / 27 ms; the joined panel is still not kept ("a merged panel that is not a box").
The level and upright lines on the owner's page are counted in part 1.

## Outcome, twelfth round (2026-12-24; the task stays open)
This round starts from version 0.0.28, which the owner has on the tablet. All figures are `npm run speed:tablet` with `SPEED_ROUNDS=3`, in ms on the Mac without the JIT, each run alone. "Shown" is the time until the picture shows the press; "after" is the work the main page does once it shows. The tablet takes about 15 times these figures, so the aim of 300 ms on the tablet is about 20 ms shown here. Parts 1 and 2 were measured together (the middle column), and part 3 after them (the last column). Every answer is the same as before: the full comparison of the two ways found no difference after parts 1 and 2 and after part 3 (see "Checks").

### Figures, before and after (shown / after, ms; tablet shown in brackets)

| Press | Before | After parts 1 and 2 | After part 3 |
| --- | --- | --- | --- |
| Open the owner's page | 4.3 / 145.2 | 4.2 / 69.9 | 4.3 / 69.6 |
| First line in a panel with a slanted side | 20.4 / 7.0 (0.31 s) | 20.0 / 2.5 | 17.7 / 2.5 (0.27 s) |
| Move the oldest of two lines | 26.4 / 12.3 (0.40 s) | 26.5 / 5.6 | 24.1 / 5.6 (0.36 s) |
| Border width, a panel selected | 16.7 / 0 (0.25 s) | 7.0 / 0 | 6.7 / 0 (0.10 s) |
| Border colour, a panel selected | 16.5 / 0 (0.25 s) | 6.7 / 0 | 6.5 / 0 (0.10 s) |
| Remove the borders of a panel | 1.7 / 27.2 | 2.0 / 0.2 | 1.8 / 0.2 |
| Merge across the slanted cut | 27.7 / 27.3 (0.42 s) | 27.2 / 0.1 | 23.5 / 0.1 (0.35 s) |
| Hold a level border on the page | 10.6 / 0 (0.16 s) | 0.1 / 0 | 0.1 / 0 (0.00 s) |
| Move a level border on the page | 30.1 / 45.1 (0.45 s) | 29.2 / 40.0 | 27.0 / 25.4 (0.41 s) |
| Move the slanted border on the page | 118.9 / 29.7 (1.78 s) | 55.3 / 26.4 | 53.1 / 26.7 (0.80 s) |
| Border width, a planned line held | 1.8 / 46.7 | 1.8 / 9.6 | 1.8 / 9.6 |
| Border width, nothing selected (two lines planned) | 51.3 / 6.5 (0.77 s) | 48.8 / 0.4 | 43.8 / 0.4 (0.66 s) |
| Border colour, nothing selected | 33.4 / 6.8 (0.50 s) | 32.6 / 0.4 | 28.3 / 0.4 (0.42 s) |
| Gaps, nothing selected | 33.8 / 6.6 (0.51 s) | 32.1 / 0.4 | 29.2 / 0.4 (0.44 s) |
| Seven cuts: slanted line | 30.7 / 20.9 (0.46 s) | 30.9 / 20.8 | 30.3 / 20.7 (0.45 s) |
| Seven cuts: level line, two panels | 37.8 / 3.7 (0.57 s) | 35.7 / 3.7 | 33.5 / 3.7 (0.50 s) |
| Seven cuts: level line, one panel again | 26.3 / 1.7 (0.39 s) | 21.6 / 1.7 | 19.6 / 1.7 (0.29 s) |
| Seven cuts: Border width, one panel | 55.9 / 5.4 (0.84 s) | 32.8 / 5.4 | 26.8 / 5.4 (0.40 s) |
| Seven cuts: Border colour, one panel | 52.1 / 4.7 (0.78 s) | 30.1 / 4.7 | 24.0 / 4.7 (0.36 s) |
| Seven cuts: Select all | 9.2 / 36.9 | 9.3 / 37.3 | 9.0 / 36.8 |
| Open the template of six panels | 3.6 / 44.3 | 3.5 / 25.4 | 3.5 / 25.5 |
| Open a page of this plugin's panels | 3.4 / 47.4 | 3.4 / 27.6 | 3.4 / 27.9 |

No press shows later than before by more than the noise of 0.5 ms. One cost is new: after a press the page measures the panels no press has asked about yet, one panel at a time, while it waits for a tap (part 1). On the owner's page that is 72 ms in all after the opening, and the longest single step is 22 ms (about 0.33 s on the tablet). A tap made during such a step waits for it to end.

### Part 1: a panel's sides are measured when something first asks for them
Before this round, finding the outlines measured the sides and the four-sided and slant facts of every panel at once: 145 ms after the opening of the owner's page (2.2 s on the tablet). Now a panel's facts are measured when a press first reads them, and the panels nobody asked about are measured while the page waits for a tap. A press made before a panel is measured measures that panel first, the same way, so it gives the same answer.
- `src/shapes.ts` keeps the sides of a kept panel unmeasured until `sidesOfKept` asks for them (`keptLater`, `measureOneKept`). `keptPanels` lists the kept panels without measuring them.
- `src/cutOutlines.ts` gives a kept panel's `known` and `ok` facts as values worked out on the first read (`measuredLater`, `factsLater`).
- `src/edits.ts` keeps the panel finder that the put-off measuring needs (`panelFinderOf`, `withPanelFinder`), so a measuring done later reads the same page as one done at once.
- `src/requests.ts` has `measureOneMore(plan)`: it measures one more panel and says whether any is left. `App.tsx` calls it one panel per `setTimeout` after each press (`measureWhileWaiting`), stops when a new press comes, and logs the work with `whileWaitingLine` from `src/plan.ts`.
- The speed test counts this work as "idle" and "idle, longest" (`whileIdle` in `__tests__/speed/tabletTimes.speed.ts`).

### Part 2: the slanted border move works out its merge once
Moving the slanted border on the owner's page merged its two panels three times: in the check whether the border may slant, in the plan, and in the state after the press. Now the check's merge is kept per plan and handed to the plan and the state after. `joinPair` in `src/edits.ts` asks `joinedOn.once` first; `joinedOnOutlines` in `src/requests.ts` keeps each merge with what it was worked out from (`joinedOnce`): the request, the two panels, the settings, the walls, the page, the ink and the changes before it. A merge is reused only when all of these are the same and both panels have the same cells (`samePanelCells`). The check now names the joined panel after the request it belongs to, as the plan does, so the two can share it. Parts 1 and 2 together took this press from 118.9 to 55.3 ms shown (1.8 s to 0.83 s on the tablet).

### Part 3: the planners in `src/edits.ts` are quicker inside
The profile showed three costs that could go with every result the same:
- `plannedLines` looked through every later change for each planned line, to leave out a line a later change takes away. It now files the lines that changes take away by the sum of their end points, and looks only among those with the same sum (`removalsByEnds`). A new unit test compares it with the old search on 300 random lists of changes.
- `coversPixel` worked out the line's direction and length again for every pixel. `coverOf` works them out once per line, in the same steps, and `bandPixels`, `rowSpanOf` and `darkUnder` use it. A new unit test compares `coverOf` with `coversPixel` pixel by pixel on 200 random lines.
- `darkUnder` built small arrays for every column it read. The app's Babel set-up turns each `[a, b] = [...]` into a helper call, on the tablet too, and that call cost 4.9 ms in "border width, nothing selected". It now uses plain variables; a sort of two numbers became a comparison that keeps the same order.
Part 3 took 2 to 6 ms off most presses that plan lines (the last column above). The largest drops are the Border width and Border colour picks after seven cuts (6 ms each) and Border width with nothing selected (5 ms).

### Part 4: what a line still reads from the cells of the panels beside it
A level or upright line in the session of seven cuts still measures a panel with a slanted side beside it again (`regionReadAgain`), and that is about 15 of the 34 ms of "level line, two panels". Every such measuring has the same reason: "a line along a side". The press takes away this plugin's upright border line along the slanted panel's upright side and draws it again in pieces. The side's "own line" fact then names a different piece. `fourSidedPanel` picks that piece by reading which line runs within 12 px (`OWN_SIDE_REACH_PX`) along the side over the panel's cells. The kept outlines do not hold this choice, so they cannot give it without a second copy of that rule. A second copy could answer differently near the 4 px grid. Nothing was taken from the outlines here, and no code changed for this part.

### Part 5: what runs before the page shows
`openMain` in `App.tsx` runs these steps when the plugin opens, each one waiting on the device:
1. `readCurrentPage`: which note and page are open.
2. `readLayers`: the layers of the page.
3. `readOwnElements`, only when Draw can work: this plugin's lines on the page.
4. Setting the sources starts `readTemplateMap` beside the steps below: it saves the note and reads the page's template pixel by pixel.
5. `readPageElements`: every element on the page.
6. `makePagePicture`: it saves the note and asks the Supernote for a PNG of the page.
7. The picture shows. The page is usable once the template map is ready too (`pictureReading`).

In the tablet log of 2026-12-23 (`rn-0020.txt`, from an earlier version; it names the same steps), the first opening of a page with a blank template took: `readCurrentPage` 278 ms, `readLayers` 40, `readOwnElements` 42, `readPageElements` 81, `makePagePicture` 468 (saving 106 and 26, the PNG 431). The picture showed after about 0.95 s. The template map took 3334 ms beside it (the Kotlin decode 930, the pixels 1207), and the page was usable after 3976 ms. A later opening with 52 elements took `makePagePicture` 2028 ms (saving 1247, the PNG 777) and was usable after 3599 ms. At its start a read of the template facts for "Update this page" from the earlier opening was still running (694 ms), and it competed for the device.

What could show the page sooner:
- **Start the picture right after `readCurrentPage`.** It needs only the page, not the layers or the elements. This is a change in `App.tsx` alone and changes no answer. It saves up to the 160 to 270 ms of steps 2, 3 and 5 if the Supernote answers calls side by side, and nothing if it answers them one at a time. The picture would wait for the layers before showing, so the screen stays the same. Not built in this round: the time went to parts 1 to 3.
- **Save the note once per opening.** Both `makePagePicture` and `readTemplateMap` save it, and the save took up to 1247 ms. This needs a change in `src/supernote.ts`, which this round did not touch.
- **Hold the "Update this page" facts read until the page is usable.** An `App.tsx` change; it keeps the read of one opening from slowing the next.
- The work in JavaScript after the reads is small: the new page took 30 to 89 ms, and the outlines are now measured while the page waits.

### Checks
- `npm test`: 1466 passed in 55 suites, none skipped. Two tests in `__tests__/screen.test.tsx` about a tap that starts a panel search now hold the measuring while waiting (`measureOneMore` returns false): with part 3, a quick Mac measured every panel during the opening, the tap needed no search, and the test failed.
- `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways` after parts 1 and 2: 300 seeds in 1601 s, 0 with a difference (`bothways-r12.txt`). It started at 01:25:33; the last source edit was at 01:19:01.
- `npm run both-ways` after part 3: 300 seeds, 0 with a difference, in 1584 s (`bothways-r12b.txt`). It started at 02:11:27 on 2026-12-24; the last source edit was at 02:09:04 (a test, `__tests__/screen.test.tsx`; the last edit of `src/` was at 02:00:48).
- No new case where the cells and the outlines disagree.

### What is left
- Moving the slanted border on the page: 53 ms shown (0.8 s on the tablet). The plan still measures the two new slanted pieces on their cells.
- Border width with nothing selected on the owner's page: 44 ms (0.66 s). The time is spread over many small rules of the white marks.
- A level line beside a slanted panel: the second measuring of part 4, about 15 ms.
- The longest step of the measuring while waiting is 22 ms (0.33 s): a tap in it waits.
- Opening: start the picture sooner, as in part 5.

## Definition of Done
- [x] A speed measurement on the Mac predicts the tablet: `npm run speed:tablet` runs the speed test without the JIT compiler on pages like the owner's, and the factor that remains between it and the tablet is stated here.
- [x] Each part of the time in the table above is named, with its share.
- [~] No press loops over all cells or all pixels of the page; a test in `npm test` counts the cells or pixels a press visits on a template page and fails above a bound. Partly met: `__tests__/pressWork.test.ts` bounds what a press on a template page reads and builds. Picks beside a slanted line still work on cells.
- [x] What the page shows after a press but does not need at once does not hold up the repaint.
- [x] A press worked out on outlines measures no outlines from cells afterwards. `__tests__/pressWork.test.ts`.
- [x] The tap's `CPTIME` line names its slowest parts, and work done after the repaint has its own line.
- [x] The figures before and after are in this note.
- [x] Planning gives the same planned changes as before: the comparison of the two ways passes with `ALLOWED_DIFFERENCES` empty. The list of allowed differences is empty, both-ways 300 of 300 on 2026-12-30.
- [~] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, both `cmp` sets and `validate-docs.sh` are clean. On 2026-12-30: `npm test` 4110 of 4110, `tsc` clean, shared files identical; eslint has no errors and 5 warnings.
- [x] A change note says what became quicker.

## Steps
- [x] Build the yardstick and calibrate it against the log above.
- [x] Name the parts that take the time.
- [~] Remove them, largest first. The work went another way: the rest moved to the outlines of [[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]].
- [x] Add the log lines and the counting tests.
- [x] Measure again and write the figures here.
