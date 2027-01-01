---
type: "[[task]]"
id: TASK-0028
title: "The Margins row moves from the Split page to the main page"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after 0.0.11 was installed, about version 0.0.10"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]", "[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
superseded_by: "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]"
---

# The Margins row moves from the Split page to the main page

After this task, the four margin drop-downs (Top, Left, Bottom, Right) are a row of the main page, always there, and no longer on the Split page.

> [!note] Reported — 2026-12-20, after 0.0.11 was installed, about version 0.0.10
> 1. The vertical lines of a merge are out of line, by about one pixel.
> 2. A page with no panels shows nothing. Required: the edge of the page, and a dashed rectangle at the margins, which a tap then selects.
> 3. Required: the margins are set on the main page.
> 4. Wanted: a choice of border colours.
> 5. Required: finer sizes for the gap between panels, if possible one for horizontal and one for vertical.

This task answers the third point.

## Today
- The Margins row shows only on the Split page, and only when the empty page is selected (`splitPageRows` in `src/plan.ts`, `MarginCell` in `src/SplitPage.tsx`). [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]] built it.
- Each margin is the shared `DropDown` with 0 to 300 px in steps of 20 (`MARGIN_CHOICES` in `src/layouts.ts`), starting at 120 (`DEFAULT_MARGINS`). The four values live in `App.tsx` (`marginMemory`) and stay while the plugin runs.
- The main page rows are Layer, Border width and Gap (`MAIN_PAGE_ROWS` in `src/plan.ts`).

## What changes
Assumptions the main session took; the owner can overrule them:
- The main page gets the same Margins row: Top and Left on one line, Bottom and Right on the next, the same choices and start values. It shows always, also on a page with panels, so the user can set it before selecting anything.
- It is the last row of the main page, under Gap. Its line under the name says the margins are used on a page with no panels, for example "The space between each edge of the page and the new panels. Used on a page with no panels." (at most 85 characters, `ROW_DESCRIPTION_MAX`).
- The Split page loses the Margins row. Its preview of the empty page uses the margins of the main page.
- A changed margin works as today: a selected empty-page panel whose tap now lies outside the margins leaves the selection.

## Definition of Done
- [x] Unit tests: `MAIN_PAGE_ROWS` ends with the Margins row; `splitPageRows` no longer gives it; the row's description fits `ROW_DESCRIPTION_MAX`. (`__tests__/plan.test.ts`, "the main page has the rows Layer, Border width, Gap and, last, the four margins" and "the Split page shows the rows of the way chosen, and never the margins": passed.)
- [x] Screen tests against the stand-in Supernote: the main page shows the four drop-downs; a changed margin changes the empty-page panel that a tap selects and the Split page preview; the Split page of the empty page has no Margins row. (`__tests__/screen.test.tsx`, "the main page shows Top, Left, Bottom and Right; a margin moves the empty page's panel and is kept; the Split page has no margins": passed. Draw then gets `{top: 300, left: 120, bottom: 120, right: 120}` and the split's top line at y 300.)
- [~] Tablet check: on the main page, the owner finds the Margins row (scrolling if the page has "More below"), sets Top to 200, and the empty page's split starts 200 px from the top after Draw. Superseded by [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]: the margins are on Page set-up.
- [x] The README and [[TST-0006-One-Main-Page-On-Device]] (steps 1 and 2) describe the row on the main page. (`rg -n Margins README.md docs/tests/acceptance/TST-0006-One-Main-Page-On-Device.md` finds the row in the README's list of main-page rows and in step 1 and step 2 and their expectations.)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides. (2026-12-20: `npx jest`: 21 suites, 453 tests passed, none failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing; `cmp` prints nothing for each of the six shared files against supernote-composition-guides.)

## Notes
- The main page grows by two lines of drop-downs, and [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]] and [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]] add more. Whether the main page still fits the A5 X2 screen, or scrolls, is only known on the tablet ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]]).
- Build this before [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]], so the dashed rectangle of the empty page moves as the margins change on the same page.
- Risk scan: no trigger applies.

## Outcome
The code and the tests are done; the tablet check is not. The status stays `doing`.

- **What changes for the owner:** the Margins row is the last row of the main page, under Gap, on every page. It has Top and Left on one line and Bottom and Right on the next, each a drop-down from 0 to 300 px, starting at 120. The Split page no longer has it. The line under the row's name reads "On a page with no panels, the space between each edge of the page and the new panels." (85 characters).
- **Code:** the four drop-downs moved from `src/SplitPage.tsx` into a new file, `src/MarginsGrid.tsx` (`MarginsGrid`, test id `main-margins`). `App.tsx` shows it as the `margin` row of `MAIN_PAGE_ROWS` and no longer passes the margins to the Split page. `splitPageRows` in `src/plan.ts` takes only the way now.
- **Reading chosen:** the line under the name follows the note's example but puts "On a page with no panels" first, because the example (90 characters) is longer than `ROW_DESCRIPTION_MAX`.
- **Not known:** whether the main page now needs scrolling on the A5 X2. The screen tests cannot tell; the tablet check shows it.
- **Tests:** `npx jest`: 21 suites, 453 tests passed, none failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing; `cmp` prints nothing for each of the six shared files against supernote-composition-guides.
