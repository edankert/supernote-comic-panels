---
type: "[[change]]"
id: CHG-20261227-Snap-Shows-When-A-Line-Snaps
title: "Snap shows when a line snaps"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0118-Snap-Shows-That-A-Line-Snapped]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Snap shows when a line snaps

## Summary
While the pen is down, a line that snaps turns from grey dashes to solid black. A thin line across the page shows what it lines up with. Before, the line looked the same whether it had snapped or not.

## Impact
- **Where it shows:** for a new line, for a planned line that is dragged, for a border already on the page, and for a side dragged back from the page edge. An end grip at a round angle turns the line black too, with no thin line.
- **Snap reaches further:** 40 page pixels, about 2 mm on the glass, instead of 24.
- **Borders on the page snap during the drag.** Before, they jumped to their place only when the pen lifted.
- **The black line shows where the line will be planned.** The drag and the lift read the same list of places.
- **Only in the plugin:** neither line is put on the note.
- **Unchanged:** the device calls and the safety steps of Draw.
- **Limits:** a black line can still be refused at the lift, for example when a border that goes along cannot move. A new line shows no snap on a page the plugin works out on cells.
- **Not yet seen on a Supernote.** It is not in version 0.0.37.
