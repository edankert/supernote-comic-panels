---
type: "[[change]]"
id: CHG-20261228-Layer-On-Top-Lays-No-White-Inside-A-Panel
title: "Layer on top lays no white inside a panel"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0131; the owner, 2026-12-28, card 66168edd883d"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]", "[[TST-0010-One-Working-Page-On-Device]]", "[[RISK-0015-The-Shape-Mark-Tag-Is-A-Stored-Format]]"]
---

# Layer on top lays no white inside a panel

## Summary
With "Layer on top", Draw no longer lays white over an old border inside a panel, so it hides nothing of your drawing there. An old border of the page's template, or a straight line of your own, stays in sight, and the band says so before Draw.

## Impact
- **Merge, Move, Slant, Border off, a thinner border, Start again, Layout and Grid** take this plugin's lines away and draw the new ones. White still goes over the gaps between panels and over the margin. White that would lie wholly under a new black line is left out.
- **The picture** shows an old border that stays in sight.
- **The band** says where it is: in the page's template, or your line on the named layer. It replaces "White will cut your drawing at old borders.", and stands in place of the sentence about the plan so that it stays one line.
- **Reading back:** when the panel layer holds every border of the page, the page opens with only that layer ticked under Panel layers.
- **White marks of an earlier version** inside a panel are taken away by the next "Layer on top" Draw, with the lasso, so undo brings them back.
- **"Template"** keeps its white as it was.
- **The shape mark** can now carry the part `s2`, which says that the layer holds every border ([[RISK-0015-The-Shape-Mark-Tag-Is-A-Stored-Format]]).

## Verification
- `__tests__/layerOnTop.test.ts`, and tests in `draw.test.ts`, `drawFromTheApp.test.tsx` and `screen.test.tsx`.
- Not seen on a Supernote yet: step 46 of [[TST-0010-One-Working-Page-On-Device]].
