---
type: "[[change]]"
id: CHG-20261223-The-Border-Settings-Skip-Lines-Far-From-A-Panel
title: "The Border settings skip lines far from a panel"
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

# The Border settings skip lines far from a panel

## Summary
Select all after seven cuts now shows in about 0.14 s on the tablet instead of 0.4 s, and every line press on that page shows about 0.05 to 0.08 s sooner. What the Border width and Border colour rows show does not change. The rows ask, for each selected panel, which planned lines run along its sides. That rule walked every planned line against every panel cell by cell; it now skips a line whose box does not come near the panel's box.

## Impact
- **Main page.** Nothing looks different. Figures in TASK-0085, "Outcome, seventh round", part 2.
- **Code.** `runsAlong` in `src/requests.ts` tests the boxes first and reads the panel's cells directly.

## Verification
- `npm test`: 1457 passed, 0 skipped.
- `npm run both-ways`, 300 seeds, `ALLOWED_DIFFERENCES` empty, on the code of parts 1 to 3 of the seventh round: 0 seeds with a difference, 18 tests passed, in 1591 s.
- Not yet tried on the Supernote: [[TST-0012-Panel-Outlines-On-Device]].
- The full `npm test` ran with the old rule beside the new one and found no difference.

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
- [ ] The owner presses Select all after a few cuts on the Supernote and reads its CPTIME line.
