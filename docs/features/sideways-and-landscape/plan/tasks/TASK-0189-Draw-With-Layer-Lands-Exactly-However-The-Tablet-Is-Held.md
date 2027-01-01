---
type: "[[task]]"
id: TASK-0189
title: "Draw with Layer lands exactly, however the tablet is held, and never asks for undo"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Chat, 2026-12-30, steps 5b, 6 and 7 of the walk with 1.0.1"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]", "[[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]]"]
blocks: []
related: ["[[RISK-0017]]"]
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Draw with Layer lands exactly, however the tablet is held, and never asks for undo

Panels drawn with "Layer" lie where the picture shows them, and no message asks the user to undo them. In 1.0.1 they lay beside their place in three of the four tries of the owner's walk.

> [!note] Reported — 2026-12-30, after the walk with 1.0.1
> The plugin says that the lines of the template are out of place and asks for an undo. Required: no message of this kind is left, because an undo cannot change where the lines land.

## What was measured (log of the Manta, 2026-12-30, version 1.0.1)
| Time | Note | Tablet | Lines lay off by | Box after the insert | Asked for |
|---|---|---|---|---|---|
| 13:49 | landscape | sideways | 44 px right, 0 down | 0,-1 / 2616,2090 | -6,-85 / 2610,2006 |
| 13:52 | landscape | upright | 44 px right, 0 down | 0,-1 / 1962,1568 (file: 0.75) | -6,-86 / 2610,2006 |
| 14:02 | upright | sideways | 22.3 px right, 40 px down | 0,-1 / 1482,1986 (file: 0.75) | -28,-44 / 1948,2605 |

A screenshot of 14:03 shows the 22 px too: the outer border lies at about 182 px, planned at 160. So the check was right and the place was wrong. Draws with no white over the page edge (13:47 and 13:55, landscape) lay within 0.3 px.

## Why
The white over the margin runs past the page edge. The Supernote cuts the sticker there on some sides only, so the middle of the box is not the middle of the lines. `boxFor` and `fullSizeRect` in `src/plan.ts` go by that middle.

The read of the fresh selection (`getLassoElements`) does tell the place, and it was thrown away:
- **Landscape page:** the read gives x times long side / short side and y times short side / long side. Planned 79,1920 to 79,0 was read as 171,1504 to 171,63. Turned back (x × 1920/2560, y × 2560/1920) that is 128,2005 to 128,84: the right length. The box then belongs at 0 + 79 - 128 = -49 and -1 + 0 - 84 = -85, which is where the lines would have been right.
- **Tablet held the other way:** the read gives the points at full size while the box is small. `fullSizeRect` uses the read only when it is small too. The place of the lines in the full-size box is known all the same.

## Definition of Done
- [x] Held the other way, the lines go in as large as the page is shown and are only moved, not stretched.
- [x] On an upright and a landscape page, with the tablet held either way, the box is placed by the lines read back, also when white runs past the page edge. The middle of the box is used only when nothing can be read back.
- [x] The three rows of the table and the two good Draws are tests, with the numbers of the log. Each ends within 1 px of its place, or within 3 px when the sticker is made larger.
- [x] The stand-in of the tests cuts the box as the Manta did and gives the reads as the Manta did. The tests of 1.0.1 passed because it did neither.
- [x] No dialog and no band asks for undo because lines lie off or are not at full size. The log keeps the measured numbers. A Draw with "Template" that cannot go on because of it says what it did not do, without undo.
- [x] An upright note with the tablet upright sends the same calls as in 1.0.0.

## Outcome
The box of a new "Layer" sticker is now placed by the lines read back in all the cases of the walk. On a landscape page the read is turned back into page pixels (`inPageUnits` in `src/plan.ts`). With the tablet held the other way, full-size reads give the shift from the box's left and top edges (`fullSizeRect`). The two dialogs that asked for undo are gone; a Draw with "Template" that cannot go on says "The lines are drawn, but no template was made. Open again to try once more."

The five Draws of the log are tests in `__tests__/stickerPlace.test.ts`. Before the repair the furthest line end lay 44, 44 and 22.3 / 40 px off; after it each lies within 1 px, or within 3 px when made larger.

A side of the box held at the smallest selection size still goes by the middle, because its edge says nothing about the lines. `keepSize` in `src/carry-run.ts` moves a sticker by its left and top edges, so it does not have the middle-of-the-box mistake. `src/rebuild-run.ts` uses the middle only when nothing is read back and no page calls it.

Held the other way (added after the frames test), Draw makes the lines 4/3 as large before the Supernote makes the sticker, and only moves the box. The place comes from the box's left and top edges, the factor shown width / page width, and how far inside the sticker file its points begin, which the plugin reads from that file. Both runs of the frames test are replayed with their logged boxes in `__tests__/stickerPlace.test.ts` and land within 1 px. When the sticker file does not hold the larger lines, or the box does not come in at full size, the sticker is asked for at full size as before.

Nothing of this has been tried on a tablet.


## Handoff, 2026-12-30 15:10

**Done:** the placement of "Layer" is repaired and merged. The five logged Draws of today land within 1 px in the tests. Not tried on a tablet, and 1.0.1 on the Manta does not have it, so this task stays `doing`.

**Decided in chat, 15:10:** the plugin does not write into the note file itself; that way does not work with "Layer" either. Card 565eba8b424a is taken back.

**Paused at 15:12.** None of the proposed ways was accepted. The open question was what size the template picture (.png) gets when it is applied while the note is shown larger. The answer is in TASK-0191, "Review of the cause".

**Test installed at 15:32.** Decided: the test is built and installed in Event Probe. Event Probe 0.0.47 is in MyStyle on the Manta, button "41. Draw one frame five ways" (its TST-0028 and TASK-0035). It adds one page to a new, empty note and draws the same frame there: 1 in the background picture, 2 as a sticker stretched afterwards as now, 3A and 3B as a sticker made larger beforehand (by the Supernote's own call, and as a file the plugin writes), 4A `insertElements`, 4B `insertPageElements`.

**The owner ran it at 16:15.** The results are in TASK-0191. "Layer" gets way 3A: the lines are made as large as the page is shown before the Supernote makes the sticker, and are then only moved.

**Built and merged, 16:40:** "Layer" and "Update this page" make their stickers as large as the page is shown and only move them. 4812 tests pass. Not tried on a tablet with this plugin.

**Answered:** 1.0.2 is not installed yet. First come partly erased strokes, headings, links, text boxes and pictures. That is TASK-0193.

**Next:** build TASK-0193 and ask again. Then install 1.0.2 and walk TST-0014 again. Every box above is met by the tests. The task stays `doing` until that walk shows it on the Manta: the first repair passed its tests too and was then found wrong. The card is d5fa795be2a8, open since 16:40. The shared notes in supernote-plugins-common are written, not committed.

**Set aside:** room of 2 px for stretched copies, commit 63197a2 in a work copy in the scratchpad, not merged.

**Asked about the cause:** why the way the tablet is held, when it differs from the note, should matter for the strokes at all. The logic was thought to be still wrong, and a simpler solution was expected.

**Seen on the Manta (2027-01-01):** all four Draws on landscape notes finished with the lines at most 0.7 px off, and "Layer" held the other way had its lines 0.7 and 0.4 px off (step 13 of the walk of 1.0.11). Every box above is ticked. [[TST-0014-Sideways-And-Landscape-Notes-On-Device]] is settled (`partial` in the release ledger), so this task is done.
