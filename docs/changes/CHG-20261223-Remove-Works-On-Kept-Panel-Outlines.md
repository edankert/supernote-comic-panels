---
type: "[[change]]"
id: CHG-20261223-Remove-Works-On-Kept-Panel-Outlines
title: "Remove with panels selected is worked out on the kept panel outlines"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23 (TASK-0085)"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Remove with panels selected is worked out on the kept panel outlines

## Summary
After Remove with panels selected, the next tap on the owner's page should answer about four times sooner on the Supernote. Before, the main page measured every panel again from the page's cells after a Remove, about 1.9 s on the tablet; now it measures only the panels the Remove changed, about 0.4 s. What Remove plans and what Draw puts on the note are the same as before.

## Impact
- **Main page, Remove with panels selected.** The plan is worked out on the kept panel outlines (`'remove'` in `ON_OUTLINES`, `src/requests.ts`), with the planner `planRemove` unchanged. The lines, Grids and Layouts planned after a Remove stay on the outlines too.
- **The panels after a Remove** (`stateAfterChange` in `src/cutOutlines.ts`): a space that reaches all four edges of the page is the open space round the panels, as on the cells; a Remove that leaves no kept panel sends the requests after it to the cells, counted as "no kept panel left"; a removed panel that opens onto the gaps round it is looked up on the cells, counted as "removed panel not one box of cells", while every other panel stays kept; a tap on a page whose kept panels are all narrower than a panel asks the cells whether the page is new (`selectedAt`); a panel beside a removed one is measured again, because the panel across its side is gone (`acrossChanged`, read in `src/shapes.ts`).
- **`npm run speed:tablet`** replays every press of the main page, each followed by Undo, on the owner's page and on a page of six rectangles, and prints the predicted tablet time and whether the press went to the cells. `SPEED_PROFILE=after` profiles the work after a press.
- Merge, a Border pick with panels selected, slanting a line and moving a border of the page are still worked out on the cells.

## Verification
- `__tests__/mergeRemoveStyleOnOutlines.test.ts`: a Remove in plans of 1 and 5 requests gives the plan the cells give, paints no walls, fills no panel and sends nothing to the cells, and a line after it stays on outlines.
- The comparison of the two ways of planning: `__tests__/planBothWays.test.ts`, `__tests__/randomPlans.test.ts` and `__tests__/shapes.test.ts` in `npm test`, and the full `npm run both-ways` (TASK-0085, third round, has the result). `ALLOWED_DIFFERENCES` is empty.
- Not yet tried on the Supernote: [[TST-0012-Panel-Outlines-On-Device]].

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
- snapshot: not-applicable

## Follow-ups
- [ ] The owner tries Remove and the tap after it on the Supernote.
- [ ] Merge on the kept outlines (TASK-0083, "Handover").
