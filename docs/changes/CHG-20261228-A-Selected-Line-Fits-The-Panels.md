---
type: "[[change]]"
id: CHG-20261228-A-Selected-Line-Fits-The-Panels
title: "A selected line fits the panels as they are now"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0139; the owner, 2026-12-28, see REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0139-A-Selected-Line-Follows-The-Panels-As-They-Are-Now]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A selected line fits the panels as they are now

## Summary
A selected line now has the length the picture shows, also after a border beside it moved. Its snap places are those of the panels as they are now.

## Impact
- **Ends:** the held line, level, upright or slanted, ends where its borders are drawn now.
- **Beside a slanted side:** Snap takes the places of the panels as they are now. The middle grip of a slanted line has no places.
- **Snap places:** after a border moved, they come from the panels as they are now. This needs the page's cells, so the first drag after such a move takes longer.
- **Drag:** the old dashed line is out of sight while a grip is dragged, and until the new picture.

## Verification
- `__tests__/snapPlaces.test.tsx`, the TASK-0139 group.
- Not seen on a Supernote.
