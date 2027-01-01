---
type: "[[change]]"
id: CHG-20261223-A-Press-On-Outlines-Builds-No-Walls-Afterwards
title: "After a line, Grid or Layout worked out on outlines, the main page builds no walls"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22, about planning on pixels"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]", "[[CHG-20261223-Snapping-A-New-Line-Reads-Panel-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# After a line, Grid or Layout worked out on outlines, the main page builds no walls

## Summary
After adding a line, a Grid or a Layout that was worked out on panel outlines, the main page no longer builds the walls of the page. Before, it built them once after every press, so the next taps could read the panel outlines; that took 5 to 9 ms on the Mac. Now the outlines of the new pieces come from the cut itself. The values the page shows after the press, and the first taps on a panel or a border, read the same kept panels. What the page shows and plans is unchanged: the comparison of the cells way and the outlines way finds no difference in 60 random plans. The change is not on the Supernote yet.

On the Mac, measuring the outlines after adding a line takes 2.6 ms at 1 request and 4.2 ms at 15, against 5.2 and 7.5 before. The handler of adding a line at 15 requests takes 4.1 ms, against 9.9 ms when it built the walls.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, after Vertical line, Horizontal line, Grid or Layout.** The picture, the selection, Merge, the Grid and Layout buttons and the settings in the column are worked out from the kept panels when the press ran on outlines.
- **Main page, the first tap after such a press.** A tap on a panel or on a border finds its panels among the kept panels, with no panel search.
- **Device log.** A tap's "CPTIME tap time" line ends with ", walls read N times after an outlines press" when a question after such a press still had to read the walls.
- Every press of another kind (a move or slant of a border on the page, the page edge, Merge, Remove, border style), and every press after one, works as before. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- `src/shapes.ts`: new `outlinesFromState`, `countOnWallsAfter` and `wallsAfterPress`; `Outlines` has an optional `state`; `outlineCounts` returns `wallsBuilt` too.
- `src/cutOutlines.ts`: new `regionOf`, `stateIsNew` and `stateFinder`; `wallsOf` gives the same object for each kept state; `panelHolds` also knows a region made by `regionOf`.
- `src/edits.ts`: new `findPanelsBy` and `knowNewPage`. `measureSides` and `sharedSide` take an optional panel finder, `borderStyles` an optional reader of sides, `linesOfWay` optional facts per panel, and `roundIsKnown` an optional test per point. Their arithmetic and answers are unchanged.
- `src/plan.ts` and `src/tapClock.ts`: `TapTimes` has `wallsAfter`; `tapClock` takes a sixth counter.
- `App.tsx`: `planWalls` is gone from the page; `canMergeIn` replaces `canMerge`.
- Draw, `src/supernote.ts`, `src/clear.ts` and the shared files are unchanged. No new dependency.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: not-applicable

## Follow-ups
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B.
