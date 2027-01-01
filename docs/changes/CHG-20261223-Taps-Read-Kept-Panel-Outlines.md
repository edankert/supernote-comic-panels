---
type: "[[change]]"
id: CHG-20261223-Taps-Read-Kept-Panel-Outlines
title: "Taps read kept panel outlines instead of searching the cells again"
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
related: ["[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# Taps read kept panel outlines instead of searching the cells again

## Summary
A tap on the picture of the working page now finds its panel or its border in kept panel outlines, so it answers sooner. On the Mac, selecting a planned line takes 1 to 2 ms instead of 7 to 11 ms, and selecting a border of the page 9 to 16 ms instead of 23 to 35 ms. What a tap selects is the same as before. The change is not on the Supernote yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, picture.** A tap on a planned line, on a border or outside every panel answers sooner. Selecting a panel is a little quicker; most of its time is the render of the column, which did not change.
- **Main page, picture.** After a press, a tap no longer shows "Looking for the panel…" first, and the page repaints once instead of twice. The first tap after opening still shows it.
- **Main page, after a press.** Just after the press shows, the plugin measures the outlines of the panels the press came near: 8 to 47 ms on the Mac, roughly 0.1 to 0.6 s on the Supernote. A tap made in that time waits for it.
- **Device log.** A new line after each press: "CPTIME outlines: 2 panels measured, 8 carried over, 30 ms". A tap's "CPTIME tap time" line ends with ", 1 panel looked up on the cells" when the outlines could not answer it, such as a tap right on a border line that holds no line.
- Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- New file `src/shapes.ts`: `measureOutlines`, `keptSides`, `keptFinder`, `outlineCounts`, `cellLookups`, `checkCarried` (for tests) and `CARRY_REACH_PX` (160 page pixels).
- `src/requests.ts`: `ON_OUTLINES` holds `'taps'`. New: `outlinesOf`, `outlinesKept`, `pageIsNew`, `emptyAreaOf`, `toggleAt`, `selectionOf`, `canMergeIn`, `clearLabelsOf`, `tapIsKnown`.
- `src/edits.ts`: `panelAtPoint`, `toggleSelection` and `resolveSelection` take an optional `PanelFinder`; `borderUnder` and `besideOtherShape` take an optional `SidesOf`. `measureSides` and the type `PanelSides` are exported. Left out, everything works on the cells as before.
- `src/plan.ts`: `outlinesLine`; `TapTimes` has an optional `onCells`. `src/tapClock.ts`: `tapClock` takes an optional counter as its third argument.
- `App.tsx` plans on a page with `planOn: 'outlines'`.
- `npm run speed` plans on outlines; `SPEED_ON=cells npm run speed` gives the old way. It has a new column, "outlines", the time of measuring after a press.
- Draw, `src/supernote.ts` and the shared files are unchanged. No new dependency.

## Documentation Coverage (All Types Considered)
- features: updated (the plan)
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] `CLAUDE.md`, "Project-specific notes": name `src/shapes.ts` (the kept outlines of a plan's panels, with no device calls), next to `src/requests.ts` (the main session edits it).
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part A.
