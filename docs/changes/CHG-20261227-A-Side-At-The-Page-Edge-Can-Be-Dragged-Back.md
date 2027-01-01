---
type: "[[change]]"
id: CHG-20261227-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back
title: "A side at the page edge can be dragged back"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, on version 0.0.37"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A side at the page edge can be dragged back

## Summary
A panel side that was dragged to the page edge can now be dragged back into the page, and the panel then has its border there again. Before, nothing was left to take hold of.

## Impact
- **Taking hold:** a tap within 32 page pixels of the page edge, in a panel whose side lies there, holds that side. It shows as a dashed line just inside the edge, with one round grip. A tap further in selects the panel, as before.
- **Dragging back:** the side becomes a border where the pen lifts, as wide and dark as the panel's other sides. With Snap on it goes to the margin, to its old place, or in line with a gap or border of another panel. The other sides on that edge go along by the usual rule.
- **When it works:** right after the drag out, and after closing and opening the plugin.
- **Also fixed:** a border could be refused with "it would run into another panel" when a side at its end had been drawn on to the page edge. No panel was in the way.
- **Unchanged:** the device calls and the safety steps of Draw.
- **Limits:** a side at the edge cannot be slanted. When a side at its end is slanted and belongs to the template or the user's drawing, the drag back is refused. A margin line that was cut when the side went out stays cut on a page that is read again.
- **Not yet seen on a Supernote.** It is not in version 0.0.37.
