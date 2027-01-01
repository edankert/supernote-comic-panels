---
type: "[[change]]"
id: CHG-20261227-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel
title: "Snap puts a line in line with a border of another panel"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comment 12 on version 0.0.35, read 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0104-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Snap puts a line in line with a border of another panel

## Summary
With Snap on, a line that the owner adds or moves near a border of another panel now lands so that a border of the new gap lies exactly on that border. The two borders look like one line across the page. Before, Snap knew only the middle and the thirds of the panel and the middle of a gap beside it.

## Impact
- **New places to snap to.** Every level or upright border of another panel counts: a border of this plugin, of the template or of the user's own drawing, a border of a gap or an outer border. The new gap has two borders, so each border gives two places, half the gap before it and half the gap after it.
- **Same reach, nearest wins.** The reach is the same 24 px. At the same distance the middle, a third and the gap beside the panel come first, then the border with the lower place on the page.
- **The band** says "The line is in line with a border of another panel." The grey line that follows the pen, a line moved with its middle grip and a border moved on the page all use the new places.
- **Not changed.** With Snap off nothing snaps. A slanted line, and a panel with a slanted side, snap as before. The end grips snap to round angles only. A line that would be refused at the snapped place goes where the pen was.
- **The help page** (Add a Line) and the README name borders of other panels.

## Verification
- `__tests__/edits.test.ts`, `__tests__/whiteMarks.test.ts`, `__tests__/lineAtPen.test.ts`, `__tests__/requests.test.ts`, `__tests__/plan.test.ts` and `__tests__/helpTopics.test.ts` have the new tests (marked TASK-0104). The whiteMarks one checks, pixel by pixel on a template, that one new black line covers the same columns as the border it snapped to.
- Not installed on the Supernote yet. [[TST-0010-One-Working-Page-On-Device]] has the new step 30 for the owner.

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
- [ ] The owner walks step 30 of TST-0010 after the next install, and says whether the many places close together made him turn Snap off.
