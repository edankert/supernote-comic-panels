---
type: "[[task]]"
id: TASK-0030
title: "Finer gap choices, one for panels side by side and one for panels one above the other"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after 0.0.11 was installed, about the previous version (0.0.10)"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]", "[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Finer gap choices, one for panels side by side and one for panels one above the other

After this task, the main page sets two gaps from drop-downs with finer steps: one between panels side by side, one between panels one above the other. Every split uses the first for its upright gaps and the second for its level gaps.

> [!note] Reported — 2026-12-20, after 0.0.11 was installed, about version 0.0.10
> Five points:
> - Upright merge lines are out of line, by about one pixel.
> - A page without panels shows as blank. It should show the page's outline, with a dashed line round the space inside the margins. That space can then be selected.
> - The margins belong on the main page.
> - The border colour should be a choice.
> - The gap needs more and finer sizes, perhaps one value for horizontal and one for vertical.

This task answers the fifth point.

## Today
- The Gap row of the main page is three buttons: Narrow 24, Medium 48 and Wide 72 px (`GAPS` in `src/layouts.ts`). It starts on Medium 48 (`DEFAULT_GAP`), and `App.tsx` keeps it while the plugin runs (`gapMemory`).
- One gap serves both ways. `LineOptions` in `src/edits.ts` has one `gap`; `placeCells` (Grid and Layout), `splitPanel`, `newPanels`, `cutEdge`, `cutProblem` and `cutLines` (Cut where I tap) all take it.
- A gap is measured between the middles of the two black lines, so the white seen between them is the gap less the Border width. Border widths run from 3 px (0.2) to 24 px (2.0).
- `LASSO_REACH_MAX_PX` in `src/plan.ts` is 11, worked out from the narrowest gap (24) and the widest border (24): 24 - 12 - 1. A narrower gap breaks that number: the lasso that takes old lines away (the sticker way of Draw) could then catch a neighbour's line.

## What changes
Assumptions the main session took; the owner can overrule them:
- **Two values.** The rows are named "Gap side by side" and "Gap one above the other", the words the Direction row already uses. This avoids "horizontal" and "vertical", which read both ways for a gap. Both sit on one row, as two drop-downs, like Margins.
- **Finer choices.** Each drop-down offers 12 to 96 px in steps of 4 (23 choices), shown as "48 px". Both start at 48, today's default. The names Narrow, Medium and Wide go.
- **Too narrow for the border.** A split or merge whose gap is less than the Border width plus 4 px is refused with a sentence, because the two lines would touch and no gap would show.
- **Where each gap goes.** Grid and Layout use "Gap side by side" between columns and "Gap one above the other" between rows. Cut where I tap uses the gap of its Direction. Merge needs no gap.
- **The lasso.** The lasso reach is worked out for each Draw from the gaps and widths in the plan, instead of a fixed 11 px. When the lasso cannot keep a neighbour's line out, Draw uses the file way, as it does for a planned clear.

## Definition of Done
- [x] Unit tests: `placeCells` with different gaps across and down; Grid 3 by 2, a Layout and Cut where I tap in both directions with different gaps; the narrowest gap (12) with the thinnest border is found as two panels; a gap below the Border width plus 4 px is refused; the lasso keeps a neighbour's line out at 12 px with the widest border allowed, or Draw takes the file way.
- [x] Screen tests against the stand-in Supernote: the main page shows the two drop-downs with 12 to 96 px; a changed gap moves the lines in the Split page preview the right way.
- [~] Tablet check: the owner sets 20 px side by side and 40 px one above the other, splits a panel Grid 2 by 2, and after Draw the white between the panels measures about 20 px less the border across and 40 px less the border down. Moved to TST-0010 step 95: the tests on the computer pass (`__tests__/gaps.test.ts`); nobody has seen this on the Supernote yet.
- [x] The README and [[TST-0006-One-Main-Page-On-Device]] describe the two gaps.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] is still waiting for the owner's tablet walk and changes `cutLines` and `cutEdge`. Build this after it is in its final shape.
- [[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]] owns the sticker way; the lasso change here must keep its tests passing.
- The layout thumbnails keep their fixed 4 px gap (`layoutPreview` in `src/layouts.ts`).
- Risk scan: no new package, path or environment variable. The narrower gap is a new limit on the lasso, covered by the step above.

## Outcome
The main page has a Gaps row with two drop-downs on one line, "Side by side" and "One above the other", each from 12 to 96 px in steps of 4 and both starting at 48. That is 22 choices, not the 23 the note counted. Grid and Layout put the side-by-side gap between columns and the one-above-the-other gap between rows. Cut where I tap uses the gap of its Direction. A split whose gap is less than the Border width plus 4 px is refused with "The gap is too narrow for this Border width, so the two lines would touch. Choose a wider gap or a thinner border." Merge uses no gap, so the gaps never refuse a merge.

The lasso no longer has a fixed 11 px reach. Draw reads the items on the chosen layer and stops the lasso 1 px short of each one beside the old lines (`lassoKeepOut` and `oldLinesLasso` in `src/plan.ts`). When that leaves less than 1 px of reach past the old lines' middle, Draw takes the file way, with the new reason `neighbours`.

A defect showed up at gaps under 16 px. The page's walls join the two lines across the gap into one border, and a panel then took its neighbour's line as its own side: a merge took away only one of the two lines. `ownSides` now ranks a panel's own lines by how close they lie to the panel's inner edge of that border. `planMerge` picks the facing lines the same way. The check that a template border still lies under a taken line now measures at that line, not at the joined border's middle.

Evidence, 2026-12-20:
- `npm test`: "Test Suites: 22 passed, 22 total / Tests: 471 passed, 471 total". The new tests are in `__tests__/gaps.test.ts` (12), `__tests__/layouts.test.ts` (two different gaps per layout), `__tests__/undo.test.ts` (3 lasso tests, one for each Border width at its narrowest gap), `__tests__/draw.test.ts` (12 px with a 7 px border, 28 px with 24 px, and the `neighbours` file way) and `__tests__/screen.test.tsx` (the two drop-downs and the preview).
- `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0.
- `cmp` exits 0 for the six shared files.
- The README "Gaps" bullet and [[TST-0006-One-Main-Page-On-Device]] step 11a and expect 1 describe the two gaps. [[TST-0005-Undo-A-Drawing-On-Device]] step 7 no longer names "Gap on Narrow" or the 11 px reach.

The tablet check is not done.

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
