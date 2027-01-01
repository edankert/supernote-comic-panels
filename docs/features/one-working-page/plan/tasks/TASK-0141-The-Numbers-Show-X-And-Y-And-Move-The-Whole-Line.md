---
type: "[[task]]"
id: TASK-0141
title: "The numbers show X and Y and move the whole line"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["The owner, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The numbers show X and Y and move the whole line

After this task, the column on the right shows the X and the Y of the selected line, and − and + move the whole line. Today they only move one end at a time.

> [!note] Required — 2026-12-28
> - Point 6: the column on the right shows an X and a Y value, and + and − move a whole line sideways or up and down, not only one end of it.
> - From the handwritten list: the angle and the X position show during a drag of a line.

## What changes
- Two new rows, X and Y, give the place of the middle of the line. For an upright line − and + at X move the whole line left and right; for a level line those at Y move it up and down. A slanted line moves the way it mostly crosses.
- The other of the two rows shows its number without buttons that work, because a line always runs from border to border (assumption, the owner can overrule it).
- The rows for the two ends and the angle stay.
- All numbers change while the line is dragged, and the name of the snap place shows there. Only these texts are drawn again, not the page.

## Definition of Done
- [x] Failing tests first: the values and buttons for an upright, a level and a slanted line; the numbers during a drag; the name of the snap place; lines in line move together with the buttons as with the grip.
- [x] The column still fits without scrolling.
- [x] Help page, README and a change note are right, and `npm test`, tsc and eslint pass.
- [~] The owner sees the numbers follow the pen on the Supernote. Moved to TST-0010 step 55: the tests on the computer pass (`__tests__/snapPlaces.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome
The column shows X, Y, the two ends and the angle, and − and + at X or Y move the whole line.

The new tests in `__tests__/snapPlaces.test.tsx` were run before the code: 19 of the 21 failed. Which two already passed was not recorded.

The row X or Y that the line does not move along has no buttons and is 30 high instead of 46, because five full rows were 13 px too high at 1024 x 1365.

## Handoff
Open: the owner has not seen on a Supernote that the numbers follow the pen.
