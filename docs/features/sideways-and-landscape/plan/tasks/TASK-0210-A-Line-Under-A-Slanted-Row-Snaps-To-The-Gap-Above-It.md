---
type: "[[task]]"
id: TASK-0210
title: "A line under a slanted row snaps to the gap above it"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["The owner, 2026-12-31, on 1.0.6"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0207-A-Slanted-Line-Lines-Up-With-The-Slanted-Lines-Beside-It]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A line under a slanted row snaps to the gap above it

An upright line now snaps to the opening of a slanted gap in the row above it, also when the border between the two rows is slanted. In 1.0.6 it did not.

Reported 2026-12-31 on 1.0.6: an upright line does not snap to the gap that a slanted line leaves in another panel. It was seen on the page that was open.

## What was on the page
A page of 1920 × 2560 with three rows. The borders between the rows rise to the right: the bottom row starts at y 1900 at its left side and at y 1573 at its right side. The middle row was cut by a slanted line whose gap ends at about x 1220, y 1800. An upright line in the bottom row, at x 1214, did not go to that opening.

## Cause
`whereOf` in `src/outlineSnap.ts` decides whether a gap lies above a line. It compares the end of the slanted gap with the highest corner of the panels beside the line (`from` of `roomOf`), and allows 24 px. Here the highest corner is the right one, at y 1573, and the gap ends at y 1800. So the gap was taken to lie beside the line, and gave no place to snap to. With level rows both are at the same height, so nobody saw it.

`slantPlaces` makes the same comparison with the end of the held line. So a slanted line that stands far to the right of the gap misses it too.

## What is built
1. **Above and below are measured where the gap ends.** The end of the gap is compared with the border of the row at that same place across the page, not with a corner of the panel or the end of the line. The same for below, left and right, for a new line, for a held line, and for the end and middle grips of a slanted line.
2. **The place itself stays as agreed (TASK-0161):** an upright line goes to the middle of the slanted gap at the end that faces the line.
3. **A gap in the line's own row gives no place,** as now.
4. **The picture with "Template" leaves the old background out.** On the same page two upright lines ran through all three rows. They lie in the old template, which was kept at an earlier Draw with "Layer". With "Template" Draw replaces that background, so the picture must not show them. It still did, because the picture of the drawing only is made only when the template is ticked under Panel layers (`panelsRead` in `App.tsx`). With "Layer" they stay in the picture, since they stay on the page.

## Definition of Done
- [x] A test with this page: an upright line in the bottom row snaps to the opening from both sides, new and held, and the same for a line in the top row with a gap below it, and for level lines in slanted columns. Evidence: `__tests__/snapUnderSlant.test.ts`; before the change 8 of its snapping cases failed with no snap at all.
- [x] A slanted line far from the gap still snaps to it. Evidence: "a slanted line far from the gap still snaps to it", for upright and level lines.
- [x] A gap in the same row gives no place. Evidence: "a gap of the same row gives no place, also beside a slanted border".
- [x] With "Template" the picture shows no line of a template that is not ticked; with "Layer" it does. A change between the two shows at once. Evidence: `__tests__/screen.test.tsx`, "(TASK-0210)", which fails without the change in `App.tsx`.
- [x] `npm test`, `npm run both-ways`, tsc and eslint show nothing new. Evidence: on 2026-12-31, 4488 of 4488 tests, both-ways 300 of 300 plans with no difference, tsc clean, eslint warnings only, the plugin builds.
- [x] The owner sees it on the Manta (passed, 2027-01-01 with 1.0.11, step 14).

## Outcome
A line now snaps to the opening of a slanted gap in the next row, also when the border between the rows is slanted. With "Template" the picture now leaves out a background that is not ticked under Panel layers. Nothing was tried on a tablet.

The cause was as described, and was seen in a test before the change. Each end of a gap is now compared with the border of the row at that same place across the page (`whereOf` in `src/outlineSnap.ts`); for a held line these are the two borders its ends lie on. The limits of 16 and 24 px are unchanged.

The picture needed no new key: switching between "Layer" and "Template" already asks for or drops the picture of the drawing. A hidden Background Layer is treated as before. Only the newer planner (on outlines) was changed; no new known difference was needed in the compare tests.

## The words for a snapped line (added 2026-12-31, for 1.0.7)
Reported on 1.0.6: snapping is liked, but its words are wrong. A line snapped to a panel that is not next to its own, and the text says that it is. On the page a line in the fifth row stood in line with a gap in the second row. The band said "The line is in line with the gap beside it."

Snap takes a gap in any row or column, however far off, and that stays. Only the words were wrong:

| Snapped to | Was | Becomes |
|---|---|---|
| a gap | The line is in line with the gap beside it. | The line is in line with another gap. |
| the end of a gap, or a corner | The line is with its end on a corner beside it. | One end is in line with a gap or a corner. |

The other sentences are right and stay: the middle, the parts, the margin, "in line with the outer border of another panel". The README and the help page say the same as the band.

- [x] The two sentences are on the screen, in the tests and in the README, and nothing there says any more that the gap must be beside the panel. Evidence: `lineSnappedLine` in `src/plan.ts`, its tests in `__tests__/plan.test.ts`, the "Snap" paragraph of the README; the help page quotes neither sentence.
