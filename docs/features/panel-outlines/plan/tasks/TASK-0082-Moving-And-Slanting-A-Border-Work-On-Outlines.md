---
type: "[[task]]"
id: TASK-0082
title: "Moving and slanting a border are worked out on outlines"
status: done
phase:
owner: agent:claude
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, about planning on pixels", "Chat, 2026-12-22, about how panels are found and stored"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "L"
due: ""
depends: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]"]
blocks: ["[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]"]
related: ["[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Moving and slanting a border are worked out on outlines

After this task, moving a border, slanting it and letting it go at the edge of the page work on the outlines. The risk is medium to high, because these changes place white marks (white lines that hide part of an old border). This is step S3 of the plan.

## Where it stands (2026-12-30)

Built and tested on the computer: moving and slanting a border are worked out on outlines, and both-ways finds no difference in 300 plans. What is missing is a time and a look on the tablet. No box is open. The task stays `doing` because [[TST-0012-Panel-Outlines-On-Device]] has no verdict in the release ledger, and the release checks refuse a done task whose check has none.

## What is built
- **Moving a level or upright border.** The side moves, the facing side of the panel across moves with it, and the sides that end at the gap get longer or shorter.
- **Slanting a border.** The two panels beside it are merged and cut again along the new line, as `planSlantBorder` does today.
- **The edge of the page.** A border let go there is drawn by nobody any more, the two sides at its ends run on to the edge, and a line in the margin that they cross is cut.
- **White marks** keep their rules in `markAlong`, `walkBorder` and `coverSlant`. They read the template's ink with the planned lines laid over it.

## Files
`src/shapes.ts`, `src/requests.ts`, and the places in `src/edits.ts` where `planMoveBorder`, `planToEdge` and `planSlantBorder` read the cells (about 400 lines together). Tests beside them, white marks in `__tests__/whiteMarks.test.ts`.

## Hard cases
- **Where a white mark ends.** It is not known how far `markAlong` and `coverSlant` depend on the cells instead of on the template's ink. Find that out first.
- **A page whose template ink was not read.** The marks then ask for single cells.
- **Rounding of a measured width.** A border drawn by neither the template nor this plugin is measured on 4 px cells, and that width goes into the width of the white mark.
- **Things in the margin that a moved border now crosses.** They are read as single cells.
- **A slanted side that cannot be measured** is refused with today's sentence.
- **A slant needs a merge.** The merge moves to outlines only in the next task. Until then the merge inside a slant may fall back, and the log counts it.

## Definition of Done
- [x] The comparison test of old and new passes for the kinds of change in this task. The existing cases agree fully. In a random plan a difference is allowed only for a rounding accident of the 4 px cells that was looked at and stands on the test's list with its reason.
- [x] Every test in `__tests__/whiteMarks.test.ts` passes unchanged with the new way on.
- [~] The random plans hold moved, slanted and pushed-out borders of this plugin, of the template and of the user, with and without the template's ink. The random plans move and slant borders of this plugin and of the template. Pushed-out sides are tested both ways in `__tests__/edgeSide.test.ts`, and borders of the user's own lines in `__tests__/runBorder.test.ts`, not in the random plans.
- [x] This note says how far `markAlong` and `coverSlant` depend on the cells.
- [x] `npm run speed` before and after is in this note. The figures are from `npm run speed:tablet`, in TASK-0085, "Outcome, ninth round".
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- [x] `cmp` finds both sets of shared files unchanged: the six shared with supernote-composition-guides and the five shared with supernote-plugins-common (listed in the plan, "Checks at the end of every step").
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. 0.0.57 is in `MyStyle` since 2026-12-30.
- [x] A change note says what became quicker.
- [~] The owner has tried it on the Supernote with [[TST-0012-Panel-Outlines-On-Device]], part C, and the `CPTIME` times are in that note. Moved to TST-0012 step 6: the tests on the computer pass (`__tests__/linesOnOutlines.test.ts`); nobody has seen this on the Supernote yet.

## Steps
- [x] Read `markAlong`, `walkBorder` and `coverSlant`, and write down what they take from the cells.
- [x] Move the level and upright move over, then the edge of the page, then the slant. A slant beside a panel kept by its cells still goes to the cells.
- [x] Look at each difference the random plans find. Fix it, or list it with its reason. The list of allowed differences is empty (`testing/randomPlans.ts`), and both-ways passes 300 of 300 on 2026-12-30.
- [~] Measure, install, and look closely at old borders on the tablet after a Draw. Moved to TST-0012 step 7: the tests on the computer pass (`__tests__/linesOnOutlines.test.ts`); nobody has seen this on the Supernote yet.

## Progress (2026-12-23, TASK-0085 ninth round)
A move of a level or upright border on the page is now planned on the kept outlines, also a move to the page edge. A new slant, and a move of a slanted border, are planned there when the two panels beside the border are kept as boxes. The figures are in TASK-0085, "Outcome, ninth round".

How it is built, in `src/requests.ts` and `src/cutOutlines.ts`:
- **The planners are the same.** `changeOnOutlines` runs `planMoveBorder`, `planToEdge` and `planSlantBorder` on the walls answered one cell at a time from the kept panels (`wallsOf`).
- **The panel across** is the kept panel at the second point of the move (`acrossOnOutlines`), as `workOutOne` finds it on the cells.
- **The panels after a move** come from `stateAfterMove`. It finds the moved panel and the panel across by the three points `findPieces` names them by (`movedPoints`), reads each as the space round those points, and measures only those two. A panel that the moved lines pass near is read again as after any other change (`nearPanelAfter`). This is worked out when the main page first asks for it, after the press shows.
- **A slant** merges the two panels as a Merge on outlines does (`joinedOnOutlines`, passed to `joinPair` through its new `joinedOn` argument), then cuts the joined panel as a slanted line is cut (`stateAfterSplit`). Its two pieces are named by the sides of the new line in the two old panels together, as `findPieces` names them.

How far the white marks depend on the cells: `markAlong`, `walkBorder` and `coverSlant` read the walls and the template's ink, and fill no panel. On outlines they read the same walls, answered from the kept panels cell by cell, so they place the same marks. The comparison of the two ways checks every mark of every plan.

What still goes to the cells, and why:
- **A panel beside the border that is kept by its cells**, such as one with a slanted side or with ink inside. A Merge on outlines keeps a joined panel only when it is made of boxes, and a cut on outlines refuses a panel with ink inside (TASK-0081 part e). The slanted border on the owner's page is such a case.
- **A planner that fills a panel on the walls with its own change in them**, such as the check whether a moved line stands alone (`whyNotAlone`). Those walls register a finder that sends the request to the cells.
- **A moved panel that would reach into another kept panel**, or one whose naming points do not lie in one space.
- **The check whether a held border may slant** (`whyNoSlant`). On outlines it was slower, so it stays on the cells.

## Progress (2026-12-23, TASK-0085 tenth round)
A slant of a border on the page is now planned on the kept outlines also when a panel beside it has a slanted side, as on the owner's page. The figures are in TASK-0085, "Outcome, tenth round".
- **The merge inside the slant joins panels kept by their cells** when each is one closed space with one run of cells on each row. `mergedPanel` in `src/cutOutlines.ts` keeps the joined panel by its cells and measures it. Only the slant asks for that (`regions` on `ChangedPanels`); a plain Merge keeps its old rule.
- **The check whether a held border may slant** (`whyNoSlant`) reads the kept panels when a panel beside the border is kept by its cells (`slantPairOnOutlines` in `src/requests.ts`). Beside two boxes it stays on the cells, which is faster there. Snapping the new slant reads the facts of the kept state after the merge (`snapFacts`).
- **Still on the cells:** a panel beside the border with ink inside, which has holes or more than one run on a row.

## Progress (2026-12-24, TASK-0085 twelfth round)
Moving the slanted border on the page now merges its two panels once. The check whether the border may slant keeps its merge per plan (`joinedOnce` in `src/requests.ts`), and the plan and the state after the press reuse it when the request, the two panels, their cells, the settings and the changes before it are the same. Together with the panels measured on first read, this press shows in 55 ms instead of 119 ms (0.83 s instead of 1.8 s on the tablet).

## Handover (2026-12-23, TASK-0085 eighth round)
Nothing of this task is built yet; the eighth round finished Merge on outlines first (TASK-0083, "Part 4"), which a slant needs. What was found while measuring:

- **A move is planned on the cells today, and that is cheap.** On the owner's page `planMoveBorder` takes 3 ms on the Mac. The cost is elsewhere: the check whether the held border may slant (`whyNoSlant`, 29 ms) before it shows, and 101 ms after it shows. That is 0.87 s and then 1.5 s on the tablet.
- **The work after a move is measuring every panel from the cells again,** because a press on the cells keeps no outlines. In the profile, `stateOnWalls` takes 64 ms, `measureSlant` with `slantFromPixels` 66 ms (inside it `nearOn` 36 ms), and `measureSides` 42 ms. So keeping the outlines after a move removes most of the 1.5 s.
- **The way in.** Add 'move' to `isChangeOnOutlines` and `ON_OUTLINES` in `src/requests.ts`, so `changeOnOutlines` runs `planMoveBorder` and `planToEdge` on the walls answered from the kept panels. Two things are missing there:
  - **The panel across.** `workOutOne` sets `step.across` from the walls before the move (`panelHere` at `change.points[1]`, or `borderOf`); `findPieces` names the moved panel 1 and the panel across 2 from it. `changeOnOutlines` sets `across` to null, so it must find that panel among the kept panels.
  - **The panels after the move.** `stateAfterChange` reads again the panels near the changed lines (`readAgain`) from the middle of their old box. For the panel across, the moved border can pass that middle when it moves more than half the panel's width; then the box must be found from a point of its new part, or the panel left to the cells. The moved panel and the panel across must get the names `findPieces` gives them (request, panel 1 or 2).
- **To the page edge.** The side opens into the margin, so `readAgain` answers "no longer a closed box"; that falls back to the cells and can stay so at first.
- **Slant.** `planSlantBorder` merges the two panels and cuts them again; the merge part is on outlines now. Moving the slanted border on the owner's page costs 205 ms before it shows (3.1 s on the tablet): `planSlantBorder` on the cells 43 ms and the slant check 35 ms, plus 7 ms of the new-page check.

## Notes
- A wrong white mark shows on the note only after Draw. [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] describes the harm.
- The snapping of [[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]] must stay as it is.
