---
type: "[[task]]"
id: TASK-0100
title: "A border ends on the middle of the border it meets, so no dot shows at a corner"
status: done
phase:
owner: unassigned
created: 2026-12-24
updated: 2026-12-30
source: ["Handwritten on a test page, 2026-12-24, with a circle where four panels meet", "Cockpit card 376e59faa4fb, 2026-12-24"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A border ends on the middle of the border it meets, so no dot shows at a corner

After this task, the corners of the panels on the note are clean: no black dot sticks out where two borders meet. Today a dot of about 15 x 14 px shows at a corner of 10 px borders. Each new border line will end on the middle of the border it meets, and the outer corner of a panel is then slightly rounded.

> [!note] Reported — 2026-12-24, handwritten on a test page
> The corners of the panels are not right.

A circle was drawn around the place where four panels meet.

## Why the dot shows
- **The Supernote draws a black straight line with round ends.** The line is exactly as wide as asked. Each end is a half circle that reaches about half the width past the end point. REF-0019 in supernote-plugins-common, "Which kind of line", says so.
- **The plugin plans as if the ends were flat.** It ends a border at the outer edge of the border it meets, so the half circle sticks out past that edge. Two such ends at one corner make the dot, 4 to 5 px past each edge.
- **The old belief came from [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]].** That measurement of 2026-12-20 looked only across the width of black lines. [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] and the comment above `coversPixel` in `src/edits.ts` said "flat ends" until this task corrected them.

Read on 2026-12-24 from a copy of the owner's note, page 12, where every border is 10 px wide. The note file holds the outline of each line as the Supernote drew it:

| What | x |
| --- | --- |
| Middle of the upright line b30 | 1007.46 |
| Right edge of b30, from its outline | 1012.0 |
| End point of the level line b31 | 1012.43 |
| Where the outline of b31 really stops | 1016.8 |

Page 7 of the same note has older 6 px lines. The one measured there also runs 2 to 3 px past its end points, so the round ends are not new.

The copy of the page, the reader `read2.py` and the screenshot `corner-big.png` were in a session's scratchpad (a temporary folder). That folder is temporary, so the numbers above are the record.

## The rule
**A new border line ends so that its round end reaches exactly the outer edge of the border line it meets, and no further.** The end point lies half the new line's own width before that outer edge. "Outer" means the far side, seen from the line that ends there.

| Case | Where the line ends |
| --- | --- |
| Both lines the same width | On the middle of the met line. This is the chosen way. |
| A 4 px line meets a 10 px line | 3 px past the middle of the met line |
| A 10 px line meets a 4 px line | 3 px before the middle of the met line, 1 px before its near edge |
| L corner (both lines end) | Each line follows the rule against the other. With one width, both end on the same point and the corner is one round of half the width. |
| T (the met line runs on) | The same rule. The met line covers the whole round end. |
| Four panels meet across gaps | Four separate L corners, one per panel. Nothing reaches into the gaps. |

**A wide line that meets a thin one needs care.** Its round end narrows before it reaches the thin line, so a small white notch can show at its two edges. For 10 px on 4 px that is about 1 px by calculation, and it grows with the difference. No opening may appear. Where the notch would open the panel's outline, closing the outline comes before the exact outer edge; write the case and its numbers in this note.

## Where the code sets an end
Line numbers are those of 2026-12-24, before any change.

| Place in `src/edits.ts` | What it does today |
| --- | --- |
| `coversPixel` (537) and `coverOf` (568) | The pixel model (which pixels a line covers). Black ends are flat, white ends are round. The two functions must give the same answers. |
| `rowSpanOf` (767), `endAtLine` (811), `endAtCrossing` (943), `besideSlant` (849) | Where a white mark stops beside a black line. They read the model, so they move when it does. |
| `splitLines` (1741), its `reach` (1776) | A Grid or Layout line ends on the outer pixel of a border that stays |
| `cutLines` (1993), its `ext` (2026) | The same for an added line |
| `reachOver` (2800) | The end of a line at a slanted or straight border, for a flat end |
| `planStyle` (3096; ends at 3182 and 3199) | A Border width or Border colour pick: from outer pixel to outer pixel. **The numbers of page 12 fit this rule:** 1007 + 5 = 1012 and 121 - 4 = 117. |
| `moveFacing` (3564) and the reach at 3609 to 3612 | The sides that follow a moved border |
| `quadSplitLines` (5971), its `endAt` | The ends on a panel with a slanted side |
| The closing lines of a Merge (`CloserPlan`, 7565; 8060) | They reach the outer edge of the facing borders |

This list came from reading, so search for more ends before changing any.

Other files that depend on the ends:
- `src/cutOutlines.ts`: `reachPast` and `spansFrom` (about 2532) accept a line only when it runs at least to the corner, less 0.5 px. A wide line on a thin one now stops earlier than that. It would silently fall back to planning on cells, which is slower.
- `src/fastWalls.ts` paints a level or upright line into the walls (the page as dark and light cells) as one rectangle, grown by half the width.
- `src/PlannedLines.tsx` draws a planned line through `lineBox`, half its width longer at each end, with square ends. A line that ends on the outer edge sticks out there too.
- `testing/bothWays.ts` and `testing/randomPlans.ts` compare planning on cells with planning on outlines.
- `__tests__/whiteMarks.test.ts` pins the flat ends of black lines ("A black line has flat ends"). That test states the wrong belief and has to change.

## White marks: what is known
- **They have round ends, and the model already says so.** [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] measured a 20 px white mark on page 19 on 2026-12-20: its round end matched the model within one pixel.
- **The code sends both the same way.** `lineGeometry` in `src/supernote.ts` gives every line pen type 10 and the type `straightLine`. Only the colour and the width differ.
- **The copy of the note cannot confirm it.** A search of all its pages on 2026-12-24 found black lines of this plugin on pages 7 and 12, and no white mark.

## What must not change
- Draw's rules for deleting an old line (its tag, and lying where the plan saw it), the lasso and the read-back. No device call in `src/supernote.ts` changes.
- How a line already on a page is read: at its real end points and with its real width.
- The files shared with other plugins, `src/pixels.ts` and `src/panels.ts` included.
- The number of lines a change plans. The choice below rules out extra lines.

## Definition of Done
- [x] **1. The model tells the truth first.** `coversPixel` and `coverOf` give a black line round ends: a half circle of half the width past each end point. A test pins this with the numbers of b30 and b31 above, and fails on the old model. White marks keep their round ends, and this note says how that was established from the code and from the copy of the note ("White marks: what is known", checked again by the implementer). **Evidence:** `__tests__/corners.test.ts`, "A black line has round ends": the line b31 ends at x 1012 and is dark up to x 1017 in its middle row, while b30 stops at x 1012. White marks: `lineGeometry` in `src/supernote.ts` (lines 364 to 377) was read again and gives every line the same pen and the type `straightLine`; only the colour and the width differ. The copy of the note was read again too: 32 black lines of 10 px on page 12 run 4.3 to 4.8 px past their end points, 17 lines of 6 px on page 7 run 2.1 to 3.1 px past, and it holds no white mark.
- [x] **2. A new line that ends at a border line of this plugin follows "The rule".** Tests cover the same width, 4 px on 10 px and 10 px on 4 px, each at an L corner, at a T and where four panels meet across gaps. In each, no black pixel lies past the outer edge of the met line, and the outline is closed. This note says what happens in each case. **Evidence:** `__tests__/corners.test.ts`, for seven pairs of widths, 4 on 10, 10 on 4 and 4 on 24 px among them. "What a corner looks like now" below has the numbers.
- [x] **3. Every other kind of end is looked at.** The table "Ends looked at" below has, for each, what was found and what was done. Nothing sticks out past a border, and no panel's outline has an opening. **Evidence:** the table "Ends looked at".
- [x] **4. White marks end where they did,** unless the truthful model shows a white round end that covers pixels of a border that stays, or leaves pixels of the old border that must go. If so, the old border going completely comes first ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]), and a border of the template or of the user's own drawing that stays is not eaten. This note records each case with numbers, or says that none was found and which tests looked. **Evidence:** one case was found, and "White marks" under Outcome describes it. `__tests__/whiteMarks.test.ts` (145 tests) and `__tests__/corners.test.ts` looked.
- [x] **5. Old drawings stay safe.** Tests with lines whose ends are the old ones (version 0.0.33 or earlier) show the same panels as before, find the lines as this plugin's, and let them be cut, merged, moved and removed. The diff touches none of Draw's rules for deleting an old line, the lasso or the read-back. **Evidence:** the last test of `__tests__/corners.test.ts` takes a page whose lines end where the plugin ended them before, and cuts, merges, moves, styles and removes on it. `src/supernote.ts`, `src/clear.ts` and `App.tsx` are not changed.
- [x] **6. The walls, the outlines and the picture agree with the new ends.** Panels stay closed, and taps and the selection find the same panels. Planning on cells and on outlines give the same answer: `npm test`, and `npm run both-ways` with 300 seeds. No kind of change falls back to cells that did not before. The picture on the working page shows closed corners with nothing sticking out. **Evidence:** `npm run both-ways`, 300 seeds, 0 with a difference. `__tests__/corners.test.ts` compares cells with outlines for seven pairs of widths, on lines of this plugin and on a template, with no step on the cells, and checks that the boxes of the picture close each corner and reach the outer edge exactly. "How it was compared" has the counts of steps on the cells.
- [x] **7. No press gets slower.** `npm run speed:tablet` ran before the first change and after the last one, and both sets of figures are in this note. **Evidence:** "Speed" below.
- [x] **8. The notes say round ends.** [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] and the comment in `src/edits.ts` are corrected, and there is a change note. [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: draw a page of panels and look closely at a corner, at an L-shaped merge and at a T where a line meets a border, once with a 10 px and once with a 4 px border. **Evidence:** [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]], the comments in `src/edits.ts`, step 28 of [[TST-0010-One-Working-Page-On-Device]] and the change note `docs/changes/CHG-20261224-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets.md`.
- [x] **9. All checks pass:** `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` sets named in `CLAUDE.md`, and `bash tools/scripts/validate-docs.sh`. **Evidence:** after the build of 0.0.35, `npm test` gave 63 suites with 1889 passed and 0 failed; `npx tsc --noEmit` and the eslint command reported nothing; every shared file was `cmp`-identical with its source (`src/PanelPicker.tsx` was copied again from supernote-perspective-guides at 14:11, where it had changed at 13:44); `npm run both-ways`, 300 seeds, started after the last edit of `src/edits.ts`, had 0 differences; `validate-docs.sh` passed at close-out.

### Ends looked at
Looked at on 2026-12-24 in the pixel model (the plugin's own rule for which pixels a line covers). "Past" means past the outer edge of the border that is met.

| End | Found | Done |
| --- | --- | --- |
| At a border of the template that stays | A T ran to the border's last pixel and stood out half its own width past it: 5 px for 10 px, 2 px for 4 px. | The end lies half the new line's width before that last pixel. Tested for seven pairs of widths, straight, slanted and as a Grid: 0 px past it. |
| At a border of the user's own drawing that stays | The same dots. A straight level or upright line is known to the pixel. A freehand border is known only from the page's 4 px cells. | A straight line: the same rule, tested for seven pairs of widths, 0 px past it. A freehand border: the end lies half the difference of the two widths past its middle, reckoned from the cells, so it may be a few px off. |
| At the page edge | A side pushed to the edge of the page runs to the last pixel of the page. Its round end falls off the page. | Not changed: nothing can stand out there. A move to the edge would have left a 3 px stub of the old line under a wide side with the new ends; it is no longer planned, and a test covers it. |
| At the margin | On a page with no panels every new panel gets four lines of its own, so an end at the margin is an L corner. | As an L corner: both lines end on one point. Grid 2 by 2 at 4, 6, 10 and 24 px: 0 px past the outer edge. |
| At a gap | Four panels that meet across gaps are four L corners. The dots reached 4 to 5 px into the gaps with 10 px borders. | As an L corner: no black pixel lies in a gap, and each panel is closed. |
| The ends of a slanted line, and of a line that meets a slanted one | The end was reckoned for a flat end, seen across the slant (`reachOver`). | The round end now touches the far edge of the border it meets. Looked at pixel by pixel: nothing lies past the panel's outer edge and there is no opening. |
| The longer or shorter sides when a border moves | Sides drawn longer or again ran to the outer pixel of the moved border. | They follow the rule against the moved border and the borders that stay. Moves of 30 and 40 px, and a slant, were tested at 4, 6, 10 and 24 px. |
| The joined outline of a Merge, an L shape too | The outline of panels drawn by the plugin, and the short lines that close a gap on a template, ran to the outer pixel. | They follow the rule. At the bend of an L both lines end on one point. Tested for seven pairs of widths, on the plugin's own lines and on a template: joined, closed, 0 px past. |

## Steps
- [x] Run `npm run speed:tablet` and write its figures here, before any edit. The work so far is not committed, so the old figures cannot be measured later.
- [x] Write the failing tests: the model, then the corners.
- [x] Change the model. Look at what the white marks do now, before any line end moves.
- [x] Move the ends, one place of the table at a time, with `npm test` after each.
- [x] The outlines, the walls and the picture; then `npm run both-ways`.
- [x] Fill in "Ends looked at", the figures and the notes of box 8.

## The decision
Which corners should a panel have? Decided on 2026-12-24 (cockpit card 376e59faa4fb; the question is in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Decision record"):

> Slightly rounded corners. Each border ends on the middle of the one it meets, so nothing stands out. The outer corner is rounded by half the width of the border, 5 px for a border of 10 px. No line is added, and nothing else has to be tried on the tablet.

## Assumptions the owner can overrule
1. **An old page keeps its dots until its borders are drawn again.** Opening the plugin repairs nothing by itself. A Border width or Border colour pick draws the sides of the selected panels again, once the pick differs from what they have.
2. **Where two widths meet, "nothing sticks out" goes before "on the middle".** The decision names the middle, which is exact only for equal widths.
3. **The picture on the working page shows a corner square instead of rounded.** The page is shown smaller there, so the rounding is about 2 screen units on a 10 px border. The corner is closed and nothing sticks out.
4. **After a Border width pick to a thinner width, a line of a panel that was not selected may stand out.** It still ends for the old, wider border: 3 px past the new one for 10 px to 4 px. Only the sides of the selected panels are drawn again, as decided in [[TASK-0088-A-Border-Width-Pick-On-One-Panel-Changes-Panels-That-Are-Not-Selected]]. A pick on that panel puts it right.
5. **A Merge that joins an old line of the plugin keeps that line's old end.** The dot at that end stays until the border is drawn again.
6. **Beside a wide new line, a white mark may take up to 2 px off the corner of the old border.** The corner is then a little rounder. The other choice was to leave a few pixels of the old border standing in the gap.

## Outcome
Built on 2026-12-24. On paper the corners are clean: nothing stands out past a border, at any of the widths tested. The owner still has to look at them on the Supernote (step 28 of [[TST-0010-One-Working-Page-On-Device]]). Installed as version 0.0.35 at 14:15 on 2026-12-24.

### What a corner looks like now
Counted in the pixel model, for lines of one width and for two widths that meet.

| Place | 10 px borders | 4 px borders |
| --- | --- | --- |
| An L corner, and the bend of an L-shaped merge | 0 px past the outer edge (5 px before). 5 of the 100 pixels in the corner square stay white: that is the rounding. | 0 px past (2 px before). 1 of 16 pixels stays white. |
| A T where a line meets a border that runs on | 0 px past, no notch | 0 px past, no notch |
| Four panels that meet across gaps | Four L corners, no black in the gaps | The same |

- **A 4 px line on a 10 px border** ends 3 px past its middle, with no notch.
- **A 10 px line on a 4 px border** ends 3 px before its middle. The notch the note expected is 0 px: the round end is still full width where it meets the thin border's near edge.
- **A 24 px line on a 4 px border** ends 10 px before its middle. Two small notches stay beside the round end, together 16 pixels, at most 5 px deep. They open nothing, because the round end covers the whole width of the thin border.
- No case was found where closing the outline had to go before the exact outer edge.

### White marks
- A white mark that stops at a new black line now stops at that line's round end. Its end moved by up to about 2 px, and it is sometimes 2 px narrower or wider than before.
- Where no end point clears the whole old border without touching the pixels beside the round end, the mark may clear up to 2 of those pixels (`atCorner` in `markAlong`). This happens beside wide lines, 10 and 24 px in the tests. Without it, pixels of the old border stayed in the gap.
- The marks of a Merge end where they did.
- No mark takes anything off a border that stays, other than those corner pixels.

### Number of lines
Over 300 random plans the old and the new code gave the same number of lines, the same messages and no more steps on the cells in 283. In the other 17 the plans differ because of the page, not because a border needs more lines: a dot no longer joins two borders that lie close together, so the plugin finds other panels there, or a border measured only from cells is read slightly differently.

### How it was compared
- `npm test`: 62 suites and 1825 tests before, 63 suites and 1889 tests after, all passed.
- `npm run both-ways`: 300 seeds, 0 with a difference, in 1609 s, run on the final code.
- Steps worked out on the cells over those 300 random plans: 2090 before, 2081 after, with no new reason among them.

### Speed
`npm run speed:tablet`, in ms as the tablet would take, before the first edit and after the last one. The Mac was busy during both runs, so a difference of 10 to 30 ms is chance. To check that, the old and the new code were also run in turn, six times each: the sum over all presses was 15,601 ms with the old code and 15,459 ms with the new. No kind of press went from outlines to cells.

| Press | Before | After |
| --- | --- | --- |
| New page with a ruled template: first line | 110 | 120 |
| the same: move the oldest line | 180 | 180 |
| The owner's page: first line in a slanted panel | 360 | 340 |
| the same: second line | 210 | 200 |
| the same: move the oldest line | 420 | 390 |
| the same: Border width, a panel selected | 120 | 120 |
| the same: Border colour, a panel selected | 110 | 100 |
| the same: merge across a level gap | 160 | 150 |
| the same: merge across the slanted cut | 370 | 380 |
| the same: merge into an L | 140 | 140 |
| the same: move a level border | 490 | 490 |
| the same: move the slanted border | 840 | 850 |
| the same: Border width, nothing selected | 680 | 690 |
| the same: Border colour, nothing selected | 450 | 440 |
| the same: Gaps, nothing selected | 460 | 460 |
| the same: Start again | 190 | 190 |
| Six panels: first line | 60 | 60 |
| the same: merge across a level gap | 220 | 210 |
| the same: merge into an L | 190 | 210 |
| the same: move a level border | 410 | 390 |
| the same: Border width, nothing selected | 110 | 70 |
| Seven cuts: slanted line across both halves | 480 | 490 |
| the same: level line through three panels | 550 | 560 |
| the same: level line through two panels | 520 | 550 |
| the same: Border width on one panel | 430 | 440 |
| Panels of this plugin: first line | 50 | 60 |
| the same: move the oldest line | 110 | 120 |

### Files changed
`src/edits.ts`, `src/cutOutlines.ts` (which lines count as a panel's side, now that a wide line stops earlier), `__tests__/corners.test.ts` (new), and the expected ends in `__tests__/whiteMarks.test.ts`, `edits.test.ts`, `mergeLines.test.ts` and `screen.test.tsx`. `src/fastWalls.ts`, `src/stepWalls.ts`, `src/PlannedLines.tsx`, `src/requests.ts` and `src/shapes.ts` needed no change.

## Notes
- Impact: no `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. The task corrects a finding of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], and `splitLines` reaches the outer pixel because of that finding.
- Risk scan: no trigger applies (no dependency, setting, path or long step). [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] already covers the hazard and is corrected in box 8.
- With Draw as "Template" the Supernote itself makes the picture from the drawn lines, so its corners get rounded too. A page with such a template must still read as the same panels.
- [[TST-0010-One-Working-Page-On-Device]] is the check that gets the new step, because it looks at the drawn note from close by. [[TST-0012-Panel-Outlines-On-Device]] stays as it is.

## Handoff (2026-12-24, stopped for the owner)

**Done:** New border lines end so that no dot stands out at a corner, and the pixel model has round ends. It is installed on the Supernote as version 0.0.35 (14:15 on 2026-12-24). All boxes of the Definition of Done are ticked, and the change note is `docs/changes/CHG-20261224-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets.md`. Nothing is committed; the work is in the working tree.

**Next:** The owner has not seen a corner on the tablet, so this task stays `doing`.

**Decided** (cockpit card 376e59faa4fb):

> Slightly rounded corners, as under "The decision" above.

**Ruled out:** nothing beyond what "White marks" and "Assumptions the owner can overrule" record.

## Next Actions
- The owner draws a page of panels with 0.0.35 and walks step 28 of [[TST-0010-One-Working-Page-On-Device]].
