---
type: "[[feature]]"
id: FEAT-0002
title: "Pick a panel on the page"
status: superseded
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17, two messages: how a panel of the template is pointed at, and the choice of panel layers on the page, the same in every plugin", "Chat, 2026-12-18: all three parts of the proposal are accepted, the native template reader in Comic Panels among them"]
goal: "On a Supernote, the user taps a panel on a picture of the note page, then splits it or clears the drawing inside it. The lasso button \"Panel\" opens the same picker with the lassoed panel picked."
requirements: []
tasks: ["[[TASK-0003-Shared-Files-And-Picker-Page]]", "[[TASK-0004-Clear-And-Split-From-The-Picked-Panel]]", "[[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]]", "[[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]", "[[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]", "[[TASK-0008-Read-The-Template-In-Native-Code]]", "[[TASK-0009-Take-The-Shared-Picker-File-With-Its-New-Options]]", "[[TASK-0013-More-Below-In-Its-Own-Bar-Covers-No-Row]]", "[[TASK-0014-Take-The-Shared-Picker-File-With-A-Back-Icon-As-Big-As-Close]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0003-Pick-A-Panel-On-Device]]", "[[TST-0004-Template-Read-Natively-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0001-Comic-Panels-First-Version]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]"]
superseded_by: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
---

# Pick a panel on the page

## Goal
On a Supernote, the user taps the panel they mean on a picture of the note page. Split and Clear then work on that panel. The tap replaces the lasso as the way to find a panel. The same picker is built in supernote-composition-guides, so both plugins pick panels the same way.

## What it does
- **The picker page.** The toolbar screen gets an Action row: Draw a layout, Split and Clear. Split and Clear open the picker with nothing picked. The lasso button "Panel" opens the picker with the lassoed panel picked.
- **The picture.** The page shows a picture of the note page. The device makes it with `PluginFileAPI.generateNotePng` (times 1, type 1) into the plugin's own folder, under a new file name each time. Older pictures are deleted. When the picture cannot be made or shown, the panels are outlined on white and the page still works.
- **A tap.** A tap becomes a point on the page. The panel under that point is shaded in its real shape. A panel that is not a rectangle is shaded by merging equal rows of its cells into a few blocks. A cell is one 4 by 4 pixel square of the page's map. A second tap on a picked panel unpicks it. While the panel search runs, the picker shows "Looking for the panel…", and a tap made during the search neither picks nor unpicks ([[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]).
- **No panel.** A tap outside every panel says that no panel was found there. A region that reaches all four page edges is not a panel. The picker never falls back to the whole page.
- **Waiting for the template.** The template is the page's background picture. Its read starts when the picker opens, and only when "Background Layer" is ticked. A tap made during that read is kept and answered when the read ends. The first read of a template is to take about half a second instead of about 25 seconds: a small Kotlin module in the plugin reads the picture, and the JavaScript reader stays as the fallback ([[TASK-0008-Read-The-Template-In-Native-Code]]).
- **Panel layers.** A list of the page's layers, top first, then "Background Layer", each with a tick. It opens from a "Panel layers" row on the picker and stays open while the user ticks. The starting ticks are "Background Layer", "Main Layer", and a layer called "Panels" when the page has one. A layer that holds panels this plugin drew also starts ticked, whatever its name is. The "Panels" start is an addition made for this feature, and Perspective Guides FEAT-0009 does not have it. The ticks are remembered by name while the plugin runs. Nothing ticked means the screen asks the user to tick a layer, because Clear deletes drawing.
- **Ticks change the panels.** Ticking or unticking finds the panels again from data already read, so the outlines change at once. Each pick is kept as a page point and looked up again. A pick whose point is in no panel now is no longer shaded and nothing is drawn for it, and a plain sentence says so; it is back when its layer is ticked again. Only one panel is picked at a time, so a tap on another panel moves the pick.
- **Walls.** A wall is a line that stops a guide or a split. Dark straight lines on a ticked layer are walls. White strokes on a ticked layer clear walls. Freehand dark strokes are never walls. Lines tagged as panel borders (tag `cp` and digits) are walls on a ticked layer, so the borders this plugin drew count.
- **Ink that closes nothing off.** Ink that encloses no empty area does not cut a panel. Such ink is filled into the panel after the flood fill. The flood fill spreads from the tap to every cell it can reach without crossing a wall. A closed shape on a ticked layer still cuts the panel.
- **Tap inside a drawn panel.** A tap inside a panel this plugin drew is answered at once from its tagged lines, as today.
- **When something cannot be read.** When the template or the lines on the page cannot be read, nothing can be picked and the picker says so. A panel found without them could be too large, and Clear would then remove drawing outside the real panel. For the template, the user can untick "Background Layer" and go on with the other layers.
- **Split and Clear.** Both take one picked panel per run. Their rules are in TASK-0004. Split and "Old panels: Replace" read the page for their new lines only after `reloadFile` ([[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]).

## Scope
Out, for later (see `ROADMAP.md`): splitting a panel that comes from the template. Filling a panel, merging panels, cleaning gaps and slanted borders stay where they are.

## Acceptance
- The toolbar Action row shows Draw a layout, Split and Clear. Split and Clear open the picker with nothing picked.
- The lasso button "Panel" opens the picker with the lassoed panel picked.
- A tap on a panel shades it in its real shape. A second tap unpicks it. A tap outside every panel says no panel was found there and shades nothing.
- The Panel layers list starts with "Background Layer", "Main Layer" and "Panels" (when the page has it) ticked. With nothing ticked, the screen asks the user to tick a layer.
- Split on a panel this plugin did not draw says so, and changes nothing.
- On a Supernote, the picker, the layers, Split and Clear work on a copy of a note ([[TST-0003-Pick-A-Panel-On-Device]]). Not yet done.
- On a Supernote, the first template read loads this plugin's native code and logs "CPTIME panel: native decode N ms" with N under 2000 ([[TST-0004-Template-Read-Natively-On-Device]]). Not yet done.

## Verification
The unit tests pass ([[TST-0001-Unit-Tests]]). Nothing has run on a Supernote yet; version 0.0.2 was copied to `MyStyle` on 2026-12-17. The device check is [[TST-0003-Pick-A-Panel-On-Device]].

## Links
- Plan: [[PLAN]]
- Risks: [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]], [[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]
- Replaces parts of: [[FEAT-0001-Comic-Panels-First-Version]]
- Replaced in part by [[FEAT-0004-One-Main-Page-With-Split-And-Merge]]: the Action row, the picker page, Next, the separate panel screen and one pick at a time go. One main page selects any number of panels and is the only page that draws. Split and Clear move onto it, and [[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]] and [[TST-0003-Pick-A-Panel-On-Device]] are overtaken by [[TASK-0019-Run-The-Main-Page-On-The-Supernote]] and [[TST-0006-One-Main-Page-On-Device]].
- Shared facts: layers, tags, SDK behaviour and screens are in the notes of the shared docs repo (REF-0002, REF-0003, REF-0004, REF-0005 and REF-0008 there). The picker rules are in REF-0012 there.
- Roadmap: `ROADMAP.md`

## Superseded
Superseded on 2026-12-30 by [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]. The text above is history. The picker page, its Action row, Split and Clear from it and the lasso entry are gone. Selecting a panel with a tap, the grey shading and the Panel layers ticks live on in the working page.
