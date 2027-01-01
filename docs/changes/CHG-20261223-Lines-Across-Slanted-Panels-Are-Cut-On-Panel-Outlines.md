---
type: "[[change]]"
id: CHG-20261223-Lines-Across-Slanted-Panels-Are-Cut-On-Panel-Outlines
title: "A level or upright line and a Grid across a panel with a slanted side are worked out on panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22: panels are to be worked on as shapes with sides, not as pixels"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[CHG-20261223-Snapping-A-New-Line-Reads-Panel-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# A level or upright line and a Grid across a panel with a slanted side are worked out on panel outlines

## Summary
On a page whose template has panels with a slanted side, adding a level or upright line, moving it, Undo and a Grid no longer paint the page's cells or fill any panel. Before, every such press went to the cells, which took 5 to 11 s per line on the owner's Supernote. The plan and everything the page shows are the same as before: the comparison of the cells way and the outlines way finds no difference on the owner's page. The change is not on the Supernote yet.

On the Mac without JIT, on the owner's page, the first line is shown after 75 ms (124 ms before) and the work after it takes 25 ms (182 ms before). Moving the oldest line is shown after 110 ms (135 ms before), with 34 ms after it (152 ms before). Times on the tablet are about 15 times these: about 1.1 s to show the first line and 0.4 s after it, against about 1.9 s and 2.7 s before. The aim of about 0.3 s is not met yet; the task note says where the time goes.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, Vertical line and Horizontal line, Grid, Undo, and moving a planned line with its middle grip.** Worked out on outlines across a panel with a slanted side, whether the slant is the template's, the user's own drawing or this plugin's line. A line may end on a slanted side.
- **Moving a planned line with Snap on.** Its snapping targets come from the kept panels on every page worked out on outlines, not only on pages with a slant.
- **Device log.** After a press, the "carried over" count on the tap's `CPTIME` line is no longer 0 on such a page: panels away from the changed lines keep the outlines measured before.
- A slanted line (an end grip let go at a slant) still goes to the cells. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- `src/cutOutlines.ts`: a slanted planned line or white mark is kept as a band of cells, one run per row; panels with a slanted side are kept as runs of cells. New exports `Measure` and `withStateWalls`.
- `src/regionRuns.ts`: new `markRuns`.
- `src/edits.ts`: `outOf` is exported; `lineSnapTargets` takes kept facts for the walls with the whole plan; `measureSlant`, `regionHull` and `flatEdge` keep their answers for the same input, and `foreignSlants` reads the ink under white marks with `darkUnder`. Their answers are unchanged.
- `src/shapes.ts`: a planned line counts as near a panel only when it comes within reach of the panel, not when the panel lies inside the box round the line.
- `src/requests.ts`: the outlines of a page with nothing planned come from the page as read when the page is worked out on outlines.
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
- snapshot: updated

## Follow-ups
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B, on the owner's page.
- [ ] A slanted line across a panel on outlines (TASK-0081, part d, second half).
