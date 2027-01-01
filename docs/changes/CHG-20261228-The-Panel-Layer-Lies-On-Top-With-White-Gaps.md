---
type: "[[change]]"
id: CHG-20261228-The-Panel-Layer-Lies-On-Top-With-White-Gaps
title: "The panel layer lies on top, with white in the gaps and the margin"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0121", "Chat, 2026-12-27, on the panel layer"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TST-0010-One-Working-Page-On-Device]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]"]
---

# The panel layer lies on top, with white in the gaps and the margin

## Summary
With "Layer on top" chosen, Draw now covers the gaps and the margin with white lines and moves the panel layer above the other layers. Drawing on the layers under it that runs past a border is then hidden.

## Impact
- **White gaps** go on the layer under "Draw on layer", only when that layer holds nothing but this plugin's lines or Draw makes it. Otherwise the borders are drawn as before and the band says why.
- **Layer order:** Draw moves that layer to the top. It is one more step for the Supernote's undo. When the move fails, the page asks the user to do it.
- **Draw with nothing planned** is on when the chosen layer holds borders of this plugin and no white yet, or lies under another layer.
- **Changing panels after a Draw** takes away the white that no longer fits, and the Supernote's undo still works. When the old lines cannot be lassoed on their own and the chosen layer holds nothing but this plugin's lines, Draw lassoes the whole layer and puts every line that stays back in the same sticker as the new ones. This also holds for a Draw without white on such a layer, which before went by the note's file.
- **A Draw with nothing planned that finds no white to lay** says so, and Draw stays off until the plugin is opened again.
- **Start again** takes all the white away.
- **Draw as "Template"** draws no white and leaves existing white out of the picture and the new page.
- **A saved template** holds the white when "panels" is ticked and nothing is planned.
- **Draw takes longer:** an estimated 4 to 9 s on a page of six panels.
- **Not yet seen on a Supernote.**
