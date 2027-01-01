---
type: "[[change]]"
id: CHG-20261228-The-Numbers-Show-X-And-Y
title: "The numbers show X and Y"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0141; the owner, 2026-12-28, see REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0141-The-Numbers-Show-X-And-Y-And-Move-The-Whole-Line]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The numbers show X and Y

## Summary
The column now shows X and Y, the middle of the selected line, and their − and + move the whole line. All numbers change while the pen drags.

## Impact
- **Rows:** X, Y, the two ends and the angle. The row X or Y that the line does not move along has no buttons and is lower, so the column keeps its height on screen.
- **While dragging:** that row names the place Snap took, such as "gap below".
- **Help and README** say the new rows.

## Verification
- `__tests__/snapPlaces.test.tsx`, the TASK-0141 group, and the layout tests in `__tests__/screen.test.tsx`.
- Not seen on a Supernote.
