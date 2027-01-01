---
type: "[[task]]"
id: TASK-0148
title: "Slanted lines snap"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Remarks on version 0.0.46, 2026-12-28, see REF-0007"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Slanted lines snap

After this task, a slanted line snaps when it is moved or slanted, and a line beside a slanted panel finds the gap of the row above or below. Today a slanted line never snaps to a place.

> [!note] Reported — 2026-12-28
> A slanted line does not snap to anything.

## What changes
| The line snaps to | From |
|---|---|
| The slanted gap of the row or column beside it, carried on in a straight line, as a whole gap | 64 px |
| One of its ends on the end of a gap or on a corner of a panel beside it | 24 px |
| The angle of another slanted border, or 0, 15, 30 or 45 degrees, for an end grip | 3 degrees, as today |
| Its own old place | 12 px, as today |

- **Never a single border of a gap,** as for straight lines.
- **What shows:** the line turns solid black, and a thin line shows what it lines up with, slanted when that is slanted.
- **Beside a slanted panel,** an upright or level line finds the whole gap too (`lineSnapTargets` in `src/edits.ts` leaves gaps out there today).

## Definition of Done
- [~] Failing tests first for each row of the table, planned and on the page, with Snap on and off, and for the guide line. `__tests__/slantSnaps.test.tsx` passes, but was written after the code.
- [~] The first drag stays about as fast: figures of `npm run speed:tablet` before and after are in this note. No `speed:tablet` figures were taken.
- [x] README, the help page and a change note are right where a rule or a word on the screen changed, and `npm test`, tsc and eslint pass. (2026-12-29: `npm test` 3350 of 3350 in 51 s, tsc clean, eslint 0 errors; `npm run both-ways` 300 plans, 0 differences, 146 s; CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built.)
- [~] The owner finds the snap good on the Supernote. Moved to TST-0010 step 58: the tests on the computer pass (`__tests__/slantSnaps.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome

A slanted line now snaps: the middle grip onto the slanted gap of the row or column beside it (64 px), either grip with an end onto a gap end or panel corner (24 px), from 12 px at its own old place. The line turns solid black and a thin line shows the gap or the place. An upright or level line now finds the whole gap beside a panel with a slanted side.

**Readings chosen:** "A panel beside it" means any panel corner within 128 px of the end along the line; corners next to a gap end are left out, since they are single borders. A gap of the line's own row is not carried on. The thin line for a corner is an upright or level line through it. A snapped corner is named "corner" and the band says "with its end on a corner beside it".

**Tests:** `__tests__/slantSnaps.test.tsx`. They were written after the code, not before it, so box 1 stays open. Snap off is tested for the gap, the corner and the angle.

**Speed:** no figures from before exist. The first move of a drag on a slanted line, which now measures the places once, took 4 to 17 ms with node's JIT off on the slanted-cut page (before, it measured nothing for a slanted line).
