---
type: "[[task]]"
id: TASK-0172
title: "No thin line of an old border stays in an opening"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2026-12-29"
source: ["Seen by the agent on the screenshot of 2026-12-29, 20:32, after a Draw with Template in 0.0.54"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0171-Smooth-Icons-And-An-Arrow-In-The-Middle-Of-Its-Button]]","[[TASK-0152-The-Picture-Check-Allows-The-Edge-Of-An-Old-Border]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# No thin line of an old border stays in an opening

## What is seen
After a Draw with "Template", a grey line 1 pixel thick stays in some openings, where the soft edge of the old border was. On the screenshot it lies directly under the place of the old border, across nearly the whole opening. The white mark that covers the old border is one pixel short on that side. Other openings of the same page are clean or show a much paler trace.

## Done when
- [x] The cause is known, with the numbers of the border, its soft edge and the mark.
- [x] A failing test first: the picture of a page like this one, in pixels, with no ink left in the opening.
- [x] No line is left with "Template", at level, upright and slanted cuts; with "Layer" too, where white covers an opening.
- [x] The white takes nothing of the borders that stay and nothing of the user's drawing, and the check before the old page is removed still holds.
- [x] Works on a page of 1920 × 2560 and of 1404 × 1872 pixels.
- [x] The owner sees it on the Supernote. Ticked on a measured screenshot, not on a report about grey lines: see "Seen on the Supernote".

## Seen on the Supernote (2026-12-30, 1.0.0, versionCode 59)
A screenshot of the Manta at 08:39, taken after test 6 was repeated, was read in pixels by the agent. In the two left panels, away from their borders, no pixel is darker than 254 (white is 255). A slanted border had been moved twice over an old template there, and nothing of the old slanted border shows. The log says "picture made from a small note", so the picture was made with the wider white. The agent was asked to check the screen. The report named a step in a border ([[TASK-0182-New-Border-Pieces-Lie-Level-With-The-Border-They-Join]]) and no grey line.

This is one page and one slanted move. A level or upright old border redrawn in the same place, and "Layer", were not looked at this way.

## Cause

The grey line is the border's own soft edge, which the white mark stopped one pixel short of. It happens to borders 8 px thick. Borders 9 px thick came out clean.

- The old border under the line at y 659 has black ink on pixel rows 651 to 658, a grey row of shade 145 on row 659 and a pale row of 233 on row 660. Above it lie rows of 170 and 242.
- The plan measured 8 px and asked for a 10 px white mark at y 654. By the plugin's pixel model that mark covers rows 650 to 659.
- The Supernote painted less. On the screenshot of 20:32 the 10 px marks planned at y 654, 1295 and 1899 stop one row short, and leave shades 145, 143 and 172. The 11 px marks at y 692 and 1862 reach past the soft row and leave 251 and 246.
- The log of that Draw shows why the pixels move. The sticker was placed by a whole-pixel box while its lines needed 70.42 px, and the lines of the upper half were read back 1 px high.
- The soft edge comes from the template this page started with (suspected on 2026-12-29 and confirmed on the screenshot): its borders fade over 2 to 3 pixels (level: 242 170 53 6 0 0 0 0 0 29 145 233; upright: 250 201 85 2 0 ... 0 20 107 216). Lines this plugin drew are sharp, one pale pixel and then black, so they leave no grey line. The template's pale blue lines at x 160 and 1830 are its own and no panel border, and stay.
- The measure of the border was right, and so was the mark by the model. An even-width line has no middle pixel, and on the device it ended a pixel above where the model says.

## Outcome

Every white mark over an old border is now an odd number of pixels wide: the border and 1 px on each side, and one pixel more when that is even (`whiteMarkWidth` in `src/edits.ts`). This holds for splits, moved borders, Merge, Border off and Border width picks. A mark along a slanted border over an odd thickness is 4 px wider than the border (`slantedMarkWidth`), because its whole-pixel ends can put it 0.6 px off the middle.

With "Template" the marks go into the background picture, under all drawing, and with "Layer" no white goes inside a panel, so the extra pixel reaches only template ink beside the old border. Marks an earlier version laid are not recognised by their width, so they work as before.

Tests, all on synthetic pixels:

- `__tests__/softEdges.test.ts` (new): move, Merge, Border off, width pick and slants of 2 to 35 degrees over 8 and 9 px borders on 1920 x 2560 and 1404 x 1872. One far pixel of the soft edge may stay on a slant.
- `__tests__/openingEdges.test.ts` (new): the four openings of a cut, also kept by the rule of "Layer". With the old widths 32 of the 44 tests of these two files fail.
- `__tests__/whiteStrip.test.ts`: the white may now reach 2 px past the old dark ink (was 1), and no border that stays may lose a pixel.
- `__tests__/whiteMarks.test.ts`: a slanted mark may reach 2.6 px past the old border (was 2.1), and 9 px at a corner of a thin one (was 7). It still cuts no notch into a border that stays.
- `PageCompareShadeTest.kt`: the check before the old page is removed passes a wide mark over a soft fade when the two pictures differ by a row at its edge, and still finds a lost stroke.

Not proved:

- Nothing was tried on a Supernote. How it paints slanted white lines, and upright ones, was not measured.
- The Kotlin check was run on made-up pictures, not on pictures a Supernote made.

## What the first try showed (2026-12-29, 21:59, version 0.0.56)
A Draw with "Template" was made on the page with the soft borders: a moved border, one upright cut and one slanted cut. The screenshot after it, read in pixels:

- **Clean:** the old place of the moved border (y 1253 to 1302 is 254 everywhere) and both openings of the slanted cut (the palest trace is 246).
- **Not clean:** a line 1 px thick of shade 214 at y 93, from x 167 to 1824, 2 px under the top border of the first row. That border was drawn again by a Border colour pick on the selected panels, 8 px wide at y 88. Its 11 px white mark should cover rows 83 to 93 and covered 82 to 92.
- **Why:** the lines needed a shift of 74.41 px and the sticker was placed at 74, a whole pixel. Everything lies about 0.4 px too high, so 1 px of room is not enough at an unlucky place. An odd width alone does not mend that.

- [x] The white reaches far enough when the sticker lies up to half a pixel off in any direction and the Supernote rounds one pixel the wrong way. A failing test first, with this border, this mark and the shift of 0.41 px. (In the picture of a template only, on made-up pixels; see "Built 2026-12-30".)

**Tried and taken back (2026-12-29, about 22:12).** One more pixel of white on each side (marks of 13 px over an 8 px border) breaks more than the white. After a Border colour pick on a line of the user's own held over two rows, the next tap finds no line there, because a panel beside it no longer reads as closed (`heldRows.test.tsx`, `heldPicks.test.tsx`). Other tests also showed a new white strip 3 px past the old ink, and slanted marks reaching up to 3.3 px past a border. The likely place is the geometry of the mark's ends (`markAlong`, the 1 px cap marks), which is fitted to today's widths. So nothing of it is in the code. Ways left: make the extra pixel only for marks over template ink, after finding why a panel opens, or move the plugin's lines by the fraction the sticker is off. The second was not simple: the shift is only known after the sticker is placed.

**Looked at and not built (2026-12-29, about 23:00): widen the mark only where it is painted.** The idea was to keep the plan as it is, send Draw a mark 1 px wider on each side and 1 px shorter at each end, and count on nothing reading it again. Marks are read again. With "Add an empty page", and after a "Template" run that stops once the lines are in, the lines and marks stay on the page's panel layer, and the next opening reads them. A check on a made-up page showed what that read gives: two rows of two panels drawn by the user, borders 8 px, a Border colour pick on a line held over both rows. With the marks as planned the four panels are found. With the marks 2 px wider and shortened, no panel is found at all. So no code changed. A mend would first have to make the reading of a page stand a wider mark.

**Next idea (2026-12-30):** widen the white only in the small note of one page from which the picture of the template is made. Those marks never stand on the user's page, so nothing reads them again: not after "Add an empty page", and not after a run that stopped halfway.

**Built 2026-12-30.** The white marks are now 1 px wider on each side in the small note of one page from which the template picture is made, and nowhere else. The user's page, the plan and the plugin's picture keep today's widths.

- The function is `widerMark` in `src/template-run.ts`. It widens a white mark over a border (5 px or more in sight, 3 px or longer) and takes each end in by 1 px. Caps and wedges of 2 px, white gap lines and every mark of a plain white template stay as they are.
- A wider mark covers every pixel the old one covered. Past its ends it reaches no further than the old one, except by one pixel of the grid at the tip of a mark at about 45 degrees.
- The lines go into the small note with `insertElements`, so no sticker shifts them there. The marks are already a pixel off on the page, where they are read from.
- The check before the old page is removed needed no new rule. The pixels the new template lacks are the soft edge beside a white mark, which the check already allows (`PageCompareShadeTest.kt`).
- When the small note fails and the whole note is copied instead, the marks keep today's widths.
- Until [[TASK-0181-The-Small-Note-Takes-The-Wider-White-Marks]] the wider marks were left out on a Supernote whenever a mark to be widened was read from the page, that is in every picture over an old template with such a mark on the page: the small note was refused for the mark's thickness and box, and the whole note was copied. Only marks still planned for a template saved by name kept their wider width.
- Tests: ten in `__tests__/templateRun.test.ts` (all failed before the change) and one in `PageCompareShadeTest.kt`.

Not proved: nothing was tried on a Supernote. A template whose soft edge has a row of exactly 157 or 201 (the two grey pens) 1 px past the old white, or that has a second thin line of its own there, would now fail the check, and both pages would be kept.

## Handoff
- **Tried (21:59):** see "What the first try showed". One faint line is left; the mend goes into the next version, after TASK-0173.
- **Done (2026-12-29, 21:30):** built and tested, 3948 tests pass (76 s on a busy Mac), both-ways 300 of 300. The next version also has a log line for the keyboard (TASK-0168).
- **Installed:** 0.0.56 is in `MyStyle` since 21:38 on 2026-12-29. The yes of card 1b3e3bb2fd07 is used up.
- **Next:** The owner tries steps 88 and 89 of TST-0010, and a screenshot of the page after Draw to compare the pixels.
- **Suspected (21:14):** the grey line comes from the background template these panels were started on. That is right; the mend makes the white cover that soft edge.
- **Set aside:** a wider mark for new cuts only, because a moved border and a Merge leave the same line.
- **Later:** `npm test` takes 70 to 86 s and both-ways 212 s while the Mac is busy; time them on a quiet Mac and make the slow files quicker if they are still over the limits.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is version 0.0.56 copied to the tablet? It lays the white over an old border 1 to 2 pixels wider, to leave no thin grey line.
> Decided: install 0.0.56. The wider white covers the soft edge of the borders of a template.
