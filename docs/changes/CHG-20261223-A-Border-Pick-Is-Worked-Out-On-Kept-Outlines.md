---
type: "[[change]]"
id: CHG-20261223-A-Border-Pick-Is-Worked-Out-On-Kept-Outlines
title: "A Border pick is worked out on kept outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23: carry on the speed work of the working page, the seventh round of TASK-0085."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# A Border pick is worked out on kept outlines

## Summary
A Border width pick on one panel after seven cuts now shows in about 1.0 s on the tablet instead of 1.6 s, and a Border colour pick in about 0.73 s instead of 1.0 s. What is planned does not change. The pick is planned on the kept panel outlines again, as it was before seed 1063 sent it back to the cells.

## Impact
- **Main page.** Nothing looks different. A pick on one panel of the page of six template panels shows about 30 ms later on the tablet, and the work after it is gone. Figures in TASK-0085, "Outcome, seventh round", part 3.
- **A tap in a thin gap.** Where the ends of border lines close off a gap one cell wide on the cells only, a tap there is now answered on the cells, also when the gap is long (`thinClosedOf` in `src/cutOutlines.ts`). This was the cause of seed 1063.
- **Code.** `'style'` is back in `ON_OUTLINES` in `src/requests.ts`. After a pick, `stateAfterChange` measures the panels beside it with the cells' own rule (`readAgain` with a `measure`). `readAgain` keeps a panel without facts so. The skipped tests of `__tests__/mergeRemoveStyleOnOutlines.test.ts` run again.

## Verification
- `npm test`: 1457 passed, 0 skipped.
- `npm run both-ways`, 300 seeds, `ALLOWED_DIFFERENCES` empty, on the code of parts 1 to 3 of the seventh round: 0 seeds with a difference, 18 tests passed, in 1591 s.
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
- [ ] The owner picks a Border width on one panel after a few cuts on the Supernote and reads its CPTIME line.
