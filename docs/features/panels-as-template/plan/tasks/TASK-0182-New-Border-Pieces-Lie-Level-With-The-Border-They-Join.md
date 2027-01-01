---
type: "[[task]]"
id: TASK-0182
title: "New border pieces lie level with the border they join"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Result of the repeated test 6 of 1.0.0 (versionCode 59), 2026-12-30"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]", "[[TASK-0180-A-Page-With-A-Small-Drawing-Gets-Its-Template-Too]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# New border pieces lie level with the border they join

After a border was moved, the level borders beside it have a small step where a new piece joins the old border. The step was 1 px after one Draw and 2 px after the second.

## What was reported (1.0.0, versionCode 59, 2026-12-30)
Test 6 passed when repeated. But on the page where a line was moved, the border has a small step. A check of the log and the screen was requested.

## What the screenshot shows (08:39, rows of ink of each level border, page 1920 x 2560)
| Border at | Old border of the template | Piece of the Draw at 08:16 | Piece of the Draw at 08:37 |
|---|---|---|---|
| y 1298 | 1294 to 1302 | the same | the same |
| y 1867 | 1863 to 1871 | 1861 to 1869, 2 px higher | 1862 to 1870, 1 px higher |
| y 1905 | 1901 to 1909 | 1899 to 1907, 2 px higher | 1900 to 1908, 1 px higher |
| y 2471 | 2467 to 2475 | 2465 to 2473, 2 px higher | 2466 to 2475, 1 px higher |

The plan had the right height each time: it asked for y 1867, 1905 and 2471.

## Likely cause (from the log and the code, not proven yet)
- The Supernote writes a point with the height minus one and reads it with the height (`src/straightLines.ts`). So a line drawn at 1867 reads as 1868, and one that reads as 1867 is drawn at 1866. The difference grows from 0 px at the top to 1 px at the foot.
- `placement` in `src/plan.ts` works out from the lines as read how far the sticker must move, and compares them with the plan as if both were the same measure. It then aims a little too high. At 08:37 it read a shift of 1283.32 px and moved by 1283.
- When the lines that stay are put back in the same sticker (`layerLines`), they get the corrected value, 1866 for a read 1867, and the sticker then lies too high again. So a piece that stays can move up at every Draw.

## The cause, proven on the Mac (2026-12-30)

The Supernote's selection reads a sticker's points up to 1 px off from where it draws them, and `placement` took that for part of the sticker's move. A point written at pixel v (across counted from the right edge) reads one higher for v beyond about y 1280, and one lower left of about x 960. `getLassoElements` answers that read less the whole number of pixels the sticker lay off. `resizeLassoRect` takes whole pixels only (its Java code reads each side with `getInt`).

The "Likely cause" above holds, with one addition: the lines that stay moved because the whole sticker moved by the wrong amount, not because of the value they were written with.

| Draw | Logged shift | What it should have been | Stored in the note, written pixel less plan |
|---|---|---|---|
| 08:16 | y -1283, x -596.6 | (-596, -1284) | y -1, x +1 |
| 08:37 | y -1283.32, x -596.12 | (-596, -1284) | new lines y -1, x 0; lines laid again y -2 |

The screenshot agrees with the stored values: a stored 1866 is drawn in rows 1862 to 1870, and 1867 is the old border's 1863 to 1871. The border at y 1298 looked right by chance: its line on the page was also 1 px off, but the template picture wrote `correct(read)`, and 1297 and 1298 both read 1298, so the picture had it back at 1298. "Layer" pages had the same shift, since it is the sticker step itself.

## Outcome (2026-12-30, not yet tried on a Supernote)
- `placement` compares each read with what it would give for a line that did not move (`selectionRead` in `src/straightLines.ts`), so the shift is the whole number of pixels the sticker was moved by.
- The lines that stay are compared with the points they are written at, not with their old read.
- The picture of "Template" takes the points the Draw wrote (`written` in the Draw report), since a read cannot tell some neighbouring pixels apart.
- A new test device in `__tests__/draw.test.ts` showed the error seen on the Supernote (x +1, y -1) without the mend, and none with it, for pieces drawn once and for pieces that stay through five Draws. `npm test`: 4259 passed, with "TIME LIMIT" 69 s on a Mac at load 20; the three changed test files passed again after the last tidying. tsc and eslint have no errors.

How far off a piece can still be:
- A line that an earlier version stored 1 or 2 px off stays where it is. Nothing moves it back.
- On 1920 x 2560 there are 73 rows (between y 1155 and 1404) and 63 columns (x 856 to 1064) where a written pixel and its neighbour read alike. A line that stays in such a row can move 1 px once when the layer is laid again, or lie 1 px off in the template picture of a later Draw that did not write it.
- The model of the selection's read in those rows and columns is not measured. The shift leaves them out while the sticker has any other line end.
- 1404 x 1872 is calculated only.

## Definition of Done
- [x] The cause is proven against numbers: the lines stored in the note file, what was read, and the rows drawn on the screenshot agree with one sum.
- [x] A failing test first, with a test device that writes, reads and draws as the Supernote does: a piece drawn once, and a piece that stays through five Draws, both at the top and at the foot of the page.
- [x] A new piece is drawn on the same rows as the border it joins, with "Layer" and in the picture of "Template" (on the test device; see "How far off a piece can still be"). If the Supernote can only place a sticker to a whole pixel, so that this cannot be reached every time, the note says how far off it can be. A piece that stays never moves further with another Draw.
- [x] The checks of Draw are as strict as before: where the lines landed, the layer, and the proof before a page is removed.
- [x] It holds for a page of 1404 x 1872 px too (calculated; nobody can try it).
- [x] `npm test`, tsc and eslint pass.
- [x] The owner moves a border twice on the same page, with a Draw each time, and sees no step. (2026-12-30, 09:10 to 09:13, versionCode 60: passed, no step seen. A Grid of 2 by 3 with "Template", then the upright line of the bottom row moved by +277 px and by -443 px, a Draw each time. The log says "the lines lie 0 px right and 0 px down of their place" three times. On the screenshot the level border at y 1702 is drawn on rows 1698 to 1706 over its whole length, and the one at y 2470 on 2466 to 2474, with only its soft lower edge a little darker where new pieces lie on the old border. No ink is left where the line was.)

## Handoff, 2026-12-30 09:05 (settled: the test was good at 09:13)

- **Done:** the mend is committed (dce8f73), all 4259 tests pass, and the main session read the whole change. The list of open points is in [[REL-0001-v1.0.0]].
- **Installed:** agreed on card 75564d7bee93, and 1.0.0 with versionCode 60 is in `MyStyle` since 09:07 (md5 80476ac8320bf7f2a1531f0f01eefaa6). That agreement is used up. **Next:** The owner's test.
- **The test after it:** a fresh page that is the last one of its note, with a partly erased stroke on it. Move a border, Draw, move it again, Draw, and look for a step. Then read the log and take a screenshot.
- **After that:** ask the owner by card whether 1.0.0 can go out with the open points that remain. Decided: not before the open points have been shown.
- **Set aside:** moving old pieces back to their row. The mend leaves what earlier versions stored where it is.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> The step in the border is repaired and all tests pass. May this version be installed, still as 1.0.0? One test follows: two moves of a border on a new page, each with its own Draw, to see whether a step shows.
> Decided: install it as 1.0.0.
