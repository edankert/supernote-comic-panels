---
type: "[[change]]"
id: CHG-20261223-A-Border-Pick-On-Selected-Panels-Changes-Only-Their-Sides
title: "A Border width or Border colour pick on selected panels changes only their sides"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23, version 0.0.20 on the Supernote"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0088-A-Border-Width-Pick-On-One-Panel-Changes-Panels-That-Are-Not-Selected]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A Border width or Border colour pick on selected panels changes only their sides

## Summary
With one panel selected, a new Border width or Border colour now changes the four sides of that panel and nothing else. Before, it also changed every other panel made by the lines along that panel: in the owner's session of seven cuts, 32 sides of 8 panels changed where 4 should have. The pick is now a step of its own at the end of the plan, so Undo takes it back alone and the plan is no longer worked out again from the first line.

## Impact
- **Panels selected.** A width or colour pick plans a "style" request on those panels (`planStyle` in `src/edits.ts`, unchanged). A side shared with an unselected panel with no gap changes too, and the message line says so. Across a gap, the other panel's side stays as it was.
- **A planned line selected.** The pick plans a "style" request on that line (`planLineStyle` in `src/edits.ts`, new). It draws again only the two borders of the line's gap. A width too wide for the gap is refused with the usual sentence.
- **Nothing selected.** The pick changes every planned line as before, and the earlier picks too.
- **Gaps** still change the lines along the selected panels, because a gap belongs to the line that made it.
- **The rows.** With panels selected or a line held, Border width and Border colour show the sides as they are planned, and "Same as template" is not offered. With nothing selected it is.
- **Later changes.** When an earlier line moves, the pick finds its panels again by their names and changes their sides where they now are. A move or Remove that would lose those panels is refused. A later width that no longer fits a planned gap refuses the change that caused it.
- Draw is unchanged.

## Verification
- `__tests__/stylePick.test.ts` rebuilds the owner's session from the tablet's log, on the cells and on the outlines. It failed before the change and passes after it.
- Tests that expected the old spread are changed, each with its reason in TASK-0088.
- `npm test`, the full `npm run both-ways` with `ALLOWED_DIFFERENCES` empty, and the speed figures: TASK-0088, "Outcome".
- Not yet tried on the Supernote: [[TST-0010-One-Working-Page-On-Device]], step 25.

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

## Follow-ups
- [ ] The owner tries step 25 of TST-0010 on the Supernote.
- [ ] The pick still goes to the cells after a slanted line, because the steps after a slanted line keep no outlines (TASK-0081, part 5; TASK-0085).
