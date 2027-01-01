---
type: "[[task]]"
id: TASK-0161
title: "A straight line snaps to the end of a slanted gap"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Chat, 2026-12-29, on version 0.0.51, see REF-0009"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0009-Owners-Remarks-On-0.0.51]]", "[[TASK-0148-Slanted-Lines-Snap]]", "[[TASK-0140-Snap-Takes-The-Whole-Gap-First-And-Knows-More-Places]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A straight line snaps to the end of a slanted gap

An upright or level line must snap to the place where a slanted gap of the row beside it ends, so the two gaps join. Today only a slanted line does that.

> [!note] Reported — 2026-12-29, on the Supernote
> Near the opening of a slanted gap, a straight line does not snap.

## What changes
- **The place:** the middle of the slanted gap where it meets the row or column the straight line is in. On page 17 the slanted gap of the second row ends at its lower border, and the upright cut of the third row must snap under it.
- **For every way to place a straight line:** a new Vertical or Horizontal line, a planned line that is moved, and a border on the page that is moved, also when several pieces are held as one.
- **The same strength as a straight gap** (64 px), and the nearest place wins as today. The line turns solid black, the thin line shows what it lines up with, and the name on the screen says what it is, as for other places.
- What is planned for a line does not change; only where it lies does.

## Definition of Done
- [x] Failing tests first: a new line, a moved planned line and a moved border, upright and level, above and below (left and right of) a slanted gap; at the pen and after the lift the line is at the same place; the cells and the outlines give the same answer. Evidence: `__tests__/straightToSlanted.test.ts`, 34 tests; 28 of the first 32 failed before the change (the 4 that passed only compared cells with outlines, which gave the same wrong place).
- [x] A slanted gap that ends farther away than one row or column is no place, unless a straight gap there would be one. Evidence: a straight gap is a place from any row or column, so a slanted gap is too ("takes it under a slanted gap two rows up too"); only its end that faces the line counts, never its other end ("takes no other place along the slanted gap").
- [x] Help and CLAUDE.md are right; `npm test`, tsc and eslint pass, and `npm run both-ways` once at the end. Evidence: 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin tests pass, `npm run both-ways` 300 of 300 plans with 0 differences.
- [x] The owner sees it on the Supernote. (Passed 2026-12-29, version 0.0.52.)

## Outcome

An upright or level line now snaps under or beside the place where a slanted gap ends: a new line, a moved planned line and a moved border, at the pen and after the lift. On the numbers of page 17 (gap end from x 1355 to 1404, upright cut at 938 to 984) the cut goes to x 1380.

- **Where it snaps:** to the middle of the slanted gap at its end, at the border of its own row, not carried on to the middle of the space between the rows. The two openings into that space then face each other, and it is what "where it meets the row or column" says.
- **A second defect, fixed with it:** a slanted gap that leans only a little counted as many "gaps", one every few pixels along it. A straight line near it then turned black almost anywhere and never found the end. A border whose pixels drift 8 px or more sideways is now no straight gap.
- **How far:** a slanted gap counts from as far as a straight gap, which is from any row. Its other end is no place.
- **What Snap reads:** the sides the app has measured for each panel. No walls are painted and no panel is filled for it. A gap counts when the panels on both sides have four straight sides.
- **Speed:** the places are worked out once for a plan. With node's JIT off, the first time on the owner's slanted page took about 80 ms on the Mac when no side had been measured yet, and about 5 ms of work beyond the measuring. The tablet is about 15 times slower. The app normally measures the sides while it waits for a tap, but a pen put down before that pays for it once. `npm run speed:tablet` shows 1 to 3 ms for the Snap part of a line press.
- **Not tested:** a side dragged back from the page edge (it gets the same places, with no test of its own), a slanted gap read from a real template picture, and the Supernote.
- **Help:** no change; it already says a line near a gap snaps there.

Checked: `npx jest` on 32 related test files, 1112 passed; tsc clean; eslint clean on the changed files. `npm test` and `npm run both-ways` are left to the end of the session.
