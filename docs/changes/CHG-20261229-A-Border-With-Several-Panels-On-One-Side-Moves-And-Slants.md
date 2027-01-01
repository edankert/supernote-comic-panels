---
type: "[[change]]"
id: CHG-20261229-A-Border-With-Several-Panels-On-One-Side-Moves-And-Slants
title: "A border with several panels on one side can be moved and slanted"
status: merged
owner: user:owner
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, while trying 0.0.56"]
commit: ""
pr: ""
impacts: ["src/edits.ts", "src/requests.ts", "src/plan.ts", "src/LineGrips.tsx"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0173-A-Border-Moves-With-Several-Panels-On-One-Side]]"]
---

# A border with several panels on one side can be moved and slanted

## Summary
A border with two panels above it and one below can now be dragged and slanted, and all three panels follow. Before, the plugin refused and asked to merge the two panels first.

## What changed
- **Any number of panels** may lie on each side, as long as both sides start and end at the same places. Upright borders work the same.
- **The gaps that end at the border** get longer or shorter with it.
- **Merge and the gap buttons** work on such a border too.
- **Refused in one line:** sides that do not end level, a slant next to a side that is slanted already, and a panel that would get too narrow.

## Tested
4086 unit tests and 300 random plans worked out in both ways without a difference. In each full run of the unit tests one file was lost to a crash of the test program, a different one each time; both pass when run alone. Not yet seen on a Supernote.
