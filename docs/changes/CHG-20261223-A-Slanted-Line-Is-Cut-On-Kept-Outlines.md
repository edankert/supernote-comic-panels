---
type: "[[change]]"
id: CHG-20261223-A-Slanted-Line-Is-Cut-On-Kept-Outlines
title: "A slanted line is cut on kept outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23, seventh round of TASK-0085"]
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

# A slanted line is cut on kept outlines

## Summary
A slanted line across both halves of a page with seven cuts now shows in about 0.6 s on the tablet instead of 2.8 s (predicted from `npm run speed:tablet`, 15 times its figures). What is planned does not change. Before, a slanted line was planned on the cells, and the selection and the Border settings then filled and measured the new panels on the cells. Now the line is cut on the kept panel outlines, as a level or upright line already was, and the new pieces take their facts from the cut.

## Impact
- **Main page.** Nothing looks different. Adding a slanted line, slanting a line with an end grip and moving a slanted planned line are quicker in total. A line slanted with an end grip shows a little later than before (about 0.2 s on the owner's page, 0.1 s on the page of six panels), because the cut is now worked out before the picture shows; the work after it fell more than that. Figures in TASK-0085, "Outcome, seventh round", part 1.
- **Code.** `splitOnOutlines` in `src/requests.ts` no longer sends a slanted line to the cells. `stateAfterSplit` and `regionPiecesOf` in `src/cutOutlines.ts` cut any kept panel a slanted line crosses. `quadOfCutPiece` in `src/edits.ts` takes the lines the cut drew (`drawnByCut`), with the new `cutCrossesBeside`, `quadOfFrame` and `touchesAlong`.
- **Two answers that were wrong on outlines before are fixed.** A piece no longer takes a parent's slanted line that it lies along for only a short stretch, and a panel kept from a step on the cells whose name was not known no longer takes an empty name as a known one (TASK-0081, "Cases where cells and outlines disagree").

## Verification
- `npm test`: 1457 passed, 0 skipped.
- `npm run both-ways`, 300 seeds, `ALLOWED_DIFFERENCES` empty, on the code of parts 1 to 3 of the seventh round: 0 seeds with a difference, 18 tests passed, in 1591 s.
- Not yet tried on the Supernote: [[TST-0012-Panel-Outlines-On-Device]].
- A probe with presses heavy in slants compared both ways on seeds 1 to 330 and found no difference after the fixes.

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
- [ ] The owner adds and slants a line on the Supernote and reads its CPTIME line.
