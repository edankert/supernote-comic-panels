---
type: "[[change]]"
id: CHG-20261223-A-Slant-Beside-Panels-With-A-Slanted-Side-Is-Worked-Out-On-Outlines
title: "A slant of a border beside panels with a slanted side is worked out on kept panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Coordinator task for TASK-0085 tenth round, 2026-12-23"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# A slant of a border beside panels with a slanted side is worked out on kept panel outlines

## Summary
On the owner's page, moving the slanted border between two panels with a slanted side now shows sooner and leaves less work after it: 128 ms before it shows and 37 ms after, against 145 ms and 103 ms before (about 1.9 s and 0.55 s on the tablet). What is planned is the same: the full comparison of the two ways finds no difference on 300 random plans. The slant used to go to the cells because the panels beside the border are not boxes. They hold no ink: each is one closed space with one run of cells on each row.

## Impact
- **Main page, a slanted border on the page held and let go at another slant.** The same plan as before. The panels after it are kept, so the next press does not measure the page from the cells.
- **`src/cutOutlines.ts`.** `mergedPanel` joins parts kept by their cells when the merge asks for it (`regions` on `ChangedPanels`); a plain Merge keeps its old rule. `canCut` accepts a panel kept by its cells as one closed space with four level or upright sides, and `stateAfterSplit` cuts such a panel into the spaces round its naming points. `whyNotCut` says "panel with ink inside" only for a panel whose cells have holes or more than one run on a row.
- **`src/requests.ts`.** A slant goes to the cells only when a panel beside the border has ink inside. `deepPointOfRuns` answers a panel of one run on each row by halving (`deepPointOfOneRuns`), with the same point.
- **`testing/randomPlans.ts`.** On a quarter of the seeds the cut between two rows of panels slants across the page (`tiltedSeed`), so the comparison meets panels with a slanted side. `__tests__/randomPlans.test.ts` adds seed 39, and `__tests__/deepPoint.test.ts` adds 1000 random four-sided shapes.

## Verification
- `npm test`: 1463 passed in 55 suites, none skipped (two more than before: seed 39 of the random plans and the four-sided shapes of `__tests__/deepPoint.test.ts`). `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`, for this round's two changes together: 300 seeds, 0 with a difference, in 1571 s. It started at 23:38:34 on 2026-12-23; the last source edit was at 23:37:41. The seeds now include 49 pages whose row cut slants, and the plans slanted a border on the page 22 times, 9 of them a border that was slanted before.
- `npm run speed:tablet`: no press slower by more than 15 % and 2 ms.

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
