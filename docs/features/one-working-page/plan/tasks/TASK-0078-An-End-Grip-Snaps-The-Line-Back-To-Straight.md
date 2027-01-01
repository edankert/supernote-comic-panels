---
type: "[[task]]"
id: TASK-0078
title: "An end grip snaps the line back to straight"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, after trying version 0.0.16 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# An end grip snaps the line back to straight

After this task, a line whose end grip is let go within 3 degrees of level or upright becomes exactly level or upright while Snap is on. Today that takes a hit within 8 pixels.

> [!note] Requested — 2026-12-22, after trying version 0.0.16 on the Supernote
> Angles snap to 0, 90, 180 and 270 degrees. Other angles people often use, such as 45, are to be considered.

## What happens today
- **Straight needs 8 pixels.** An end grip makes the line straight only when the two ends lie less than 8 page pixels apart along the border (`SNAP_STRAIGHT_PX` in `moveGrip`, `src/edits.ts`). On a line 800 pixels long that is about half a degree, too small to hit with a pen.
- **15, 30 and 45 degrees already snap.** With Snap on, an end let go within 3 degrees of one of them lands on it (`snapGripAngle`, `SNAP_ANGLES_DEG`, `SNAP_ANGLE_REACH_DEG`). Straight is not in that list.
- **− and + on Angle can step over 0.** They turn the line one degree from where it is, so a line at 2.4° goes to 1.4°, 0.4° and −0.6° and never to 0° (`nudgeLine`).

## Reading of the request
A line has no direction, so 0 and 180 degrees are the same level line, and 90 and 270 the same upright one. A "Vertical line" snaps back to upright and a "Horizontal line" back to level. The angle the column shows is measured from that straight position, so both show as 0°.

> [!note] Assumptions the owner can overrule
> - 45 degrees stays a snap angle, with 15 and 30 as today. The request names 45 as one to consider; it is already there.
> - The reach is the same 3 degrees as for the other angles. A slant under 3 degrees is then made with − and + on the numbers, or with Snap off.
> - A line never turns from "Vertical line" into "Horizontal line" by its grips: a slant stays under 90 degrees, as today.

## The change
- With Snap on, an end grip let go within 3 degrees of straight makes the line straight: the end goes to the place across from the other end, and the other end stays. The message line says the line is at 0°, as it says 15°, 30° or 45° today.
- The 8-pixel rule stays as it is, with Snap on or off.
- The same holds for a planned line and for a border already on the page that is slanted by its end grip.
- − and + on Angle stop at whole degrees: from 2.4° the next − gives 2°, then 1°, then 0°. From a whole number they move one degree as today.
- − and + on an end still move it 4 pixels and never snap, so a small slant can always be made.

## What must not change
- What is planned for a line once its place is known. Snapping changes only where the line lies.
- Draw, and everything in `src/supernote.ts`.
- The six files shared with supernote-composition-guides and the five shared with supernote-plugins-common.

## Definition of Done
- [x] Tests in `__tests__/edits.test.ts`: an end let go 1, 2 and 3 degrees from straight gives a straight line with the other end unmoved, for a vertical and a horizontal line, at both ends and leaning both ways; 3.5 degrees stays slanted; with Snap off only the 8-pixel rule applies.
- [x] A test that 15, 30 and 45 degrees snap as before.
- [x] Tests that − and + on Angle reach 0° from 2.4° and from −0.6°, and move one whole degree from a whole number.
- [x] A test in `__tests__/requests.test.ts` or the screen tests that a border already on the page snaps the same way, and that the message line names the angle.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds both sets of shared files unchanged.
- [x] The README sentence on Snap names straight with the other angles. A change note says what snaps now: [[CHG-20261223-An-End-Grip-Snaps-The-Line-Back-To-Straight]].
- [~] Installed with the next build, and the owner has tried it on the Supernote. Installed: version 0.0.17, 2026-12-23. The owner tried 0.0.17 on 2026-12-23 and reported nothing about snapping an end grip, so step 21 of [[TST-0010-One-Working-Page-On-Device]] is still to be walked. Moved to TST-0010 step 21: the tests on the computer pass (`__tests__/edits.test.ts`); nobody has seen this on the Supernote yet.

## Notes
- Files: `src/edits.ts` (`snapGripAngle`, `nudgeLine`, the two constants), `src/requests.ts` (where `snapGripAngle` is called, near line 1105, and the border path near line 1198), `src/plan.ts` (`lineSnappedLine`), tests, `README.md`.

## Outcome
With Snap on, an end grip let go within 3 degrees of straight now makes the line exactly level or upright, and the message line says "The line is at 0°." This holds for a planned line and for a border on the page, whoever drew it.

- **A border on the page already snapped to 15, 30 and 45 degrees.** Its last step calls `withSnap`, which calls `snapGripAngle`. Straight was the only angle missing there too. A border that was straight on the page and is snapped back is now planned as a move, as one let go within 8 pixels already was. Back at its old place it plans nothing.
- **The message also shows for the 8-pixel rule** while Snap is on, since that line is at 0° as well.
- **− and + on Angle count from the angle the page shows,** in tenths of a degree. A line at 1.97° shows 2°, so the next + gives 3°, not 2° again.
- **"3 degrees" in the test is the last whole pixel within 3 degrees.** A grip lands on whole pixels, and the next pixel can lie just past the reach.
- **Checks:** 1170 passed, 1170 total tests in 38 suites; `tsc` and `eslint` clean; both sets of shared files identical.
- **Still open:** the README names the angles, but the change note is not written, so that box stays open. The new build is not installed.
