---
type: "[[change]]"
id: CHG-20261223-Select-All-And-Deselect-All-Buttons
title: "A Select all button, which reads Deselect all while anything is selected"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23; see TASK-0091"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A Select all button, which reads Deselect all while anything is selected

## Summary
The owner now sees a fifth button at the left end of the selection row. "Select all" selects every panel on the page, the planned ones too, in one press. While any panel or line is selected it reads "Deselect all", and one press unselects them all. Neither button plans anything, so Undo does not count them.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, selection row.** The row has five buttons of equal width, no wider than the picture. The words are smaller than before (16 instead of 22) so that "Clear drawing" fits a fifth of the row. How the row should look is still open with the owner.
- **Main page, message line.** After Select all it reads "12 panels selected." in front of the usual hint, and after Deselect all "No panel selected." On a page where the kept outlines hold no panel it says "No panel was found on this page."
- **Device log.** One `CPTIME tap time: select all` line, or `deselect all`, for each press.

## Verification
- `__tests__/selectAll.test.ts` checks the points of Select all against the panels of a plan. `__tests__/screen.test.tsx` presses the button on a page of 20 panels and counts the calls: the selection, Grid and Layout, the settings shown and the Merge check each run once, and no panel is tapped.
- Not yet tried on the Supernote: [[TST-0010-One-Working-Page-On-Device]], step 26.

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
- [ ] The owner tries it on the Supernote and says how the row should look.
- [ ] The sentence in `CLAUDE.md` on the selection row lists Select all or Deselect all first.
