---
type: "[[task]]"
id: TASK-0080
title: "Taps and the selection use kept panel outlines"
status: done
phase:
owner: agent:claude
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, three messages: work on panels in the plugin must be much quicker; panels may be found in pixels, but are then kept and changed as shapes with sides"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "L"
due: ""
depends: ["[[TASK-0079-A-Test-Compares-Old-And-New-Planning]]"]
blocks: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]"]
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Taps and the selection use kept panel outlines

After this task a tap on the picture finds its panel or its border without searching the page's cells again, because the panels are kept as outlines with the plan. Selecting a border of the page takes about half the time it took on the Mac, and selecting a planned line about a tenth. This is step S1 of the plan, and the first one the owner can feel.

## Where it stands (2026-12-30)

Built and tested on the computer: taps and the selection are answered from the kept outlines. What is missing is a time and a look on the tablet. No box is open. The task stays `doing` because [[TST-0012-Panel-Outlines-On-Device]] has no verdict in the release ledger, and the release checks refuse a done task whose check has none.

## What is built
- **The outlines,** in the new `src/shapes.ts`. For each panel of a plan it keeps the panel finder's answer (its cells, bounds and rectangles) and its sides as the border under a tap reads them (`PanelSides` in `src/edits.ts`, exported as `measureSides`).
- **Measured once per plan.** `outlinesOf(plan)` in `src/requests.ts` measures them and keeps them with the plan object. The main page asks for them just after the render that follows a press; the first tap after opening measures them if nothing has.
- **Carried over.** A panel is not measured again when nothing near it changed since the outlines measured last: its cells are the same, no cell of the walls changed within `CARRY_REACH_PX` (160 page pixels) of it, no space that comes that near changed, and the planned lines and the page lines taken away that come that near are the same. A space that reaches all four edges of the page is no panel before or after, so a change in it does not count.
- **Used for** the panel under a tap (`toggleAt`), the selected panels (`selectionOf` and `panelsAt`), the border under a tap (`heldLineAt`, `heldLine` for a border) and the sentence why there is none (`whyNoLineAt`). `src/edits.ts` takes the outlines through two optional parameters: `PanelFinder` for `panelAtPoint`, `toggleSelection` and `resolveSelection`, and `SidesOf` for `borderUnder` and `besideOtherShape`. Left out, they search the cells as before.
- **`App.tsx` asks the plan.** `pageIsNew`, `emptyAreaOf`, `selectionOf`, `toggleAt` and `tapIsKnown` in `src/requests.ts` replace the calls of `isNewPage`, `emptyPageArea`, `resolveSelection`, `toggleSelection` and `roundIsKnown` on the walls. The page the main page plans on has `planOn: 'outlines'`.
- **The fall-back and its count.** A question the outlines cannot answer goes to the cells and is counted. That happens for a panel narrower or lower than `MIN_PANEL_PX` (mostly the closed gap between two borders, which the random plans tap often), for a panel asked about from a point outside its own cells, and for a tap on a wall cell next to a panel with a small space closed off inside it. Any other tap on a wall cell is answered from the outlines: the panel finder starts from the nearest empty cell (`nearestEmptyCell`, a look round the tap with no fill), and the kept panel holding that cell is the answer when its empty cells are one space (`oneSpace`). The tap's `CPTIME tap time` line then ends with ", 2 panels looked up on the cells"; with none it is as before. A tap in the margin finds no panel on the cells either and is not counted.
- **A log line after a press:** `CPTIME outlines: 2 panels measured, 8 carried over, 30 ms`.

Every planned change itself is still worked out on cells in this task.

## Files
`src/shapes.ts` (new, 373 lines), `src/requests.ts` (about 120 lines), `src/edits.ts` (the two optional parameters and `measureSides`, about 40 lines), `src/plan.ts` (the two log lines), `src/tapClock.ts` (the count), `App.tsx` (the calls above and the measuring after a press), `__tests__/shapes.test.ts` (new), `testing/bothWays.ts` (the new questions in `probe`), `__tests__/both-ways/manyPlans.both.ts` (checks every carried panel), `__tests__/speed/tapTimes.speed.ts` (asks what the main page asks, on outlines or with `SPEED_ON=cells` on cells).

## Hard cases
- **A panel that is not closed has no outline.** A tap there goes to the cells; it finds no panel there either.
- **A loose straight line inside a panel, and two of this plugin's lines that the cells join into one border.** The sides are measured by the same code as before (`panelSides`), so the outline records what the cells show.
- **A slanted side that cannot be measured** is kept as the sides of kind 'other', measured once, and the border under a tap refuses it as before.
- **Clear.** `clearLabels` stays on the cells, and Draw counts again with `clearPanels` in the same cells. The probe compares the labels both ways.
- **What a panel's sides depend on.** `panelSides` reads the tap's point only to ask whether it lies in the panel's own cells. So the sides are kept per panel, and a panel asked about from a point outside its cells goes to the cells and is counted.

## Definition of Done
- [x] The comparison test of old and new passes for the kinds of change in this task. Evidence, 2026-12-23: `__tests__/planBothWays.test.ts` and `__tests__/randomPlans.test.ts` pass with `'taps'` in `ON_OUTLINES`; `BOTH_WAYS_SEEDS=60 npm run both-ways`: 60 seeds in 549 s, 0 with a difference, with every carried panel also measured again and compared. The list of allowed differences stays empty. Breaking the panel finder or the sides on outlines on purpose makes seed 1 fail at once (tried by hand, not kept).
- [x] `src/shapes.ts` has its own tests (`__tests__/shapes.test.ts`, 16 tests): every panel of a page of 10 panels is kept with the sides measured on the cells; a press carries at least 10 panels over and measures 2 to 8 again; a panel asked about from outside its cells goes to the cells and is counted; a tap on a wall cell gives the panel the cells give and is counted only when the outlines cannot tell; a new page keeps no panel; the two log lines read as before when nothing went to the cells; and six random plans pass with every carried panel measured again and compared. The slanted sides, L shapes and loose lines come from the random plans, which reach them (TASK-0079, "Trials").
- [x] Selecting a panel or a border builds and fills no grid of cells once the outlines are kept: the test "answer a tap on a panel and on a border with no flood fill and no new grid of cells" counts `floodFill` and `emptyGrid` and finds none. Without the outlines the same taps fill 17 times.
- [x] The numbers Clear shows are the same as before: `clearLabels` did not change, and the probe compares `clearLabelsOf` both ways.
- [x] `npm run speed` before and after is in this note ("Time"), with the time that measuring adds to a press.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean. Evidence, 2026-12-23: `npm test` passes 45 suites and 1330 tests (before this task: 44 suites, 1314 tests); `tsc` and `eslint` print nothing.
- [x] `cmp` finds both sets of shared files unchanged: the six files shared with the composition guides plugin and the five shared files of the common plugin code are the same byte for byte (2026-12-23).
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. Evidence: version 0.0.17, 2026-12-23.
- [x] A change note says what became quicker: [[CHG-20261223-Taps-Read-Kept-Panel-Outlines]].
- [~] The owner has tried it on the Supernote with [[TST-0012-Panel-Outlines-On-Device]], part A, and the `CPTIME` times are in that note. Moved to TST-0012 steps 1 and 2: the tests on the computer pass (`__tests__/shapes.test.ts`); nobody has seen this on the Supernote yet.

## Steps
- [x] Record the "before" numbers with `npm run speed`.
- [x] Build the outlines from the cells, with their tests.
- [x] Answer taps and the selection from them. The slant question stays on cells ("Outcome").
- [x] Change the calls in `App.tsx`.
- [x] Measure again.
- [~] Install, and read the log. Installed (0.0.57 is in `MyStyle` since 2026-12-30). The reading of the times moved to TST-0012 step 11; nobody has walked part A on the Supernote yet.

## Time
`npm run speed` on the Mac, median of 9 runs, on the page of 10 panels and 400 pen strokes. "Before" is the same file run on cells (`SPEED_ON=cells`), right before "after"; the run at the start of this task (median of 5) gave the same numbers within a millisecond or two. Times are the handler and the render after it together, in ms, for plans of 1, 5 and 15 requests.

| Tap | Before (1 / 5 / 15) | After (1 / 5 / 15) |
| --- | --- | --- |
| Select a panel | 5.9 / 9.0 / 12.7 | 3.3 / 8.1 / 9.4 |
| Select a second panel | 8.9 / 16.4 / 16.1 | 8.1 / 14.7 / 14.3 |
| Tap outside every panel | 3.2 / 2.9 / 2.2 | 0.4 / 0.5 / 0.9 |
| Select a border of the page | 22.6 / 24.0 / 34.7 | 9.4 / 12.9 / 16.3 |
| Select the newest planned line | 6.9 / 8.0 / 10.6 | 0.7 / 1.0 / 1.6 |

The handler of "select a panel" went from 3.3 / 3.6 / 7.6 ms to 0.4 / 0.5 / 1.3 ms. What is left of a selection's time is the render: the settings shown (`settingsShown`), the ways offered and Merge's trial merge, which this task did not move.

The presses themselves take the same time as before. Measuring the outlines after a press adds 8.5 to 29 ms on the Mac (8.5 to 47 ms when Border width changes every planned line). It runs after the render of the press, so the press shows first, and a tap made meanwhile waits for it. On the Supernote, 10 to 20 times slower, that is roughly 0.1 to 0.6 s. Half of it is the panel finder run once for each panel on the new walls; the other half is measuring the panels the press came near.

Renders per tap (`renders.speed.tsx`): selecting a second panel, a tap outside every panel, selecting a border of the page, and the same taps on a new plan now render once instead of twice. The outlines are measured by then, so these taps no longer show "Looking for the panel…" first. The first tap after opening still renders twice: the outlines are measured at that tap.

## Outcome
- **On outlines:** the panel under a tap, the selected panels, the border under a tap and why there is none, and whether a tap needs "Looking for the panel…".
- **Stayed on cells:** whether a held border may slant (`whyNoSlant`) and whether the selection can be merged (`canMerge`). Both make a trial merge on cells (`joinPair`, `planMerge`), which is a press worked out; they move with Merge in [[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]. Each is kept per plan and runs once per held line or selection. Clear's labels (`clearLabels`) stay on cells on purpose: Draw counts again in the same cells. Whether the page is new (`isNewPage`) is one pass over the cells, kept per set of walls; `App.tsx` now asks it of the plan.
- **The walls are still built once per press.** The outlines are measured from them, and every press still plans on them until S2 to S4. So this cost stays until [[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]].
- **Fall-backs:** in the 60 seeds, 3777 questions went to the cells, against 783 panels measured and 175 carried over. All 3777 were panels not kept: the closed gaps between two borders, narrower than `MIN_PANEL_PX`, which the random taps hit often. No tap on a wall cell and no point outside a panel went to the cells. Before the wall-cell shortcut it was 36865, nearly all taps on border lines. On the device a fall-back shows as ", N panels looked up on the cells" at the end of the tap's CPTIME line.
- **For S2** ([[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]): see "What S1 leaves for S2" below.

## Progress (2026-12-24, TASK-0085 twelfth round)
A kept panel's sides and its four-sided and slant facts are now measured when a press first reads them, not for every panel when the outlines are found. `sidesOfKept` in `src/shapes.ts` measures them on that first read; `keptPanels` lists the kept panels without measuring them. The panels no press has asked about are measured one at a time while the page waits for a tap (`measureOneMore` in `src/requests.ts`, called from `App.tsx`). A tap on a panel not yet measured measures it first, the same way, so it selects the same panel. The figures are in [[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]], "Outcome, twelfth round".

## What S1 leaves for S2
- **Outlines belong to a plan object.** `outlinesOf(plan)` measures once per plan; `outlinesKept(plan)` says whether it has. A press that reads the outlines of the plan before it should find them measured, because the main page measures them after each press; on a plan nobody measured, the first call measures every panel (about 37 ms on the Mac with 15 requests).
- **Carrying over compares with the outlines measured last,** whichever plan they belong to. It needs the same page under the plan (`samePage`: walls, this plugin's lines and the ink as the same objects). Start again and a change of ticks therefore measure every panel again. Every carried panel is checked against a fresh measurement in `__tests__/shapes.test.ts` and in `npm run both-ways` (`checkCarried`); keep that check on when the carrying changes.
- **`CARRY_REACH_PX` is 160 page pixels.** A rule of S2 that lets a change alter a panel's sides from further away must raise it, or the carry check will fail.
- **Region objects matter.** `keptSides` and `keptFinder` find a kept panel by its region object, which the panel finder in `src/panels.ts` keeps per walls object. A carried panel still runs the panel finder once on the new walls to get that object; that is half of the measuring time. `src/panels.ts` is shared and cannot change, so a quicker way has to stay outside it.
- **Read the outlines only when they are kept, or on a tap** (`readsOutlines` in `src/requests.ts`). A render right after a press asks the cells, so it does not measure the outlines before the press shows.
- **The probe asks the new questions** (`pageIsNew`, `emptyAreaOf`, `clearLabelsOf`, `canMergeIn`, `selectionOf`, and `toggleAt` at every panel tap). A new question that S2 moves must be added there first.

## Notes
- Expected by the design: a tap from 14 to 40 ms down to 1 to 3 ms on the Mac; measuring after a press 10 to 20 ms; the slant question from about 70 ms to about 1 ms in most cases. Measured: the taps that only read the outlines (a planned line, outside every panel) are at 1 to 2 ms; the border and the panel taps keep 8 to 16 ms of render; measuring after a press is 8 to 47 ms; the slant question did not move.
- [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] edits `App.tsx` too. Its layout of the selection row is kept.
- The list of files in `CLAUDE.md`, "Project-specific notes", needs a sentence about `src/shapes.ts`. The main session adds it.

## What S0 leaves for this step
- **Switching on.** Add `'taps'` to `ON_OUTLINES` in `src/requests.ts` and branch on `onOutlines(plan.page, 'taps')` in `panelsAt`, `heldLineAt`, `whyNoLineAt`, `whyNoSlant` and the selection.
- **New questions must be compared.** The calls `App.tsx` will ask of the plan (`toggleSelection`, `resolveSelection`, `isNewPage`, `canMerge`, `clearLabels`, `emptyPageArea`, `roundIsKnown`) must be added to `probe` in `testing/bothWays.ts`. The test only compares what `probe` asks.
- **A panel's cells are compared.** The comparison checks `region` of every panel byte for byte. If `region` becomes lazy, it must still give the same cells when read.
- **Answers remembered by the walls object.** While nothing is planned, both ways share one walls object. An answer of the outlines must not be kept in a `WeakMap` keyed by the walls alone (see the plan, "Where each fact comes from").
- **Remembered answers per plan.** `keptFor` and `keptOf` in `src/requests.ts` keep answers per plan and per step object. The comparison gives the outlines way its own step objects, so outlines kept there stay apart.
- **The count of worked-out steps** (`workedOut`) counts both ways in the comparison test. A test that counts builds should run without the wrapper.
- **Speed of the comparison.** The cost is the cells way: the line under a tap takes 4 to 40 ms per tap. Keep the tap spacing of TASK-0079 unless a new question needs denser taps.
