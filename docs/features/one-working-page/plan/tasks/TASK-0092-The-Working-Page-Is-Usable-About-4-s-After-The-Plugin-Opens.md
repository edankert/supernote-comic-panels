---
type: "[[task]]"
id: TASK-0092
title: "The working page is usable about 4 s after the plugin opens"
status: done
phase:
owner: agent:claude
created: 2026-12-24
updated: 2026-12-30
source: ["Coordinator task, 2026-12-24: shorten the wait between opening the plugin and a working page the user can press. On the owner's tablet the picture showed after about 0.95 s and the page was usable after about 4 s.", "The owner's device log of version 0.0.20, 2026-12-23 (rn-0020.txt in the session's scratchpad), openings at 14:50:32 and 15:00:41"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# The working page is usable about 4 s after the plugin opens

On the owner's Supernote the working page answered its first press about 4 s after the plugin opened: 3976 ms on a page with a template, the first time after the tablet loaded the plugin, and 3599 ms when he opened it again ten minutes later. Presses themselves now mostly take under a second, so the opening is the longest wait left. After this task the page shows and answers sooner, every answer is the same as before, and the device log says how long each opening took to show the page and to become usable.

Nothing about Draw changes: not what Draw may delete, not the lasso, not the read-back before a delete, not the clear counts, not the order of Draw's own calls.

## Where it stands (2026-12-30)

The changes that make the page usable sooner are built and tested. Whether it is usable about 4 s after the plugin opens has not been measured on the tablet since. Reported of 0.0.20, before these changes: much quicker than before. No box is open. The task stays `doing` because [[TST-0012-Panel-Outlines-On-Device]] has no verdict in the release ledger, and the release checks refuse a done task whose check has none.

## The two openings in the log, step by step
Times are in ms from the moment the button press reached the plugin (`openMain` in `App.tsx`). The log gives each read's end and its length; the start is the end less the length. "Needed by" says what uses the answer. "Before the page shows" says whether the screen waits for it today. "Twice" names a call the same opening makes more than once.

### First opening (14:50:32, the first since the tablet loaded the plugin; template page, no lines on it)
The plugin's screen was mounted at 14:50:31.159 ("Running ComicPanels"), and the press reached `openMain` 1164 ms later, at 14:50:32.323. The log has no line for that wait, so this task adds one ("CPTIME open: started").

| From | To | Step | Needed by | Before the page shows | Twice |
| --- | --- | --- | --- | --- | --- |
| 9 | 287 | `readCurrentPage`, 278 ms: which note, which page, its size | everything after it | yes | no |
| 287 | 379 | no device call: the page renders after `setPage` and `setTemplateName`, one render each | | | |
| 379 | 419 | `readLayers`, 40 ms: a save, then the layer list | the Layer row, the Panel layers ticks, whether Draw can work | yes | the save (1 of 4) |
| 419 | 461 | `readOwnElements`, 42 ms: a save, then `getElements` (21 ms) | which Panel layers start ticked | yes | the save (2 of 4); `getElements` (1 of 2) |
| 461 | 534 | no device call: four renders after four state changes | | | |
| 534 | 615 | `readPageElements`, 81 ms: `getElements` again (76 ms) | the walls of the panels | yes | `getElements` (2 of 2) |
| 540 | 651 | the template map starts beside it: a save, 106 ms | | | the save (3 of 4) |
| 650 | 676 | `makePagePicture` starts: a save, 26 ms | | | the save (4 of 4) |
| 684 | 1115 | `generateNotePng`, 431 ms: the picture of the page | the picture | yes | no |
| 1116 | | the picture is set; the page shows it at about 0.95 s | | | |
| 651 | 1701 | the template map: `getNotePageTemplate`, `getPluginDirPath`, `generateNoteTemplatePng`; the log does not split these 1050 ms | the walls | no, but the page is not usable before it | no |
| 1231 | 1712 | the "Update this page" read of Draw as Template: `getElements` of an empty page took 481 ms, against 21 to 76 ms alone | only Draw as Template with "Update this page" | no | `getElements` (3 of 3) |
| 1701 | 2631 | the Kotlin decode of the template, 930 ms (601 ms in Kotlin, of which 371 ms finding walls) | the walls | no | the PNG is decoded twice |
| 2631 | 3838 | the template's pixels, 1207 ms (236 ms in Kotlin; the rest is the 820 KB answer crossing to JavaScript and its base64 decode) | where a merge line lies on a template border (`trueBorder`) | no | the PNG is decoded twice |
| 3874 | 3923 | the walls and "new page: yes, 30 ms" | the first press | | |
| 3976 | | "usable after 3976 ms" | | | |

### Second opening (15:00:41, the plugin still loaded; template page with 52 of this plugin's lines; Draw as Template chosen)
| From | To | Step | Needed by | Before the page shows | Twice |
| --- | --- | --- | --- | --- | --- |
| 0 | 730 | no device call of this opening: `openMain` sets 23 states, and React renders the whole page after each one that changed | | | |
| 84 | 778 | an "Update this page" read starts in one of those renders, for the page of the opening before (see "A defect found") | nothing of this opening | no | `getElements` |
| 730 | 834 | `readCurrentPage`, 104 ms | everything | yes | no |
| 914 | 949 | `readLayers`, 35 ms (with a save) | as above | yes | the save |
| 949 | 1071 | `readOwnElements`, 122 ms (with a save; 52 lines written to the log) | as above | yes | the save; `getElements` |
| 1183 | 1293 | `readPageElements`, 110 ms | the walls | yes | `getElements` |
| 1186 | 1342 | the template map, 156 ms: a save (86 ms), then the map kept in memory since the first opening (69 ms) | the walls | no | the save |
| 1342 | 2585 | JavaScript works out the walls of the page and its plan ("new page: no, 89 ms" at 1485) | the first press | | |
| 1339 | 2585 | `makePagePicture`'s save "took" 1247 ms: the save is quick (26 to 106 ms elsewhere), but its answer could be taken only when JavaScript was free | | | the save |
| 2585 | 3364 | `generateNotePng`, 777 ms | the picture | yes | no |
| 3367 | | the picture is set and shows | | | |
| 3599 | | "usable after 3599 ms" | | | |

### What the log says about calls side by side
The common notes do not say whether the Supernote answers two calls at the same time. This log points to one at a time for the calls that make pictures. In the first opening, `getElements` of an empty page took 481 ms while the template picture was being made, against 21 to 76 ms alone. It ended 11 ms after the template picture was done. The page picture (431 ms) and the template picture ran in the same second and the page picture was not slowed, which fits a device that takes the page picture first and the template picture after it. This is likely, not measured. The measurement that would settle it is in "What is left".

## The savings, what each is worth and what it risks
Tablet figures come from the log above; "about 15 times" is the factor between `node --jitless` on the Mac and the tablet (TASK-0085).

1. **One render per step of the opening.** Built. `openMain` and each step after a read set their states inside `unstable_batchedUpdates`, so React renders once per step, not once per state. The page already does this for a working-out (`workThen`), for the same reason: outside a press React renders after every `setState`. Worth: the 730 ms before the first device call of the second opening, and 70 to 90 ms at each of three later steps. Risk: none to the answers. The same states are set to the same values in the same order.
2. **Draw as Template's "Update this page" read waits until the page is usable.** Built. It was started when the picture was set, beside the template read. It needs one device call per pen stroke, so on a page with ink it competes for the device with the template read. Worth: up to its own length on a first opening (509 ms in the log, more on a page with many strokes); nothing when the template map is kept in memory. Risk: none to the answers; "Update this page" waits for the read as before (`checkingUpdate`).
3. **One save per opening, before every read.** Built. `readCurrentPage` is followed by one `saveNote`, and `readLayers`, the list of the page's elements, the template map and the picture are told the note was saved and do not save again. Worth: three saves of 20 to 106 ms each. Why it is safe: while the plugin's screen is open the user cannot write on the note ([[REF-0019-How-To-Build-A-Supernote-Plugin]], section 13, measured), and a new press of the plugin's button is a new opening with its own save. A template read that starts later in the same opening, after a Draw, saves first as before. When the save fails, each read saves for itself, as before.
4. **The page's elements are listed once.** Built. The list read for this plugin's own lines (`readOwnElements`) and the list read for the walls (`readPageElements`) were two `getElements` calls on the same saved page. Now one list serves both. Worth: 21 to 105 ms on the tablet. Risk: none; nothing can change the note between the two.
5. **The picture starts as soon as the note is saved and the layers allow drawing.** Built. It needs only the page. Since the review (finding 4) it starts after `readLayers` (35 to 40 ms on the tablet), so a page the opening refuses gets no picture. Its device calls now run beside the layer and element reads and, in the second opening, while JavaScript works out the walls, instead of after all of them. The screen waits for it at the same point as before, so the order of what the page shows is the same. Worth: if the Supernote answers one call at a time, about the three saves and the render gaps before it (200 to 400 ms on a first opening); in the second opening most of the 1247 ms the save "took", because the picture is made while JavaScript is busy instead of after. If the Supernote answers calls side by side, more. Risk: the picture is made beside other device calls. That already happened before (the template picture beside the page picture); [[RISK-0012-Opening-Reads-Run-Beside-The-Page-Picture]] names what to watch.
6. **The template's pixels are decoded from base64 only where they are read.** Built. The Kotlin module answers the pixels as 820 KB of base64. Decoding all of it took 52 ms on the Mac without the JIT, about 0.78 s on the tablet. A press reads at most a few thousand pixels, so the decode now runs per block of 3072 bytes, on the first read of a pixel in that block. The bits are the same. Worth: about 0.7 s on the first opening of each template. Risk: none to the answers; a test compares every pixel with the full decode.
7. **"Accept presses as soon as the panels are found."** Not built: nothing else holds the page. The page becomes usable when the picture is set and the walls are ready, and the Clear counts and the template facts already arrive after. A tap before then is kept and answered once the walls are ready (`queued`), as before.
8. **The template read itself.** Report only:
   - Of its 3334 ms, about 1050 ms is the Supernote making the template picture (with `getNotePageTemplate` and `getPluginDirPath`), 601 + 236 ms is Kotlin decoding the same PNG twice (once in 4 px cells, once per pixel), and about 1300 ms is the two answers crossing to JavaScript and being unpacked, of which saving 6 takes about 0.7 s. This task adds a log line for the template picture alone ("panel: generateNoteTemplatePng N ms").
   - A second opening of the same template already reuses the first result: the map is kept in memory under the template's md5, which `getNotePageTemplate` answers each time (69 ms in the second opening). The md5 is what proves the template has not changed. Keeping it across a restart of the plugin needs a file written on the Supernote through `src/supernote.ts`; not built.
   - A lower resolution: `generateNoteTemplatePng` has no size, and the module decodes what it is given. Finding walls already works in 4 px cells; the cost is in making and decoding the full picture. Not built: it needs a change to the Kotlin module.
   - The two Kotlin calls could run side by side, since the module starts a thread per call. Not built: two decodes of a 1920 x 2560 picture at once in the shared plugin host were never measured ([[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]).
9. **Starting the template read before the ticks are known.** Not built. It would gain the 160 to 270 ms of the layer and element reads, but on a page whose template is not ticked it spends about 3 s of device and JavaScript time for nothing, while the user is pressing.

## A defect found
In the second opening a read for "Update this page" started 84 ms after the press, for the page that was open the time before, and its answer was taken as this opening's. This happened because `openMain` set its states one by one: after `setFacts(NO_FACTS)` the page rendered while `loaded` and `page` still held the last opening's values, and the effect that reads the facts started. Had the owner turned to another page, "Update this page" would have been offered or refused from the wrong page's items. Saving 1 fixes it: all states change in one render. A test holds it.

## Definition of Done
- [x] This note, with the timeline, and the snapshot synced.
- [x] Savings 1 to 6 built in `App.tsx`, `src/supernote.ts` (opening reads only) and `src/inkPixels.ts`, each with a test with the pretended device: the order of calls, that no read starts before the save it depends on, and that a press made early gets the same answer as a press made late.
- [x] The device log has "CPTIME open: started" and "CPTIME open: page shown after N ms, usable after M ms", and the template picture's own time.
- [x] A step in [[TST-0012-Panel-Outlines-On-Device]] tells the owner how to read the opening times.
- [x] A change note and [[RISK-0012-Opening-Reads-Run-Beside-The-Page-Picture]].
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, both `cmp` sets and `bash tools/scripts/validate-docs.sh` pass.

## Steps
- [x] Read the log and the code, and write this note.
- [x] Build savings 1 to 6, smallest risk first, each with its tests.
- [x] The log lines, the step in TST-0012, the change note, the risk note.
- [x] The checks.
- [~] The owner installs the new version and walks step 12 of TST-0012; the times go in its table "Opening times". Moved to TST-0012 step 12: the tests on the computer pass (`__tests__/openingReads.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
Savings 1 to 6 are built; 7 and 9 are not, and 8 is reported above with one new log line. Nothing is measured on the tablet yet: the owner installs, and step 12 of [[TST-0012-Panel-Outlines-On-Device]] says how to read the times.

Predicted on the tablet, from the log of 0.0.20:
- A second opening of the same page: 0.7 s from one render per step, and up to about 1 s more because the picture is made while JavaScript works out the walls, not after. "Usable" should drop from 3599 ms to between 2 and 3 s.
- The first opening of a template page: about 0.7 s from the block decode, up to 0.5 s from the "Update this page" read no longer competing with the template read, and 0.2 to 0.4 s from the saves, the one list and the picture starting early. "Usable" should drop from 3976 ms to between 2.5 and 3 s.
- How much the early picture gains depends on whether the Supernote answers two calls at the same time ([[RISK-0012-Opening-Reads-Run-Beside-The-Page-Picture]]).

What changed in the code:
- `App.tsx`: `openMain` sets its states in batches, saves once after `readCurrentPage`, starts the picture once `readLayers` says the page can be drawn on, and passes the one list of elements on. A failed list is tried once more after the picture, then the page says the strokes could not be read. The template effect reads without a save while `openSaved` holds this opening; `draw` and `drawTemplate` clear it before they change the note. The facts effect waits for `usable`. The "usable" layout effect writes the new log line.
- `src/supernote.ts`, only functions the opening calls: `readLayers`, `readTemplateMap` and `makePagePicture` take `saved`; `readOwnList` is new and `readOwnElements` uses it; `readPageElements` takes the list; `readTemplateInkMap` times `generateNoteTemplatePng`. Draw's functions, `saveNote` and `listElements` are unchanged.
- `src/inkPixels.ts`: `lazyBase64Bytes` and `LAZY_BLOCK_BYTES`; `inkPixelsFromBits` takes a `note` for the device log. `src/plan.ts`: `OPEN_STARTED_LINE` and the new `usableLine`.

Tests:
- `__tests__/screen.test.tsx`, with the pretended device now recording its calls: the one save comes before every read and the picture starts after the layers are read and before the list; a failed save makes each read save for itself; a tap made before the picture arrives gets the same selection and shading as a tap made after; the "Update this page" read waits for "usable" and reads only the page now open. All four fail on the code before this task.
- The one render (saving 1) is held by `__tests__/openingRender.test.tsx` (see "Review findings", 2).
- `__tests__/openingReads.test.ts` (new): told the note is saved, no read saves, and the elements are listed once; the shared list gives the walls the same elements; without the flag each read saves first.
- `__tests__/inkPixels.test.ts`: the block decode equals the full decode at every length tried, padding and block edges included; base64 with line breaks is decoded at once; too few bits are refused both ways.
- Checks: `npm test`: 1488 passed in 57 suites, none skipped (1466 before the task; 11 added for the review). `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean, both `cmp` sets are unchanged, and `bash tools/scripts/validate-docs.sh` passes. `npm run both-ways` was not run: no planning file changed.

## Review findings
An independent review on 2026-12-24 found no way the change can lose ink, and five faults. Each is fixed, with a test that failed on the code before the fix.

1. **Two quick openings could delete the picture the page shows.** The first opening's picture was not stopped when a second opening began. If the Supernote answered the second picture first, the first one's `makePagePicture` deleted the second one's file, and the page fell back to outlines. Fixed in `makePagePicture` (`src/supernote.ts`): each call takes a number, and a picture that answers after a later call was made deletes only its own file and answers null. The file name also carries that number, since two calls in the same millisecond got the same name. Tests: `__tests__/openingReads.test.ts`, "the pictures of two quick openings", answered in both orders.
2. **Two rules were held only by tests that read the source.** "A template read after a Draw saves first" is now held by a test in `__tests__/screen.test.tsx` that opens the page with the template unticked, draws (a Draw that keeps the page open), ticks the template, and sees `readTemplateMap` called without `saved`, so it saves first (`__tests__/openingReads.test.ts` holds that it does). The one render is held by `__tests__/openingRender.test.tsx`. It watches every change of a state while the button press runs, and counts the draws the Supernote's renderer would make: one per change outside a batch, and one per batch. It finds 1 draw before the first read; the code before the task gives 23. What it does not prove: that React Native's renderer on the tablet draws once per batch. That is React's documented behaviour, and the log line "page shown after" is where it shows. The source-reading test is gone. Removing the three lines that clear `openSaved` makes the Draw test fail; it draws with `draw`, and the same line in `drawTemplate` is not exercised by a test, because a template Draw ends the opening.
3. **The pretended device could not fail the way the tablet can.** On the device the list of the page is made by `readOwnList`; its failure landed in the outer catch and showed the bare error instead of the sentence that the strokes could not be read. Now `openMain` catches it, tries once more after the picture has answered, and then shows `STROKES_UNREADABLE_MESSAGE` with no walls. The stand-in lists the page in `readOwnList` too, and fails there. It can also answer one call at a time, or refuse a call while another runs, as the real call fails. Tests in `__tests__/screen.test.tsx`: a failed list ends in the sentence; one call at a time gives the same page; a list refused while the picture is made succeeds on its second try and the page is right; a picture that never answers leaves the page reading, and the next opening is not held by it.
4. **The picture was made on pages the opening refuses.** It started before the layer check, so a note with real-time recognition got a `generateNotePng` it never got before. Now the picture starts after `readLayers` and only when Draw can work on the page. This costs the length of `readLayers`, 35 to 40 ms in the log of 0.0.20; the predicted opening times do not move beyond that. Test in `__tests__/screen.test.tsx`: a note with no layers makes no picture.
5. **The block decode checked the whole text with a regular expression.** That was never tried on the tablet's engine, and a failure there was kept until a restart. Now `lazyBase64Bytes` reads only the length and the last two letters. A letter that is not base64 is found when its block is filled, because that block gives fewer bytes; the text is then decoded at once and the device log gets a line ("panel: native pixels: ..."). Any failure of the block decode falls back to the full decode with a line. A template whose pixels could not be read is no longer kept, so the next opening reads it again; the log says so ("...; the template is read again at the next opening"). Tests: `__tests__/inkPixels.test.ts` (no regular expression runs over a 600 KB text; a wrong letter gives a line and the full decode's pixels) and `__tests__/nativeTemplate.test.ts` (wrong pixels are logged and asked for again at the next read).

## What is left
- **One call at a time or side by side.** On the Supernote, start `generateNotePng` and, 50 ms later, `getElements` of a page with a few elements, and log both start and end times. If `getElements` ends only after the picture, the Supernote answers one call at a time.
- **The 1164 ms before the first opening's first step.** The new "CPTIME open: started" line, read beside "Running ComicPanels", says how long the screen takes from mounting to the press arriving.
- **The JavaScript work after the reads** (about 1.2 s in the second opening) is the planning rules', which this task does not change.

## Handoff (2026-12-24, stopped for the owner)
- **Done:** savings 1 to 6 and the five review findings are built and tested (1488 tests pass); version 0.0.30 was the first with them. Version 0.0.32 is in `MyStyle` on the Supernote now (04:58 on 2026-12-24); it also holds the two rows under the picture (TASK-0094), Draw as "Template" starting on "Update this page" (TASK-0095) and the proof before any page is removed (TASK-0096), and it passes 1527 tests. The owner should make the first "Update this page" Draw on a copy of a note (step 11 of TST-0008). Nothing is committed.
- **The owner's run of 0.0.32 (2026-12-24, about 10:00):** the device log began at 10:11:12, so the opening lines `CPTIME open` of his run were lost and the box below stays open. What was left: reading the 598 items of his page took 1443 ms, and measuring 8 panels while the page waited took 1227 ms, the longest 721 ms. His notes on the page (toolbar with icons, the shared layout rules and widgets, round dots at the corners, "Template could not be made") wait on card 0c3222b9656d and on two diagnoses (corners; the step that stopped the template, TASK-0096).
- **Waiting for:** The owner's two openings on the tablet (the one unticked box). The task stays `doing` until those times are in.
- **Set aside:** accepting presses earlier (nothing else holds the page), a smaller template picture and two decodes at once (both need the Kotlin module), starting the template read before the ticks are known (wastes about 3 s when the template is not ticked), keeping the template result across restarts (needs a file on the Supernote).
- **Decisions:** none was needed for this task. The speed work started from two reports: 0.0.17 was still slow, and 0.0.20 was much quicker.

## Next Actions
- The owner installs version 0.0.35 from `MyStyle` (installed there on 2026-12-24; 0.0.30 was the first with the quicker opening) and opens the plugin on a template page twice, with the Supernote on USB. Then read `adb logcat -d -s ReactNativeJS | grep "CPTIME open"` and put the two "page shown after N ms, usable after M ms" lines into the table "Opening times" of [[TST-0012-Panel-Outlines-On-Device]], step 12.
- If the page does not open, or shows only outlines without the picture: the package of 0.0.29, which opens the old way, is kept at `build/outputs/ComicPanels-0.0.29.snplg`; copy it to `MyStyle` with `adb push` and install it, then read the log for the failing step.
- When the opening times are in, decide from them whether the template read (about 3.3 s on a first opening) is worth a change in the Kotlin module; that is outside this task.

## Notes
- **Files owned by others.** This task does not touch the planning rules (`src/requests.ts`, `src/edits.ts`, `src/cutOutlines.ts`, `src/shapes.ts`), the Kotlin module or the build. In `src/supernote.ts` it changes only the functions the opening calls; `saveNote` and `listElements`, which Draw and Clear share, are called, not changed.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-24 (user:owner)
> 3 questions
> 1. Where does the toolbar with icons go (all ten tools, in groups)? Decided: at the top of the right column, in three short rows. The first is for adding: Horizontal, Vertical, Grid and Layout. The second is for the selection: Select all, Merge and Remove. The third is for the page: Snap, Undo, Clear and Start again. The settings of the selection come below them. The picture stays as wide as it is and gains the height of the two rows that stood under it.
> 2. What does a toolbar button show? Decided: only an icon. The buttons are squares of 57 units, so two rows hold them all. The help page behind the round "?" gives the name of each icon.
> 3. How is the layer to draw on chosen, in the full-width rows "Draw layer" and "Page set-up" under the picture? Decided: two rows. "Draw on layer" has a drop-down at its right, and "Page set-up" opens its page. Condition: choosing a layer works the same way in every plugin, so what the other plugins do goes first.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-24 (user:owner)
> A dot shows at each corner: a straight line on the Supernote has round ends, and each border runs to the outer edge of the one it meets. Which corners are wanted?
> Decided: option 1, slightly rounded corners. Each border stops at the middle of the border it meets, so nothing sticks out. The outer corner of a panel is then rounded by half the border width (5 px for a border of 10 px). It needs no extra lines and no new trial on the tablet.

## Measured on the Supernote, 2026-12-30

The working page was usable 1.3 to 3.8 s after the plugin opened, in ten openings with 1.0.0 (versionCode 58). The 3.8 s was the first opening after a restart. The steps of TST-0012 step 12 were not walked as written.
