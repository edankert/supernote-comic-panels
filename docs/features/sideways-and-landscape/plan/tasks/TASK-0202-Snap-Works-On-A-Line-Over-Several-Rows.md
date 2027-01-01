---
type: "[[task]]"
id: TASK-0202
title: "Snap works on a line that runs over several rows"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["The owner, 2026-12-31, on 1.0.4"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Snap works on a line that runs over several rows

A line over two or more rows snaps while it is moved, as a line in one row does.

## What was seen
2026-12-31, on 1.0.4, on a landscape note with two rows of panels: with another cut made, right of the existing one, Snap did not seem to work for a line over 2 panels that is moved sideways. The screenshot shows a line over both rows, X 2177, Snap on. By the log it is the upright border that was on the page, moved from about x 1311; the other line was added afterwards.

## Cause
A border over two rows is held as two pieces, and its ends are the top of the first piece and the bottom of the last. `heldSnapTargets` (`src/outlineAsk.ts`) gives places only when both ends have exactly the same x. `gripAtPen` (`src/lineAtPen.ts`), `snapLine` (`src/edits.ts`) and `changeHeld` (`src/outlineHeld.ts`) ask the same. On a page read from the template the rows can lie half a pixel or a pixel apart.

Shown on the Mac on a page of 2 x 2 panels, 2560 x 1920: with both rows alike the held border has 9 places and snaps in 67 of 310 drags. With the lower row 0.5 or 1 px further to the right it has no place and never snaps. A move takes the difference along, so it stays that way. Whether the border on the owner's page has such a difference is to be read from the copy of the note.

## What is built
1. A held border counts as straight when each piece is straight and the pieces lie within the tolerance for "in line" of each other. The line shown and its numbers are those of one straight line.
2. Snap puts all of its pieces on the one place. Let go without Snap, each piece moves as far as the line did, as now.
3. The line at the pen and the line when it is let go say the same.
4. It holds for upright and level lines, outer borders over several rows, two, three and more rows, and selected pieces.

## Definition of Done
- [x] A test fails without the repair: rows 0.5 and 1 px apart, read from a painted picture, upright and level. Evidence: `__tests__/snapRows.test.ts`; without the repair 7 of its 10 tests fail.
- [x] After a snap all pieces lie on exactly the same place. Evidence: the same file checks every snap of a sweep of 120 places; on the copy of the note no snap left pieces apart.
- [x] A border whose pieces are really slanted is treated as before. Evidence: tests "a slanted border is held as it lies" and "a line this plan slanted by a pixel stays slanted".
- [x] The pen and the release agree on every place of a sweep over the page. Evidence: the sweeps in `snapRows.test.ts`, and on the copy of the note a drag every 3 px of all six lines with 0 differences.
- [x] The border on the copy of the owner's page snaps. Evidence: see the Outcome.
- [x] `npm test`, tsc and eslint show nothing new. Evidence: 4429 of 4429 tests passed, tsc clean, eslint only a missing last newline in `src/outlineHeld.ts` that was there before.
- [x] The owner sees it snap on the Manta (step 14 passed, 2027-01-01 with 1.0.11).

## Outcome
A line over several rows now snaps on the Mac, also the one on the copy of the owner's page. It has not been tried on a tablet.

On that page the upright border between the columns lies at x 1315 in the upper row and at x 1314.5 in the lower one. Before the repair it had no place to snap to. Now it is held at x 1314.75, has 9 places, and 136 of 847 drags snap, the same ones at the pen and at the release. The top edge of that page had the same fault from a rounding error of the computer (y 89.99999999999989 against 90).

The repair is where the ends of a held line are made (`endsOf` in `src/outlineHeld.ts`). When every piece is straight, both ends are put halfway between the outermost pieces. No comparison got a tolerance.

Choices made while building:
- A panel side that leans by up to 1 px counts as straight when it is of the template or of the user's own line. This plugin's own lines are read and planned exactly, so a line it slanted by a pixel stays slanted. No such leaning side is on the page on file.
- A snap puts every piece on one place, for a gap, the middle, a margin or a border; before, only a snap to a gap did.
- Rows whose gaps differ by at most 1 px get one gap width at a snap. Without that their borders land half a pixel apart again.
- A move without Snap keeps the half pixel between the rows, as the note asked.
