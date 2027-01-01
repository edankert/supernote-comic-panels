---
type: "[[change]]"
id: CHG-20261228-Every-Border-Lies-On-The-Panel-Layer-And-Template-Puts-It-Under-The-Drawing
title: "Layer on top holds every border, and Template puts the panel layer under the drawing"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0126 and TASK-0127; the owner, 2026-12-28, card 56566c87c983"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]", "[[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Layer on top holds every border, and Template puts the panel layer under the drawing

## Summary
A Draw with "Layer on top" now puts a line on the panel layer over every border of every panel, so drawing is hidden under all of them, not only under the changed ones. A Draw with "Template" now moves the panel layer of the open page just above the background, so its white no longer cuts into the drawing there.

## Impact
- **Draw adds border lines** over borders of the template and of the user's own straight lines, in one sticker with the white. Undo takes it all back. The user's lines are never deleted.
- **Draw with nothing planned** is on for a page whose panels are only in the template.
- **Later changes** (Merge, a moved or thinner border, Border off) also lay white over the old border that would show from under the line taken away. Before Draw the band says "White will cut your drawing at old borders." when that white goes inside a panel.
- **Draw with "Template"** also runs with nothing planned, to move the panel layer down. A layer that also holds the user's drawing is not moved. A refused move shows "Comic Panels could not move the panel layer under your drawing. Move it to the bottom in the Supernote's layer list."
- **Draw takes longer** on a page whose borders are only in the template: about 22 more lines on a page of 7 panels.
- **Not yet seen on a Supernote.**
