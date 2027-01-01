---
type: "[[change]]"
id: CHG-20261227-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along
title: "A moved border takes the borders in line with it along"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comments 13 and 14 on version 0.0.35, read 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A moved border takes the borders in line with it along

## Summary
Dragging the middle grip of a border now also moves the borders in line with it: those of the selected panels, or all of them when no panel is selected. Before, only the dragged border moved.

## Impact
- **Which borders:** level or upright ones that face the same gap, or the same outside, at most 4 px apart. The dragged one always moves. A planned line moves whole.
- **While dragging,** a grey dashed line shows over every border that will move.
- **One Undo** takes the whole move back. When one border cannot make the move, nothing moves and the band says why.
- **An end grip** still changes only the held line.
- **Outer borders** also no longer leave a short stub of a level border that two rows share, with no gap between them, when both rows' sides move inward.
- **Help page:** "Move or Slant a Line" has one more step.

## Verification
- `__tests__/movedTogether.test.tsx`, 53 tests, on cells and outlines, on borders of this plugin, of the template and of the user's drawing.
- A drag of an outer border with those in line takes about 910 ms on the tablet by `npm run speed:tablet` (60.9 ms on the Mac, times 15). That is under the 1000 ms limit for a press. It is slower than a single move.
- Not installed on the Supernote.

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
- [ ] The owner walks step 33 of TST-0010 after the next install.
