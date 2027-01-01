---
type: "[[task]]"
id: TASK-0193
title: "Headings, links, pictures, text boxes and partly erased strokes come along however the tablet is held"
status: superseded
superseded_by: "[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]"
phase:
owner: agent:claude
created: 2026-12-30
updated: 2026-12-31
source: ["The owner, 2026-12-30, answer to card d5fa795be2a8 about installing 1.0.2"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0191-Update-This-Page-Works-However-The-Tablet-Is-Held]]"]
blocks: []
related: ["[[TASK-0151]]", "[[TASK-0192-Update-This-Page-Is-Quicker]]", "[[RISK-0016]]"]
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Headings, links, pictures, text boxes and partly erased strokes come along however the tablet is held

"Update this page" replaces a page that holds headings, links, pictures, text boxes or partly erased strokes also when the tablet is held the other way than the note. The user taps nothing in the lasso menu for it.

> [!note] Decided — 2026-12-30, on the card that asked to install 1.0.2
> 1.0.2 is not installed yet. First these kinds must come along: headings, links, text boxes, pictures, and strokes that were partly erased.

## Why it does not work yet
Held the other way, a sticker comes in at three quarters, so TASK-0191 makes it 4/3 as large beforehand. It does so only for plain strokes, straight lines and stars. A layer with one of the other kinds goes by the Supernote's own lasso, which needs a tap after a restart. That copy is stretched afterwards, so it lies up to 2 px off and the checks keep the old page.

## Definition of Done
- [x] For each of the five kinds it is written down which lengths its record holds, how that is known (bytes of a real note, code of the note app, or measured), and what is not known.
- [ ] The plugin makes a layer with any of the five kinds larger itself, and no layer of these kinds goes by the lasso only because of how the tablet is held.
- [x] The checks chosen in TASK-0192 decide. Any new room a kind needs is named, as small as its rounding, and holds for that kind only.
- [x] When a copy is not right, the old page stays, as before.
- [ ] What only the Manta can tell is tried there before 1.0.2 is offered again, or it has been decided otherwise.

## What the owner's copies by hand show, 2026-12-30
The owner copies each kind with the lasso and pastes it with the tablet turned. The numbers are read from the saved note.

| Kind | Original | Pasted while the page was shown larger | Share |
|---|---|---|---|
| Text box | place 940 × 206, font 72, frame width 99 | place 705 × 154, font 53.83, frame width 75 | 0.75 for all of them |

| Kind | Made and copied while the page was shown larger | Pasted with the tablet turned back | Share |
|---|---|---|---|
| Heading | place 429 × 121 | place 572 × 161 | 4/3 |
| Link | place 581 × 83 | place 775 × 110 | 4/3 |
| Strokes and the pieces of partly erased strokes, 67 of them | pen width 600 | pen width 800, as many points, pieces and outline points | 4/3 exactly, in width and height |
| Picture | not tried by hand | | |

A heading's and a link's own width field did not change (1500 and 200), so it is no length. The erased parts stay erased in the picture of the page.

The original box was also opened while the page was shown larger: its text size then read 96 in place of 72 (reported 2026-12-30). In the note as last saved, a few seconds before, the size is 72. So the Supernote shows the font size in the measure of the larger page, 4/3 of what it stores. This is the same factor as for the ink.

So the Supernote shrinks the font of a text box together with its box. A text box made 4/3 as large beforehand (font 96) should therefore come back as font 72 on the page, up to the rounding of the font. That last step is worked out, not measured. Headings, links and pieces change as a whole too, by the same factor in both directions. Only a picture is still open, since the owner has no way to add one by hand.

**Another turn of a page.** A page made with the tablet held upside down is stored as turned 1180, and one held upside down sideways is probably 1270. `src/sticker-file.ts` knows only 1000 and 1090 and refuses the others, so such a page goes by the lasso. To be taken in with this task.

**Set aside until all kinds are known:** a first version that makes all kinds larger lies uncommitted in the work copy in the scratchpad.

## Decided
- The plugin never writes the note file itself (decided 2026-12-30).
- 1.0.2 is not installed until this is solved.
- All five kinds have to work, or making stickers larger is not the solution. Decided 2026-12-30: when one of them fails, this way is given up. A changed font size seems wrong for a text box, since the text would be large one way and small the other. Nothing is built for these kinds until the owner's tests and the findings are in.

## Handoff, 2026-12-30 17:52
**Done:** strokes, pieces of partly erased strokes, headings and links come over right on the Manta. The rules that compare the fields fit what the Manta gives back (f85bd20).

**Not solved, two things:**
- **A large text box** (940 × 206, font 72) came back 1 px less high. The Supernote then fitted the font again to 71.45, and the words broke into lines differently. That copy is not right, so it was a mistake to say at 17:17 that text boxes come over right.
- **Everything lies 0.75 px to the right,** and a picture also gets 1 px wider. Its right side is then 2 px off, and the comparison of the page pictures, which allows 1 px, refuses the page.

**Found, 18:05:** why everything moves 0.75 px, and most of why the text box comes back too low (see "How the note app rounds"). Why a picture comes back 1 px wider is not explained.

**Reopened, 2026-12-31:** whether "Update this page" should change the background in the note file itself instead of copying the page. The reason: the API does not seem very stable and is much slower. A review with a proposal was asked for. The places test is not installed; its card is taken back.

**Review, 2026-12-31, read in a test note on the Mac:**
- A page's background is three values in the page's text block (`PAGESTYLE`, `PAGESTYLEMD5`, `BGLAYER`), one entry in the list at the end of the file (`STYLE_…`) and the PNG. No stroke, heading, link, picture or text box is touched, so how the tablet is held does not matter.
- The list is found through the last 4 bytes of the file. So new blocks and a new list can be added at the end, and every old byte stays.
- The copy way depends on the same undocumented file format, and on more of it: it writes the records of every kind into a sticker file.
- "Layer" stays as it is. It only puts in the plugin's own lines, so the open trouble with text boxes and pictures is not in it.
- Not known: whether the plugin may write in the folder of the notes, whether the note app takes the change after `reloadFile` and keeps it at its next save, and what the cloud does with it.

**Decided, 2026-12-31:** the note file test is built and installed as part of Event Probe. This allows the test, on a note Event Probe makes itself, and one install, 0.0.50. Comic Panels still writes no note file until the test has passed and the owner has seen the result.

**Found in earlier work, 2026-12-31** (the file format was already worked on in the Supernote sync project): that project wrote whole notes with its own background picture, and the Manta opened them and took writing (January 2026, layout 20230015). It never tried on a tablet to change the background of a note that has handwriting; its "update mode" keeps only a ZIP it finds in the note. Of its own four samples with handwriting, the two with live recognition have a ZIP and the two standard ones have none, so that mode would lose the handwriting of a standard note. Copies of one note from 2026-12-30 show that the note app itself saves by adding to the end and leaves every old byte. So the planned change does what the app does, and cutting the file to its old length takes it back.

**Done, 2026-12-31 08:23:** the test is in Event Probe 0.0.50 (its TASK-0037, TST-0030), in MyStyle on the Manta, same file as built. The yes for that install is used up. Read in the note app's code while building it: its save adds to the end, and `reloadFile` takes over everything from the old end list onwards, so it expects added bytes. The number after `_` in `PAGESTYLEMD5` is the picture file's inode.

**Next:** The owner runs button 43 and later "Check the note". Read the lines that start with `BACKGROUND` in the tablet log, and pull a copy of the test note. When it passes, the owner is asked to let "Update this page" change the file and to drop the copying. When it does not, the places test follows.

**Decided:** the five kinds are solved before 1.0.2 is installed; when one of them does not work, this way is not the solution; the plugin does not write the note file itself.

**The result, 2026-12-31 08:31: changing the background in the note file works on the Manta.** The owner ran the test. Both changes showed at once, all old bytes stayed, the items of all three pages stayed the same, and the background was still there after a save, writing and erasing by hand, turning the tablet, and closing and opening the note. The note app tidied the file when the note was closed (2.6 MB became 0.8 MB) and kept the background and the items. A change took about 4.5 s and the reload 2 s. One line of the test said NO: after the note app had saved an added line, two old records had other bytes, though the Supernote still gave all 12 items; which two is not known. The heading and the link went later, under the eraser of the hand (the log says so). "Check the note" had a fault and checked nothing, so the file was copied over USB and read instead. Not tried: cloud sync, a landscape page, a large note, the other models. The full result is in Event Probe's TASK-0037. **Decided, 2026-12-31:** the plugin changes the note file, and the code that copies a page goes. How the copying works is written down for later use, where that is not done yet. So [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] takes this task's place: a page that stays needs no copies, and the five kinds stay by themselves. The two open boxes above go with the copying.

**Set aside:** `insertElements` for all kinds, because it loses partly erased strokes. Writing the note file, as decided on 2026-12-30. Loosening the comparison of the page pictures.

## Outcome

The plugin now makes all five kinds larger itself, so none of them goes by the lasso only because of how the tablet is held. Nothing of it has been tried on a Supernote.

| Kind | What is made larger | How it is known | Not known |
|---|---|---|---|
| Text box | place, both rectangles, font size, frame width, outlines, size number | Measured on the owner's copy by hand (0.75 on all); which fields the app changes read in its code | What the app does with these when the plugin's sticker goes in |
| Heading | place (two), rectangles, outlines, size number. Its own width field stays | Measured (4/3 between the copies) and read in the code | The same |
| Link | as a heading; one sort of link keeps its second place | Measured and read in the code | The same |
| Pieces of partly erased strokes, and strokes | points, pen width, outlines, rectangles, size number | Measured on 67 of them, exact | The same |
| Picture | place, outlines, size number, and the image as it is shown, remade at the size of the new place. The original image stays | Crash of 17:17, code of the note app, and the owner's copy by hand (below) | Whether the note app takes it; never tried with the repair |

- **The size number.** Every record has a number for how large the item is against what was first drawn: 1, or 0.75 for one drawn while the page was shown larger. It grows with the item, as the Supernote's own paste does. It used to make `inkOf` and `stickerInkStart` fail on a stroke drawn sideways; both are repaired here. `src/note-file.ts`, which is shared with `supernote-plugins-common`, refused such a stroke too until 2026-12-30 (see "The shared stroke reader is repaired").
- **Room added.** A copied heading's or link's place may be 1 px off on each value, only on a layer made larger. A text box keeps its rule of a font size less than 1 apart.
- **A page made upside down** (turned 1180 or 1270) is read like 1000 or 1090 and gets a blank layer picture. Only 1000 and 1180 were seen on a Manta. Whether the Supernote gives such a page's picture turned is not known; if it does, the pictures differ and the old page stays.
- **Still by the lasso:** a line of another kind than plain, straight or five-pointed star, a text box from a digest, a link on no stroke, an item of an unknown kind or version, and any layer whose copy did not come over.
- **To try:** Event Probe has button 42 for this (its TASK-0036 and TST-0029): larger copies of every kind of the open page, and of a picture of its own, on added pages, with right or WRONG for each kind.

**Built and merged, 17:15:** all five kinds are made larger, and pages turned 1180 and 1270 are read. 4838 tests pass. The test for the Manta is ready in Event Probe (its TASK-0036, "Made-larger test"): it adds three pages after the open one, removes nothing and brings its own picture, since the owner has no way to put a picture on a page by hand. I read its code: every write goes to a page it added.

**Decided, 17:16:** the test is installed, and Comic Panels 1.0.2 follows once the test comes out right.

**Next:** Event Probe 0.0.48 is put on the Manta and the owner runs the test. After its run: right for every kind means the card for 1.0.2 again; a wrong kind is repaired first.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> The install of the new test, Event Probe 0.0.48, on the Manta. It copies the items of the open page, enlarged first, and a picture of its own to three added pages. It removes nothing, leaves the open page alone, and says right or WRONG for each kind.
> Decided: the test is installed. Comic Panels 1.0.2 follows once the test comes out right.

## The test on the Manta, 2026-12-30 17:17
The owner ran the "Made-larger test" of Event Probe 0.0.48 on page 7 of a note, held the other way (factor 4/3). **The note app crashed when the larger copy of the picture went in.** The other kinds had been put on their page and saved before that, so their copies could be read from the note file afterwards, with the same rules the test uses.

| Kind | Copies | Worst difference |
|---|---|---|
| Strokes | 54 of 54 | none, pen width and size number the same |
| Pieces of partly erased strokes | 80 of 80 | none |
| Headings | 2 of 2 | 1 px in place |
| Links | 2 of 2 | 1 px in place |
| Text boxes | 2 of 2 | 1 px in height, font 71.45 where it was 72 |
| Picture | none, the note app crashed | |

The whole sticker lay 0.75 px to the right, which is the rounding of its move. The two page pictures were not compared, since the test never came that far. Page 7 itself holds the same records, byte for byte, as at 17:00. Page 10 is empty.

**The crash:** signal 11 in the note app's own code, `copy_mat` called from `draw_line_process`, `redrawTrails` and `loadStickerData`, at 17:17:51, right after `insertSticker` of the picture. **Most likely cause, not proven yet:** a picture's record holds the image as it is shown (value 13 after its type), and `scaleRecord` made its place 533 × 400 but left that image at 400 × 300, so the note app copies more than there is. The sentence in the outcome above, that the note app draws the image anew, was read in its code for a resize and does not hold for a sticker.

**Next:** the plugin makes the shown image as large as the place, and never writes a sticker whose shown image has another size than its place. Then the test is run again for the picture alone. Comic Panels 1.0.2 is not offered before that.

## A picture copied by hand, 2026-12-30 17:23
**The Supernote itself always makes the shown image as large as the frame.** The owner copied the test's picture by hand on page 8, with the tablet held the other way. The copy came in at three quarters, like the other kinds.

The numbers are in the table of the next section.

So the sticker that crashed the note app, with a frame of 533 × 400 and a shown image of 400 × 300, was something the Supernote does not make itself. That fits the likely cause and does not prove it.

## The repair of the picture, 2026-12-30
The plugin now makes a picture's shown image (value 13 after the record's type) exactly as large as its new place, and writes no sticker with a picture where the two sizes differ. Nothing of it has been tried on a tablet.

**Read in the note app's code, matching the crash trace, not reproduced:**

- A sticker that goes in is drawn as its file holds it: `loadStickerData` calls `redrawTrails` and remakes no image.
- For a picture, `draw_line_process` reads the place (value 4) and the shown image (value 13, read as 8 bit greyscale) and calls `copy_mat`.
- `copy_mat` cuts the place off at the edges of the page, never at the edges of the image. A place of 533 × 400 over an image of 400 × 300 therefore reads past the image's end.
- When the app itself resizes a picture (`resize_trails_shadow`), it shrinks or grows the original image (value 12) to the new place, with OpenCV's area method, and writes that as value 13.

**Seen in a note, after the owner copied the test's picture by lasso and paste with the tablet held the other way:**

| | Original | Copy |
|---|---|---|
| Place (value 4) | 300,300,400,300 | 920,679,308,233 |
| Value 5, in the pixels the page is shown at (× 4/3) | 400,400,533,400 | 1227,905,410,311 |
| Original image (value 12) | 400 × 300 | 410 × 311, the same ink not resized, with a white margin of about 5 px |
| Shown image (value 13) | 400 × 300 | 308 × 233, resampled |
| Size number | 0.75 | 0.75 |
| Outlines | 300,300 to 699.75,600 | 920.25,678.75 to 1227.75,912 |

In both, the shown image has exactly the width and height of the place, while the original image may have any size. This makes the cause of the crash more likely; it does not prove it. Only a run on the Manta can.

**What the plugin does now:**

- `src/sticker-file.ts` has the new image made from value 12 at the size of the new place, by `resizeGrayPng` of `FileBytesModule.kt` (the mean of the pixels each new pixel covers, 8 bit greyscale PNG, `GrayPng.kt`). An unscaled picture is left as it is.
- Before any sticker is written, scaled or not, each picture's shown image is compared with its place. When they differ, or the image cannot be made, the layer goes by the lasso and the device log says why.
- A picture that was never resized passes: its place and shown image agree (100 wide), although its outlines give 101 (TASK-0151).
- The checks of a copied picture need no new room. Place and box were already allowed 1 px (TASK-0114), and 3/4 of a side made 4/3 larger rounds back to the same whole number. The log may name the shown image of a right copy as different, since it was resized twice; that line decides nothing.

**Not proven:** that the note app now takes the sticker without a crash; that it brings the picture back to three quarters as it did for the other kinds; where the insert adds the 1 px of a picture that was never resized, and what it then does with a place made larger; and whether the two page pictures still agree within 1 px.

## The shared stroke reader is repaired, 2026-12-30 17:30
`parseStroke` in the shared `src/note-file.ts` now reads a stroke of any size and gives the size number as `scale`. This repair of the shared file was decided on 2026-12-30. It was changed in `supernote-plugins-common` (its TASK-0008) and copied here with its test and `testing/noteBytes.ts`. The way around it in `src/sticker-file.ts`, `strokeOf`, is taken out.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> The install of Event Probe 0.0.49, with a shorter test for the picture alone, since the note app crashed there before. The picture in the sticker now has exactly the size of its place, and the test stops before the insert when the sizes differ. A crash is not expected, but only the tablet can prove it.
> Decided: install the picture test.

## The picture on the Manta, 2026-12-30 17:35
**The picture came over right and nothing crashed.** Event Probe 0.0.49, "Picture only", on an upright page with the tablet held sideways (factor 4/3). The sticker held a place of 533 × 400 with a shown image of 533 × 400.

| | Original | Copy |
|---|---|---|
| Place (value 4) | 300,300,400,300 | 301,299,401,300 |
| Outlines | 300,300 to 699.75,600 | 300.75,299.99 to 700.5,599.26 |
| Shown image (value 13) | 400 × 300 | 401 × 300 |
| Size number | 0.75 | 0.75 |

The test compared 1200 ink pixels and missed none. It lines the two pictures up first, so it does not say how far the ink lies off on the page.

**What this shows about Comic Panels, read in its code and not tried:** with "Update this page" it would refuse this copy and keep the old page.
- `alikeField` in `src/template-run.ts` compares a picture's left, top, right and bottom, each within 1 px. Here the right side goes from 700 to 702: moved by 1 and wider by 1.
- A text box's rectangles must be equal there. The test at 17:17 found them up to 1 px off.
- The comparison of the two page pictures allows ink 1 px off. Whether ink that lies 0.75 px off, plus rounding, always stays within that is not known.

## Comic Panels' own checks against the two test notes, 2026-12-30 18:00

**The comparison of fields now accepts the right copies of headings, links and text boxes. The comparison of the two page pictures would still keep the old page, for one text box and for the picture.** Nothing of this has been tried on a tablet.

**What the Supernote gave for originals and copies.** The tablet's log holds the answers of `getElements` for both runs, so nothing here is worked out from the records. The sides are left, top, right, bottom.

| Kind | Box (`recognizeResult`), original and copy | Its own field, original and copy | Refused before by |
| --- | --- | --- | --- |
| Text box, font 72 | 750,1719,2230,2221 and 751,1719,2231,2220 | rectangle 562,1288,1502,1494 and 563,1289,1503,1494 | the rectangle |
| Text box, font 54 | 756,2049,1923,2482 and 757,2048,1924,2481 | rectangle 567,1536,1271,1690 and 568,1536,1273,1690 | the rectangle |
| Heading | 525,622,1515,1065 and 527,624,1516,1065 | X, Y, width, height 394,467,572,161 and 395,468,572,160 | the box, by 2 |
| Link | 534,901,1794,1275 and 535,901,1795,1274 | 400,675,775,110 and 401,676,775,109 | nothing |
| Picture | 400,400,1161,1028 and 401,399,934,798 | rectangle 300,300,700,600 and 301,299,701,599 | the box, by 227 and 230 |

- **The box is in the measure of the page as it is shown,** 4/3 of the page held the other way. The other fields are in page pixels. So a place that moved by 1 px reads as up to 2 in the box.
- **The picture's rectangle ends at 701, not at 702** as "What this shows about Comic Panels" above worked out from the record. The records alone do not say how `getElements` gets the box or the rectangle.
- **The second heading and link** of page 7 are not in the log, so they were not compared. Strokes and pieces were not compared from the log either, which lacks many of their lines; their records are the same, as the test at 17:17 found.

**The rule now, for a layer made larger only:** each side of the box of a heading, link, picture or text box may be 2 off (`SHOWN_BOX_ROOM`); a picture's and a text box's rectangle may be 1 px off in place and 1 px in width and height; the place of a heading or link stays within 1 px on each value, as before; words, font, style and everything else stay equal, and the font size stays within less than 1. Strokes, lines and layers not made larger keep the rule they had. Tests: `__tests__/largerCopies.test.ts`.

**The picture's box stays refused.** Its original was read right after the test had put it in, and its box was 227 and 230 larger than the copy's. What a picture that the note has held for longer reads as is not known. A note of 2026-12-29 shows both sorts of box. No room was made for this.

**The page pictures.** The layer pictures the note app stored in the two notes were unpacked and compared by the rule of `PageCompare.kt` (ink within 1 px of ink, both ways), without the page template. This is not the same as the pictures of `generateNotePng` on the tablet.

| Pages | Inked pixels, old and new | Missing | New | Where |
| --- | --- | --- | --- | --- |
| 7 and 9 (all kinds but the picture) | 215683 and 215138 | 10317 | 9869 | all in the text box of font 72 |
| 11 and 12 (the picture) | 22344 and 22520 | 282 | 460 | the right side of the frame and two grey edges inside |

- **The text box does not look the same, so keeping both pages is right.** Its copy breaks the words into lines differently. The note app fitted the font again, to 71.445, in a box that came back 1 px less high (205, not 206). That the height is the cause is inferred, not proven. "All kinds came over right" above is wrong for this one text box: the test compared places and sizes, not the pictures. Strokes, pieces, headings, links and the other text box differ in no pixel.
- **The picture's copy is off by the sticker's shift plus its own growth.** It lies 1 px to the right and is 401 px wide, so its right side is 2 px off. Moved back by 1 px it differs in no pixel.
- **No placement that avoids the shift follows from the evidence, so nothing was built for it.** At 17:35 the sticker was not moved at all, at 17:17 it was moved 1 px to the right, and both ended 0.75 px to the right. Comic Panels places it another way than the test did (by the left and top edges of a lasso over the old layer), so whether it shifts there at all is not known.

**Still open for the tablet:** whether `getElements` gives a picture that was on the page before the run the same sort of box as its copy; whether Comic Panels' own placement shifts the sticker; what the pictures of `generateNotePng` differ in; and whether a text box keeps its line breaks in other cases.

## How the note app rounds, read in its code, 2026-12-30

Nothing in the plugin was changed. The model below explains the move of the whole sticker, but not the text box that came back 1 px lower, and not the picture that came back 1 px wider. Event Probe got a test that records both in one run.

**The move of the sticker, read in code and matching both runs.** The note app gives and takes the selection box in page pixels, and moves the selection in whole pixels of the shown page.
- `getLassoRect` answers each edge as the shown pixel times 0.75, rounded, with halves rounded up.
- `resizeLassoRect` turns each asked edge back with times 4/3, rounded, and moves the sticker there.
- A sticker whose left edge stands on the shown pixel 4k+2 reads as 3k+2. Asking for 3k+2 again puts it on 4k+3. So it moves one shown pixel, which is 0.75 page pixels. The other three remainders stay where they are.
- Both runs match. At 17:35 the box came as 296, was asked for as 296, and ended 0.75 px to the right. At 17:17 the box came as 390, 391 was asked for, and it ended 0.75 px to the right. In 134 strokes every outline point lay 0.75 px to the right and 0 px down.
- Comic Panels asks for the box it was just told for a sticker it wrote itself. So the same move would happen there on one edge in four, on each axis. This follows from the code and has not been seen.

**What the note app does with the items when it saves, read in code.** It turns shown pixels into page pixels.
- Outline points are multiplied by 0.75 and not rounded.
- For a heading, a link and a picture, each of left, top, width and height of the two places is multiplied by 0.75 and rounded on its own, halves away from zero. A picture's image is made anew at that size.
- For a text box, both places are replaced by the rectangle around its outline points: left and top cut down to whole pixels, width and height the span plus 1, cut down. The font is then searched for again, as the largest one at which the text fits that rectangle. Android's text layout does that search, so it cannot be worked out on the Mac.

**The model checked against the records as they were sent.** The originals of 17:17 and 17:35 were run through `scaleRecord` again, and each number of the copies was compared with what was sent.

- **Text box height and top fit for both boxes.** The outline's top and bottom are first taken as whole shown pixels, rounded. That gives 1719 to 1992 for the box of font 72, where 1718.67 was sent, and 2048 to 2253 for the box of font 54. Times 0.75 that is 1289.25 to 1494, and 1536 to 1689.75. The top cut down is 1289 and 1536. The span plus 1, cut down, is 205 (of 205.75) and 154 (of 154.75). So the box of font 72 lost a pixel only because its top was rounded up.
- **Text box widths fit for both, their places across for one.** A move of 1 shown pixel is added, and whole page pixels are counted from the right edge of the page. That gives place 563, width 940 and outlines 563 to 1502 for the first box, and width 705 and outlines 568 to 1272 for the second. The second box's place reads 567, not 568.
- **The picture's top and height fit its outlines, its width does not by the same rule.** Its copy's outlines run from 299.991 to 599.261 down, which cut down gives 299 and 300. Across they run from 300.75 to 700.5. A width of 401 comes out only if each end is cut down before the span is taken, which would give the first text box 206 high.
- **Why a picture's 400 became 299.991 is not explained.** A shown page 3413 high would give 300.03, and one 3414 high would give 299.94. The bottom, 800, would have to give 599.261, which fits neither.
- **Headings and links.** Across, all four fit: the sent place times 0.75, rounded, plus the move. Down, three of the four copies lie where the sent outline's top times 0.75 lies; the heading sent at 622.67 lies 1 px lower than that.
- **Strokes** move 0.75 px across and 0 down in all 134 that were matched.

So the model is good enough to try a repair of the text box's height. It does not explain the picture's width, the second text box's place across, or one heading's place down. Nothing in the plugin was changed.

**The test that records them and tries the repair.** Event Probe's button 42 has a third button, "Places test" (its TASK-0036). It copies the open page, and four pictures of its own, four times: (a) as now; (b) with the sizes adjusted; (c) asked 1 page pixel further; (d) both. Adjusted means a text box is made 1 shown pixel taller where the model says it would come back lower, and each picture 1 narrower, every second one also 1 lower. The screen has one line for each copy, and the log has every number. The page of the test note with its two text boxes is enough; nothing has to be made for it. Its tests pass on a made-up Supernote; it is not built, installed or run.
