---
type: "[[task]]"
id: TASK-0153
title: "Lines held together also after a move and beside selected panels"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["Chat, 2026-12-29, on version 0.0.47, see REF-0008"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0008-Owners-Remarks-On-0.0.47]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Lines held together also after a move and beside selected panels

Four faults with cuts that were reported on 0.0.47 are solved. The causes, with files and lines, are in REF-0008.

## What changes
| Reported | After this task |
|---|---|
| A line does not snap to the outer border of a panel, beside the margin. | An outer border of a panel with a slanted side snaps to the outer borders and gaps of other panels, as one of a rectangular panel does. |
| Right after a move only the piece of one panel shows as held for about a second. | After a move, all pieces show at once. |
| While a cut of a selected panel moves, white marks show its old place. | While a cut is dragged, its old place looks like its surroundings: grey between selected panels, white elsewhere. |
| With panels selected, a tap on a cut beside other panels no longer holds the whole line. | A tap on a cut beside no selected panel holds the whole line. A tap beside a selected panel holds only the pieces there, as now. |

## Definition of Done
- [x] Failing tests first for each row. (Row 2's test was checked red by taking the fix out again.)
- [x] README, the help page and CLAUDE.md are right where a rule changed; `npm test`, tsc and eslint pass.
- [~] The owner sees all four on the Supernote. Moved to TST-0010 step 62: the tests on the computer pass (`__tests__/movedTogether.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome

All four are built and tested on the Mac. Nothing is installed.

1. An outer border of a panel with a slanted side now snaps to the outer borders and gaps of other panels, and still to the margin (`outerPlaces` in `src/edits.ts`).
2. After a move, `moveLine` in `App.tsx` finds the pieces that go together before the page shows. The first picture after the lift comes later by that time. On a three-row slanted page, with node's JIT off on the Mac, it took 70 to 290 ms; the tablet log of 0.0.47 showed 107 to 140 ms. `npm run speed:tablet` does not cover this step.
3. While a cut is dragged, its old place is white, and grey on each side where the panel is selected (`OldPlace` in `src/LineGrips.tsx`). With one side selected, only that half is grey.
4. A tap on a cut beside no selected panel holds the whole line. This holds for outer borders too. Old expectations in `__tests__/heldPicks.test.tsx` and `__tests__/movedTogether.test.tsx` were changed to the new rule.

A review then found two faults with a selected border that is already on the page, both fixed and tested in `__tests__/heldAfterPick.test.tsx` (level, upright and slanted, one and two pieces):

5. After a Gap pick the new planned line and the old border counted as two pieces in one place, so moving and Merge were refused. The selected line is now that planned line, as a new tap would find it. A move after a Gap pick also kept the old gap; it now keeps the new one.
6. A Gap pick did nothing, with no message, when one single line on the page was selected, also after it was moved. It now works as for a line of several pieces. A Width or Colour pick on such a line changes its two borders, and the rows show its own values. A border with no gap still has no gap to change.

Before the review fixes, `npm test` passed 3371 of 3371 in 56 s, tsc clean, eslint 0 errors. On 2026-12-29 at 10:20, after those fixes, `npm test` passed 3407 of 3407 in 54 s, tsc clean, eslint 0 errors. `CLAUDE.md` is updated.
