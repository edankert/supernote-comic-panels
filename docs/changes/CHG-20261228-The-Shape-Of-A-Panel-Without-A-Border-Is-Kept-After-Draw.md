---
type: "[[change]]"
id: CHG-20261228-The-Shape-Of-A-Panel-Without-A-Border-Is-Kept-After-Draw
title: "The shape of a panel without a border is kept after Draw"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["Part 2 of TASK-0117; chat, 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]", "[[TST-0010-One-Working-Page-On-Device]]", "[[RISK-0015-The-Shape-Mark-Tag-Is-A-Stored-Format]]"]
---

# The shape of a panel without a border is kept after Draw

## Summary
A panel whose border is off now keeps its exact four corners and border widths after a Draw with "Layer on top", and after closing and opening the plugin or the note. Border off, a line or a Grid put it back in the same place.

## Impact
- **Draw puts one tiny white mark** in the top left corner of the page, on the layer Draw draws on. It goes in the same sticker, or the same insert, as the new lines. Its tag holds the shapes (RISK-0015).
- **Start again** takes the mark away.
- **Draw as template** does not copy the mark to the new page. The shape is worked out again there and may differ.
- **Undo:** after a Draw that only took borders off, the Supernote's undo may need two taps.
- **No new mark** goes in when the shapes have not changed, when there never was one to keep, for a Draw that only clears drawing, or for a Draw that goes by the file and draws no new line.
- **Not yet seen on a Supernote.**
