---
type: "[[task]]"
id: TASK-0140
title: "Snap takes the whole gap first and knows more places"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["The owner, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Snap takes the whole gap first and knows more places

After this task, a line snaps so that its whole gap, with both borders, stands in line with the gap of the panel above, below or beside it. That place pulls harder than the others.

> [!note] Required — 2026-12-28
> - An upright line snaps to the whole gap of the panel above, its two borders included. Longer lines then arise that move together. Level lines do the same. This snap may pull a little harder than the others. Snapping to a single border of a gap makes no sense.
> - From the handwritten list: snap to an equal angle, to the margin and to more fractions of a panel (1/2, 1/3, 1/4, 1/5, perhaps 1/10), perhaps with the place shown at the snap. Snapping to other panels has to get better.

## What changes
1. **The whole gap first.** The middle of the new gap goes to the middle of a gap beside the panel. It pulls from 64 px, the other places from less.
2. **Single borders go.** The places of TASK-0104, where one border of the new gap lies on one border of a gap, are taken out. An outer border of a panel has no gap, so an outer border that is moved still snaps to the outer border of another panel.
3. **The margin and other panels, for an outer border.** An outer border has no places at all today. It gets the margin, and the outer borders and gaps of other panels. Both pull from 40 px.
4. **Fractions of the panel:** 1/2, 1/3, 2/3, 1/4, 3/4 and the fifths. They pull from 24 px, and never from more than a third of the way to the next fraction. 1/10 is left out: a line would then snap nearly everywhere. The list has it with a question mark.
5. **The same angle** as another slanted border on the page, for an end grip, within 3 degrees, beside 0, 15, 30 and 45.
6. **When two places are in reach,** the one wins that the line is nearest to, measured against its own reach.
7. **The name of the place** ("gap above", "margin", "1/4", "same angle") is given to the screen while the pen is down. [[TASK-0141-The-Numbers-Show-X-And-Y-And-Move-The-Whole-Line]] shows it.
8. **Lines in line move together.** After a snap to a gap, the middle grip takes both along, also when the two gaps are not equally wide.

## Definition of Done
- [x] Failing tests first for each of the eight points, for level and upright lines, for a new line, a moved planned line, a moved border on the page and an outer border.
- [x] The place shown while the pen is down is the place the release plans.
- [x] Help page, README and a change note are right, and `npm test`, tsc and eslint pass.
- [~] The owner finds on the Supernote that a line takes the gap above easily, and that the two then move together. Moved to TST-0010 step 54: the tests on the computer pass (`__tests__/snapPlaces.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome
A line now takes the whole gap beside its panel from 64 px, and the eight points of this note are built.

The new tests in `__tests__/snapPlaces.test.tsx` were run before the code: 19 of the 21 failed. Which two already passed was not recorded.

A fraction of a panel is rounded to a whole pixel, so the place shown is the place planned.

The place where a line stood when the drag began pulls from 12 px only, whatever kind of place it is, so a small drag leaves it.

## Handoff
Open: the owner has not tried it on a Supernote.

`__tests__/speed/tabletTimes.speed.ts` moves its level border by 40 px, as before, and has a new row "first drag after a moved border".
