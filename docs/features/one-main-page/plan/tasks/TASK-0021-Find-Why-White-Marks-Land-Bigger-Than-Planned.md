---
type: "[[task]]"
id: TASK-0021
title: "Find why white marks land bigger than planned, and fix it"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after walking build 0.0.9 on the tablet"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0031-Border-Width-Offers-Same-As-The-Template]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]", "[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Find why white marks land bigger than planned, and fix it

After a split or a merge of template panels, a short stub of the old template border stays visible beside each new black line, 1 to 4 px long. In use the stubs look like lines sticking out of the panels. The cause is now known: the Supernote draws the ends of a white mark round, and `markOver` in `src/edits.ts` places the ends as if they were square. This task records the evidence and changes where each white mark ends.

> [!note] Reported — 2026-12-20, after build 0.0.9 was walked on the tablet
> The panels are drawn inexactly: new lines run past the panels they split.
> A drawing cannot be undone, and the sticker way does not seem to work.
> Required: a drop-down for the layer, and a better control for choosing several layers.

This task answers the first point. The second is [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] and the third is [[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]] and [[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]].

## What the tablet showed
### Page 19, read with build 0.0.12 (2026-12-20)
The owner opened the plugin on page 19 of his Sketchbook note. The main session read the `CPTIME on page:` log lines and measured a screenshot of the page (1920 x 2560, the same pixels as the page). A pixel counts as dark below grey 128. The page holds two drawings of this plugin, a split and a merge:

- Split `cp1|k6oeon`: white mark w1 (934,694)-(956,694), penWidth 1920 (20 px), penColor 254; white mark w2 (934,1258)-(956,1258), penWidth 1920; black line b1 (921,691)-(921,1262), penWidth 576 (6 px), penColor 0; black line b2 (969,1262)-(969,691), penWidth 576.
- Merge `cp1|3rfbdh`: white mark w1 (178,1862)-(1815,1862), penWidth 1920 (20 px); white mark w2 (176,1900)-(1817,1900), penWidth 1536 (16 px); closing line b1 (162,1862)-(162,1900), penWidth 960 (10 px); closing line b2 (1831,1862)-(1831,1900), penWidth 960.

What the screenshot shows:

- **The device draws each line exactly as wide as asked.** A straight line stored at x with a width of W px is dark from x - floor((W - 1) / 2) to x + ceil((W - 1) / 2). The split's b1 at x 921 (6 px) is dark at 919..924, b2 at 969 at 967..972. The merge's b1 at 162 (10 px) is dark at 158..167, b2 at 1831 at 1827..1836. Four lines, two widths, no pixel added. This is the rule `linePixels` in `src/edits.ts` already holds ([[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]).
- **A white mark's ends are round.** The split's w1 is 20 px thick and runs from x 934 to 956 along a template border at y 688..696. The border is gone for x 927..965 and partly gone at x 926 and 965..966. So the mark clears the border's full 9 px height only about 7 px past its start and 9 px past its end, not the 10 px a square end would reach.
- **That leaves a stub of the old border beside each new black line.** At the split, the border is still dark at x 925..926, between the black line b1 (919..924) and the cleared part, and likewise at 965..966 before b2 (967..972).
- **The merge shows the same.** The old level border between the two merged panels (y 1858..1866 and 1896..1903) is still dark at x 166..169. The template's upright border is at x 157..165. The white mark w1 starts at x 178, and its round end clears the full height of the border only from about x 170. The closing line (158..167) hides part of the stub; 2 px stick out. With 0.0.12's closing line, which lies on the template border's own pixels (157..165), the stub would be 4 px.
- **These marks were sized on the 4 px cells, not to the pixel.** The split's w1 is 20 px thick and centred on y 694, while the border it covers is 9 px at y 688..696 (middle 692). 20 px is 12 px of cells (688..699, middle 694) plus 4 px on each side (`WHITE_MARK_PAD_PX`). The merge's w1 is the same. So these drawings were most likely made before 0.0.12 measured borders to the pixel (`trueBorder`), or that measure fell back to the cells for them. The fix below must also hold for marks measured to the pixel. Step 2 checks which.

### Page 16, build 0.0.9 (2026-12-20)
An earlier screenshot showed a round white blob of about 26 x 41 px over the old border of a split, nibbling both new black lines. Its log had rolled over before it was read, so its plan is lost. Page 19 rules out that the device draws white wider than asked. So the blob most likely came from a plan other than the one simulated (another grid, Border width or earlier change). It is not followed further; the tablet check below looks for it again.

## The cause
A white mark is a straight line with round ends of radius W / 2, where W is its width. At a distance d from the mark's middle line, the round end reaches only e = sqrt((W / 2)^2 - d^2) past the end point. `markOver` stops each end W / 2 short of the box it must cover. That is right for the middle row of the mark, but at the border's outermost rows (largest d) the mark stops W / 2 - e short. For the split's w1 (W 20, middle 694, border row 688 at d 6.5) that is 10 - 7.6, about 2.4 px, plus the pixel the edge greys. That is the stub.

## Steps
1. **Diagnostics (done, in 0.0.10 and later).** At Draw, one `CPTIME plan:` line per planned line; when the main page opens, one `CPTIME on page:` line per element with this plugin's tag. See "Outcome".
2. **The fix: place each end of a white mark so its round end clears the border's corners.**
   - Pixel model, from page 19: a pixel at column i, row j is covered by a line from a to b of width W when the distance from (i, j) to the segment from (a.x + 0.5, a.y + 0.5) to (b.x + 0.5, b.y + 0.5) is less than W / 2. For straight runs this gives the `linePixels` rule. Pin it in a unit test with the four black lines and the split's w1 above as fixtures; for the round end, the test may allow one pixel of grey at the edge.
   - Where the border is measured to the pixel (`exact` from `trueBorder`), centre the mark on the border's middle. Choose its width W from tests (see the widths below). Let d be the distance from the mark's middle line to the border's outermost pixel row, and e = sqrt((W / 2)^2 - d^2).
   - Put each end point e past the last border pixel that must still be cleared, so the round end covers the border's corner pixels right up to the edge of the black line next to it. The mark's middle row then reaches W / 2 - e further, under that black line.
   - **When a black line is drawn after the mark at that end** (white marks go in before black lines, `plannedLines`): the overshoot W / 2 - e must be no wider than that black line, less one pixel, so no white shows past its far edge. This holds at a split (the two new black lines) and at a merge (the closing lines).
   - **When nothing is drawn over that end afterwards** (for example a mark that ends against a template border that stays as it is): the overshoot would cut a notch into what stays black. Keep the overshoot inside that border, or accept a leftover under 1 px at the corner. Decide with tests, and write the choice in this note.
   - The mark's width trades the overshoot against white beside the border. A wider mark has a flatter end, so it overshoots less, but it whitens more of the gutter beside the border. For a 9 px border centred in the mark (d 4.5):
     - W 11 (the border plus 2 px): e 3.2, overshoot 2.3 px.
     - W 13: e 4.7, overshoot 1.8 px.
     - W 17 (the border plus `WHITE_MARK_PAD_PX` on each side, today's width): e 7.2, overshoot 1.3 px.
   - The thinnest Border width is 0.2 (3 px), so the overshoot must stay under 2 px for every width the owner can pick. A mark only 2 px wider than the border fails that at 3 px; today's padding passes.
   - Keep the cell-measured case working: where `exact` is false, the mark keeps today's padding and the same end rule with the cells' thickness.
   - Find out why the page-19 marks were sized on the cells (see "What the tablet showed"). If `trueBorder` fell back for those borders on a 0.0.12 plan, fix that in the same change.
   - Apply the rule in every place that calls `markOver` for a mark along a border: `splitLines`, the cut ends of `cutLines` and `planMerge`. A mark across a border (its ends off the border) keeps today's ends.
3. Record the measured rule in [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] ("Round ends" and "A mark bigger than planned").

## Definition of Done
- [x] Step 1 is in the build installed as 0.0.10, and the owner is told the version. (Builds 0.0.10 to 0.0.12 write the lines; the page-19 lines above were read from 0.0.12 on 2026-12-20.)
- [x] Unit tests check the text of both kinds of log line, including a white mark and a line taken away. (`__tests__/plan.test.ts`, "the log lines of what Draw planned and what is on the page"; `__tests__/drawPlan.test.ts` checks that `drawPlan` and `readOwnElements` write them.)
- [x] The log is read, and this note says which reading was right and gives the numbers. (Page 19, 2026-12-20: the device draws the asked width; the stubs come from round ends. See "What the tablet showed".)
- [x] A unit test pins the pixel model with the page-19 fixtures, and fails on today's `markOver` ends for the split's w1 (a border pixel at x 925..926 stays dark). (`__tests__/whiteMarks.test.ts`, "the pixel model of a straight line": the four black lines give 919..924, 967..972 and 158..167; w1's round end clears from x 927, 927, 926, 926, 925, 925, 925, 925, 925 on rows 688..696, against 927, 926, 926, 926, 926, 926, 926, 926, 926 in the screenshot; the old w1 with b1 and b2 leaves x 925..926 dark. `npx jest __tests__/whiteMarks.test.ts`: 36 passed.)
- [x] Unit tests: a split and a merge of template panels with 8 px and 9 px borders, at Border widths 0.2, 0.5 and 0.8, leave no border pixel dark between the cleared part and each black line, and no white pixel past the far edge of a black line. (`__tests__/whiteMarks.test.ts`: Grid 2 across and Cut where I tap, straight and slanted, on a 9 px top and 8 px bottom border; a merge with 9 px and with 8 px upright borders; Border widths 0.2, 0.5, 0.7, 0.8 and 2.0, and the colours 0, 157 and 201 at 0.5. Each test draws the plan pixel by pixel and expects no dark pixel left, no pixel of a border that stays turned white, and no white past a line.)
- [~] After the fix, on the tablet, a split and a merge of template panels leave no stub of the old border beside the new black lines, and no white past them. The `CPTIME` lines of that Draw agree with the planned sizes. Moved to TST-0010 step 100: the tests on the computer pass (`__tests__/whiteMarks.test.ts`); nobody has seen this on the Supernote yet.
- [x] [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] has the measured rule. ("Round ends" and "A mark bigger than planned", 2026-12-20.)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides. (2026-12-20, after TASK-0031 too: `npm test` 24 suites, 533 passed, 0 failed; `npx tsc --noEmit` exit 0; `npx eslint src __tests__ App.tsx index.js` exit 0; `cmp` silent for src/panels.ts, src/PanelPicker.tsx, src/pixels.ts, src/geometry.ts, src/DropDown.tsx and __tests__/dropDown.test.tsx.)

## Ends with nothing drawn over them (decision, 2026-12-20)
A mark's end that no black line covers afterwards stops before the border that stays. It never cuts a notch into that border. Where the round end cannot clear the last corner pixels without that notch, those pixels stay dark. With a border measured to the pixel this does not happen in the tested splits and merges: every end of a mark there has a black line drawn over it. It happens only where the border was measured on the 4 px cells (no template pixels), and only at the corner, up to 3 px, the slack of the cells.

## Notes
- The shared files are not touched: `markOver`, `splitLines`, `cutLines`, `planMerge` and `whiteMarkWidth` live in `src/edits.ts`.
- [[TASK-0031-Border-Width-Offers-Same-As-The-Template]] changes the width of a split's black lines, so it changes the overshoot each mark may have. It is built after this task and reuses its rule.
- [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]: a slanted cut's end has a white mark along the old border too; the same end rule applies there.
- Risk scan: no trigger applies. No new package, path, setting or environment variable.

## Outcome
Step 1 is in builds 0.0.10 to 0.0.12. Steps 2 and 3 are done in the code and the tests (2026-12-20); the tablet check is still open, so the status stays `doing`.

What changes for the owner: after a split, a cut or a merge of template panels, the old border is cleared right up to each new black line. No stub of it stays beside the line, and no white shows past the line.

- **Why page 19's marks were sized on the cells.** A mark is the border's thickness plus 8 px. The 4 px cells give that border 12 px (y 688..699, middle 694), which makes the 20 px marks at y 694 on page 19. Read to the pixel, the border is 9 px (middle 692.5), and the mark is 17 px. The merge on page 19 was planned by 0.0.10, before 0.0.12 read borders to the pixel ([[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]). The split was most likely planned before 0.0.12 too. On 0.0.12 a plan falls back to the cells only when the template's pixels cannot be read; the log then says `panel: native pixels unavailable`. A test now checks both cases: with the template's pixels the page-19 mark is 17 px at y 692.5; without them it is sized on the cells.
- **The pixel model** is `coversPixel` in `src/edits.ts`. A line W px wide covers the pixels of `linePixels` across itself. A white mark's ends are round. A black line's ends are flat and cover the end point's own pixel. The note's first model (the segment moved by half a pixel) holds for even widths only. For an odd width it gives one pixel too few, so the code moves the segment to the middle of the line's pixels: half a pixel for an odd width, one pixel for an even width.
- **Where each mark ends.** `markAlong` places each end of a mark along a border by the pixel model, row by row of the border. Each end clears the border up to the black line drawn after it, and one pixel under that line where it can. It never clears past the line's far edge, nor any pixel of a border that stays. The mark is the border plus 4 px on each side, as before. Only when no end fits is it made 2 or 4 px wider. `splitLines`, the cut ends of `cutLines` and `planMerge` use it.
- **What else had to change for the ends to fit.**
  - A split's new lines now reach the old border's outer pixel when that border was read to the pixel. Before, a line wider than the border ended on the border's middle. The round end of the mark then had border rows with no line beside it, and it could not clear those rows without clearing past the line.
  - A merge's closing lines now run from the upper border's top pixel to the lower border's bottom pixel, so they cover every row the marks clear.
  - A slanted cut gets a second white mark beside each slanted line, parallel to it. A mark along the border has a round end, which cannot follow a slanted line and left a wedge of the old border. The second mark clears that wedge.
  - Where the gap is too narrow for a mark along the border (12 px gap, 3 px lines), the mark lies across the border between the two lines, as before (`markOver`).
- **A defect found on the way, fixed here.** When a panel's border was read to the pixel with an odd thickness on one side and an even one on the other (page 19: 9 px at the top, 8 px at the bottom), the panel's middle lines fell on half a pixel on one side only. Grid then ended the new panels half a pixel short of the old border. The split drew a black line along the old bottom border instead of keeping it, and planned no white mark there. `placeCells` in `src/layouts.ts` now ends the last column and row on the panel's own edge.
- **Without the template's pixels** (cells only), the marks keep today's padding and still notch nothing. The ends cannot be exact there: up to 3 px of the old border may stay at a corner.
- **Tests**: `__tests__/whiteMarks.test.ts` (new, 36 tests). `__tests__/mergeLines.test.ts` and `__tests__/edits.test.ts` now expect the new line ends and read a mark's pixels with `linePixels`.

- **At Draw**, `drawPlan` in `src/supernote.ts` writes one line per planned line before its first device call. The drawing id is made first, so each line carries the full tag the line goes on the page with. A line the plan takes away gets a line of its own with its old tag. The texts come from `plannedLineLogLine` and `takenLineLogLine` in `src/plan.ts`:
  - `CPTIME plan: white mark cp1|k3x9a2|w1 (386,100)-(414,100), 14 px, 1344 units, colour 254`
  - `CPTIME plan: black line cp1|k3x9a2|b1 (774,707)-(774,1254), 10 px, 960 units, colour 0`
  - `CPTIME plan: line taken away cp1|aaaaaa|b2 (774,707)-(774,1254), 10 px, 960 units` (no colour: a line taken away is always one of this plugin's black lines)
- **When the main page opens**, `readOwnElements` writes one line per element with this plugin's tag, with the numbers as the device holds them. A number the device leaves out is written "none". The text comes from `ownElementLogLine`:
  - `CPTIME on page: cp1|k3x9a2|w1 (786,710.5)-(800,710.5), penWidth 1344, thickness 1344, penColor 254, numInPage 12, layerNum 1`
- Numbers have at most two decimals. A line with more than two points gets its count after the ends, such as "(3 points)".
- The tag ties the two kinds together: the plan line of `w1` and the page line of `w1` from the next opening give the planned and the stored size of the same mark.

## Handoff
**Done (2026-12-20).** The fix for the white marks (step 2) and TASK-0031 (Border width "Same as template") are built and tested: `npm test` 24 suites, 533 passed; tsc and eslint exit 0; the six shared files are identical. Grid also had a second defect, parts ending half a pixel past the panel's edge (`placeCells` in `src/layouts.ts`), now fixed. Neither change is on the Supernote: no device was listed by `adb devices`, so the tablet still holds 0.0.12. The change note is [[CHG-20261220-White-Marks-Clear-Old-Borders-To-The-Black-Line-And-Border-Width-Same-As-Template]]. Both tasks stay `doing`.

**Next.**
1. With the Supernote on USB, run `npm run install:device` and tell the owner the new version (0.0.13 if nothing else raised it).
2. The owner splits and merges template panels on a copy of a page and looks for stubs of the old border beside the new lines. His result ticks the tablet boxes of this task and TASK-0031.
3. The owner answers the three questions in [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]: R1, R2 or R3.
4. Still to be answered: are there panel templates in use with borders under 4 px?
5. The owner sends screenshots of his ruled, dotted and grid pages.

**Approaches set aside.**
- A mark of border + 2 px. Its round end overshoots 2.3 px, too much for a 3 px line. The mark stays the border plus 4 px on each side.
- Reading other plugins' tags to tell their lines from the user's. The Supernote hands each plugin only its own userData.

**Answered 2026-12-20:** page 19 is open on the tablet for reading. A ruled, dotted or grid page may count as empty, on condition that this brings no unforeseen problems. The same rule for panel lines must work in the other plugins, and it may not depend on `userData`, which the layers plugin showed to be unreliable for this.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-20 (user:owner)
> 2 questions
> 1. Which template lines count as panel borders, so that a ruled, dotted or grid page counts as empty (ISS-0003)? Decided: R1. Template ink counts only from a thickness of 4 px and a length of 48 px. Panel templates with thinner borders lose their panels. Three plugins change at once.
> 2. Are panel templates with borders under 4 px in use, or are 3 px panels turned into a template with Layer Tools? Decided: no, so R1 is safe on this point.

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
