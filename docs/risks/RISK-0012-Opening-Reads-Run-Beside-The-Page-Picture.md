---
type: "[[risk]]"
id: RISK-0012
title: "The opening reads the note beside the page picture and trusts one save"
status: open
owner: user:owner
created: 2026-12-24
updated: 2026-12-24
source: ["Coordinator task for TASK-0092, 2026-12-24: run steps side by side only where it is known that the Supernote answers calls side by side, else name the measurement", "The owner's device log of version 0.0.20, 2026-12-23"]
likelihood: low
impact: medium
mitigation: ["[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]", "[[REF-0019-How-To-Build-A-Supernote-Plugin]]"]
---

# The opening reads the note beside the page picture and trusts one save

## Description
Since [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], the working page asks the Supernote for the picture of the page while it reads the page's elements and the template. The picture starts once the layers are read and the page can be drawn on. Before, the picture was asked for after those reads. Nobody has measured whether the Supernote answers two calls at the same time, or whether one call can disturb another. The log of version 0.0.20 suggests the Supernote answers one at a time: a list of an empty page took 481 ms beside the template picture, against 21 to 76 ms alone. If calls are answered one at a time, the opening is still correct, only less quick than predicted. If a call made beside the picture failed or answered wrongly, the page could show no picture, or no layers.

The opening also saves the note once and reads it four times after that save without saving again. This relies on the user being unable to write on the note while the plugin's screen is open. [[REF-0019-How-To-Build-A-Supernote-Plugin]], section 13, records that as measured. A Supernote feature that changes the note on its own while the plugin is open, such as a sync, would make a read see a file older than the screen. Each read used to save just before itself, which narrowed that gap but did not close it.

## Mitigation
- The page still waits for the picture at the same point, and a failed picture still shows "The picture of the page could not be shown" with the panels drawn as outlines, as before.
- When the one save fails, every read saves for itself, as before.
- When the list of the page fails, it is tried once more after the picture has answered; when that fails too, the page says the strokes could not be read.
- A page the opening refuses, such as a note with real-time recognition, gets no picture.
- A picture that answers after a later opening asked for its own deletes only its own file, so two quick openings never delete the picture the page shows.
- Tests answer the calls one at a time, and refuse a call while another runs, and the opening still ends in the right page or a plain sentence.
- A template read that starts after a Draw in the same opening saves first, because Draw changed the note.
- The measurement in TASK-0092, "What is left": start `generateNotePng`, then `getElements` 50 ms later, and log the start and end of both.

## Triggers
- The opening's log shows `picture failed` or `page lines failed` where the version before showed none.
- The panels, the ticks or the Clear counts after an opening differ from those of the same page in version 0.0.20.
