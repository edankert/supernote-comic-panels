---
type: "[[change]]"
id: CHG-20261223-Each-Panel-Is-Measured-Once-Per-Press
title: "Each panel is measured once per press"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23: carry on the speed work of the working page, part 1 of the sixth round (TASK-0085)."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Each panel is measured once per press

## Summary
A level or upright line on a page with a slanted side now shows in about half the time: a level line in one panel in about 0.5 s on the tablet instead of 1.3 s, and in three panels in about 1.1 s instead of 2.0 s (predicted from `npm run speed:tablet`, 15 times its figures). What is planned does not change. Before, a cut measured each new piece, and then the Border settings measured the same piece again. Now the settings reuse what the cut measured, and the rule that asks whether a panel lies along a slanted line reads the panel's runs of cells instead of a square of cells round each point.

## Impact
- **Main page.** Nothing looks different. A line, a Border width or colour pick and the work after a Merge answer sooner; the figures before and after are in TASK-0085, "Outcome, sixth round".
- **Border width pick after seven cuts.** It shows in 131 ms here, as before the fifth round, and the work after it fell from 151 to 116 ms. The pick is still planned on the cells, so the walls of the plan are still painted once.
- **After a Merge.** The work once a Merge on the page of six rectangles shows fell from 81 to 16 ms here, under the 43 ms before the fifth round. The deepest cell of each merged panel is worked out once and kept.
- **Code.** `touchShare` in `src/edits.ts` reads runs; `measuredQuadSides` gives the sides of a panel from its measured facts. `factsHoldOn` in `src/cutOutlines.ts` says whether the facts a cut measured still hold. `outlinesFromState` in `src/shapes.ts` uses them after a cut, and `npm run speed:tablet` counts them as "sides from the cut". In `src/requests.ts`, `keptNameOf` names a selected panel from the kept outlines, `keptSelection` keeps the points a Border pick's lines do not come near (`pickedLines`, `nearLine`), and `deepOf` keeps the deepest cell of a panel (`deepPointOfRuns`, `boxOfRuns` in `src/regionRuns.ts`).
- **The measure.** `npm run speed:tablet` adds Select all and Unselect all at the end of the owner's page and of the seven cuts.

## Verification
- `npm test`: 1451 passed, 5 skipped. The new `touchShare`, `deepOf` and the selection after a pick each ran once beside the old rule through the full `npm test`, and gave the same answers.
- `npm run both-ways` with its 300 seeds, `ALLOWED_DIFFERENCES` empty, on this code before the change to the selection after a pick: 0 seeds with a difference, 18 tests passed, in 1734 s. The run with the selection change and part 2 together also gave 0 seeds with a difference, 18 tests passed.
- Not yet tried on the Supernote: [[TST-0012-Panel-Outlines-On-Device]].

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
- snapshot: not-applicable

## Follow-ups
- [ ] The owner tries a level line after the slanted line on the Supernote and reads its CPTIME line.
