---
type: "[[test]]"
id: TST-0014
title: "Sideways, and landscape notes, on a Supernote"
status: active
owner: user:owner
created: 2026-12-30
updated: 2027-01-01
source: ["Chat, 2026-12-30: possible faults in landscape are repaired before the release"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"]
issues: ["[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]"]
tasks: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]", "[[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]]", "[[TASK-0187-Every-List-Stands-At-The-Right-Place]]", "[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: []
area: "Comic Panels: sideways and landscape"
after: ["[[TST-0010-One-Working-Page-On-Device]]"]
---

# Sideways, and landscape notes, on a Supernote

## Purpose
Shows that every page can be used with the tablet held sideways, and that Draw puts the panels and the drawing in the right place in a landscape note.

## Setup
Install the build that has [[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]] on the Manta. Make a copy of an upright note with panels, and a landscape note with two pages. On its second page draw a few strokes at the far left, in the middle and at the far right, on two layers.

## Steps
1. Open the upright note, hold the tablet sideways and open Comic panels. Go to the last row, scrolling with a finger beside the picture if the page is longer than the screen. Then add a line with the pen on the picture.
2. Still sideways, open each page and scroll to its end: Page set-up, Panel layers, Layer, Templates and its "New", Layout, Clear drawing, and Help. Open the drop-down "Width". Type both gaps with the keyboard, and a margin on Page set-up. Scroll the working page if it scrolls, open a page from one of its rows and go back.
3. With a line planned and a panel selected, turn the tablet upright and back.
4. Tap Cancel. Open the landscape note on its empty first page, and open Comic panels. Make a Grid of 3 by 2, choose "Layer" and tap Draw.
5. Open Comic panels again, select only the panel at the top right, add a line in it and tap Draw. Then tap the Supernote's undo.
6. Go to the second page. Make a Grid, choose "Template" and tap Draw.
7. Open Comic panels on that page again, move one border and tap Draw.
8. Tap Templates, then "New", and save a template. Tap it and add a page with it.
9. Hold the tablet upright with the landscape note open, open Comic panels, select a panel and move a border. Tap Cancel.

10. Open a copy of the upright note and hold the tablet sideways. Open Comic panels, make a Grid, choose "Layer" and tap Draw.
11. Open the landscape note on an empty page, hold the tablet upright, make a Grid, choose "Layer" and tap Draw.
12. On a page with drawing in the upright note (two layers, a long slanted stroke, a thin and a thick pen, a heading, a link, a text box and a partly erased stroke), hold the tablet sideways, choose "Template" and tap Draw.
13. On a page of the landscape note with drawing, held upright, do the same.
14. Open Comic panels and tap "Restore" in the row "Backup".

## Expect
1. Every row can be read and reached, and no row lies over another or over the right column. When the page is longer than the screen, "▼ More below" shows until the end. The pen draws the line and does not scroll the page.
2. On each page every row can be reached, nothing is cut off at the right, and no text lies over another. The open list lies on the screen. The number you type can be brought into sight; look above all at the lower of the two gaps, which may lie under the keyboard. Going back shows the working page where you left it, and a page opened from a row starts at its top.
3. The line, the selection and the settings are still there both times.
4. The panels lie on the note exactly as on the picture, with the same margin left and right. Nothing is moved to the right or missing.
5. The new line lies in the panel at the top right. One tap on undo takes it away; when an old line went too, a second tap brings it back.
6. The open page gets the panels as its background. Every stroke is where it was, on its layer, also at the far right. No page is added or removed.
7. The background shows the moved border and nothing of the old one.
8. The picture of the template is wide and whole. The added page is landscape and shows the panels in the right place.
9. The whole wide page shows in the picture, and a panel can be picked and a border moved.
10. The lines lie on the note as on the picture, at full size and full width, within 1 px. No dialog shows. Undo takes the Draw back.
11. The same as in 10.
12. The open page gets the panels as its background, and everything on it stays in its place, at its size and width. When the background does not change, the log says which check stopped it.
13. The same as in 12.
14. The band names a new note, named like the old one with " backup". It lies beside the note and opens.

After steps 10 and 11, copy the tablet's log and keep the lines with `sticker: larger:`, `sticker: box` and `sticker: size:`. After steps 6, 12 and 13, keep the lines with `template:`.

## Not this check
- An A5 X or a Nomad. Those are checked on the computer only.
- What Draw does on an upright note, held upright: [[TST-0010-One-Working-Page-On-Device]] and [[TST-0008-Panels-Become-The-Page-Template-On-Device]].

## Evidence
**2027-01-01, version 1.0.13, on a Manta: four tests on a landscape note, all good.** All four passed. They were: (1) Grid with "Layer" on an empty page, held sideways, then undo; (2) "Template" on a page with drawing, held upright; (3) move a border there and Draw again; (4) save a template and add a page with it. The log: the lines of (1) lie 0 px off and its undo works; (2) took 5769 ms and (3) 5698 ms; openings of a page drawn with "Template" took 1.6 s.

**2027-01-01, versions 1.0.10 and 1.0.11, on a Manta.** 18 steps given in the chat were walked, and all were good in the end: every page sideways, "Layer" and "Template" on upright and landscape notes held either way, "Restore" of the backup, layouts, greys after sleep and turning, and lists that keep their place. The results are in the task notes TASK-0184 to TASK-0216 under `docs/features/sideways-and-landscape/plan/tasks`. The numbers of that walk are not the step numbers of this note, and this note as a whole has not been walked since it was rewritten.

**The steps of this note against what is known, 2027-01-01.** Every step has an answer. The result is `partial` in the release ledger (`docs/releases/ledgers/WORKING-supernote.json`, 2027-01-01), written down by the agent from the results reported; nothing failed. It is not `pass` because parts of three steps were never reported: undo after step 11, which of a heading, link and text box the page of step 13 had, and how the tablet was held in step 9. The answers come from versions 1.0.1 to 1.0.14, each named in its row; "18." is step 18 of the walk of 1.0.10 and 1.0.11. Version 1.0.15 (versionCode 75) changed the gaps with panels selected and made the second Draw with "Layer" quicker. Both were tried held upright and work (reported, and seen in the log); the steps here were not walked again with it. Only a Manta was used. The numbers here are those of this note.

| Step | Answer | What the owner would have to do |
|---|---|---|
| 1. Working page held sideways | Yes: step 18 passed, each page in its right place; a line added and moved with the pen held sideways, test A with 1.0.14: passed. | |
| 2. Every page, drop-down, keyboard, back | Yes: step 18 passed, each page in its right place, and the number typed stays in sight (TASK-0190). | Nothing. |
| 3. Turning with a plan | Yes (1.0.1, "Turning with a plan", in the table below). | Nothing. |
| 4. Landscape note, Grid, "Layer" | Yes: "Layer" on landscape notes done (1.0.11), lines at most 0.7 px off. | Nothing. |
| 5. A line in one panel, Draw, undo | Yes. Undo of new panels on an empty landscape page (1.0.13), and undo of a Draw that takes old lines away on an upright page (1.0.14, test A passed). | Nothing. |
| 6. Landscape second page, "Template" | Yes: a landscape page with drawing, "Template": passed, everything in its place (1.0.13, 5.8 s). | Nothing. |
| 7. Move a border, Draw again | Yes: nothing of the old border left (1.0.13, 5.7 s). | Nothing. |
| 8. Save a template, add a page with it | Yes: passed (1.0.13); the log gives the picture as 2560 x 1920. | Nothing. |
| 9. Held upright on a landscape note, move a border, Cancel | Yes: a border was moved on that landscape page, in the test that was given as held upright (1.0.13). The log does not say how the tablet was held. | Nothing. |
| 10. Upright note held sideways, "Layer" | Yes: lines in place, and test A with 1.0.14 held sideways: passed; four undos brought the page back. | Nothing more: 1.0.15 was tried with the same Draw held upright (good, undo too); held sideways it takes the steps 1.0.14 ended with. |
| 11. Landscape note held upright, "Layer" | Partly: lines in place. Undo was not reported. | Nothing more: undo takes the same way as in 10, and was good on a landscape page held sideways (1.0.13). |
| 12. Upright drawing page held sideways, "Template" | Yes: "Template" held both ways done, and a heading, link and text box stayed. Test B of 1.0.14 was good on a page of 140 items held upright, and held sideways on a page with drawing: passed. | |
| 13. The same on a landscape note held upright | Yes: passed, everything in its place (1.0.13), in the test that was given as held upright, with a heading, a link and a text box "if possible". Which of them the page had was not reported. | Nothing. |
| 14. "Restore" in the row "Backup" | Yes: the new note is there and opens (1.0.11, "copied 20316765 bytes to a new note"). | Nothing. |

**Walked by the owner on a Manta, 2026-12-30, version 1.0.1: not passed.** The numbers are those of the list the owner was given in the chat.

| Step | Result | What the log says | Work |
|---|---|---|---|
| 1. Every page sideways | yes | | |
| 2. The lower gap in sight while typing | no; the page must move up further then | | TASK-0190 |
| 3. Going back from Panel layers | Page set-up does not scroll there, so not tested | | |
| 4. Turning with a plan | yes | | |
| 5. Upright note, sideways | "Template" is refused: the plugin asks to hold the Supernote upright. "Layer" says the lines are not in their place | the lines lay 22 px right and 40 px down | TASK-0189, TASK-0191 |
| 6. Landscape note, sideways, "Layer" | the same message | 44 px right | TASK-0189 |
| 7. Landscape note, upright, "Layer" | the same message | 44 px right | TASK-0189 |
| 8. Landscape note, "Update this page" | asks to hold it sideways; works then; takes far too long | page replaced, 0 pixels different, 229 s | TASK-0191, TASK-0192 |
