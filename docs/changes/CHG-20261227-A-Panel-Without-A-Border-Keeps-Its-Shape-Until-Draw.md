---
type: "[[change]]"
id: CHG-20261227-A-Panel-Without-A-Border-Keeps-Its-Shape-Until-Draw
title: "A panel without a border keeps its shape until Draw"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, on panels without a border"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A panel without a border keeps its shape until Draw

## Summary
When Border off takes a panel's border away, the plugin now remembers the panel's four corners until Draw. Border off then puts the border back in exactly the same place. Before, the plugin worked the place out from the panels around it, and the shape could come out different.

## Impact
- **A grey dashed outline** shows where the panel is. It is only on the plugin's picture, never on the note.
- **Two panels without a border side by side** stay two panels. Before, they counted as one.
- **Slanted sides** stay slanted. Before, such a panel was refused.
- **Gaps and margins:** another value no longer changes the shape.
- **A line or a Grid** in such a panel draws the border back and cuts it, as one Undo step.
- **Unchanged:** the device calls and the safety steps of Draw.
- **Limit: after Draw, or after opening the plugin again, the shape is not remembered yet.** The place is then worked out from the panels around it, as in 0.0.37. That is part 2 of [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]] and waits for measurements on a Supernote.
- **Not yet seen on a Supernote.** It is not in version 0.0.37.
