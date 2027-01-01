---
type: "[[test]]"
id: TST-0012
title: "Panel outlines on a Supernote"
status: active
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on making the panel pages much quicker", "Chat, 2026-12-22, on changing panels as vectors or a model in place of pixels"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
issues: []
tasks: ["[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: panel outlines"
after: ["[[TST-0010-One-Working-Page-On-Device]]"]
---

# Panel outlines on a Supernote

## Purpose
On the owner's Supernote the working page answers taps quickly, and every change to panels looks as it did before. Each part belongs to one task and is walked when that task is installed: part A to [[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]], part B to [[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]], part C to [[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]], part D to [[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]. For [[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]] all parts are walked.

## Setup
Work on a COPY of a note, because Draw takes lines away. Walk version 1.0.0: install it from `MyStyle` on the Supernote (Settings, Apps, Plugins). The times are read afterwards: with the Supernote on USB, run `adb logcat -d -s ReactNativeJS | grep CPTIME`. The copy has three pages, and each part starts on a fresh copy of them:
- **Page 1:** empty.
- **Page 2:** a template of comic panels.
- **Page 3:** about ten panels this plugin drew, with some drawing in them.

## Steps
Part A, taps:
1. On page 3, open Comic panels. Tap five panels one after the other, then a border between two panels, then the same border again.
2. Add a horizontal line in one panel. Tap another panel as soon as the picture shows the line.

Part B, lines, Grid and Layout:

3. On page 1, press Grid and set Columns to 3 and Rows to 3. Then add lines in the pieces, one press at a time, until about 15 changes are planned.
4. Select the first line you added and drag its middle grip a little. Do the same again.
5. Draw, and look at the note.

Part C, moving and slanting:

6. On page 2, move a border between two template panels, slant it with an end grip, and drag an outer border to the edge of the page.
7. Draw with "Layer" chosen in the row "Draw panels in". Look closely at the old borders.

Part D, Merge, Remove, width and colour, Start again:

8. On page 2, merge two panels side by side, then merge the result with a panel below one of them, so that an L appears. Tap inside the L.
9. Select another panel and change "Width" and "Colour". Select one more and press Border off. Draw, and look closely at the note.
10. On page 3, press Start again, then Undo.

All parts:

11. Read the log.
12. Read the opening times ([[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]). Restart the tablet or install the new version, so that the template is read afresh. Open Comic panels on page 2, which has a template, and wait until a tap selects a panel. Close the plugin, wait a minute and open it again on the same page. Then run `adb logcat -d -s ReactNativeJS | grep CPTIME` on the Mac and find each `CPTIME open: started` line. The lines after it, up to the next one, belong to that opening: each `CPTIME open: <read> N ms` line is one read and how long it took, and `CPTIME open: page shown after N ms, usable after M ms` closes the opening. The line `CPTIME panel: generateNoteTemplatePng N ms` is how long the Supernote took to make the template's picture.

## Expect
- Step 1: the panel or border you tap is the one selected, and the answer feels immediate.
- Step 2: the tap is not lost, and the right panel is selected.
- Step 3: each line appears where you tapped, and cuts only the panels it should.
- Step 4: the line moves, and every later line follows or stays as it did in the version before. The wait is short.
- Step 5: the note shows exactly what the picture showed.
- Step 6: the panel across the gap follows the moved border. The outer border goes to the edge of the page.
- Step 7: no rest of an old border shows beside or between the new ones.
- Step 8: the L has one unbroken border, and a tap anywhere inside it selects all of it.
- Step 9: the new width and colour are on the note, and the removed borders are gone with no rest.
- Step 10: after Start again the picture shows no panels, and Undo brings every panel back.
- Step 11: the log has one `CPTIME` line for every tap, with the times of the tap, the plan and the screen. No `CPTIME replay` line is over 1000 ms. The number of steps that fell back to pixels is written down, with the reasons.
- Step 12: each opening has one `CPTIME open: saveNote` line, and no `save note` line of its own between it and the "usable" line. "Usable after" is below the times of version 0.0.20: 3976 ms on the first opening and 3599 ms on the second. The panels, the ticks under Panel layers and the Clear counts are the same as before. The times go in the table "Opening times" below.

## Not this check
- The working page's buttons, messages and layout: [[TST-0010-One-Working-Page-On-Device]].
- Whether old and new planning agree in every case. A test on the Mac does that ([[TASK-0079-A-Test-Compares-Old-And-New-Planning]]).
- How long Draw takes.

## Times on the Supernote
Fill in from the log, in ms, once per installed version.

| Version | Part | Select a panel | Select a border | First tap after a press | Add a line | Move the oldest of about 15 changes | Steps that fell back to pixels |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | |

## Opening times
Fill in from step 12, in ms, once per installed version.

| Version | Opening | Page shown after | Usable after | `generateNoteTemplatePng` | `saveNote` | `makePagePicture` |
| --- | --- | --- | --- | --- | --- | --- |
| 0.0.20 | first after a restart | about 1116 | 3976 | not logged | (four saves) | 431 (picture only) |
| 0.0.20 | again, a minute later | 3367 | 3599 | not logged | (four saves) | 777 (picture only) |
| | | | | | | |

## Evidence
Not walked yet.
