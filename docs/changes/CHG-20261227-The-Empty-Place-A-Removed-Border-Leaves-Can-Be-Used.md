---
type: "[[change]]"
id: CHG-20261227-The-Empty-Place-A-Removed-Border-Leaves-Can-Be-Used
title: "The empty place a removed border leaves can be used"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comment 6 on version 0.0.35, read 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The empty place a removed border leaves can be used

## Summary
After the border is taken off a panel, the empty place can be tapped, cut, given a Grid and given a border again. Before, a tap there found nothing. This also works after the plugin is closed and opened, because the place is found from what is on the page and nothing is stored.

## Impact
- **The place stays selected** after its border is taken off, and Undo brings the border back in one press.
- **Its shape** is a level and upright rectangle inside the margins, one gap (the Gaps value of the moment) from the borders of the panels round it. A free straight line bounds it with no gap. Two empty places side by side are one.
- **A line, Grid, Layout, Border width and Border colour** work on it. "Select all" and a line with none selected leave it out. Merge and Clear drawing are off while one is selected.
- **A place beside a slanted border** cannot be used, and the page says so.
- **While a place is selected,** the grey line at the pen runs across the whole page until the pen lifts.
- The new file `src/spots.ts` holds the rule of its shape.

## Verification
- `__tests__/spots.test.ts` (planned on cells and on outlines), two tests in `__tests__/screen.test.tsx` and one in `__tests__/helpTopics.test.ts`.
- Not installed on the Supernote yet. `npm run speed:tablet` was not run for this change alone.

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
- snapshot: not updated by this task

## Follow-ups
- [ ] The owner walks step 34 of TST-0010 after the next install.
- [ ] `npm run speed:tablet` on the merged version.
