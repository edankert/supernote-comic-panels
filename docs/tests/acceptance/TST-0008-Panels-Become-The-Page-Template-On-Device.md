---
type: "[[test]]"
id: TST-0008
title: "Panels become the page template on a Supernote"
status: active
owner: user:owner
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, on starting the plan without its part 0.2", "A plan file outside the repo, Part 2"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button, then the row Draw panels in on the working page"
command: ""
last_verified: ""
covers: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
issues: []
tasks: ["[[TASK-0047-Device-Steps-That-Make-The-Page-Template]]", "[[TASK-0048-Draw-As-Template-On-The-Main-Page]]", "[[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]", "[[TASK-0095-Draw-As-Template-Starts-On-Update-This-Page]]", "[[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]]", "[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]", "[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]", "[[TASK-0152-The-Picture-Check-Allows-The-Edge-Of-An-Old-Border]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: panels as the page template"
after: ["[[TST-0006-One-Main-Page-On-Device]]"]
---

# Panels become the page template on a Supernote

## Purpose
On the owner's A5 X2, Draw with "Template" chosen updates the page or adds an empty page with the panels in its background, keeping the user's drawing, and the row "Templates" saves the panels as a template the Supernote lists. Steps are added as each task of [[FEAT-0007-Panels-Become-The-Page-Template]] lands; a step whose task is not built yet is skipped.

## Setup
Work on a COPY of a note, because "Update this page" replaces the page and empties undo. Walk step 11 first: it makes the copy and tries one replacement on it before any other step. Walk version 1.0.0: install it from `MyStyle` (Settings, Apps, Plugins). The copy has three pages: page 1 with panels this plugin drew on a Panels layer (Grid 2 by 2, one border restyled with a white mark over a template border) and sketching on two other layers; page 2 with a few hundred strokes on two layers over panels; page 3 with a heading; page 4 with a stroke partly erased with the eraser on a layer that has no panel lines. The Supernote is on USB, so the log can be read afterwards (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
"Draw as Template" in these steps means: "Template" is chosen in the row "Draw panels in" under the picture. "Page" is the row "Page" on Page set-up, which shows with "Template" chosen. The sentences Draw warns with stand in the band under the title bar. Amended on 2026-12-30: names brought to the screen of 1.0.0; step numbers are unchanged. "The message line" in Expect is that band.
1. On page 1, open Comic Panels. Look at the row "Draw panels in". Open Page set-up and read the row "Page" as it starts.
2. Save a template (TASK-0122). On page 1, tap the row "Templates" under the picture, then New. Look at the name, the ticks and the picture, type a name with a space in it, and tap Save. Go back and look at the working page.
3. Open a new note, open the template list.
4. Back on page 1: Draw as Template, Page "Add an empty page". Draw.
5. On page 1: Draw as Template, and leave Page as it starts ("Update this page"). Read the band, then Draw. Answer the question about an empty layer, if one comes.
6. On page 2: Draw as Template, Page as it starts, Draw. Note the time it takes.
7. On page 3 and on page 4: open Comic Panels with Draw as Template. Read the band, then open Page set-up and read the row "Page" and its sentence. Plan a Vertical line and Draw without changing anything.
8. On a page with a border drawn 3 px by an older build: read the band with Draw as Template.
9. Empty the folder `MyStyle/Comic Panels` (move its files elsewhere), keeping the folder. On page 1, plan a Vertical line, then save a template under "Templates" (the row under the picture) with the name "Twice". Save it again with the same name. Note how long the picture and each save take.
10. On page 1: Draw as Template, Page "Add an empty page". Draw. Look in `MyStyle/Comic Panels`.
11. The first replacement, on a copy (TASK-0096). With the Supernote on USB, copy a note of three pages or more: `adb shell cp "/storage/emulated/0/Note/<name>.note" "/storage/emulated/0/Note/<name> copy.note"`. Open the copy on the Supernote, go to its first page, and count its pages. Before Comic Panels, put a link to the copy's page 1 on its page 3 (select something on page 3, make it a link, and choose page 1 as the target), and check that the link opens page 1. Open Comic Panels, plan a Vertical line, leave "Template" chosen and Page "Update this page", and Draw. Count the pages again, and look at page 2. Then go to page 3 and tap the link. Then read the log: `adb logcat -d -s ReactNativeJS | grep "CPTIME template:"`.
12. A page with a straight line, a heading and a partly erased stroke (TASK-0112, TASK-0114), on a copy of a note. Draw panels on a Panels layer. On a sketching layer draw a straight line with Smart Straight Line near the bottom left, and make a heading. On the Panels layer draw a pen stroke and erase part of it. Open Comic Panels with Draw as Template. Read the band, leave Page on "Update this page", and Draw. Erase a little more of the copied stroke. Then read the log: `adb logcat -d -s ReactNativeJS | grep "CPTIME template:"`.
13. A page with no partly erased stroke (TASK-0112), on a copy of a large note: a straight line, a heading, a link, a text box and a star, and panels on a Panels layer. Draw as Template, Page "Update this page", Draw. Note the time. Read the log as in step 12.

14. Use, rename and delete saved templates (TASK-0122). With two or more saved templates, tap the row "Templates" under the picture. Check that the newest stands first. Tap one and answer "Add". Count the pages, look at the new page, and tap the Supernote's undo after closing the plugin. Open the page again, hold a tile, tick two, tap "Delete" and answer no, then tap "Delete" again and answer yes. Hold one tile and rename it. Then read the log: `adb logcat -d -s ReactNativeJS | grep "CPTIME templates:"`.

15. Your own panel lines (TASK-0130), on a copy of a note. On page 1 draw a frame and two panels with Smart Straight Line on Main Layer, and a short straight line of a sketch inside one panel. Open Comic Panels, move one of your panel borders, leave "Template" and "Update this page", and Draw. Look at the new page, try the eraser on a panel line there, and open Comic Panels on it. Then read the log: `adb logcat -d -s ReactNativeJS | grep "CPTIME template:"`.

16. Update this page with everything on it (TASK-0114, TASK-0137, TASK-0113), on a copy of a note. The page has two sketching layers with drawing, one of them under Main Layer, a hidden layer with drawing, a partly erased stroke, white ink over black, a picture, a heading, a link, a text box and a star. Choose "Template", plan a line, and Draw. Count the pages, look at the layers, erase a part of a copied stroke, and tap the link. Then read the log: `adb logcat -d -s ReactNativeJS | grep "CPTIME template:"`.

17. Repeat step 16 with a simple page on the first and on the last page of the note, and after Start again.

18. A page with two key words: choose "Template", read the band, and Draw.

19. Turn the page while Draw runs, on the copy. In the dialog tap "Open again". Do it once more and tap "Close", then open the plugin. (TASK-0144)

20. Restart the Supernote and, on a copy of a page like page 8 (drawing, and a template with light grey border edges), tap no plugin's button in the lasso menu. Choose "Template", leave Page on "Update this page", and Draw. (TASK-0151, TASK-0152)
21. In the same session, on a copy of a page with strokes on two or three layers, one of them partly erased, and a straight line of your own as a panel border on the layer of the drawing: Draw with "Template". Then erase next to the partly erased stroke and tap undo. (TASK-0151)
22. Restart again and tap no plugin's button in the lasso menu. On a copy of a page with a picture, a text box and some strokes, type a few words in the text box and select it to read its font and size. Draw with "Template". Select the text box and read the font and size again. Then add a panel line, Draw with "Template" twice more and read them once more. Read the device log. (TASK-0151)
23. On an empty page make a "2 x 4" Grid and Draw with "Template". Open the plugin again, move and merge some borders, and Draw with "Template" once more. Keep USB connected. (TASK-0159)

## Expect
- Step 16: the page count is the same and the drawing looks the same. The layers have the old order, the hidden one is still hidden, and there is no empty layer "Panels". The erased stroke is copied and can be erased further; the link opens its target. No dialog comes. The line "template: look:" in the log has 0 missing and 0 new. If both pages stay instead, a dialog says so; copy that log line, because it says by how much the pages differ.
- Step 17: only that page is replaced; the pages beside it are as they were.
- Step 18: the band says that 2 key words will be lost. After Draw they are gone and the drawing is there.
- Step 23: both times the page count stays the same and no dialog comes. The log line "template: look:" has 0 missing and 0 new.
- Step 20: the page is replaced: the page count is the same, the drawing is all there, and no dialog comes.
- Step 21: the page is replaced, every stroke is at its place on its own layer, and your border shows once. After the undo nothing else has changed.
- Step 22: no dialog comes and the page is replaced each time. The picture and the text box are at their places and look as before. The text box keeps its font and its words, and the size the note app shows is the same. The log says for their layer "from the note file", and no line says "differs". After the third Draw the text box is no larger than after the first.
- Step 19: no drawing is lost, and the dialog says what happened. "Open again" opens Comic Panels on the open page. After "Close" the note stays open, and the next opening shows no old warning.
- Step 15: the new page has every panel in its background, yours too, and the moved border only at its new place, with no trace of your old line. The eraser leaves your panel lines. The sketch line is on its layer and can be erased. The old page still holds your lines. Comic Panels finds every panel on the new page. The log says how many border lines of yours went into the picture.
- Step 14: the newest saved template is first (if the list is in name order, note that: the time of a file was not read). The question names the new page; after "Add" the note has one page more, right after the open one, with that template, the open page stays open with its plan, and the title bar says "Close". Note what undo does. Before the first delete the Supernote may ask to allow deleting files; the plugin stays open. "No" deletes nothing; "yes" deletes only the ticked pictures. The renamed template shows its new name and the old one is gone. A page that used a deleted template keeps its background.
- Step 12: the page says nothing about partly erased strokes before Draw. The page is replaced, so the page count is the same. The erased stroke is on the Panels layer, looks as it did, and can be erased further. The heading and the straight line are there. The log has "picture made from a small note". If both pages stay instead, a dialog says so; copy the log line that says why.
- Step 13: the log has "picture made from a small note", with a time for `generateNoteTemplatePng`, `createNote`, `insertElements` and `generateNotePng`. If it has "picture made from a copy of the note: …" instead, copy that line into the task. Every item is on the new page where it was. The panel lines of the background lie exactly where the old page had them. Tapping the link opens the same target as before.
- Step 1: "Template" is black in the row "Draw panels in". Page set-up has the row Page, and it shows "Update this page". The band says that Draw replaces this page and that undo cannot take it back.
- Step 2: the name starts as a free one such as "Template 1". "The page's template" and "Panels" are ticked. The picture at the bottom shows the panels on the old background. After Save the band says the name, a picture with that name is in `MyStyle/Comic Panels`, it is the first tile after "New", and the note and the plan are as before.
- Step 3: the template list shows the picture; it holds the panels and the old background, no sketching, and no trace of the template border under the white mark.
- Step 4: a new page 2 follows page 1 with the panels as its background and nothing on it; page 1 is unchanged.
- Step 5: before Draw the band said that Draw replaces this page. No new file is in `MyStyle/Comic Panels`. On the new page the panels are in the background, the sketching is on the same layers with nothing missing, and there is no empty layer "Panels".
- Step 6: every stroke is still there afterwards; the log line gives the time of each step.
- Step 7: on page 3 (heading) "Update this page" is offered. On page 4 it is not offered, the message line says why and what to do by hand (the rest of this item is about page 4); "Add an empty page" is offered. Page shows "No change" and says why on Page set-up. The band says that Draw only draws the planned lines and makes no template. Draw puts the line in, the page is not replaced, no page is added, and no new file is in `MyStyle/Comic Panels`.
- Step 8: the message line names the thin border; Draw is still on.
- Step 9: the first save makes "Twice", the second "Twice (2)"; the first file is unchanged. The planned line is in both pictures and still only planned on the page. If the page says the template was not saved, it says why, and the `CPTIME template` lines of the log show what the Supernote answered.
- Step 10: the new page has the panels as its background, and no new file is in `MyStyle/Comic Panels`.
- Step 11: the copy has as many pages as before, page 1 has the panels as its background, and the log has "template: removeNotePage 0: ok". The link on page 3 either opens the new page 1 or does nothing or opens another page: write down which in [[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]] and in [[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]; no read of the plugin sees links on other pages. If the message line instead says that no page was removed, the note has one page more. If it names a page, delete that page by hand. If it names none, it says first to keep the page that has all of the drawing; compare that page with the page next to it before deleting anything, and keep the one with more on it when in doubt. Copy the "template: no proof that page … is the page this run added: …" line into [[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]]. That line says which check failed; "the open page does not read as it did at the start" means a second read gave the open page's items other numbers or other fields; "a copy on the new page differs from its original" means a copy lost a field the run compares, and the line names it. After "removeNotePage 0" the log has the reads of the note again ("page count after removeNotePage" and the pages after it). If the message line says it is not known whether the old page was removed, delete nothing: count the pages, look at pages 1 and 2 and keep every page that has the drawing, and copy the "template: after removeNotePage: …" and "template: the note after the removal: …" lines into the task. The message line then also says what a later read found on each page near the open one. Every ending but a finished one ends with "(Stopped at: …)": copy those words into the task too. If it names the copy of the note, the counts in brackets tell whether the Supernote changes a field of an item in a file copy (fewer "alike in every field" than "alike by kind, layer and number") or the copy was older than the page (fewer items read than expected). Copy the log line "template: ids of two reads of the open page: N of M the same" into the task too: it says whether two reads of the open note give the same ids. If the page says this page or a page next to it already has this template, no page was added: that page would read as the new page. If it says this page and the page before or after it read the same, no page was added either: on a note where page 2 is a duplicate of page 1, Update this page on page 1 must stop with that sentence before anything is made. Copying the note takes about 1 s per 30 MB of note file (19 s for 579 MB on 2026-12-24), so a large note makes the run that much slower. If the message line says the drawing could not be copied, copy the line "template: a copy on the new page differs from its original: …" into the task: it names the item's kind, layer and number and which field differed, such as "userData was "" and is null"; that tells whether the Supernote changes a field on every copy. Copy the three log lines "template: points of N strokes, M points, T ms (…); points … read, … not there, … failed; …" into the task: they give the cost of reading every list of every stroke, and per list how many strokes had it read, empty, not there and failed. If any list shows "failed" or "not there", or the line "template: the pen strokes cannot be checked: …" appears, copy those lines too: the Supernote does not give that list as the library declares it. If the message line says a copy on the new page is not like its original and names "points differ, by up to … px", the Supernote moved the points of a copy: copy that line too. One known limit, until this step shows what the Supernote answers: after a Start again the template is refused when the page after the open one is empty and has a template that reads no MD5.

## Not this check
- Splitting, merging and changing panels as before: [[TST-0006-One-Main-Page-On-Device]] and [[TST-0010-One-Working-Page-On-Device]].
- The clean-up press: [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]].
