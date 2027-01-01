---
type: "[[feature]]"
id: FEAT-0001
title: "Comic Panels, first version: draw panel borders, split a panel, clear a panel"
status: superseded
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17: the wish for a plugin for comic panels with a way to clear and fill a panel", "Cockpit card a99d7ab5b8b5, 2026-12-17: build the first version"]
goal: "On a Supernote, the user draws a layout of comic panel borders on a note page, splits one of those panels in two, and clears the drawing inside a panel after choosing which layers to clear."
requirements: []
tasks: ["[[TASK-0001-Build-The-First-Version]]", "[[TASK-0002-Run-It-On-The-Supernote]]", "[[TASK-0015-Border-Width-Picks-From-A-Drop-Down]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0002-Comic-Panels-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
superseded_by: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
---

# Comic Panels, first version: draw panel borders, split a panel, clear a panel

## Goal
A Supernote plugin with two buttons. "Comic panels" in the toolbar draws a layout of panel borders on the page. "Panel" in the lasso menu splits the panel around the lasso in two, or clears the drawing inside it. Filling a panel is for later.

## The owner's decisions (2026-12-17)
- One new plugin holds all of it.
- The layer: the user can choose it, and it starts on "Panels". The layer tools can later turn layers into a template or move the layer to the background layer.
- Strokes that cross the border: they stay and the screen says how many there are, with a choice on the screen to remove them too.
- The first build holds the layout picker, Split and Clear panel. An economical agent builds it in a new repo.

## What exists already
The owner's own plugins are the source for the build scaffold, the look of the screens, the permissions, reading layers, making a layer, the template reading and the reload; their code may be copied. Other plugins are named only in the notes under `docs/`. The README, the code, its comments and the screen texts name none.

## What it does
- **Draw a layout** (`src/layouts.ts`). Twelve layouts: one panel; 2, 3 and 4 rows; 2 columns; 2 x 2; 2 across x 3 down; 3 x 3; 2 across x 4 down; wide on top with two below; two above with a wide one at the bottom; tall on the left with two at the right. Rows on the screen: Layout (each choice shows a small drawing of it), Margin (60, 120, 180 px; start 120), Gap (24, 48, 72 px; start 48), Border width (0.2 and wider; start 0.5), Layer, and Old panels (Replace or Keep; shown only when the chosen layer holds panels this plugin drew). Borders are black.
- **The layer.** The layer called "Panels" when the page has it, else a new layer "Panels" with the lowest free id of 1 to 3, checked before `insertLayer`. With no free id, the screen starts on the current layer and says so. The user can pick another layer or name a new one.
- **Tags.** A panel is four straight lines (top, right, bottom, left) that meet at the corners. Each carries `cp1|<drawing id>|p<number>` in `userData`. Replace removes only `cp` tagged lines on the chosen layer, after the new lines are found whole on the page.
- **Finding the panel** (Split and Clear). First among this plugin's own panels: lines are grouped by drawing id and part, and a group is a panel only when its four lines still form an upright rectangle (5 px give). The position comes from the points, never from the tag. The smallest panel that holds the centre of the lasso box wins. Otherwise, for Clear only, the panel is found from the template, the layer's straight lines and a flood fill, as in the plugin this was copied from, with a "Panel edges" row. When no panel is found the screen refuses with a plain sentence. It never falls back to the whole page.
- **Split.** Only for panels this plugin drew. Direction (side by side, one above the other), Position (half, one third, two thirds), Gap. It draws two new panels with the old panel's width, colour and layer and a new drawing id, then removes the old four lines only after all eight new lines are found on the page. What is drawn inside stays.
- **Clear** (`src/clear.ts`). Every element is sorted by sampling its path at most 4 px apart: outside (no sample inside the panel), inside (every sample inside the panel grown by 12 px), or crossing (the rest). Never removed: lines this plugin drew, white strokes and lines, anything outside, anything without a number or points, anything that is not handwriting or a line or shape (pictures, text boxes, headings, links, stars), and strokes that belong to a heading or a link. The screen says how many protected items it keeps. It lists the layers that hold something in the panel, each with a tick and a count such as "34 inside, 2 across the border". The layer the user was on is ticked when it has items inside, else the layer with the most. "Across the border" starts on Keep. On the button press the plugin saves the note, reads the page again, sorts again, and deletes in one call only when the numbers to remove are the ones shown. Then it reads again, reports how many are gone, and reloads.
- **Notes only.** A note with real-time recognition has no layers (error 804) and the screen says so. The SDK's own error text is only logged, with the prefix `CPTIME`.

## Scope
Out, for later (see `ROADMAP.md`): fill a panel, merge two panels, clean the gaps, turn a rough sketch into panels, slanted borders.

## Acceptance
- Each layout gives the panel count, no overlaps, equal gaps and edges inside the margins that its unit tests state.
- The layer choice follows the rules above on an empty, a partly full and a full page.
- Own panels are recognised after a move, not when a line is missing, and the smallest of nested panels wins.
- Both split directions and all positions leave the outer edges unchanged.
- Clear sorts inside, touching, crossing, passing through, outside, an ellipse, the panel's own border, a neighbour's border, white strokes and pictures as described, and clears lines tagged `fg1`, `tf1`, `pg1` and `cg1` when their layer is ticked.
- On a Supernote, the borders, the split and the clear work on a copy of a note ([[TST-0002-Comic-Panels-On-Device]]). Not yet done.

## Verification
- [[TST-0001-Unit-Tests]] on the Mac.
- [[TST-0002-Comic-Panels-On-Device]] on a Supernote, with the owner.

## Links
- Plan: [[PLAN]]
- Risk: [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]
- Shared facts: layers, tags, SDK behaviour and screens are in the notes of the shared docs repo (REF-0002, REF-0003, REF-0004, REF-0005 and REF-0008 there).
- Roadmap: `ROADMAP.md`
- Replaced in part by [[FEAT-0002-Pick-A-Panel-On-The-Page]]: the lasso as the only way to find a panel, and the "Panel edges" row that Clear used.
- Replaced in part by [[FEAT-0004-One-Main-Page-With-Split-And-Merge]]: "Draw a layout" becomes Split on an empty page, the "Old panels" row (Replace and Keep) goes, and Split no longer deletes the old four lines; it draws black lines and white marks instead. Split also works on template panels.

## Superseded
Superseded on 2026-12-30 by [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]. The text above is history. The layout picker, Split and Clear of this first version are now parts of the one working page. Gone on purpose: the lasso button "Panel" ([[TASK-0155-The-Lasso-Button-Panel-Goes]]), the margins of 60, 120 and 180 (margins are number fields now), the row "Replace or Keep old panels", and Split by Direction and Position (a line is placed with the pen). Layouts, Clear and the choice of layer remain. The device test of this version was retired before it was walked.
