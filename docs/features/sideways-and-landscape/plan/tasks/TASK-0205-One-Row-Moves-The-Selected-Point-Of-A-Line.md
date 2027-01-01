---
type: "[[task]]"
id: TASK-0205
title: "One row moves the selected point of a line"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["The owner, 2026-12-31"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: ["[[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]]"]
blocks: []
related: ["[[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# One row moves the selected point of a line

One row with − and + takes the place of the five number rows, and moves the point of the line that is selected: its middle or one of its ends.

Required 2026-12-31: a way to set angles with the option "Line". The suggestion that came with it: the end points and the middle point can be selected, normally small open dots and full black when selected. The point then moves pixel by pixel and the angle comes along, so no number for the angle is needed. The pictures are drawn again with this.

## Suggestion (not decided)
![[2026-12-31-which-point-is-selected.png]]
![[2026-12-31-one-row-for-the-selected-point.png]]

- **Points:** the two that are not selected are small open circles, the selected one is large and black. The area that takes the touch stays as large as now for all three.
- **Selecting:** a tap on a point or a drag of it selects it. A line that is tapped starts with its middle point.
- **The row** is named after the point: "Line", "Top end" or "Bottom end" ("Left end" or "Right end" for a level line). − and + move it by one page pixel. With an end the other end stays and the angle comes along; with the middle the whole line moves and the angle stays.
- **The label** beside the selected point shows its X or Y and the angle in tenths of a degree. On the owner's page ten taps change 12.1° to 12.4°.
- **What goes:** stepping the angle by whole degrees. An end that is dragged still snaps to 15, 30 and 45 degrees and to the angle of another border.
- **A line that cannot slant** shows only its middle point, as now.
- **Grid** keeps its two rows Columns and Rows while it is used.

## What is built for 1.0.5 (option 1, decided 2026-12-31)
As suggested above with look A, and with these changes:
- The row is always named "Selected", not after the point. Decided 2026-12-31: this one word replaces "Top end", "Bottom end" and "Line". Whether X and Y are needed was left as a question.
- **No X or Y:** an upright line only goes left and right and a level one only up and down, so the black point and the line say which number it is. The row shows "1553 px", the label "1553 px" and the angle. This also changes the label of [[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]].
- With no line selected the row is grey with "–". It keeps its place.
- While Grid is used its rows Columns and Rows stand there. The space for two rows is always kept, so nothing moves.
- For a screen reader the points and the buttons still say which point it is.

## Definition of Done
- [x] The look is chosen, and when it comes. Evidence: card 1702f0be9975, option 1: look A, in 1.0.5.
- [x] Tests: a tap and a drag select a point; the row "Selected" shows its place and moves it by 1 px; the other end stays; the angle in the label follows; Undo takes back one step. Evidence: `__tests__/screen.test.tsx` and `__tests__/snapPlaces.test.tsx`.
- [x] The three models, upright and sideways; every point can be tapped, also on a short line. Evidence: the page tests run the three window sizes both ways, and one test taps every point of a short line on an upright Nomad; not seen on a tablet.
- [x] `npm test`, tsc and eslint show nothing new. Evidence: `npm test` 188 suites, 4458 tests passed (75 s on a busy Mac, over the 60 s limit); `npm run both-ways` 9588 comparisons, 0 differences; tsc clean; eslint 0 errors and no new warning; `npm run build:plugin` built.
- [x] The owner sees it on the Manta (the owner, 2027-01-01, 1.0.11, step 15: yes).

## Outcome
A selected line now has three points, one of them selected, and one row "Selected" moves that point by 1 px. It replaces the five number rows. Built for 1.0.5 and not tried on a tablet.

- The selected point is large and black, the other two are small open circles. The touch areas are as large as before.
- A tapped line starts with its middle. A line that cannot slant shows only its middle.
- The row "Angle", which steps whole degrees, came back with [[TASK-0206-The-Gaps-Are-One-Section-And-Two-Rows-Change-With-The-Tool]].
- On a short line on an upright Nomad the three points lie only a few units apart. The one nearest the finger wins, but they are hard to aim at.
- This work shares one commit with [[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]], because both change the same lines.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Are the selectable points and the one row built, as on the two sheets?
> Decided: option 1. Look A is built (small open circles, the selected one large and black), already in 1.0.5, and the one row replaces the five number rows now. Added condition: the text is "Selected" instead of "Top end", "Bottom end" and "Line". Added question: are X and Y needed, or does the selection make that clear?
