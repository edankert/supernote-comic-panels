---
type: "[[task]]"
id: TASK-0219
title: "A second Draw with \"Layer\" takes half the time"
status: done
phase:
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["Log of test A with 1.0.14, 2027-01-01: a Draw of 36 lines took 21.5 s"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]", "[[TASK-0198-Layer-Lays-All-Its-Lines-Anew-At-Every-Draw]]"]
tests: []
---

# A second Draw with "Layer" takes half the time

## What this gives
A Draw that changes panels already on the layer takes about as long as the first Draw, about 11 to 13 s and not 21 s.

## Cause
Draw first makes a sticker of the new lines and selects the old border lines. This plugin's own white gap lines lie between them, so the selection holds more than the old lines and is dropped. Then it makes a second sticker of the whole layer and starts again. The evidence is in TASK-0199, "Tests A to D with 1.0.14".

## A second cause, with the tablet held the other way
Seen on 2027-01-01 with 1.0.14, an upright note held sideways: the second Draw took 35.1 s (32 lines and 8 white ones), the first Draw 15.6 s.

`writeStickerForView` (`src/supernote.ts`) first makes the sticker 4/3 as large. With white lines over the margins that reach the page edge the file is smaller than what was sent, so `holdsSent` refuses it, and the sticker is made again at the page size and made larger on the page. That landed 0.6 to 0.8 px off, so the result is good, but the larger sticker is lost work.

| Sticker | Sent | File | Time lost |
|---|---|---|---|
| first Draw, 24 items | 2685 x 3636 | 2632 x 3530 | 5.4 s |
| second Draw, first try, 33 items | 2240 x 3468 | 2252 x 3335 | 4.4 s, and 3.2 s for the one at page size |
| second Draw, whole layer, 41 items | 2685 x 3634 | 2632 x 3530 | 7.5 s |

Without the lost first try and the lost larger stickers the second Draw would take about 17 to 18 s, and the first about 10 s (worked out from the log, not tried).

## Done when
- [x] When the page read at the start of Draw shows that white lines of this plugin lie in the rectangle round the old lines, and the layer holds only this plugin's lines, Draw takes the whole layer at once. It makes one sticker. Test: "a second Draw with "Layer" makes one sticker (TASK-0219)" in `__tests__/draw.test.ts`, which made two stickers without the change.
- [x] With the tablet held the other way, Draw makes no larger sticker when it is known beforehand that the file cannot hold it (lines that reach past the page edge). It goes straight to the page size and makes that larger on the page, as it does now after the refusal. The check `holdsSent` itself is not loosened. Test: the same, held the other way, where the first Draw made two stickers without the change.
- [x] Every other Draw makes the same calls as before (`__tests__/drawCalls.json`), and undo works as before. `drawCalls.json` and `templateCalls.json` are unchanged and their tests pass; the new test takes the second Draw back with two undos.
- [x] The log of the Manta gives the new time. 2027-01-01 with 1.0.15, held upright: 16.2 s for a second Draw (32 new lines, 16 old ones, 41 items), with one sticker of 5.7 s. With 1.0.14 the same change on the same page took 35.1 s held sideways, and a Draw of 36 lines on another page 21.5 s held upright. That is more than the 12 to 13 s expected: reading the page (2.4 s) and the waits for the Supernote take the rest. The lines lie 0.2 px off, and undo brought the page back. Step 2, Draw with "Layer", passed.
- [~] The same held sideways was not tried with 1.0.15. It takes the steps both Draws of 1.0.14 ended with, which were good (0.6 and 0.8 px off, undo works); 1.0.15 only leaves the lost larger sticker out. So it should take about as long as held upright.

## What was built

Nothing was tried on a Supernote, so the time on the Manta is still open.

- **The whole layer at once.** Draw already had this rule, but it counted a line that stays only when both its ends lay inside the rectangle round the old lines. The Manta takes a straight line that the rectangle only touches, and the wide white lines of the margin reach out of it. `lassoSureToHold` (`src/plan.ts`) now counts every line that runs at least 1 px inside the rectangle. The log says `draw: the whole layer is taken at once, because ...`.
- **No larger sticker when a white line reaches far past the page.** `whiteReachesPast` (`src/plan.ts`) measures how far the white lines, made larger, reach past the page made as much larger. Over 24 px Draw writes only the sticker of the page's size and makes it larger on the page. The log says `sticker: larger: not made, because ...`. `holdsSent` is unchanged.
- **The sticker of 2240 x 3468 px** in the table is skipped by this rule: its white lines reach 55 px past the larger page in height, so at least 27.5 px on one side.
- **How sure this is.** All three refused stickers had such lines; no larger sticker with them was seen to be kept. Why its file came out 133 px low is not known: cutting at the page edge would explain 55 px at most. So the rule rests on those three cases. When it is wrong, the only cost is that the sticker of the page's size is made larger on the page, the way the Manta put every one of these Draws in (0.6 to 0.8 px off). Black lines past the page do not count, and white lines that reach 24 px or less are tried as before.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Is 1.0.15 installed on the Manta? It has the gap change for selected panels and the quicker Draw. Two short tests follow. Publishing gets its own question.
> Decided: install 1.0.15.
