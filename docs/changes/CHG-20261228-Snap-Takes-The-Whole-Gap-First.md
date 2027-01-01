---
type: "[[change]]"
id: CHG-20261228-Snap-Takes-The-Whole-Gap-First
title: "Snap takes the whole gap first"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0140; the owner, 2026-12-28, see REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0140-Snap-Takes-The-Whole-Gap-First-And-Knows-More-Places]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Snap takes the whole gap first

## Summary
A line now snaps first to the whole gap of the panel above, below or beside it, from 64 px. It no longer snaps to one border of that gap.

## Impact
- **New places:** quarters and fifths of the panel, from at most 24 px. A moved outer border takes the margin and the outer borders and gaps of other panels, from 40 px.
- **Removed:** the places where one border of the new gap lay on one border of another gap.
- **Small drags:** the place where the line stood when the drag began pulls from 12 px only, so a line can be moved a little.
- **End grip:** also takes the angle of another slanted border, within 3 degrees.
- **Lines in line:** move together also when their gaps are not equally wide.
- **Help and README** say the new places.

## Verification
- `__tests__/snapPlaces.test.tsx`, the TASK-0140 group, and the updated snap tests.
- Not seen on a Supernote.
