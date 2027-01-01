---
type: "[[task]]"
id: TASK-0207
title: "A slanted line lines up with the slanted lines beside it"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["Chat, 2026-12-31, on 1.0.5"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]]", "[[TASK-0202-Snap-Works-On-A-Line-Over-Several-Rows]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A slanted line lines up with the slanted lines beside it

A slanted line snaps so that it runs on in one straight line with the slanted line above or below it, and a slanted line moved by its middle snaps too.

Reported 2026-12-31 on 1.0.5, with a screenshot: a slanted row moved by its middle does not snap, over one panel or several. A slanted line that snaps to other slanted lines is no longer in line with them, and a tap then selects the whole line wrongly; this is thought to be a regression. Required as well: no crosses where a snap point meets a border, since the border itself shows the place.

## What the screenshot showed
A landscape page of 2560 × 1920 px with three rows, each cut by a slanted line of about 13.6 degrees, gap 37 px. The middle piece stood about 18 px to the right of the line through the top and the bottom piece. The tap held the top and the bottom piece as one line and left the middle one out, although the held line ran through its gap.

## Causes
1. **The wrong place.** A slanted line can go onto the line of a slanted gap beside it, or put an end on the end of that gap (`snapSlanted` in `src/edits.ts`). The second takes the same x as the end of the gap. The two rows lie a gap apart, so on a slant the same x is not in line. Until 1.0.4 only the two ends of the whole line did this. Since TASK-0204 the ends of every piece and of the gaps of every row do, so the wrong place wins far more often. An end that is dragged knows only this wrong place.
2. **The middle grip.** For a slanted line it knows slanted gaps and corners only. The parts ¼, ⅓, ½, ⅔ and ¾ are marked at both ends of the line, but only a dragged end takes them.
3. **The whole line.** `inLineWith` in `src/outlineHeld.ts` asks whether a panel lies between two pieces (`panelBetween`). A piece that is out of line by less than half its gap has no panel there, so it is passed over.

## What is built
1. **In line:** the end of a slanted gap counts as the place where the line of that gap, carried on, meets the border the held end lies on. So an end, a piece or the whole line comes in one straight line with it. This holds for a line that then leans like the gap, within 3 degrees. A line that does not, such as a level line that meets a slanted gap, still takes the end of the gap. For a straight gap nothing changes.
2. **Middle grip:** a slanted line moved by its middle, over one panel or several, snaps when either of its ends reaches one of the marks at that end. The slant stays.
3. **Whole line:** pieces are held as one only when every cut between them is in line too. A cut that is out of line ends the line, as a panel that is not cut does.
4. **No crosses.** Corners and gap ends still take a line; the border there shows it. The short marks stay. The ring and the black label at the place Snap took stay too.
5. **Grey of a slanted selected panel:** the screenshot shows thin white and darker lines in it. The strips it is painted with overlap or leave a gap after rounding to the pixels of the screen. They must join, as `joinRects` in `src/PanelPicker.tsx` does it.

## Definition of Done
- [x] A test with the page of the screenshot: the middle piece moved by its middle, and by an end, comes in line with the pieces above and below within 1 px, and the three are then held as one.
- [x] With the middle piece 18 px out of line, a tap on the top piece holds the top piece alone.
- [x] A slanted line in one panel and one over three rows, moved by its middle, snaps with either end to each mark at that end.
- [x] Every place that is marked is taken by the grip it is marked for, and no cross is drawn.
- [x] The grey of a slanted selected panel has no lines in it, checked on painted pixels at the scale of the Manta.
- [x] `npm test`, `npm run both-ways`, tsc and eslint show nothing new. Evidence: run on 2026-12-31 with TASK-0208 on top: 4473 of 4473 tests, both-ways 300 of 300 plans with no difference, tsc clean, eslint warnings only.
- [~] The owner sees it on the Manta. So far, on 1.0.6, 2026-12-31: the snapping of slanted lines works, and so does the selection. The grey is right too, but the page still ends up a little wonky now and then. That was to be tried again with 1.0.7, so it stays open. (2027-01-01: the page that "ends up a little wonky" has not been reported or seen again in 1.0.7 to 1.0.15, and nothing shows that it is gone. The rest was seen and was good; this one part is left open knowingly and named in the release note.)

## Outcome
A slanted line now lines up with the slanted lines above and below it, a slanted line moved by its middle also takes the marked parts, and the crosses are gone. Nothing was tried on a tablet.

All three causes above were reproduced before the change. A pen dragged across the middle piece could land on "corner" places 9 to 10 px beside the true line, and a tap on the top piece held the top and bottom piece while the middle one stood 18 px off.

The grey is snapped to whole screen pixels strip by strip (`shadeAt` in `src/MainPagePicture.tsx`). `joinRects` was not used: it lets strips overlap by a pixel, and the grey is see-through, so an overlap would show as a darker line. A last dash shorter than the dash is wide is left out.

Two known differences were added in `__tests__/outlineCompare.test.ts` (seeds 28 and 45 with gaps, seed 28 with shared borders): the middle grip now takes the parts at either end, which the older way of working the plan out does not know. Seed 32 was added to the shared-border cases to keep their number of presses.

## Handoff
The owner has not seen this on the Manta. The grey fix is checked only with the test's own painter, which rounds edges itself. On the screenshot's page the part "two thirds" takes over from the gap once the middle grip is more than about 52 px from the line.
