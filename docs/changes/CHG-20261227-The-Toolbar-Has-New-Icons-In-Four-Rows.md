---
type: "[[change]]"
id: CHG-20261227-The-Toolbar-Has-New-Icons-In-Four-Rows
title: "The toolbar has new icons in four rows, Merge takes a selected line off, and Redo is new"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comments on version 0.0.35, read 2026-12-27, comment 2"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]", "[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# The toolbar has new icons in four rows, Merge takes a selected line off, and Redo is new

## Summary
The toolbar shows the chosen icons, in four rows. The "Remove" button is gone: "Merge" takes a selected line off, and "Border off" takes the borders off selected panels. "Redo" brings back what "Undo" took.

## Impact
- **Row 1** is Horizontal line, Vertical line, Grid, Merge, Snap. **Row 2** is Select all, Deselect all, two empty places, Clear drawing. **Row 3** is Border off. **Row 4** is Undo, Redo, an empty place, Start again, Layout.
- **A selected outer border cannot be taken off** until the side buttons of TASK-0109 are there. Merge says that there is no panel beyond it.
- **Border off** is grey when no panel is selected. With a line and panels both selected, it works on the panels and Merge on the line.
- **Redo** is grey until Undo is tapped, and grey again after a new change. A Draw that stops because the page changed empties it too.
- **The refusals** of a line that cannot be taken off name Merge.

## Verification
- See the Outcome of TASK-0111 for the test counts.
- Not installed on the Supernote yet.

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
- [ ] The owner walks the new step of TST-0013 after the next install.
