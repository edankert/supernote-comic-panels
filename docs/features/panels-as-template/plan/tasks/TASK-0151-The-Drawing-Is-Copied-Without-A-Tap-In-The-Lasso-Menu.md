---
type: "[[task]]"
id: TASK-0151
title: "The drawing is copied without a tap in the lasso menu"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2026-12-29"
source: ["Chat, 2026-12-29, on version 0.0.47, see REF-0008"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[RISK-0016-The-Sticker-File-Format-Can-Change]]", "[[REF-0008-Owners-Remarks-On-0.0.47]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The drawing is copied without a tap in the lasso menu

"Template" must copy the drawing also when nobody tapped a plugin's button in the lasso menu since the last restart. Today the Supernote then refuses the sticker (error 904).

> [!note] Required — 2026-12-29
> The solutions proposed before are refused. To be researched: whether the plugin itself can do the lasso and the tap on "Panel".

## What is known
- The note app fills its memory in one place: the click on a plugin's button in the lasso menu (`AreaSelectionView$4.onButtonClick`). `saveStickerByLasso` is the only reader. No call of sn-plugin-lib reaches it.
- The plugin host and the note app both run as Android's system user.

## The ways, researched 2026-12-29
Read in the programs of the note app and the plugin host, and in 145 sticker files that come with them. Nothing was tried on the tablet.

| Way | Works? | What the user sees | Risk for the ink | Offered by Supernote? |
|---|---|---|---|---|
| **A. The plugin writes the sticker file itself**, from the strokes and the layer picture in the saved note, and places it with `insertSticker` | Very likely. A sticker holds the same stroke records and the same layer picture as the note. 625 partly erased strokes in the samples have their outline, hierarchy and number in the file. Placing such a file is not tried. | Nothing new | Low: the note is only read, and the sticker goes on the new page | The calls are; the file format is not described, so an update can change it |
| **B. The note app's own library inside the plugin** makes the file (`SuperNoteNote.generateStickerByTrails`) | Guess | Nothing new | Low; a crash would close every plugin | No |
| **C. The plugin sends the tap** (`InputManager.injectInputEvent`; the host runs as user 1000) | Probably | The screen closes, a selection and one or two menus flash, and the pen must stay away | High: the whole layer is selected at that moment, and a wrong hit can delete, cut or move it | No |
| **D. Another request to the note app** | No. `saveSticker` runs into the same check; copying a page is only for its own screens | | | |
| **E. Other calls of sn-plugin-lib** | No. They make each stroke new and lose what was erased | | | |

**The tap itself is hard to send.** The menu shows only the plugin button used last; the others are behind a second menu. No call gives the place of the button.

**Not known about A:** whether a sticker as large as the page is accepted, which version of the file the note app expects (the samples say 20230015, the note 20260016), and how pictures, text boxes, headings and links are stored. Before use, `getStickerSize` and `generateStickerThumbnail` can test a file without touching the note.

## Checked on the Mac, 2026-12-29
A program on the Mac made 34 sticker files from the 13 pages of the copied note, one for each layer with ink. The Supernote has not read any of them yet.

- **The content is right.** Read back with a second program, every stroke record equals the one in the note except the layer number, and every layer picture is the same byte for byte. Partly erased strokes keep their outlines, and the erased originals are left out.
- **It equals what the Supernote itself makes.** Page 9 was made by the Supernote with real stickers from page 8. Our stickers of page 8 give the same 165 records, once the three numbers the Supernote sets on inserting are filled in: the page, the number in the page and a code for where the stroke came from.
- **Nothing found that refuses such a file.** The note app's code checks a known version and positions inside the file; no largest size was found. This was read in the code, not tried.
- **The place still needs a move.** The Supernote centres the strokes on the page. `getLassoRect` right after the insert should give the box, and `resizeLassoRect` moves it back.
- **Item types.** Straight lines are proven on the Mac. Stars, pictures and text boxes seem to hold everything in their own record. Headings and links name their strokes by number, and the insert changes those numbers. The program refuses headings, links, pictures and text boxes until each is tested.
- **Time.** Only the blocks of one page are read, 0.4 to 8.3 MB. In Kotlin that should be well under a second (estimate); through JavaScript up to 11 s.
- **Not known.** Pieces of partly erased strokes keep the numbers of their original and eraser strokes. Those numbers may belong to other strokes on the new page. What erasing or undo then does must be tried.

The program is `sticker-file.ts`, in `inbox/` (git leaves that folder out) until the test on the Supernote has passed.

### The test on the Supernote
On a copy of a note, after a restart and without the tap. No page is ever removed. It stops at the first step that is not as expected.

1. Save the copy and make the sticker of one layer. `getStickerSize` must give 1920 x 2560.
2. Add an empty page, open the same layer and call `insertSticker`. A selection must show.
3. `getLassoRect` at once must give the box of the original strokes, within 1 px.
4. `resizeLassoRect` to that box, close the lasso, save.
5. Read the note file: the same number of strokes plus one control record, and only the three numbers differ.
6. The pictures of that layer on both pages must be equal.
7. One undo takes all strokes away. Redo, close and open the note, and check again.
8. The same for other layers, then for partly erased strokes. Erase near a piece and undo: no other stroke may change.
9. Then star, picture, text box, heading and link, one kind per run. A kind that fails stays refused.

## Seen on the Supernote, 2026-12-29, 10:26 to 10:31
Event Probe 0.0.44, after a restart, in a copy of a note of 61 MB, on a page with 5 strokes in sight, 2 of them pieces of a partly erased stroke. All times are from the log of the probe, `logs/20261229-102413.log`.

**The Supernote took our own sticker file without the tap.** `insertSticker` accepted it and all 5 strokes came on the new page. In the same session `saveStickerByLasso` was still refused with 904 at 10:30:20, and accepted at 10:31:13, after the owner's tap on a plugin's button in the lasso menu.

| Check | Result |
|---|---|
| `getStickerSize`, thumbnail, empty page, selection | As expected; the selection came 0.5 s after the insert |
| The strokes on the new page | **Exactly 2 px too far to the right**, up and down exact. That is our own move: the Supernote had already put the strokes at their place (box at 216), and the probe moved the box to 218, worked out from the strokes. Apart from the place, only the page number, the number in the page and the origin code differ (compared on the Mac in the copied note). The run stopped at this check, so the pictures were not compared. |
| Undo and redo | One undo took all strokes away, one redo brought them back; no stroke changed |
| Closed and opened again | No stroke changed |
| Erased next to a piece, then undo | No stroke changed. One extra record was there right after the undo and gone from the note file read at 10:32; most likely the trace of the undone eraser |
| Time | Reading the page 0.19 s, making and writing the file 0.4 s |

**Wrong, corrected 2026-12-29 12:20: a move is needed.** This note first said that the Supernote puts a sticker as large as the page in place. It does not: it puts the ink in the middle of the page, also when STICKERRECT is the whole page. Note app log: 10:27:39.041 `setAreaSelection Rect(171, 430 - 1749, 2129)`, and 12:18:31.914 `Rect(168, 564 - 1752, 1996)`, both with the centre (960, 1280). Right after the insert `getLassoRect` still answers with the place the ink had on the old page (216, 618 and 262, 382), which made it look as if the ink lay there. In the first run the probe moved the selection to x 218 instead of 216, which is the whole 2 px. So the right move is `resizeLassoRect` to exactly the box that `getLassoRect` gives right after the insert.

**Not tried yet:** a page with several layers, stars, pictures, text boxes, headings and links.

## How it goes into "Template"
- For each layer with ink, "Template" makes the sticker file from the saved note and places it with `insertSticker`, without a lasso, without `saveStickerByLasso` and then moves it with `resizeLassoRect` to the box `getLassoRect` gave (0.0.48 lacks this move; see "Wrong, corrected" above).
- After the save it reads the new page from the note file. Every stroke must equal its original in every byte, except the page number, the number in the page and the origin code. Any other difference keeps the old page. All checks of today stay, and run after this one.
- A layer with a picture, text box, heading or link, or a note file of a version the plugin does not know, goes the way of today. When the Supernote refuses that with 904, the dialog after Draw says what to do: lasso something, tap a plugin's button in the lasso menu once, and draw again.
- Reading and writing the bytes is done in the Kotlin module.

## Definition of Done
- [x] Each way to fill that memory, or to make the same sticker without it, is written here with what it needs, its risk and how sure that is. (2026-12-29, the table above)
- [x] A way is chosen. (2026-12-29, card 111fd4fc62a9: the plugin writes the sticker file itself)
- [x] The sticker the plugin wrote is moved to its place, and the comparison with the saved note still decides. (2026-12-29, in the tests; not yet on a Supernote)
- [x] The chosen way works on the Supernote after a restart, without a tap by the user. (0.0.49, 2026-12-29: the Supernote started at 12:13, the version was installed at 12:42. Two runs replaced the page: 12:50 with 86 strokes on one layer in 68.5 s, 12:56 with 29 strokes on two layers in 31.5 s. Both used the plugin's own sticker file and the move; no pixel was missing or new; `saveStickerByLasso` was not called.)

## Steps
- [x] Research, in the programs read from the owner's tablet. Nothing on the tablet is changed.
- [x] On the Mac: make sticker files from the copy of the note, read them back and compare every record and picture with the note. (2026-12-29, 34 files, "Checked on the Mac")
- [x] On a test note on the Supernote, after a restart and without the tap: place such a sticker on a new page and compare. Removes no page. Then once with the tap, to compare the two files byte for byte. (2026-12-29, "Seen on the Supernote")
- [x] Build it into "Template" ("How it goes into Template"), failing tests first, and have it reviewed. (2026-12-29: 3449 tests pass; the review found no way to lose the old page, and its points are fixed)
- [x] The same with a picture, a text box, a heading and a link. (2026-12-29, 17:41, version 0.0.52 on the Supernote, page 13 of `EventProbe-20261229-130447-sticker`: it worked; the log shows no lasso save, the page replaced in 36.5 s, and 0 differing pixels between the old and the new page)

## Outcome, 2026-12-29: built, not yet run on a Supernote
"Template" now copies a layer of pen strokes, straight lines and stars with a sticker file the plugin writes itself from the saved note. It does not lasso that layer, so it needs no tap in the lasso menu.

- **The move.** The Supernote puts the pasted ink in the middle of the page and answers `getLassoRect` with the place it had on the old page. Draw moves the selection to exactly that box, and asks nothing about the selection's place afterwards. It first checks the box against the ink in the saved note: on each side at most 3 px inside the points and at most half the widest line plus 12 px outside them. A piece of a partly erased stroke has no points, so its outline counts. When the box does not fit, nothing is moved, the old page stays and the device log gives both boxes. On the Mac, the box seen at 10:27 fits the 5 strokes of the copied note. The tests' stand-in Supernote now centres the ink and answers with the old place, and the tests fail without the move.
- **Small ink.** The note app has a smallest selection of 40 px (`MIN_TRAIL_SIZE`), so for ink smaller than that the check lets the box be that large. What `getLassoRect` answers for one tiny stroke has not been seen. Ink near the page edge needs nothing extra, since it goes back to where it was.

- **Which layers go the old way.** (In 0.0.49. What goes the old way now is under "Pictures and text boxes".) A layer with a picture, text box, heading or link, a stroke the plugin does not know, a note file of another version, or a number of strokes that does not match what the page reads. The device log has one line per layer that says which way it went and why.
- **Strokes that went into the template** (your panel borders and the plugin's lines) are left out of the file. The file then holds a blank layer picture. The note app's code was read: it draws the page from the stroke records, and uses the picture only to make a thumbnail of the sticker. A blank picture cannot show ink that is no stroke, and if the Supernote did use it, the comparison of the two pages would find ink missing and keep the old page. With nothing left out, the file holds the layer's own picture, as in the test above. **A blank picture works on the Supernote** (Event Probe TASK-0033, 2026-12-29): the copied page showed every stroke but the one left out on purpose.
- **The new proof.** After the save, every stroke of a copied layer is read from the note file and must equal its original in every byte except the page number, the number in the page and the origin code, in the same order and count. Any difference or unreadable file keeps the old page. The checks of before still run.
- **When the Supernote refuses the old way (904),** Draw stops before a page is added, and the dialog says: "Draw did not finish and added no page. Lasso something, tap a plugin's button in the lasso menu once, and draw again." When Draw had drawn the planned lines first, the dialog says: "The lines are drawn, but the page got no template. Lasso something, tap a plugin's button in the lasso menu once, and draw again." The lines are then on the panel layer, so Draw is on with nothing planned and makes the template. The refusal is not looked for before the lines go in: that would take a lasso on the page before Draw writes. The README says the same. The help page is unchanged: its topic about "Template" already has the most steps it may have.
- **On the Mac,** pages 7 and 8 of the copied note went through the new path: every layer with ink was written as a file (page 7: 953, 70, 54 and 16 strokes; page 8: 79, 70, 34 and 16). The strokes, picture and size in these eight files are byte for byte those of the files of "Checked on the Mac". The comparison passes on a simulated insert. Only 2.8 MB (page 7) and 1.2 MB (page 8) of the 61 MB note are read.
- **Only the Supernote can show** that the numbers of the strokes in the note are the numbers the page reads (if not, every layer goes the old way and the log says so), and how long a full page takes.

## Outcome, 2026-12-29: headings and links, built on the Mac, not yet run on a Supernote
A layer with headings or links on strokes now goes into the sticker file the plugin writes itself, so it needs no tap in the lasso menu. A layer with a text box or picture still goes the old way. The box "The same with a picture, a text box, a heading and a link" stays unticked: none of it has run on a Supernote in Comic Panels.

- **What is taken.** A heading or link record goes into the file as it is in the note. Every stroke it names must be on the same layer and come along, and the note file must have a block for it (`TITLE_` for a heading, `LINKO_` for a link). A link that names no stroke goes the old way, since only a link on strokes was measured.
- **What the check allows on a heading or link record.** The page number, the number in the page and the origin code, as for a stroke. The numbers of the strokes it names may differ, and must then be the numbers the copies of those strokes have. Every other byte must be equal, also the two places the record keeps.
- **What the check allows on its block in the note file.** The place of the block's picture in the file (`TITLEBITMAP`, `LINKBITMAP`). On a link, `FONTPATH`, `FULLTEXT` and `SHOWTEXT` may go from "none" to empty; the owner tapped such a copied link and it worked (Event Probe, TASK-0033 and its test 26). Every other tag must be equal, and the new page must have as many heading blocks and link blocks as the old one.
- **Text boxes stay on the old way.** A copy through the plugin's file changed `textBox.fontSize` from 72 to 72.5625. The one measurement of the Supernote's own sticker (Event Probe its test 23, log `20261227-090926.log`, a box with font size 40) kept the size. So it is not shown that the Supernote's own sticker changes a size too. Missing: copy the same text box, the one with size 72, once with the Supernote's own sticker (Event Probe button 36) and once with our file and the move, and compare `textBox.fontSize`.
- **Not proven.** That `resizeLassoRect` brings the places in a heading or link record and its block back to exactly the old ones, also `TITLERECTORI` and `LINKRECTORI`. The copied page that was read had not been moved. If one of them stays different, the check refuses the copy and the old page stays; the device log names the block and the tag.

## Outcome, 2026-12-29: pictures and text boxes, built on the Mac, not yet run on a Supernote

A layer with a picture or a text box now goes into the sticker file the plugin writes itself, so it needs no tap in the lasso menu. None of it has run in Comic Panels on a Supernote, so the box "The same with a picture, a text box, a heading and a link" stays unticked. TST-0008 step 22 checks it.

- **A picture's images lie inside its own record.** Its list after the record's type holds two PNG images and no path, so nothing of a picture goes with the old page. A read after the original page was deleted showed the copies' picture records unchanged. A picture goes by the file only when its record holds both images.
- **A picture's copy must be its original in every byte** but the fields set on every insert (page, number, code). One exception: the place and the shown image may grow by 1 px to what the outlines give (next bullet).
- **A text box's copy differs in two numbers of the same list.** One is the font size (72 became 72.5625). The other, 103 to 105, is not named by the library and follows the size. A copy is allowed when the size differs by less than 1 and the other number follows it within 2. The words, font, style, box, place and every other byte must be equal.
- **The size does not add up over copies.** The note app fits the size to the box on an insert: function `adjust_fontsize_to_fit_rect` in `libratta_sn_process.so` searches upwards from the current size, halving the step until it is under 1, for the largest size whose text fits the box height. Every answer fits the same box, so none can pass the largest fitting size. From 72 the steps are 108, 90, 81, 76.5, 74.25, 73.125 and 72.5625, and from 72.5625 every step above is too large again. This is read from the code; no copy of a copy has been measured. A read after the owner selected and moved a copy showed the size still 72.5625 and the box still 230 by 104.
- **Digest text boxes and links on no stroke still go the old way.** No such link exists in the measured notes.
- **The next Draw after a refused copy** takes the lasso for the layers with a picture or text box too.
- **A never-resized picture comes out 1 px larger, once.** A new picture says, for example, 100 wide while its outlines run from 910 to 1010. The insert counts both ends, writes 101 and draws the shown image at 101; the original image, points and outlines stay byte for byte. A resized picture already counts both ends (164 by 101 in the measured note), so it came over exactly. A copy is accepted only when its place equals what the outlines give, so it can grow 1 px once and never again. Where the pixel comes from is read from the records; the function that computes the box is in a library of the note app that was not read. No copy of a copy and no resized copy of this kind has been made on a Supernote.
- **Not proven:** the pixel comparison of the two pages could differ for a long line of text drawn 0.8% larger.

## The order of the copies, 2026-12-29

A page whose numbers in the page ran against the order of its list was refused at every Draw with "lie in another order", also in 0.0.50. The check sorted the original items by `numInPage`, while copies are numbered as they are listed. It now compares each layer in the order of the list read, which is the order the Supernote paints in. Event Probe's reads of pages 11 and 12 of its test note list the items in the order of the records in the note file, also where the numbers run against it (142 items on page 12).

- **Not changed:** the checks of the small note and of the note copy, which make the picture, still sort by number. A wrong answer there only sends the run to the other way of making the picture or stops it before anything is removed; no case of it has been seen.
- **Known limit: a picture on a layer that goes by the lasso.** Nothing compares its image data; the pixel comparison of the two pages is the only check of what it shows.

## Review of the headings and links, 2026-12-29: findings and fixes
The independent review found no case where the old page goes while pen strokes are missing. Built on the Mac, not run on a Supernote.

- **High: a heading or link that never comes over byte for byte would block every Draw.** Now the plugin remembers the note and page while it runs, and the next Draw copies that page's layers with headings or links by the lasso, with the dialog about the one tap when the Supernote answers 904. The dialog after the refusal says to draw again. The byte check is as strict as before, and layers of strokes only keep the plugin's file. The same memory is set when the items read differ first and the file shows a heading or link differs too, and when the selection of such a layer does not lie where its ink lay.
- **Medium: a copy with no block picture passed.** When the original has a `TITLEBITMAP` or `LINKBITMAP` position, the copy must have a position with a readable block there. The bytes are not compared, since the Supernote encodes the picture anew.
- **Low: two copies with one number passed.** A layer with two copies of the same number is now refused.
- **Low: a layer with a star always went by the lasso.** A star record has pen 5, which is now taken for a star only.
- **Low: a heading or link on a line that goes into the picture could pass on the lasso way.** Draw now stops before it adds a page, and the device log says why.
- **Second round: two ways to the lasso were missing.** When only the items read say that a copied heading or link differs, on a layer of its own or on one that also holds this plugin's lines, the next Draw now takes the lasso too. In that case the added page also stays, since the run cannot show it is its own; the dialog says to keep both pages, and the lasso is taken once the user has deleted the added one. `copyFields` is unchanged: the Supernote's item read showed no difference in a copied link's `fullText` or `showText` (Event Probe log, 2026-12-29 12:18), only in its place.
- **The dialog gives the reason** when a heading or link lies on a line that goes into the template. A heading whose strokes all stay is not stopped.
- **For the next log from the owner.** Each heading and link copied by file gets one line that names the differing fields, byte offsets and block tags, never what they hold.

## Handoff, 2026-12-29, 11:00
- **Done:** "Template" copies strokes with its own sticker file. Built, reviewed and tested on the Mac, together with TASK-0152 to TASK-0155. Installed as 0.0.48 on 2026-12-29 at 12:04.
- **Waiting for the owner:** the card about installing 0.0.48.
- **Installed 2026-12-29 12:04, with the owner's yes on both cards:** Comic Panels 0.0.48 (with TASK-0155, no "Panel" in the lasso menu) and the next round of the probe, Event Probe 0.0.45 (its TASK-0033 and its test 26), for pictures, text boxes, headings and links. Neither has run yet; the device log is being recorded. By the note app's code, a sticker of the Supernote has no blocks of its own for headings and links, and the insert gives their strokes new numbers and rewrites them. Asked 2026-12-29: whether links, text boxes, pictures and headings can be copied too.
- **First try of button 35, 2026-12-29 12:14 (reported: step 2 ran and nothing was copied):** the run added the page and then stood still. About a minute after the restart the Supernote started its drawing app Atelier in the background by itself (`com.ratta.paint.AppService.trySilentPrewarm`, 12:14:14.471, "prewarmHeadless"). That put the note app in the background for 2 s, and the Supernote closed the plugin's screen (12:14:14.641). JavaScript timers stand still while the screen is closed, so the wait after `reloadFile` never ended. The two sticker files were written; no sticker was put in, so nothing is known yet about headings, links and text boxes. The same start of Atelier is in the log at 10:26:13, half a minute after its first try at 10:25:43. Opening Event Probe again should let the run go on.
- **To look at for Comic Panels:** a Draw in the first minute or two after a restart can be stopped in the same way. Not checked yet what Draw does then.
- **Comic Panels 0.0.48 is not installed yet:** the file is in `MyStyle`, but the log shows an install of Event Probe only (12:11:34), and the button "Panel" is still registered.
- **Pictures:** The owner does not know how to add one. No menu for it was found in the note app's texts; the plugin library has `insertImage`. So the picture stays out of this run.
- **Second part of that run, 12:18:** the run went on when the owner opened Event Probe again. The Supernote accepted the sticker with 138 strokes, a heading, a link, a star and a text box, and all 142 records are on the new page, but moved by (-94, 182) px because of the missing move. **0.0.48 has the same fault:** its comparison would refuse every such copy and keep the old page. Do not test "Template" on 0.0.48.
- **Reported about the copied page, 2026-12-29:** the headings are there, and the link leads back. So a heading and a link copied by the plugin's own sticker file work, apart from the missing move.
- **Pictures and text boxes come over by the own file (Event Probe its test 26, 2026-12-29 13:34).** Reported: all of them are on the new page. The picture and the text box lie in their places; the text box reads another font size and looks the same. Not built in Comic Panels yet: they come in the version after 0.0.50. To check then: that the font size does not grow with each Draw.
- **Old states in the note file:** a moved picture leaves a record with status -5; pen strokes with status -16 (54 on one page) and -99 (6 on one page) were seen in notes of the owner's. When the library does not list them, `stickerOfLayer` counts them as in sight, the numbers differ and the whole layer goes by the lasso, which may need the tap. Fixed on the Mac for 0.0.50 (next point).
- **Old states are left out of the plugin's own file (2026-12-29):** a record whose status is not 0 and whose number the read does not list is neither sent nor counted, on the open page and on the new page. A record with another status that the read does list still sends the layer by the lasso, and so does a record of status 0 that the read does not list. Looked at on two real pages, read only: in the stored picture of the layer, a record of status -16 or -99 is not drawn where no stroke of status 0 lies over it (status -16: 9 of 1061 points there are inked; status -99: 74 of 672, no more than chance on a page that is a quarter ink, while strokes of status 0 are inked at 99 to 100 % of their points). So the layer's picture is used as it is. Not shown by this: what the library lists for those pages (no read of them exists on the Mac), and whether an old state that lies exactly under a current stroke is drawn, which changes nothing in sight. Checked with `npm test`, 3620 of 3620 (61 s, limit 60 s, load of the Mac 18.6), tsc and eslint clean; not tried on the Supernote.
- **Pictures for panels: advice is no (2026-12-29).** Reported: a tap on a white part selects the picture too, and it is hard to deselect without moving all of it. The results are in Event Probe's TASK-0034.
- **Idea of 2026-12-29:** the panels and guides are kept in pictures, but only if such a picture can be replaced by a new one. The probe measures it (its picture test): place, see-through parts, replacing, undo, own data on the picture, lasso and eraser. Nothing is decided. A known point against: a picture copied with a sticker grew by 1 px (REF-0011).
- **The copied page read from the file, 2026-12-29:** with one shift of (-94, 182) px taken off, all 142 records are there, their points within 0.04 px. The heading and the link name the right new stroke numbers. One real difference: `textBox.fontSize` went from 72 to 72.5625 (0.8 %), in a box of the same size. Not known yet whether the Supernote's own sticker does that too. The page with the blank layer picture shows every stroke but the one left out on purpose. The app also writes one trace record of its own after a paste (pen 4, code 25), so a check that counts records must allow it.
- **Built 2026-12-29 12:35, copied to `MyStyle` at 12:37 with the owner's yes (card 80e5fd75c2cd):** the move of the copy, together with TASK-0155 and TASK-0156, meant as 0.0.49; and Event Probe 0.0.46 with the picture test (its TASK-0034, its test 27). The owner still has to install both on the Supernote and restart it. Checks: `npm test` 3486 of 3486 in 57 s, tsc clean, eslint 0 errors, shared files byte-identical. Read from the two copied notes: the shift is one whole number of pixels for every outline point, and in the direction that was moved back (first run, y) the difference is exactly 0, so the byte-for-byte check can hold after the move.
- **After the owner's test of 0.0.49, 2026-12-29 13:00:** both runs replaced the page with no pixel different. Being built: headings and links with the plugin's own sticker file, text boxes only if the Supernote's own sticker is shown to change the font size too, and TASK-0157 (the 68.5 s run). Pictures stay on the lasso way. Then a card for the next version. The owner still has the picture test of Event Probe 0.0.46 (its its test 27), with undo, lasso, eraser and pen.
- **Known in 0.0.50 (review, 2026-12-29 14:02):** on a page where an item was moved, its number can run against the order in the file. `orderDiffers` then keeps both pages at every Draw ("lie in another order"). Fixed for 0.0.51.
- **Handoff, 2026-12-29 15:12:** the shared notes are updated as required, with the newest findings on copying, pictures and text boxes: REF-0020 in supernote-plugins-common is new, and the four other plugin sessions were told. Not committed. The device log stopped at 14:18, when the USB connection ended, so the Supernote must be connected again before the test. Next is still the owner's test of 0.0.51 below; put its result in REF-0020 too, which says that this version has not run on a Supernote.
- **Handoff, 2026-12-29 14:10:** pictures and text boxes by the own file and the order fix are built and reviewed (3671 tests). 0.0.51 is in `MyStyle` (the owner's yes: card 17f9f6077635); 0.0.50 was not used by 14:08. Next: the owner walks steps 20 to 22 of TST-0008 (also with a photo) and 72 of TST-0010; then read the device log.
- **Handoff, 2026-12-29 13:50:** version 0.0.50 is in `MyStyle` (the owner's yes: card 1367f7754ccf). It has headings and links by the own file, the way through after a refused copy, stars, and old states left out. Waiting for the owner: TST-0008 steps 20 to 22 and TST-0010 step 72, with the device log. Being built meanwhile, for 0.0.51: pictures and text boxes by the own file. Decided: panels stay lines, not a picture. Seen at 13:54 on the copies in Event Probe: the text in the text box does not look bigger, and its font and size read the same when it is selected. The copied page was deleted in that note, and the other pictures are still there. The file confirms it: a picture's data lies in its own record. Open: whether the font size adds up over many copies.
- **Next:** steps 20 to 22 of TST-0008 and 62 to 71 of TST-0010 on the Supernote. After that a run of the probe for pictures, text boxes, headings and links, so that those need no tap either.
- **Known limits:** after a Draw that only takes lines away, the dialog after a refusal still says that the lines are drawn.
- **Set aside:** sending the tap; copying with `insertElements`; moving the sticker after the insert.
- **Decided:** the plugin makes the sticker file by itself (card 111fd4fc62a9); 0.0.48 waits for this (card cbdd99efb90f).

### Handoff, 2026-12-29, 15:20
- **Done:** The owner tried 0.0.51 and wrote three remarks (REF-0009). The empty page 19 was replaced as it should be by one with eight panels. No page with a drawing was replaced by 0.0.51 yet: page 17 has the same page ID as in the copy of the note made before. After the panels were moved, the new page 19 was kept because of two missing soft edge pixels of the old template, not because of a copy.
- **In progress:** TASK-0159 (the picture check), TASK-0160 (white at the old place of a dragged line) and TASK-0161 (a straight line snaps to the end of a slanted gap), each built by an agent of its own. After that: one full test run and `npm run both-ways`, an independent review of TASK-0159, CLAUDE.md, help, the test steps and the change note.
- **Waiting for the owner afterwards:** a yes on a card before 0.0.52 is installed. The yes for 0.0.51 is used up.
- **The open box:** "Template" was not run on page 13, which has the picture, text box, heading and link. It can be ticked only after that run on the Supernote, with USB connected so the log of Draw is kept.
- **State at 16:12:** built: TASK-0159 (reviewed, and tightened after the review) and TASK-0160 to TASK-0163; CLAUDE.md, the change note `CHG-20261229-A-Page-Opens-With-Its-Own-Numbers` and the steps 73 to 78 of TST-0010 and 23 of TST-0008 are written. TASK-0164 is built; the review of TASK-0162 to TASK-0164 found eight faults, listed in its note; they are fixed, and four more from a second look too. At 17:07 all checks passed (3826 tests, `both-ways` 300 of 300); version 0.0.52 is in `MyStyle` since 17:36, after the owner's yes on card 26a5d46ee037 (used up). The owner installs it there and walks the steps 23 and 22 of TST-0008 ("Template" twice on one page; "Template" on page 13 of `EventProbe-20261229-130447-sticker`, the open box here) and 73 to 78 of TST-0010, with USB connected. `npm test` has to be timed once on a quiet Mac. Decided at 15:55: nothing is stored that the panels on the page can show, because stored numbers could become wrong. The border widths are measured too. Added at 15:57: an empty page uses the values last set, so nothing is kept per note either. Before that change `npm test` passed, 3807 of 3807 in 60 s. Left after that: all checks, `npm run both-ways` once, the figures in the change note, and the card for 0.0.52. The shared notes in supernote-plugins-common are done (REF-0011 and REF-0020). Decided: the row "Same as this page" is called "Use for new pages" (card be779fdcdb43), and the saved values are shown beside those of the page. Decided: one table with the columns "This page" and "New pages", both set by hand, and the last set value counts for new pages (card 061a4a634491). That is TASK-0164, built after TASK-0163 because both change the same files, and part of 0.0.52.
- **Reported at 15:28:** the margins could not be set to their real value. Required: margins to the pixel. Suggested: number fields with − and + of 1 px, a button "Same as this page", and the same for the gaps. Decided: all three (card 3e204e219254), with the question whether the gaps can be worked out from the template too. Built now as TASK-0162; "Same as this page" takes the gaps too. Then these settings were requested per note, in the text on the panel layer and in the template picture: found to be possible, TASK-0163, to be built after TASK-0162.
- **Set aside:** allowing a number of differing pixels, because ink of a drawing could then be lost unseen.
- **Main fault reported:** the old page 19 stayed although a template had been made from it, and page 20 shows no difference.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> The plugin can send the lasso tap itself, but a wrong hit while the layer is selected could delete or move drawing. Which way is worked out for "Template"?
> Decided: the plugin makes the sticker file by itself, with no lasso and no tap. The note is not written to for this. If a Supernote update changes the format of the file, the plugin notices it and asks for the tap as before.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is 0.0.48 installed now, while "Template" still needs the tap on "Panel" after a restart?
> Decided: no. Everything comes in one version, once the copy works without the tap. The condition is that the test in Event Probe passes.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is Event Probe 0.0.44 installed, with the test that copies a drawing without the lasso tap? It runs only in a copy of a note and removes no page.
> Decided: install Event Probe 0.0.44. About six short steps follow; undo and an erase are part of them.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is 0.0.48 installed, now that "Template" copies pen strokes without the tap?
> Decided: install 0.0.48. "Template" is tried first on a copy of a note, since this way of copying is new on a Supernote for Comic Panels.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is Event Probe 0.0.45 installed, with the test for pictures, text boxes, headings and links?
> Decided: install Event Probe 0.0.45. One restart serves Comic Panels 0.0.48 too.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> 2 questions
> Decided:
> 1. Comic Panels 0.0.49, in which "Template" moves the copy back to its place: install it in place of 0.0.48. "Template" is tried first on a copy of a note. When the copy is not exact, the old page stays.
> 2. Event Probe 0.0.46, with the test whether a picture can hold the panels: install it as well.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is 0.0.50 installed? It has a faster "Template", and headings and links are copied without the tap. Pictures and text boxes follow in the next version.
> Decided: install 0.0.50.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is 0.0.51 installed in place of 0.0.50? It copies pictures and text boxes without the tap too, and was not run on a Supernote yet.
> Decided: install 0.0.51. Everything is tested once, in this version.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> 3 questions
> Decided:
> 1. Setting a margin on Page set-up: the number is typed as whole px, and − and + change it by 1 px. The drop-down is taken away.
> 2. Taking the margins from the panels on the page: a button "Same as this page" measures the outermost borders and fills in the four margins, exact to the pixel.
> 3. The two gaps work in the same way as the margins. Added question: whether the gaps can be worked out from the template too.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> What happens to the row "Same as this page", now that a page shows its own numbers when it opens?
> Decided: it is called "Use for new pages". A tap stores the numbers of this page as the ones last set, for the next empty page, and leaves this page as it is. Condition: the saved values are shown apart from those of the current page; how is to be reviewed and proposed.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> 2 questions
> Decided:
> 1. Showing the saved values: one table with the columns "This page" and "New pages", for margins, gaps, border width, border colour and Layer or Template. The button "Use for new pages" copies from left to right. Added question: whether the values for new pages can be set by hand.
> 2. A gap, border width or margin changed during work on a page counts for new pages too: the value set last is the one that holds. The column "New pages" shows it.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is 0.0.52 installed? It has the repairs after the three remarks on 0.0.51, margins and gaps to the pixel, and the two columns on Page set-up. It was tested on the Mac only.
> Decided: install 0.0.52.
