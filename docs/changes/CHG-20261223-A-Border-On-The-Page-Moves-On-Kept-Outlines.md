---
type: "[[change]]"
id: CHG-20261223-A-Border-On-The-Page-Moves-On-Kept-Outlines
title: "Moving a level or upright border on the page is worked out on kept panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Coordinator task for TASK-0082, TASK-0085 ninth round, 2026-12-23"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# Moving a level or upright border on the page is worked out on kept panel outlines

## Summary
Moving a border on the page is quicker on the tablet. On the owner's page the work after the move fell from 100 ms to 46 ms on the Mac without the JIT, which is about 1.5 s to 0.7 s on the tablet. Before, every panel of the page was measured again from the cells after a move. Now the move is planned on the kept panel outlines (`src/cutOutlines.ts`), and only the moved panel and the panel across the gap are measured again. A move to the page edge works the same way. What is planned is the same as before: the full comparison of the two ways finds no difference on 300 random plans.

## Impact
- **Main page, a held border on the page let go at another place.** The picture shows the move as before. The panels after it are worked out just after the picture shows (`stateLater` in `src/requests.ts`).
- **Main page, Remove and a move of the slanted border.** Naming the panels beside a held border (`pointInside`) reads a panel's runs instead of every cell (`deepPointOfRuns`). This took 73 ms when the slanted border moved on the owner's page.
- **`src/cutOutlines.ts`.** New `stateAfterMove`. A Merge on outlines whose joined panel is not kept now marks that panel's name as one the cells answer, so a later request that names it no longer finds nothing.
- **`src/requests.ts`.** 'move' is in `ON_OUTLINES`; new `acrossOnOutlines` and `movedPoints`; the first panel only is kept for a move or slant on outlines, as on the cells (`panelsMeant`).
- **Tests.** `__tests__/deepPoint.test.ts` compares `deepPointOfRuns` with the cell-by-cell search on 1000 random shapes.

## Verification
- `npm test`: 1461 passed in 55 suites, none skipped.
- `npm run both-ways`: 300 seeds, 0 with a difference (1554 s; started 22:46:53, last source edit 22:46:22).
- `npm run speed:tablet`: the figures are in TASK-0085, "Outcome, ninth round".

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
