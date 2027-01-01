---
type: "[[task]]"
id: TASK-0139
title: "A selected line follows the panels as they are now"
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

# A selected line follows the panels as they are now

After this task, a selected line has the length of the panels as the picture shows them, and it snaps to places of those panels. The old place of a line is out of sight while it is dragged.

> [!note] Reported — 2026-12-28
> A selected line still shows at its old place. After a panel got another size on the page, the selected line keeps the length of the old one.

## Cause, proven by a replay on 2026-12-28
- `linesOfStep` in `src/requests.ts` gives a planned line's ends as of its own request. With a level line added and the left border then moved from 186 to 124, the plan draws the line from 124, but the held line still starts at 186.
- `snapTargetsOf` and `borderHeld` measure the panels from before that request. With the side at 348, "middle" stayed at 1012 instead of 1093.
- `src/LineGrips.tsx` keeps the dashes at the old place during a drag, by design. The picture follows about 1 s after the pen lifts.

## What changes
- The ends that show, and the snap places, come from the panels after every request. The ends a move plans with stay what the request needs, so nothing planned changes by selecting.
- During a drag only the moving line shows. The line's old place is hidden, also between the lift and the new picture.

## Definition of Done
- [x] Failing tests first: the held ends after a border beside the line moved, for a level and an upright line, and for a moved top border; the snap places after such a move; the old dashes gone during a drag and until the new picture.
- [x] A line moved after such a change lands where it was let go, and the panels it cuts stay the same.
- [x] `npm test`, tsc and eslint pass; the comparison of both ways ran once at the end.
- [~] The owner sees both on the Supernote. Moved to TST-0010 step 53: the tests on the computer pass (`__tests__/earlierLine.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
A selected level or upright line now ends where its borders are drawn, and after a border moved it snaps to the panels as they are now.

The new tests in `__tests__/snapPlaces.test.tsx` were run before the code: 19 of the 21 failed. Which two already passed was not recorded.

A slanted line shows its ends where its borders are drawn now, too, and its end grips and − and + start from those ends.
Beside a slanted side the snap places are those of the two panels beside the line taken as one, as they are now.
The middle grip of a slanted line has no places to snap to, as before; its end grips snap to angles.
A border of the template that was moved once on a page with slanted panels still has places when it is dragged again.
`npm run both-ways` passed on 2026-12-28: 300 plans, 0 with a difference, in 196 s against a limit of 180 s (load of the Mac 1.5 at the start, 49 at the end).
`npm run speed:tablet` on a free Mac, on the owner's page: the first drag after a moved border measures the places in 62 ms (about 0.93 s on the tablet; 0.24 s on the page of six panels). It is under 1 s, so nothing is measured while the page waits.
Moving an outer border with the lines in line took 84 ms (1.27 s on the tablet), against 82 ms before these repairs and 60.9 ms in TASK-0107.

## Handoff
`npm test` (2928 of 2928), tsc and eslint passed on 2026-12-28.

Open: the owner has not seen it on a Supernote.

After a moved border, the first drag of a planned line paints the page's cells once. How long that takes on the Supernote is not measured.
