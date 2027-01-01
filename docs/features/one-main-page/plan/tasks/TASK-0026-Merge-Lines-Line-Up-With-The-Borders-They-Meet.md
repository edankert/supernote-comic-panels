---
type: "[[task]]"
id: TASK-0026
title: "Merge lines line up with the borders they meet"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after 0.0.11 was installed, about the previous version (0.0.10)"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Merge lines line up with the borders they meet

After a merge, the upright black lines of the merged panel sit about one pixel to the side of the borders they should continue. This task finds the cause, pins it with a unit test that fails first, and then fixes it.

> [!note] Reported and required — 2026-12-20, after 0.0.11 was installed, about version 0.0.10
> - The upright lines a merge draws lie beside the borders they continue, by about a pixel.
> - A page with no panels looks blank. It must show the edge of the page and a dashed line round the area inside the margins, and that area can then be selected.
> - The margins belong on the main page.
> - The colour of the borders can be chosen.
> - The gap between panels needs more sizes in finer steps, and perhaps separate values for level and upright gaps.

This task answers the first point. The others are [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]], [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]], [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]] and [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]].

## What was reported
The report most directly means the short upright black lines that Merge draws when it joins two panels that sit one above the other. Each closes the gap at the left or right end of the stretch the two panels share, and it should continue the left or right border of the panels above and below it. It lies about a pixel to the side. This was seen on version 0.0.10. It is not known yet whether it was seen on the note after Draw or in the plugin's picture before Draw, or on template panels or panels this plugin drew.

## How Merge places those lines today
- `planMerge` in `src/edits.ts` puts each closing line at `ends[end].centre`: the middle of the border across that end of the stretch, measured by `borderAt`.
- `borderAt` measures on the grid of 4 px cells (`CELL` in `src/pixels.ts`). So the middle it gives always falls on an even pixel. A template border of 8 px at x 707 to 714 has its true middle at 710.5, and `borderAt` gives 710.
- When one of this plugin's lines lies within 6 px (`OWN_SIDE_REACH_PX / 2`), `snap` moves the middle onto that line exactly. `joinPieces` then joins the closing line with this plugin's lines in a row into one line, placed where the longest old line lay.
- `blackLine` rounds both ends with `Math.round`, so a half pixel always goes up (to the right or down).
- The plugin's picture draws each planned line as a box from `lineBox`, scaled to the screen, so the picture may round differently from the note.

## Possible causes, to tell apart
1. **Template panels:** the closing line sits on the cell-measured middle of the template border (an even pixel), not on its true middle. That can be off by up to 2 px, and by half a pixel for an 8 px border.
2. **Odd and even widths:** a line of an odd width centred on a whole pixel has its extra pixel on one side on the device; a line of an even width does not. The template border and the new line can then differ by one pixel on one side.
3. **Panels this plugin drew:** `snap` or `joinPieces` misses a line (for example when it lies more than 6 px away, or does not pass along the stretch), so the closing line keeps the measured middle.
4. **Only in the picture:** `lineStyle` in `src/PlannedLines.tsx` rounds the scaled box differently from the picture of the page.

## Steps
1. Write unit tests that fail first, in `__tests__/`: merge two panels one above the other, (a) on a template with 8 px borders at odd pixel positions, and (b) made of this plugin's own lines with an odd and an even Border width. Each test checks that each closing line's x equals the x of the border it continues, and that its two long edges fall on the same pixels as that border's edges.
2. Read the `CPTIME` lines of a merge on the tablet (version 0.0.10 and later write them: [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]). Opening the main page on the merged page writes one line per element of this plugin, so no new Draw is needed. This tells whether the note or only the picture is off.
3. Fix the cause the tests and the log point to. For a template border the likely fix is to measure its edges in page pixels from the template picture, not in cells, and to centre the closing line on that. For an odd width, choose the whole-pixel position so both edges match the border's edges.
4. Check the same rule in Split: `splitLines` reaches the ends of new lines to the old border's outer edge with the same measured middle, so a split may show the same shift. Fix it there in the same change if the test shows it.

## Definition of Done
- [x] The cause is written in this note, with the numbers from a unit test or the `CPTIME` log. (See "Outcome": the numbers come from `planMerge` run without and with the template's pixels on the 8 px and 9 px borders of `__tests__/mergeLines.test.ts`, and from a screenshot of page 19.)
- [x] Unit tests: merging two panels one above the other, on a template and on this plugin's own lines, with an odd and an even Border width, gives closing lines whose edges fall on the same pixels as the borders they continue. The tests failed before the fix. `__tests__/mergeLines.test.ts`, passing 2026-12-30.
- [~] Tablet check: on a copy of a note, the owner merges two template panels one above the other and two panels this plugin drew; after Draw, a close look at the note shows each upright line of the merged outline in one straight line, with no step of a pixel. The `CPTIME` lines of that Draw agree. Moved to TST-0010 step 99: the tests on the computer pass (`__tests__/mergeLines.test.ts`); nobody has seen this on the Supernote yet.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides. (2026-12-20: `npx jest`: 21 suites, 453 tests passed, none failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing; `cmp` prints nothing for each of the six shared files against supernote-composition-guides.)

## Notes
- Assumption, which can be overruled: this is a defect in code this feature changed, so it is a task here, not an issue. It is planned as "find the cause first", because the code has more than one place a pixel can be lost.
- [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] may share the cause: both place lines from a border measured in 4 px cells. Whichever lands second reads the other's finding first.
- The shared files are not touched: `borderAt`, `planMerge`, `joinPieces` and `blackLine` live in `src/edits.ts`. `CELL` is read from the shared `src/pixels.ts` and stays as it is.
- Risk scan: no trigger applies. No new package, path, setting or environment variable.
- Risk scan after the fix: one trigger applies, a runtime increase. The first read of a template now asks the Android module twice, once for the 4 px cells and once for the pixels, so the first read takes about half a second longer. The second answer is about 0.8 MB of base64 for a 1920 x 2560 page. A new file, `src/inkPixels.ts`, holds the pixels. No new package, path, setting or environment variable.

## Page 19, measured from a screenshot (coordinator, 2026-12-20)
The owner merged two template panels one above the other on page 19 and drew them with version 0.0.10. The screenshot is 1920 x 2560, the same pixels as the page. A pixel counts as dark below grey 128.

- The template's left border is dark at x 157..165 (9 px), and its right border at x 1826..1834 (9 px), above and below the merge.
- The left closing line is dark at x 158..167 (10 px) for y 1867..1895: its left edge is 1 px right of the border's and its right edge 2 px right. The right closing line is dark at x 1827..1836 (10 px): 1 px and 2 px right.
- So there are two faults. The closing line is one pixel wider than the border (10 px against 9 px; on page 16 it was 10 px against an 8 px border). And its middle sits about 1.5 px to the right of the border's middle.
- The edges are greyed (anti-aliased). Weighing each pixel by how dark it is, the left border's middle is at x 161.4 and the left closing line's at x 163.4; the right border's middle is at x 1830.7 and the right closing line's at x 1831.9. Both closing lines are about 9.75 px wide.
- At both ends of each closing line (y 1858..1866 and 1896..1903) the dark run widens to x 157..169 and x 1824..1836. That belongs to [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] and is noted there.

## Outcome
The code and the unit tests are done; the tablet check is not. The status stays `doing`.

**What changes for the owner.** When he merges two template panels, each short upright closing line now has the same width as the template border it continues and lies on that border's own pixels. Before, it lay on the middle of the 4 px cells the border fills and had the Border width row's width. A split of a template panel also measures the old border to the pixel, so the ends of its new lines stop at the border's outer edge. Panels this plugin drew are not changed: they already lined up (see below).

**The cause.** `borderAt` measures a border on the grid of 4 px cells. A border never starts and ends on a cell's edge, so the cells it touches are wider than the border and their middle is up to 2 px off. `planMerge` put each closing line on that middle and gave it the Border width row's width. `planMerge` run on the test page, before the fix (without the template's pixels) and after it, gives these closing lines. "Pixels" are the pixels the line is drawn on by the rule below.

| Border | Border width | Before: x, width, pixels | After: x, width, pixels |
| --- | --- | --- | --- |
| 8 px at x 99..106 | 6 px | 102, 6 px, 100..105 | 102, 8 px, 99..106 |
| 8 px at x 693..700 | 6 px | 698, 6 px, 696..701 | 696, 8 px, 693..700 |
| 9 px at x 157..165 (as on page 19) | 10 px | 162, 10 px, 158..167 | 161, 9 px, 157..165 |
| 9 px at x 626..634 | 10 px | 630, 10 px, 626..635 | 630, 9 px, 626..634 |

The row for page 19's left border gives exactly the pixels the screenshot shows (158..167), assuming the owner's Border width was 0.8 (10 px).

**How a planned line becomes pixels (confirmed by four lines, 2026-12-20).** A page coordinate names a whole pixel. A level or upright line at x with a width of W pixels is dark from x - floor((W - 1) / 2) to x + ceil((W - 1) / 2): an odd width is centred on its pixel, and an even width has its extra pixel on the right (or below). The device adds no width. `linePixels` in `src/edits.ts` holds this rule. The `CPTIME on page:` lines of page 19, read with 0.0.12, settle it ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], "What the tablet showed"):
- The merge's left closing line is stored at x 162, 960 units (10 px), and is dark at 158..167.
- The merge's right closing line is stored at x 1831, not 1830 as worked out from the code before, and is dark at 1827..1836. So it fits the rule; the "one pixel further right" seen earlier was a wrong guess of the stored x.
- A split on the same page has black lines stored at x 921 and 969, 576 units (6 px), dark at 919..924 and 967..972.
- So the device draws a planned W px line W px wide, for W 6 and W 10. The other reading (planned 9 px, drawn 10 px) is ruled out: the closing lines on page 19 were planned 10 px wide, by 0.0.10, before this task's fix.

**The fix.**
- `src/inkPixels.ts` (new) holds the template's ink pixel by pixel. The Android module already decodes at any cell size: `readTemplateMap` in `src/supernote.ts` now also asks it for cell 1 and keeps the answer with the cached map. When that answer fails, it logs `CPTIME panel: native pixels unavailable: ...` and the lines lie on the cells as before. The JavaScript fallback decodes one cell per pixel and pools the 4 px cells from that, so it gives both.
- `trueBorder` and `measureBorder` in `src/edits.ts` read a border found on the cells again in the pixels. They use the pixels only when the template's ink fills the cells' run from its first cell to its last and stops there. Otherwise (a line on a layer, or ink that is not the whole wall) the cells' measure stays.
- In `planMerge`, a closing line across a template border measured to the pixel gets that border's width in pen units (`continuation`) and an x that puts it on the border's own pixels. The white marks beside it reach one pixel under the closing line, so no sliver of the old border is left between them. A closing line that `snap` moves onto one of this plugin's lines keeps the Border width and joins that line, as before.
- `panelFrame`, `splitLines` and `cutLines` take the same pixels, so a split measures the old border to the pixel too. The App and the Split page pass the pixels in `PlanContext.ink`.

**This plugin's own lines already lined up.** Merging two panels of this plugin's lines, 6 px and 9 px wide, gives the left and right outline each as one line on the old lines' pixels. These tests passed before the fix: `snap` and `joinPieces` already put the closing line on the old line. That is why the second box stays unticked: its "failed before the fix" is true for the template tests only.

**Not done.** A user's own drawn border is still measured on the cells. Its pixels are not read anywhere: the plugin has its strokes, not a picture of them. The tablet check is the owner's.

**Tests.** `npx jest`: 21 suites, 453 tests, all passed (after all three tasks). New: `__tests__/mergeLines.test.ts` (13 tests) and `__tests__/inkPixels.test.ts` (3 tests); `__tests__/nativeTemplate.test.ts` now checks the pixels' answer, its cache and its failure (18 tests). The first version of the merge tests failed 4 of 6 before the fix: the template merge gave x 102 and 698 for borders whose middles are 103 and 697, and the split's new lines ended at y 96 and 452 instead of 99 and 451.


## Handoff
Written 2026-12-20, when version 0.0.12 was installed. This note holds the handoff for all of FEAT-0004's open tablet checks, because TASK-0026 is the focus task.

**Done.** Code and tests for [[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]] to [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]] are finished. Version 0.0.12 is in `MyStyle` on the Supernote. `npm test`: 23 suites, 482 passed. The change note is [[CHG-20261220-Version-0-0-12-Merge-Lines-Fit-Margins-And-Gaps-On-Main-Page-Border-Colour]]. All five tasks stay `doing` because their tablet boxes are unticked.

**Next.**
1. The owner selects the 0.0.12 package on the Supernote.
2. Done on 2026-12-20: the `CPTIME on page:` lines of page 19 confirm the pixel rule in "Outcome" (a planned W px line lands W px wide).
3. He walks the tablet boxes of TASK-0021 to TASK-0030, using [[TST-0006-One-Main-Page-On-Device]]. He also looks at whether the main page needs scrolling on the A5 X2, and whether light grey shows on the screen.
4. The pixel rule holds, so `linePixels` stays as it is.

**Approaches set aside.**
- Reading a user's own drawn border in pixels: not done. The plugin has the strokes, not a picture of them.
- A Border colour of white: left out, because the plugin tells its white marks from its borders by colour.

**What was asked and decided.** The five points of 2026-12-20 stand at the top of this note and in [[FEAT-0004-One-Main-Page-With-Split-And-Merge]]. Whether a page with a ruled, dotted or grid template counts as having no panels was first answered with a likely yes and a question about the effects. Later the same day it was decided: yes, on condition that it causes no unforeseen issues and works in the other plugins without the tag; [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]] holds the designed rule and the choice it still needs.

**The offer of "Same as the template".** Accepted on 2026-12-20; [[TASK-0031-Border-Width-Offers-Same-As-The-Template]] plans it.

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
