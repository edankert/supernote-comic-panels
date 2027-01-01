---
type: "[[change]]"
id: CHG-20261223-Grid-And-Layout-Are-Cut-On-Panel-Outlines
title: "Grid and Layout on panels of this plugin's own lines, and a Layout on a new page, are cut on panel outlines"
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
related: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[CHG-20261223-A-Level-Or-Upright-Line-Is-Cut-On-Panel-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# Grid and Layout on panels of this plugin's own lines, and a Layout on a new page, are cut on panel outlines

## Summary
A Grid or Layout on rectangles drawn by this plugin, and a Layout on the area inside the margins of a page with no panel, no longer paint the walls of the page or fill a panel. The lines after them stay on outlines too, so a plan made of lines, Grids and Layouts on this plugin's panels runs with no painting at all. What is planned is the same as before: the comparison of the cells way and the outlines way finds no difference in 60 random plans or in any existing test. The change is not on the Supernote yet.

In the 60 random plans, 83 lines, Grids and Layouts are now worked out on outlines, against 12 lines before. The times on the Mac are about the same as after the line change, because the speed test's plan is lines only.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, Grid and Layout, and the lines, Grids and Layouts after them.** Worked out on outlines when the panels are this plugin's rectangles or the area inside the margins of a new page, also after Start again when the template closes no panel.
- **Device log.** The ", N lines worked out on the cells" part of a tap's "CPTIME tap time" line now counts Grids and Layouts sent to the cells too.
- A panel with a side of the template or of the user's drawing, a panel with ink inside it, slanted lines, and the requests after a Remove, move, Merge, slant or style are worked out on cells as before. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- `src/cutOutlines.ts`: `stateAfterCut` is replaced by `stateAfterSplit`, which makes the pieces of a line, Grid or Layout. New: `selectedAt` (the panel at a point, with the area inside the margins and a tap on a border), `panelHolds`, `pieceOf`, `stillKept`, `deepPointIn`, `onNewPage` and `stateAfterStart`. `CutState` keeps the gutters between pieces, the pieces not kept, the pieces by name, and whether the page is new.
- `src/edits.ts`: `planSplit` takes an optional sixth argument, `SplitFacts` (the panel measured for a split, the panel across a border, and whether two panels are the same). Its arithmetic and answer are unchanged.
- `src/requests.ts`: `ON_OUTLINES` now holds `'grid'`, `'layout'` and `'start'`. `'start'` still plans on cells; it only lets the kept panels go on after it. `lineOnOutlines` became `splitOnOutlines`.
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
- [ ] `CLAUDE.md`, "Project-specific notes": where it names `src/cutOutlines.ts`, say that it cuts lines, Grids and Layouts by geometry (the main session edits it).
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B.
