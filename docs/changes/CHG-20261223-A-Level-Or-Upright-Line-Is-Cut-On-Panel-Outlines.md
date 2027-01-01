---
type: "[[change]]"
id: CHG-20261223-A-Level-Or-Upright-Line-Is-Cut-On-Panel-Outlines
title: "A level or upright line across panels of this plugin's own lines is cut on panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22, on how the plugin should keep and change panels"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# A level or upright line across panels of this plugin's own lines is cut on panel outlines

## Summary
Adding, moving or removing a level or upright line is quicker when the panels it crosses are rectangles drawn by this plugin. On the Mac, moving the oldest of 15 lines takes 11 ms instead of 19 ms (97 ms before any of FEAT-0011), and adding a line 2 ms instead of 10 ms. What is planned is the same as before: the comparison of the cells way and the outlines way finds no difference in 60 random plans or in any existing test. The change is not on the Supernote yet.

Such a line no longer paints the walls of the page or fills a panel. The page is read once. After that, each panel is kept as a rectangle with its four sides (which line drew each side, where it lies and how wide it is). The line cuts each crossed rectangle into two by geometry. When the outlines cannot tell, the line is worked out on the cells as before, and the reason is counted.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, adding a line, moving or removing a planned line, Border width, Border colour and Gaps with nothing selected.** Quicker when the panels are this plugin's rectangles, as listed in the task note's speed table.
- **Device log.** A tap's "CPTIME tap time" line ends with ", 2 lines worked out on the cells" when lines of the tap could not be worked out on outlines.
- Grid, Layout, a line across a panel with a side of the template or of the user's drawing, slanted lines and every other kind of change are worked out as before. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- New file `src/cutOutlines.ts`: the page read once, the kept panels after each step (`CutState`, `KeptRect`), the facts of a line from them (`lineFacts`), the cut by geometry (`stateAfterCut`) and the count of lines sent to the cells (`cutFallbacks`).
- `src/edits.ts`: `planPageLine` takes an optional sixth argument, `LineFacts`, which answers its four questions about panels from kept outlines. New `frameOn`; `panelToSplit`, `PanelToSplit`, `edgePoint`, `sideMiddle`, `crossesPanel`, `InfLine` and `GAP_RUN_MAX_PX` are exported.
- `src/requests.ts`: `ON_OUTLINES` now holds `'line'` too. A line request is tried on outlines first (`lineOnOutlines`), and the panels of a new line are found among the kept panels (`selectionOnOutlines`).
- `src/plan.ts`: `TapTimes` has an optional `lineCells`. `src/tapClock.ts`: `tapClock` takes an optional fifth argument, the count of lines sent to the cells. `App.tsx` passes `cutFallbacks().total`.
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
- [ ] `CLAUDE.md`, "Project-specific notes": name `src/cutOutlines.ts` (the kept panel outlines a level or upright line cuts by geometry) beside `src/requests.ts` (the main session edits it).
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B.
