---
type: "[[change]]"
id: CHG-20261223-Lines-On-Template-Panels-Are-Cut-On-Panel-Outlines
title: "A line, Grid or Layout on panels of the template or of the user's own lines is cut on panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22, on planning with pixels"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[CHG-20261223-Grid-And-Layout-Are-Cut-On-Panel-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# A line, Grid or Layout on panels of the template or of the user's own lines is cut on panel outlines

## Summary
A level or upright line, a Grid or a Layout across a panel whose sides are drawn by the page template or by the user's own straight lines no longer paints the walls of the page or fills a panel. The white marks over the old borders are planned as before, from walls that answer one cell at a time. What is planned is the same as before: the comparison of the cells way and the outlines way finds no difference in 60 random plans or in any existing test. The change is not on the Supernote yet.

In the 60 random plans, counted the same way before and after, 92 lines, Grids and Layouts are now worked out on outlines, against 77 before, and 152 go to the cells, against 168. On pages of the template alone, 28 run on outlines. The times on the Mac are unchanged, because the speed test's page has only this plugin's lines.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, a line, Grid or Layout on panels of the template or of the user's own lines, and the lines, Grids and Layouts after them.** Worked out on outlines when each side of the panel is one straight border.
- **Main page, Start again on a page whose template closes panels and which has no line of this plugin.** The lines, Grids and Layouts after it stay on outlines.
- **Device log.** The ", N lines worked out on the cells" part of a tap's "CPTIME tap time" line now also counts each panel beside a change that is dropped from the kept panels.
- A panel with a slanted side, a panel with ink inside it, slanted lines, and the requests after a Remove, move, Merge, slant or style are worked out on cells as before. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- `src/cutOutlines.ts`: new `wallsOf` (the walls of a kept state, one cell at a time, with the planned white marks). `CutState.bands` are in paint order and say which are white marks. `canCut` takes sides of any owner that were found as one straight border.
- `src/edits.ts`: new `keepCore`, which gives `coreBounds` the core of a kept rectangle. The planners' arithmetic and answers are unchanged.
- `src/requests.ts`: `splitOnOutlines` hands the planners `wallsOf` of the state before the request, and answers `{why}` instead of null when it sends a request to the cells.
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
- [ ] `CLAUDE.md`, "Project-specific notes": the sentence on `src/cutOutlines.ts` says it cuts "on panels this plugin drew" and that "a panel with a side of the template or of the user's own drawing, is still worked out on the cells". It should say that a panel with four straight sides of any owner is cut by geometry, and that a panel with a slanted side or with ink inside it is still worked out on the cells (the main session edits it).
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B.
