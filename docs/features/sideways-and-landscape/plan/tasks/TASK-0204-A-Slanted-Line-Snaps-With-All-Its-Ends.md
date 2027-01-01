---
type: "[[task]]"
id: TASK-0204
title: "A slanted line snaps with all of its ends"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["Chat, 2026-12-31, on 1.0.4"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0202-Snap-Works-On-A-Line-Over-Several-Rows]]", "[[TASK-0148-Slanted-Lines-Snap]]", "[[TASK-0161-A-Straight-Line-Snaps-To-The-End-Of-A-Slanted-Gap]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A slanted line snaps with all of its ends

Required 2026-12-31: a slanted line across several panels snaps at both of its ends, or at all four if there are four. A review and a suggestion were requested.

## What it does today
Read from `snapSlanted` and `snapGripAngle` (`src/edits.ts`) and `slantPlaces` (`src/outlineSnap.ts`), not tried on a tablet.
- **Two ends count,** the top end and the bottom end of the whole line. Over two rows it has four: each row has a top end and a bottom end of its own. The two at the gap between the rows do nothing.
- **An end snaps** to a corner of a panel or the end of another gap, from 24 px.
- **The whole line snaps** onto a slanted gap beside it that leans alike, from 64 px, when it is moved with the middle grip.
- **The angle snaps** to straight, 15, 30, 45 degrees or the angle of another slanted border, when an end is dragged.
- **No end snaps to the middle, thirds or quarters** of the side it lies on. A straight line does.

## Suggestion (not decided)
![[2026-12-31-slanted-line-ends.png]]

1. **All ends count:** two for each row or column the line runs through, so four over two rows. Each snaps to a corner or the end of another gap, from 24 px. With the middle grip the line moves until that end is there; with an end grip it turns about the end that stays.
2. **The end that is dragged also snaps to the middle, thirds and quarters** of the side it is on, from 24 px at most.
3. **Only the dragged end gets these fractions.** With every end pulling to every fraction a slanted line would jump almost everywhere.
4. **The nearest place wins,** as now. An end on a place comes before a round angle, as now.

## The snap places are shown (suggestion, not decided)
Asked on 2026-12-31: how does the user see which end snaps, and to what? Suggested with it: show the snap places in the panel itself, as thin lines and crosses, and the margin too. Also asked: do the thirds, quarters and so on go by the size of the panel or of the page?

![[2026-12-31-snap-marks.png]]

- **The parts are parts of the panels, not of the page:** of the space the line can move in, from the border at one side of it to the border at the other. So the marks belong to the selected line, and cannot be shown for the whole page at once: every panel has its own nine.
- **When:** while a line is selected and Snap is on. A new line gets them when the pen comes down, since only then it is known which panels it cuts.
- **Straight line:** short thin lines at both ends of the line's space, the middle one longer, with ¼ ⅓ ½ ⅔ ¾ beside them where there is room. The gap of another row it can line up with is marked the same way.
- **Slanted line:** thin lines for the parts of the side the dragged end is on, small crosses for corners and the ends of other gaps.
- **Outer border:** a thin dotted line for the margin, and one for each border it can line up with.
- **What it snapped to:** a thick cross with a ring at the end that snapped, for a slanted line. A straight line turns solid black, as now.
- **Thin and dotted** so that no mark looks like a border. They are on the plugin's picture only, never on the note.
- **They come from the list Snap itself uses** (`borderPlaces`, `slantPlaces`), so what is marked is what snaps, and they are painted once when the line is selected, not while the pen moves.

## A second suggestion and three sheets of mock-ups (2026-12-31, not decided)
Suggested: the margins are dotted lines that run to the sides of the page and are always on. The panels show their marks as proposed above, but how that looks is not known yet, and not every mark is needed, nor the distances. Required: the current horizontal or vertical pixels and the angle show near the place that is dragged, not in the section with the details. If that works well, the detailed rows for x, y, left, right and angle could go altogether. Mock-ups of the options were requested before anything is built.

![[2026-12-31-margin-and-snap-marks.png]]
![[2026-12-31-numbers-beside-the-pen.png]]
![[2026-12-31-instead-of-the-number-rows.png]]

This replaces the marks suggested above.
- **Margin:** four dotted lines, always there, from one side of the page to the other. A border that lies on the margin covers them.
- **Marks:** short thin lines at ¼ ⅓ ½ ⅔ ¾, with no numbers, and only for the selected line while Snap is on. For a slanted line crosses at corners and ends of other gaps as well.
- **Fewer places:** Snap also takes the fifths today. They have no mark in the sheets, so they would go, or a line would snap where nothing is marked.
- **Label:** X for an upright line, Y for a level one, and the angle, left of the line and a little above the pen. Where there is no room it goes to the right or lower. It turns black when Snap took the line, and the mark gets a ring. The label stays after the pen is lifted.
- **The five rows:** kept until the label has been tried. Then one row "Line" with − and + in their place, which steps what was held last, the line or one of its ends. Without any − and + not every pixel can be reached: one screen pixel is 1.7 px of the page on a Manta held sideways (802 units for 2560 px, 1.875 pixels to a unit) and 3 px on an upright Nomad (311 to 341 units for 1404 px). What goes is stepping the angle by whole degrees; an end still snaps to 15, 30 and 45 degrees.
- **Grid** needs its rows Columns and Rows, so those stay while Grid is used.

## What is built for 1.0.5 (option 1, decided 2026-12-31)
1. **Margins:** four dotted lines at the margins of this page, always shown, each from one side of the page to the other. They are under the borders. On a page without panels they take the place of the dashed frame; a tap there still selects the area inside the margins, and the selected area still shows grey.
2. **Marks:** short thin lines without numbers at every place Snap takes for the selected line, at both ends of the space it can move in, only while a line is selected and Snap is on. A new line gets them when the pen comes down. For a slanted line: the parts of the side the dragged end is on, and crosses at corners and ends of other gaps. Before a drag, the sides of both ends show theirs.
3. **Snap** takes ¼ ⅓ ½ ⅔ ¾ and no fifths any more. Gaps, margins and other borders stay as they are.
4. **All ends** of a slanted line over several rows or columns snap to corners and ends of other gaps, from 24 px. The end that is dragged also takes the parts of its side, from 24 px at most. The nearest place wins; a place comes before a round angle, as now.
5. **Label:** X for an upright line, Y for a level one, and the angle, while the pen drags and after it is lifted, as long as the line is selected. It stands left of the line and a little above the pen; without room there, to the right or lower. It never covers the point that is dragged and takes no touch. Dragging an end shows the X or Y of that end. Black while Snap holds the line, and the mark it took gets a ring.
6. **The five number rows stay** until the label has been tried.

Everything is on the plugin's picture only, never on the note.

## Definition of Done
- [x] It is decided what is built. Evidence: card 0824377b7dd9, option 1.
- [x] Tests for two and three rows, upright and level: each end on a corner and a gap end, both grips. Evidence: `__tests__/snapMarks.test.tsx`.
- [x] The dragged end takes the fractions; the pen and the release agree. Evidence: `__tests__/snapMarks.test.tsx` and `__tests__/slantSnaps.test.tsx`.
- [x] Every mark is a place Snap takes, and every place Snap takes has a mark; the marks go when Snap is off or no line is selected. Evidence: `__tests__/snapMarks.test.tsx`.
- [x] The marks look right on the three models, upright and sideways. Evidence: pictures drawn in Chrome from the page's own component tree, in the three window sizes both ways; not seen on a tablet.
- [x] `npm test`, tsc and eslint show nothing new. Evidence: `npm test` 188 suites, 4458 tests passed (75 s on a busy Mac, over the 60 s limit); `npm run both-ways` 9588 comparisons, 0 differences; tsc clean; eslint 0 errors and no new warning; `npm run build:plugin` built.
- [x] The owner sees it on the Manta (steps 14 and 15 passed, 2027-01-01 with 1.0.11).

## Outcome
The picture now shows where the selected line can snap, and a label beside the pen says where the line is and at what angle. Built for 1.0.5 and not tried on a tablet.

- Dotted lines mark the four page margins. They take the place of the dashed frame of an empty page.
- While a line is selected and Snap is on, short marks show every place Snap takes.
- Snap takes quarters, thirds and the middle. The fifths are gone.
- Every end of a slanted line over several rows snaps to a corner or a gap end from 24 px.
- A place wins over a round angle, so an end dragged to nearly straight can end up 1 px slanted on a place.
- Where the comparison with the older way of working out a plan now differs, the reason is written in `__tests__/outlineCompare.test.ts` and `__tests__/outlineCompareShapes.test.ts`. The 1 px cases among them were not all traced to the last pixel.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Which of the three sheets is built for 1.0.5?
> Decided: option 1. The margins are dotted, marks A are used (short lines, for the selected line alone), and a label stands beside the pen. Until that label has been tried, the five number rows stay. Added: the "Line" row is liked in place of the number rows, but it has no way to set an angle. Either a way for angles is suggested, or the end points and the middle point can be selected, as small open dots that turn full black when selected, or in another look. A point then moves pixel by pixel and the angle follows, so no angle has to be set. New images with this suggestion were requested.
