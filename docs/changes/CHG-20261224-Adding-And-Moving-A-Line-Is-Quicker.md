---
type: "[[change]]"
id: CHG-20261224-Adding-And-Moving-A-Line-Is-Quicker
title: "Adding and moving a line on a page with slanted panels shows sooner"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Coordinator task for TASK-0085 eleventh round, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# Adding and moving a line on a page with slanted panels shows sooner

## Summary
Adding or moving a line on a page with slanted panels now shows 15 to 35 % sooner, and every answer is the same. In the session of seven cuts a level line across two panels shows in 37 ms instead of 49 ms (0.56 s on the tablet instead of 0.73 s). On the owner's page moving the oldest of two lines shows in 29 ms instead of 37 ms. The work that got quicker is finding the cells of the new pieces and of the panels beside the line, and deciding whether a panel with a slanted side must be measured again.

## Impact
- **Main page, adding, moving and slanting a line.** The same lines, messages and selection as before, sooner.
- **`src/cutOutlines.ts`.** `spaceRuns` keeps its runs in typed arrays and reads only the wall runs that meet a run on the next row. `whyMeasureAgain` asks each row of a level or upright line once and looks up the wall cells it read by row (`wallsByRow`). `lineNearRuns` works out the columns a slanted line covers once per row. `slantedBand` skips a point in the same cell as the one before. The unused `emptyRunsMeeting` is gone.
- **`src/regionRuns.ts`.** `countOnRow` and `endOnRow` loop over the runs directly.
- **`__tests__/speed/tabletTimes.speed.ts`.** `SPEED_PROFILE_CALLERS=name` lists who calls the functions of that name in a profile.

## Verification
- `npm test`: 1463 passed in 55 suites, none skipped. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`, for this change and the one beside it together: 300 seeds, 0 with a difference, in 1602 s. It started at 00:26:32 on 2026-12-24; the last source edit was at 00:23:52.
- `npm run speed:tablet`: the figures are in TASK-0085, "Outcome, eleventh round".

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated
