---
type: "[[change]]"
id: CHG-20261223-A-Moved-Line-Keeps-Cutting-Only-Its-Own-Panels
title: "A moved line keeps cutting only its own panels, and a new line cuts the selected panels it can"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23; the report is in TASK-0087."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A moved line keeps cutting only its own panels, and a new line cuts the selected panels it can

## Summary
The owner can now move a planned line down its panel although other selected panels have a slanted side at that height. Before, the move was refused with "The line cannot go there: a horizontal line must run from the left to the right of every selected panel it crosses", because of a selected panel in the other column that the line had never cut.

- **A moved line.** It keeps cutting the panels it cut when it was added, and only those. A panel that was selected when it was added, but that it did not cut, plays no part in the move: it neither stops the move nor gets cut because the line now reaches it. Snap, too, only looks at the panels the line cuts.
- **A moved line that cannot go there.** The move is refused when the line could no longer cut one of its own panels. The sentence speaks of "each panel it cuts", not of "every selected panel". A line moved off one of its panels is refused with "The line cannot go there: it would no longer cross every panel it cuts." Before, such a line silently cut fewer panels.
- **A new line across several selected panels.** It cuts the panels it can and leaves the others as they were. The message line says, for example, "Split 1 panel; 1 panel was left as it was. A horizontal line cuts a panel only where it runs from its left side to its right side." It is refused only when it can cut none of the panels it crosses. Before, one panel that could not be cut stopped the whole line.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, a held planned line.** Moves that were refused now go through, as described above. The new sentences are in `src/plan.ts` (`MOVED_HORIZONTAL_LINE_SIDES_MESSAGE`, `MOVED_VERTICAL_LINE_SIDES_MESSAGE`, `MOVED_LINE_MISSED_MESSAGE`, `HORIZONTAL_LINE_LEFT_MESSAGE`, `VERTICAL_LINE_LEFT_MESSAGE`).
- **The plan.** A line request that was moved keeps the panels it cut as `cuts` (`src/requests.ts`). `planPageLine` in `src/edits.ts` leaves a panel it cannot cut out of the split and names it in `refused`. What a line plans in a panel it cuts is unchanged. Draw is unchanged.

## Verification
- `__tests__/movedLine.test.ts` builds the owner's page and checks each height on cells and on outlines. Two cases in `__tests__/edits.test.ts` that expected the old rule now expect the new one.
- `__tests__/both-ways/movedLine.both.ts` runs the same cases through the comparison of cells and outlines with `npm run both-ways`.
- Not yet tried on the Supernote: step 23 of [[TST-0010-One-Working-Page-On-Device]].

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
- [ ] The owner tries it on the Supernote (step 23 of TST-0010).
- [ ] CLAUDE.md, "Project-specific notes", still states the old rule for adding and moving a line.
