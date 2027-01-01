---
type: "[[risk]]"
id: RISK-0004
title: "The 4 px and 48 px limits for template lines may not fit the owner's real templates"
status: open
owner: user:owner
created: 2026-12-20
updated: 2026-12-22
source: ["Cockpit, 2026-12-20, on ISS-0003 (recorded in comic-panels TASK-0021, \"Decision record\")"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]"]
related: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
---

# The 4 px and 48 px limits for template lines may not fit the owner's real templates

## Description
From [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] on, template ink counts as a panel border only where it is at least 4 px thick and 48 px long. The two numbers were chosen without screenshots of the owner's ruled, dotted and grid pages. Two things can go wrong:
- **A ruling stays a wall.** A template whose rulings or grid lines are 4 px or thicker in the picture still splits the page into strips or squares, so the page does not count as empty.
- **A panel border is lost.** A border drawn 4 px wide can come out 3 dark pixels in the picture when its edges are grey (smoothed). Its panels are then not found.

The 4 px limit also applies to straight lines on the ticked layers ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]). There the width is the one the Supernote gives for the line, so only the first kind of failure is new: a panel drawn with lines under 4 px is not found.

The same numbers apply in Composition Guides and Perspective Guides, so a wrong number shows in all three plugins. Decided 2026-12-20 on ISS-0003: this rule (R1) goes into all three at once. A panel template with borders thinner than 4 px then loses its panels. No such template is in use, nor are 3 px panels made into a template with Layer Tools, so the rule was judged safe on this point.

## Mitigation
- The two numbers are named constants in the shared `src/pixels.ts` and in each repo's `InkCells.kt`, so a fix is a change of two numbers.
- Unit tests pin the edges of the rule: a 3 px and a 4 px line with grey edges, a 47 px and a 48 px run.
- The tablet step of TASK-0032 checks the rule on the owner's own ruled, dotted and grid pages and on the Sketchbook panel template, and records the line widths if a number must change.

## Triggers
- On the tablet, a ruled, dotted or grid page shows no dashed rectangle, or a tap there finds a strip or a square.
- A panel template that found panels before finds none, or fewer.
