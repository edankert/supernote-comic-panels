---
type: "[[change]]"
id: CHG-20261223-Merge-Check-And-Border-Style-Work-On-Outlines
title: "Whether Merge is offered, and a new Border width or Border colour, are worked out on kept panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Coordinator task for TASK-0083, 2026-12-23"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# Whether Merge is offered, and a new Border width or Border colour, are worked out on kept panel outlines

## Summary
Two things the working page does often no longer paint the walls of the page. The first is the check behind the Merge button, which runs after every change of the selection. The second is a pick on Border width or Border colour. Before, the Merge check read the whole page cell by cell after a Grid (9 to 11 ms on the Mac). A border style also sent every later request in the plan to the cells. Now both read the kept panel outlines (the panels the plan keeps as rectangles, `src/cutOutlines.ts`), and the requests after a border style stay on outlines too. What is planned is the same as before: the comparison of the two ways finds no difference.

## Impact
- **Main page, Merge button.** `canMergeIn` asks `mergeableOn` first. It reads only the cells between two selected rectangles, with the same rule as `canMerge` in `src/edits.ts`.
- **Main page, Border width and Border colour rows.** A pick with panels selected plans the new style on outlines (`changeOnOutlines` in `src/requests.ts`). The panels near the new lines are measured again one cell at a time (`stateAfterChange`).
- **`src/edits.ts`.** `sharedSide` now uses the panel finder registered for walls that are answered one cell at a time; the answer is the same. `connectedPanels` and `onOwnLines` are exported. No planner's arithmetic changed.
- **Tests.** `__tests__/mergeRemoveStyleOnOutlines.test.ts` checks that these presses paint no walls, fill no panel and send nothing to the cells. `testing/bothWays.ts` also asks whether Merge is offered for pairs and a triple of the panels under the taps.
