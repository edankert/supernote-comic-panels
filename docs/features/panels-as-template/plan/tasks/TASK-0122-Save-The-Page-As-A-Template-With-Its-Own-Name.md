---
type: "[[task]]"
id: TASK-0122
title: "Save the page as a template with its own name"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27, on the border button, a panel layer or a template, and saving a template by name"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]]", "[[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]", "[[TASK-0102-No-Template-Name-Shows-When-The-Template-Is-Not-Saved]]", "[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Save the page as a template with its own name

After this task, the owner can save a page as a template under a name he types, with a panel layer as well as with a template. He ticks what goes in. The background and the panels are ticked at the start, and without the panels it is the background only. The Supernote then lists it among its own templates.

> [!note] Reported — 2026-12-27
> Required since 2026-12-27: Border off stands beside Clear drawing. One clear setting says whether the panels are a layer or a template. A panel layer lies on top, with white over the gaps. With either choice the user can save a real template, of the panels with the background or of the background alone, under a name they type, in MyStyle.

## What there is today
"Save as template" and "Name" exist on the Template page, but only while Draw as is "Template". The picture always holds the panels, and it is saved only as part of Draw.

## What changes
- Saving works with both values of [[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]].
- Every layer of the page has a tick, and so do the template on the background layer and the panels. At the start only that template and the panels are ticked. Taking the tick off the panels gives "background only" (decided 2026-12-27: every layer can be ticked, and only the proposed ones are ticked at the start).
- The user types the name. It is never made up without the user seeing it.
- The picture goes to `MyStyle/Comic Panels`, where the Supernote lists it. A file that is there is never written over.
- After saving, the band says the name and where it is.
- Saving does not wait for Draw and changes nothing in the note. The picture holds what the page shows at that moment, also what is planned (decided 2026-12-27).
- The row "Save as template" on the Template page goes, because this page does that work. "Page" stays there with "Update this page" and "Add an empty page". This is the main session's reading.

## The page "Templates" works like the saved heads and characters of Figure Guides
Decided 2026-12-27, after a row in Page set-up was proposed instead of a button: it works like the saving of stickers and of head and mannequin presets in Figure Guides.

The model is the page "Heads" of Figure Guides, which follows the Supernote's own sticker page (REF-0004 and TASK-0153 in `supernote-figure-guides`). Here it becomes:
- **Way in:** a row "Templates" on Page set-up opens the page. There is no button among the tools and none in the Supernote's own list. That button would open without the plan, so panels that are planned but not drawn could not be saved.
- **Tiles:** "New" is first, then the saved templates of `MyStyle/Comic Panels` with their picture and name, the newest first.
- **"New":** opens the page "New Template", with a black bar: "Cancel" at the left and "Save" at the right. The name box starts with a free name such as "Template 1". Under it are the ticks for what goes in, and a picture of the result.
- **A rule that changes:** until now the plugin changes the note only when Draw is tapped. Adding a page from this page is the second case, and only after the user said yes. `CLAUDE.md` and the README must say so.
- **A name that is taken** gets a number behind it. It is not refused, and nothing is written over.
- **Holding a tile** turns the bar black, with "Cancel", "Rename", "Delete" and "Select All", and a tick box on every tile. "Rename" works with one ticked. "Delete" asks first in the Supernote's own dialog.
- **Left out:** "Edit" and "Duplicate". A saved template is a picture, and nothing in it can be changed again.
- **A tap on a tile** asks "Add a page with this template after this one?". On yes the plugin adds that page after the open one. The open page and its plan stay as they are. The Supernote's undo cannot take the new page back, and the question says so (decided 2026-12-27).
- **Notes that use a template keep their own copy of it** (REF-0019 in `supernote-plugins-common`, section 12), so Rename and Delete change no page.
- **Code:** `src/ManageBar.tsx` of Figure Guides holds the black bar, the tile and the rename box, and `src/tiles.ts` the rules. Take over what fits, with the words of this plugin.

## To work out
- White gaps of [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] would also turn the background white inside the gaps. The picture for "Panels and background" must leave them out, or this note says why not.
- Once the panels are part of the page's template they cannot be told from the background, so "Background only" then needs the template the page had before, or is not offered.

## Definition of Done
- [x] Failing unit tests come first: the ticks at the start, the ticks without the panels and a ticked drawing layer, with each value of the panel setting, put exactly the right layers in the picture.
- [x] A test: saving leaves the note as it was, also with changes planned and not drawn.
- [x] An empty name turns "Save" grey, a name that is taken gets a number, and a character that is not allowed is taken out while typing, with a sentence that says so. No file is ever written over.
- [x] A tap on a tile adds a page only after a yes. A test: the page is added right after the open one, no page is ever removed, and the plan is still there afterwards. When the page cannot be added, the band says so.
- [x] Rename and Delete reach only the ticked files in `MyStyle/Comic Panels`. Delete asks first, and a failed one says so.
- [x] A failed copy leaves nothing half-written that looks good: the plugin deletes its own unfinished copy (`deleteHalfSaved` and `renameTemplate` in `src/templates-run.ts`, with tests). Only when that delete fails too does the band name the file.
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0008-Panels-Become-The-Page-Template-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note.
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note.
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Notes
- Impact: "Save as template starts on No" (decided 2026-12-23) stays; nothing is written to MyStyle without the user asking. Risk scan: no new path, since `MyStyle/Comic Panels` is in use already. There is one new permission, `plugin.permission.FILE:DELETE` in `PluginConfig.json`: without it the Supernote closes the plugin when it deletes a file outside its own folder (REF-0019, rule 12). New is that the plugin deletes and renames files there. The user ticks them and confirms a delete.

## Outcome
Page set-up has a row "Templates". It opens the saved templates as tiles, with "New" first. "New" shows the name, a tick for the page's template, the panels and every layer, and a picture of the result. A tap on a tile adds a page after a yes. Holding a tile gives Rename, Delete and Select All. The rows "Save as template" and "Name" are gone from the Template page. Nothing was tried on a Supernote.

Added at the merge: a save or rename whose copy did not arrive whole deletes that copy again. It can only be a file the plugin was writing itself, since the name was free right before. The change note is [[CHG-20261227-A-Page-Can-Be-Saved-As-A-Named-Template]], and the new permission to delete is in [[RISK-0014-The-Plugin-May-Delete-Files-In-MyStyle]].

Saving and the note: a save and each preview call `saveCurrentNote` first, as opening the working page does, because the items and the page template are read from the note file. Nothing is inserted into, reloaded or deleted from the user's note. The picture is built in the small note in the plugin's own folder.

What the picture can and cannot know:
- Panels that are already part of the page's own template cannot be left out. The "New Template" page says so when the panels are unticked and the template is seen to draw panels.
- White gaps of [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] are not built yet. When they are, `goesInSave` in `src/savePicture.ts` must leave them out of the picture.
- When a partly erased stroke of a ticked layer needs the copy of the note, planned lines cannot go in. The save is then refused and says why.

Readings that were chosen:
- "No change" stays on the Template page only while "Update this page" is refused, because it is then the way to draw the lines and make no template.
- Tiles are four across, one screen at a time, with "Previous" and "Next", so only the pictures on the screen are loaded.
- The newest template is first by the file's time, read by a new method `modifiedTimes` in the plugin's Kotlin module, because `listFiles` gives no time. When no time can be read the list is in name order.
- A rename is a copy, an MD5 comparison and then a delete, because `renameToFile` was never measured. A change of capitals only therefore gets a number.
- The "Templates" row does nothing until the page and its layers are read.
- After a page is added the open page stays open with its plan, and the title bar says "Close".
- The preview is a full template run, made again after every tick.

Device calls that are new, and whether they were measured on a Supernote:
- `showRattaDialog` for both questions: measured, the right button answers true (REF-0014, the row dated 2026-12-27). REF-0019, section 12, still says it was not checked.
- `FileUtils.listFiles` of `MyStyle/Comic Panels`: the call was in use already and is measured.
- The permission request for `FILE:DELETE`, and `FileUtils.deleteFile` on a file in `MyStyle`: not measured by this plugin.
- `modifiedTimes`: not measured. It compiles (`:app:compileDebugKotlin --offline`); no release build was made.
- A React Native `Image` showing a file of `MyStyle`: not measured.
- `insertNotePage` with a picture in `MyStyle` as template, then `reloadFile` while the plugin stays open on its page: each call is in use by Draw, this use of them is not measured.

`npm run speed:tablet` ran three times before the first change and three times after the last one, close to each other on the same Mac. The figures are the median of each three, in estimated tablet milliseconds. Over 157 presses the sum went from 25160 to 24170. No press became slower by more than 10 ms and 15 %. These tasks change no planning code, so the difference is the Mac's load. Examples, before and after: first line on a new ruled page 120 and 130; first line in a slanted panel 370 and 340; seven cuts, level line across three panels 560 and 530.

`npm test` had 80 suites and 2515 tests, all passed (before the change: 77 suites, 2462 tests). Two earlier full runs each lost one worker to a segmentation fault (SIGSEGV), once in `deepPoint.test.ts` and once in `dropDown.test.tsx`; neither file is touched and both pass alone. `npm run both-ways` compared 300 of 300 plans with 0 differences. `npx tsc --noEmit` and eslint on `src`, `App.tsx`, `__tests__` and `testing` report nothing. The `cmp` comparisons of the shared files show no difference. `bash tools/scripts/validate-docs.sh` is OK, with a warning about TASK-0068 that these tasks do not touch.

Sentences of `CLAUDE.md` that must change:
- "Seven pages open from it" becomes eight, with "the Templates page and its New Template page (`src/TemplatesPages.tsx`), opened by the row Templates on Page set-up". The sentence about the Template page says it holds only the row Page.
- "The plugin changes the note only when Draw is tapped on the working page" becomes "The plugin changes the note only when Draw is tapped on the working page, and when a tap on a saved template is answered with yes, which adds a page after the open one and removes none".
- "\"No change\" had a use only together with saving" needs no sentence; "No change" is offered only when "Update this page" is refused.
- New: "`src/savePicture.ts` holds what goes into a saved template and `src/templates-run.ts` the list, delete, rename and add-page steps, with the device passed in. Delete and Rename touch only ticked .png files directly in `MyStyle/Comic Panels`, and Delete asks first. The plugin has the permission `FILE:DELETE` for this."
- The sentence about the Kotlin module adds "and reads the times of the saved templates".

Merged into the project folder on 2026-12-27 with [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]], [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]], [[TASK-0118-Snap-Shows-That-A-Line-Snapped]] and [[TASK-0119-The-Four-Side-Buttons-Go]]: `npm test` 2540 passed in 81 files, `npm run both-ways` 300 of 300 with 0 differences. Installed as 0.0.38; the owner has not tried it yet.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 77462deeb4e9)
> What "background only" holds when a template is saved.
> Decided: the page's own template, so what the background layer holds, such as a grid or ruled lines, without panels and without the drawing. Every layer can be ticked as well, but at the start only the proposed ones are ticked.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 77462deeb4e9)
> When should a template be saved?
> Decided: with a Save button of its own. The user types a name and taps Save. The note does not change, and the template holds the page as it is shown then, planned changes included. Left open: whether the working page needs a separate button for it, which may look out of place there.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 0efbbce379c7)
> What a tap on a saved template does, since the plugin can only add a page and not change the background of one that exists. In Figure Guides, a tap on a saved head uses that head.
> Decided: it adds a page with that template, after the question "Add a page with this template after this one?". The open page stays as it is. Undo on the Supernote cannot remove the new page, but the user can delete it.
