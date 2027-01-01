---
type: "[[change]]"
id: CHG-20261223-Lines-Grid-And-Layout-Paint-Only-Where-They-Lie
title: "Lines, Grids and Layouts paint the walls again only where their lines lie"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22, on finding panels and then keeping them as vectors"]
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

# Lines, Grids and Layouts paint the walls again only where their lines lie

## Summary
Moving or removing an older planned line, and changing Border width with nothing selected, now answer about five times sooner. On the Mac, moving the oldest of 15 lines takes 19 ms instead of 97 ms, and Border width with nothing selected 18 ms instead of 99 ms. What is planned is the same as before, cell for cell. This is still planning on cells: the walls of a step are made from the walls before instead of painted whole, and nothing of a line, Grid or Layout is worked out on outlines yet ([[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]] stays open for that). The change is not on the Supernote yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, moving or slanting a planned line, Remove on a planned line, Border width, Border colour and Gaps with nothing selected.** These work the later lines out again, and that is now quicker the longer the plan is.
- **Main page, adding a line, Grid and Layout.** A little quicker: adding a line takes 10 ms instead of 17 ms at 15 lines, Grid 2 by 2 10 ms instead of 21 ms.
- **Main page, after a press.** Measuring the outlines of the panels takes 8 to 9 ms instead of 26 to 27 ms at 15 lines, so a tap just after a press waits less.
- **Device log.** A tap's "CPTIME tap time" line ends with ", 3 whole paintings of the walls" when a line, Grid or Layout of the tap had to paint the walls of the whole page. On the Supernote that should not happen: the plugin knows the page's strokes, so it paints only where the lines lie.
- Merge, Remove of panels, moving or slanting a border of the page, the page edge, border style, Start again and Clear are worked out as before. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- New file `src/stepWalls.ts`: `stepWallsFor` (the walls maker of a page), `checkStepWalls` (for tests), `stepWallsPatched` and `stepWallsCounts`.
- `src/fastWalls.ts`: new `paintStrokes` (paints only inside a box of cells), `strokeBox`, `paintOrder`, `wallBuilds` and the type `CellBox`. `pageStrokeWalls` gives the same cells as before.
- `src/plan.ts`: new `pagePaintFor`; `pageLinesFor` gives `paint()`. `TapTimes` has an optional `builds`. `src/tapClock.ts`: `tapClock` takes an optional fourth argument, the counter of whole paintings by lines, Grids and Layouts.
- `src/edits.ts`: `PageLines` has an optional `paint`; new type `PagePaint`; new `withWallsMaker` and `carryNewPage`. `coreBounds` keeps its answers per region.
- `src/openSpaces.ts`: new `carryPanels`, `panelKnown` and `findCounts`. `findPanel` answers a panel carried from other walls of the same page when the cells round it are the same.
- `src/shapes.ts` uses `panelKnown` from `src/openSpaces.ts` in place of `panelIsKnown`.
- `src/requests.ts`: new `WALLS_FROM_BEFORE` (`'line'`, `'grid'` and `'layout'`) and its switch `wallsFromBefore(page, kind)`, on for a page set to outlines. `ON_OUTLINES` still holds only `'taps'`.
- `App.tsx` passes `stepWallsCounts().whole` to `tapClock`.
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
- [ ] `CLAUDE.md`, "Project-specific notes": name `src/stepWalls.ts` (the walls after a step, painted again only where they differ from walls worked out before), next to `src/shapes.ts` (the main session edits it).
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B.
