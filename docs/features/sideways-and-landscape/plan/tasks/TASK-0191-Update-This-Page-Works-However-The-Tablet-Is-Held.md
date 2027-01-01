---
type: "[[task]]"
id: TASK-0191
title: "Update this page works however the tablet is held, and copies a landscape page without the lasso"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Walk with 1.0.1, steps 5 and 8, 2026-12-30"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]", "[[TASK-0189-Draw-With-Layer-Lands-Exactly-However-The-Tablet-Is-Held]]"]
blocks: []
related: ["[[RISK-0016-The-Sticker-File-Format-Can-Change]]", "[[TASK-0151]]"]
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Update this page works however the tablet is held, and copies a landscape page without the lasso

"Update this page" replaces the page with the tablet held upright or sideways, on an upright and on a landscape note, and never needs a tap in the lasso menu first.

> [!note] Reported — 2026-12-30
> With "Template" chosen, the plugin tells the user to hold the Supernote upright. This limit is wrong and was never agreed.

> [!note] Reported — 2026-12-30
> On the landscape note it tells the user to hold the Supernote sideways. This is not needed either. Copying with the lasso, and the tap in the lasso menu at the start, were thought to be gone already. Required: both are gone now.

The rule "hold the Supernote upright, like the note" was the agent's own, made in [[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]] and never put forward as a choice. It goes.

## What is known
- `src/sticker-file.ts` writes the copy of a layer from the saved note, with no lasso. It refuses a turned page ("the page is turned: 1090"), so a landscape page still goes by the lasso.
- The log of 13:56 says what a sticker the Supernote made from a landscape page holds: `landscape sticker of layer 0: rect 0,0,2468,1746, rotation 1090, 2 records, the first states 16221 down, 21636 across, box of the original {"left":76,"top":24,"right":2544,"bottom":1770}`. Layer 1: rect 0,0,2452,1735, 860 records, the same states.
- That lasso copy of 860 strokes drew the same as the originals: 0 pixels missing, 0 new.
- With the tablet held the other way every sticker comes in smaller and has to be asked for at full size (TASK-0188). How closely the user's own strokes then lie on their old place is not measured.

## Review of the cause, 2026-12-30
Questioned: why should the way the tablet is held matter for the strokes at all? The logic was suspected to be wrong, and a simpler solution was expected to exist. Two reviewers with a fresh context looked, one for the cause and one for other ways.

**The cause.** Held the other way, the note app shows the page 4/3 larger, and `insertSticker` lays the sticker on that larger picture without making it larger. The strokes of the note do not change. Log of the Manta, 14:02, upright note: `loadPageData: bitmapWidth 2560 bitmapHeight 3414 ... showOrientation 2090`, `getLassoRect pageSize:1920x2560, displaySize:2560.0x3414.0`, sticker rect 1976 × 2650, box 1482 × 1987 in page pixels. The other calls turn the one size into the other; `insertSticker` does not. For a landscape note the larger view and the 0.75 are measured, the step between is inferred.

**Ways at the root, none tried on a tablet:**
- **"Layer":** make the sticker as large as the page is shown (× 4/3) before it goes in. It then lands at full size and is only moved.
- **"Update this page":** give the open page its new background and copy no ink. The page's record in the note file names its background in `PAGESTYLE`, `PAGESTYLEMD5` and `BGLAYER`. No library call changes them. The plugin would let the Supernote add an empty page with the picture, write a new record for the open page with those three values at the end of the file, take the empty page away and reload. On a copy of a 60.7 MB note on the Mac this added 2427 bytes, and every old byte stayed. Whether the note app takes it, with the note open, is not known. A bad write could damage the whole note.
- **The way back if that fails:** a sticker file written 4/3 larger, or the stretch with room of 2 px (built, commit 63197a2 in a work copy, not merged).

**Also found:** `boxShare` in `src/plan.ts` takes a landscape box to be cut at the short side, which it was not at 13:52. The factor is page width / shown width, not short side / long side; the two are equal only because the pages are 3:4.

**Decided 2026-12-30, 15:10, in chat:** the plugin does not write into the note directly. A reason given with it: that way does not help "Layer". So the plugin never writes into the note file. Both options get the same solution: what goes in through a sticker is made as large as the page is shown before it goes in. "Layer" does that with its lines, "Update this page" with the sticker file it writes. Nothing is stretched afterwards.

**Questioned, 2026-12-30 15:12:** none of these ways seems right; how large does the template picture (.png) come out when it is set while the note is shown larger? The building is paused. The picture is made in the note's own pixels (1920 × 2560, or 2560 × 1920 at 13:56) and given to `insertNotePage`, a call that names the note and the page and takes no size of the screen. At 14:01:20, upright note held sideways, the note app put the page together from bitmaps of 2560 × 3414, with `BGLAYER` among the layers it loaded, so it makes the background larger only to show it. A page with our picture was never added while the tablet was held the other way: 1.0.1 refused that. A third way follows from this: `insertElements` and `insertPageElements` name the page too and take page pixels. They cost the Supernote's undo, and partly erased strokes do not survive them. Neither was tried held the other way.

**Supernote's own Sticker plugin, read 2026-12-30 16:07** (on the question whether that plugin treats landscape in a special way). In the published source (last change 2026-03-25) only its screens know landscape: six tiles in a row for four, another layout for the keyboard. It puts a sticker in with `insertSticker(path)` alone (`StickerBasePage.js:1335`) and closes; it asks for no size or direction and repairs none. The version on the Manta is newer and was not read.

**The frames test on the Manta, 2026-12-30 16:15** (Event Probe 0.0.47, button 41; landscape note 2560 × 1920, tablet held upright, page shown as 3414 × 2560). Judged by the picture of the page and a screenshot:

| Way | Came in at | Result |
|---|---|---|
| 1, background picture | – | right, 0 px off |
| 2, normal sticker, stretched afterwards | 0.75 | right, at most 1.4 px off |
| 3A, sticker of the Supernote with the lines 4/3 larger | 0.75 of that, so full size | right, at most 1 px off |
| 3B, sticker file by the plugin with every length and the stated page maximum 4/3 larger | box at full size | **wrong: drawn at 3/4 of its size**, from the right corner |
| 4A `insertElements`, 4B `insertPageElements` | – | right, at most 1.4 px off |

- Every sticker comes in at 0.75, so the cause above is confirmed for a landscape note.
- The file of 3A states the normal maximum of the page (21632 × 16224) with points past it, and they are not cut. 3B stated 28854 × 21632. So a sticker file must keep the normal maximum and make only the lengths larger.
- **`getElements` misreads such ink:** it gave 3B at full size and 102 px off, while the page showed 3/4. Only a picture tells the truth there. The summary line of 3B in the log therefore misleads.
- Not tried: an upright note with the tablet held sideways, pen strokes, and points further down than 2264 px in a file of the Supernote.

**Second run, 16:20, upright note 1920 × 2560.** Held upright, every way was right. Held sideways: 1, 2, 4A and 4B were right within 1.4 px, 3B was again drawn at 3/4, and 3A had exactly the right size but lay 2 px too far right (2.2 px at a line end, up to 3 px in the picture).
- Points down to 3116 px in the file of 3A were not cut.
- The 2 px come from the test's own sum: it asked for left 218, while the run held upright asked for 215 for the same frame. The lines were read at 1.34 of their size there, and the test divided by that rounded measure. The box's own left and top edges give the place without it.
- So the size is solved in both directions, and the place must go by the box's edges and the exact factor.

**Supernote's own sticker does the same.** Tried without this plugin: one sticker was put in twice, with the tablet turned in between, and the second came in smaller. A lasso copy and paste does the same. The Supernote seems to support this way of holding badly. So it is how the Supernote puts in every sticker, and nothing in the plugin's file causes it.

**Way chosen:** 3A for "Layer" (the Supernote's undo stays). For "Update this page" a sticker file as in 3A: only the lengths larger, the normal maximum kept.

## Definition of Done
- [x] Held the other way, the sticker file is written as large as the page is shown, comes in at full size and is only moved; it keeps the normal page maximum (test 3A and 3B). The room of 2 px (63197a2) is not used.
- [x] The band never says to turn the Supernote, and Draw is not off for it.
- [x] A layer of a landscape page is copied from a sticker file the plugin writes, where the file way does this for an upright page. The lasso stays as the way out for what the file way refuses.
- [x] With the tablet held the other way each copied layer lands on its old place or the old page stays: a copy more than 1 px off, or a difference in the pictures, keeps it.
- [x] What only a Manta can tell is named in TST-0014 and not claimed.

## Outcome

"Update this page" no longer asks to turn the tablet, and Draw stays on. Nothing of this plugin's own code for it has been tried on a Supernote.

On a landscape page the plugin now writes the sticker of each layer itself, as on an upright page, naming turn 1090 and the page's size. Its layer picture is blank. When the Supernote's selection does not lie where the ink was, or a copy or the pictures differ, the old page stays and the next Draw of that page copies by the lasso, which after a restart needs the one tap.

With the tablet held the other way, a written sticker holds the whole layer 4/3 as large: points, outlines, widths, key points and the sticker's size. Every record states the page's normal size; a stroke that states the larger one is brought to the normal one first. It is put in, moved to the box of its original and not stretched. The picture comparison decides, at 1 px as before, with the count of items on each layer. A width of a copy may read 1 unit off and its box 1 px, since both are whole numbers. How far the points lie off is only logged: that comparison was dropped (TASK-0192). When a sticker comes in larger than its original (the tablet was turned in between) or at the small size, it is asked for at the size of the original.

Lines of other kinds (all but plain strokes, straight lines and stars) are not made larger, since where their lengths lie is not known well enough. Headings, links, pictures, text boxes and partly erased strokes were among these until [[TASK-0193-Headings-Links-Pictures-Text-Boxes-And-Erased-Strokes-Come-Along-However-The-Tablet-Is-Held]] made them larger too. A layer with one of the other lines goes by the lasso, is stretched back as before, and after a restart needs one tap on a plugin's button in the lasso menu. Its plain fields and pictures are checked as before.

The stand-in of `__tests__/stickerScale.test.ts` puts a written sticker in 1:1 on the page as shown, so three quarters as large on the note: a sticker of the page's size is refused by the check, and one made larger lands within 1 px, for an upright note held sideways and a landscape note held upright, with a stroke that states the larger page among them.

What only a Manta shows: whether it takes a file the plugin wrote with points past the page (3B of the frames test stated larger sizes and was drawn small; a file of ours with the normal size numbers has not been seen), whether points down to 3414 px are kept, whether a width comes back within 1 unit, and whether `getElements` misreads a stroke that states the larger page so that the plain fields keep the old page. TST-0014 steps 6, 12 and 13 hold the try.

**2027-01-01:** every box above is ticked and [[TST-0014-Sideways-And-Landscape-Notes-On-Device]] is settled (`partial` in the release ledger), so this task is done. The copying of the page that this task built was taken out again by [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]].
