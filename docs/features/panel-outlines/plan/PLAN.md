---
type: "[[plan]]"
title: "Panel outlines plan"
status: done
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on the speed of the panel pages", "Chat, 2026-12-22, on finding panels and keeping them as outlines", "Chat, 2026-12-22, on planning with pixels"]
implements: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[REF-0003-How-Other-Tools-Select-Cut-And-Merge-Panels]]"]
---

# Panel outlines plan

## Delivery sequence
The change comes in six steps. After each one all tests pass and the plugin still works. S0 to S5 are the design's names for the steps.

| Step | Task | What lands | Size of the code | Risk |
| --- | --- | --- | --- | --- |
| S0 | [[TASK-0079-A-Test-Compares-Old-And-New-Planning]] (M) | The setting for the old or new way, and the test that compares them | about 25 lines in `src/requests.ts`; about 1,000 lines of tests and helpers in `testing/` and `__tests__/` | low |
| S1 | [[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]] (L) | Outlines measured once; taps and the selection use them | `src/shapes.ts` about 300, `src/requests.ts` about 80, the tap calls in `App.tsx` | low to medium |
| S2 | [[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]] (L) | A line, Grid and Layout | about 500 | medium |
| S3 | [[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]] (L) | Moving, slanting, and the edge of the page | about 400 | medium to high |
| S4 | [[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]] (L) | Merge, Remove, width and colour, Start again, L shapes | about 400 | high |
| S5 | [[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]] (M) | No grid is built per step; the old way is deleted after the owner's confirmation | mostly deletions | low, once S0 to S4 agree |

**How a step switches over.** `PlanPage.planOn` in `src/requests.ts` is `'cells'` (the old way, also when missing) or `'outlines'` (the new way). A step adds its kind of work to the list `ON_OUTLINES` and branches on `onOutlines(page, work)`. The kinds are `'taps'` (the panel and border under a tap, the selection, the slant check) and each kind of request.

**Which way runs on the tablet.** After each step the new way is on for the kinds of change that are finished. The other kinds still work on cells. The panels such a change touched are measured again from the cells, so the outlines stay right.

**Waiting.** S0 needs the finished code of [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]], not the owner's approval of that task. In the same way each step needs the finished code of the step before, not the owner's try of it. Only the deletion in S5 waits for the owner.

## What the design expects
These are estimates from reading the code. Nothing was run when the design was made. S0 measured some of it while building the comparison: on cells, the line under one tap (`heldLineAt`) takes about 4 ms on an 800 × 1000 page, about 7 ms on 1920 × 2560, and up to 40 ms on a template page; whether a held border may slant (`whyNoSlant`) takes up to about 70 ms; the panel under one tap (`panelsAt`) takes about 0.2 ms. The design was made from all of `src/requests.ts`, about a third of `src/edits.ts` and the calls in `App.tsx`; the rest of `src/edits.ts` was only searched. So check each function below before relying on it.

| What | Before | After | From step |
| --- | --- | --- | --- |
| A tap, on the Mac | 14 to 40 ms | 1 to 3 ms; under 0.1 s on the Supernote | S1 |
| Measuring the touched panels after a press, on the Mac | none | 10 to 20 ms; about 0.2 s on the Supernote | S1 |
| Whether a held border may slant, on the Mac | about 70 ms | about 1 ms in most cases | S1 |

S1 measured (TASK-0080, "Time"): selecting a planned line went from 7 to 11 ms to 1 to 2 ms, a tap outside every panel from 2 to 3 ms to under 1 ms, and selecting a border of the page from 23 to 35 ms to 9 to 16 ms. Selecting a panel went from 6 to 13 ms to 3 to 9 ms; the rest of it is the render (the settings shown and Merge's trial merge). Measuring the outlines after a press takes 8 to 29 ms, and 47 ms when every planned line changes; half of that is the panel finder, which runs once per panel on the new walls. The slant question stayed on cells: it makes a trial merge, which moves with Merge in S3.
| Moving an older line in a plan of 15, on the Mac | 145 ms, after the quick fixes | 20 to 40 ms; 0.3 to 0.8 s on the Supernote | S2, for lines, Grid and Layout |

S2 measured (TASK-0081, "Speed before and after"): moving the oldest of 15 lines went from 97 ms to 19 ms, and Border width with nothing selected from 99 ms to 18 ms. Adding a line went from 17 ms to 10 ms, and measuring the outlines after a press from 26 to 27 ms to 8 to 9 ms. That first run did not move lines, Grids and Layouts to outlines, and the coordinator did not accept it as S2. It made their walls from the walls before (`src/stepWalls.ts`, switch `wallsFromBefore`): a copy of walls worked out before, painted again only where the lines differ, with panels whose cells did not change carried without a fill. The planners still paint walls, fill to find the panels and measure their sides from cells, and `ON_OUTLINES` holds only `'taps'`. S2 stays open for the cut by geometry, in four parts (TASK-0081, "What is left"); the walls from the walls before stay as the fall-back for what a part cannot yet answer.

## Where each fact comes from
The left column names what the code reads from the walls (the 4 px cells) during a step today. The right column says where it comes from in the new way.

| Fact read today | Functions | New source |
| --- | --- | --- |
| Which panel is at a point | `findPanel` (in `src/openSpaces.ts`) through `panelAtPoint`, `panelThere`, `otherPanel`, `panelsRound`, `findPanelOf`, `sharesBorderAt`, `sharerAt`, `isGapSpace`; `findPanelOf` is in `src/requests.ts` | Whether the point lies in one of the parts |
| The panel's area as cells | `coreBounds`, `isRectangle`, `flatEdge`, `regionHull`, `isConvexRegion`, `fillsQuad`, `touchShare`, `slantedSidesOf`; in `src/requests.ts` `spacesOf`, `mainSpace`, `spaceAt`, `deepPoint`, `extent`, `pointIn`, and `cellIn` on a panel | The parts and the kind |
| How wide a border is, and where | `borderAt`, `measureBorder`, `trueBorder`, `userBorder` inside `panelFrame`, `fourSidedPanel`, `splitLines`, `cutLines`, `quadSplitLines`, `gapMiddles`, `planMerge`, `planRemove`, `planToEdge` | The side. Where a rule measures at its own place along the side, it asks for a few single cells |
| Which sides are this plugin's lines | `ownSides`, `ownAlong`, `ownSidesOfPanel`, the search in `fourSidedPanel` | "Who drew it" and "what is under it" |
| Neighbours and gaps | `sharedSide`, `panelAcross`, `neighbourOver`, `panelsBeyond`, the facing part of `borderOfSide`, `stretches`, `slantedPairs` | "What is across it" |
| Places a line snaps to | `gapMiddles`, `snapTargets`, `lineSnapTargets`, `snapMove` | The gaps of the neighbours, and the panel's middle and thirds |
| The border under a tap | `borderUnder` (which asks `panelsRound`, then `panelSides` and `borderOfSide` for each panel found), `borderShowsAt`, `besideOtherShape` (which asks `panelThere`, `isGapSpace`, `panelsRound` and `panelSides`) | The kept borders of the page |

Several rules also build the whole grid themselves with `wallsWithPlan`, which is a large part of the time: `ownSidesOfPanel`, `fourSidedPanel`, `coverView`, the white-mark check in `planMerge`, `planRemove`, `planMoveBorder`, `planToEdge`, `whyNotAlone`, `joinPair`, and `clearPanels` for Clear (checked in S0).

**Answers remembered by the walls object.** `isNewPage`, `canMerge` and the panel numbers in `src/edits.ts` keep answers in a `WeakMap` keyed by the walls (`newPages`, `keptMerges`, `regionNumbers`), and so does `knownSpaces` in `src/openSpaces.ts`. While nothing is planned, both ways see the same walls object. That is harmless while these answers come from the cells alone. An answer of the new way must not be kept by the walls object alone; S0 added `planOn` to the remembered answer of `panelsAt` for this reason.

**Asking for one cell.** `applyPageStrokes` in `src/pixels.ts` only sets or clears the cells under each line, in order. So one cell can be answered from the page's own cells plus the planned lines. The design calls this the virtual walls. The answer must match `applyPageStrokes` cell for cell, and `src/pixels.ts` itself does not change.

**What `src/edits.ts` already has.** `Frame` holds a rectangle, `QuadFrame` a panel with four straight sides, and `PanelSides` and `SideFacts` the facts of one side. The rules already calculate on these. `meet`, `cornersOf` and `isConvexQuad` are there for the geometry.

## How each request works on outlines
- **A line, Grid or Layout:** each crossed part is cut twice, by the line moved half the gap to each side. The drawer of each new side is the planned line, and its thickness on the cells follows from that line. Whether the panel beyond a side is cut too comes from "what is across it". A piece is numbered by which piece holds its deep point.
- **Moving a level or upright border:** the side moves, and so does the facing side. The ends of the sides beside it get shorter or longer.
- **Slanting a border:** the two panels are merged and cut again, as `planSlantBorder` does today.
- **A border let go at the page's edge:** nobody draws that side any more. The lines in the margin are already a list, so cutting them needs no pixels.
- **Merge:** the parts are joined with the strip of gap between them. Across a slanted cut, two panels in a row become one panel with four sides. Otherwise the result is an L or another shape. `joinPieces` already draws that outline as level and upright pieces, so no shapes have to be united.
- **Remove, for panels:** nobody draws the sides any more, or white covers a border of the template or of the user. Removing a planned line is a merge along it.
- **Border width and colour:** only "who drew it" changes. A pick of Gaps changes nothing that is already on the page.
- **Start again:** a new set of outlines without this plugin's lines.
- **Snapping, the panel under a tap, the border under a tap:** from the outlines, as in the table above. The nearest border is found with `awayFrom`.
- **Whether a border may slant:** refused at once when the outlines rule it out, such as an L or facing sides of different length. The trial merge runs only when they do not.

## What does not change in form
`PlannedChange`, `Step`, `Plan`, `Attempt` and `HeldPageLine` stay as they are. `SelectedPanel` gets an outline that may be missing, and its `region` (the panel's cells) is worked out only when something asks for it: the shading, Clear and the older helpers. The picture, Draw and the template need no change.

`App.tsx` gave its own walls to `src/edits.ts` for `toggleSelection`, `resolveSelection`, `isNewPage`, `canMerge`, `clearLabels`, `emptyPageArea` and `roundIsKnown`, and built them with `planWalls`. Since S1 it asks the plan for the panel under a tap, the selection, whether the page is new, its dashed area and whether a tap needs a search (`toggleAt`, `selectionOf`, `pageIsNew`, `emptyAreaOf`, `tapIsKnown` in `src/requests.ts`). `canMerge` and `clearLabels` still get the walls: the first is a trial merge (S3), the second must count in the cells Draw counts in. `SelectedPanel` did not change in S1: the kept outlines (`src/shapes.ts`) hold each panel's sides beside it, found by its cells.

## Checks at the end of every step
- The comparison test of old and new passes: `__tests__/planBothWays.test.ts` and `__tests__/randomPlans.test.ts` in `npm test`, and `npm run both-ways` for 300 more seeds. The existing cases agree fully, and every allowed difference in a random plan is on `ALLOWED_DIFFERENCES` in `testing/randomPlans.ts` with a reason.
- A step that answers a new question of the plan adds it to `probe` in `testing/bothWays.ts`, or the comparison does not see it.
- `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean.
- `cmp` finds both sets of shared files unchanged: the six shared with supernote-composition-guides (`src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx`, `__tests__/dropDown.test.tsx`) and the five shared with supernote-plugins-common (`src/note-file.ts`, `src/erased.ts`, `__tests__/note-file.test.ts`, `__tests__/erased.test.ts`, `testing/noteBytes.ts`).

## Dependencies
- **Hard:** [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]] before S0, then each step on the one before.
- **Soft:** [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] also edits `App.tsx`. Build it before or after S1, not beside it.
- **The owner and the tablet:** an install and a try after S1, S2, S3, S4 and S5 ([[TST-0012-Panel-Outlines-On-Device]]). His confirmation comes before the deletion in S5.

## Open questions
None of these needs the owner. The implementer settles them.
- Does the rounding of planned lines to 4 px cells show in any result? The comparison test answers it in S2. Still open: the first S2 run cut no outlines, so it could not tell. TASK-0081, "Where rounding of the 4 px cells shows", lists the cases to look at first.
- How far do `markAlong` and `coverSlant`, which place white marks, depend on the cells instead of on the template's ink? S3 finds out before it changes them.
