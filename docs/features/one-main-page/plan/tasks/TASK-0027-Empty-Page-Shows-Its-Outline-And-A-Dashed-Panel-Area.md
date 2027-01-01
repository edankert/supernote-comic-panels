---
type: "[[task]]"
id: TASK-0027
title: "An empty page shows its outline and a dashed rectangle where the panels go"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after 0.0.11 was installed, about 0.0.10"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: ["[[TASK-0028-Margins-Row-Moves-To-The-Main-Page]]"]
blocks: []
related: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# An empty page shows its outline and a dashed rectangle where the panels go

After this task, the main page's picture of a page with no panels is no longer blank. It shows the edge of the page and a dashed rectangle at the four margins. A tap inside the dashed rectangle selects it as the panel to split. Nothing dashed goes on the note.

> [!note] Reported — 2026-12-20, after 0.0.11 was installed, about 0.0.10
> Five points:
> - The upright lines a merge draws seem to lie one pixel off.
> - A page without panels shows blank. It should show the edge of the page and, dashed, the area inside the margins, which can then be selected.
> - The margins belong on the main page.
> - A choice of border colour is wanted.
> - Gaps need more and finer sizes, and probably one value for each direction.

This task answers the second point. The margins it draws are set on the main page after [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]].

## Today
- On a page with nothing on it, the picture is white on a white screen, so the user sees no page and no place to tap.
- A tap selects the empty-page panel (`emptyPagePanel` in `src/edits.ts`) only when it lands inside the four margins and no wall lies anywhere inside them. A wall is a border of the template, a line on a ticked layer, or a planned line. The selected panel is then shaded.
- The main page draws planned lines over the picture through `renderOverPicture` of the shared `PanelPicker`, and passes it only when something is planned (`App.tsx`). So this task needs no change to the shared files.

## What changes
Assumptions the main session took; the owner can overrule them:
- **When it shows:** the outline and the dashed rectangle show exactly when a tap inside the margins would select the empty-page panel. So the picture never shows a dashed area that a tap then refuses. A pure function in `src/edits.ts`, for example `emptyPageArea(walls, page, margins)`, gives the rectangle or null, with the same rule as `emptyPagePanel`. The main page uses the walls with the plan, so the dashed rectangle goes once a split of the empty page is planned. Since [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]], template ink thinner than 4 px or shorter than 48 px is no wall, so the rectangle also shows on a page whose template is ruled, dotted or a grid.
- **The outline:** a thin black frame, 2 screen units wide, at the edge of the page in the picture. It shows whenever the dashed rectangle shows.
- **The dashed rectangle:** a dashed black frame, 2 screen units wide, at the four margins. It moves at once when a margin changes.
- **Selecting:** a tap inside the dashed rectangle selects it and shades it, as today. A tap in the margin outside it says no panel was found there, as today.
- **Preview only:** the outline and the dashed rectangle are views over the picture. Draw does not draw them on the note.
- It also shows when the picture failed and the page is drawn as outlines.

## Steps
1. Add the pure function that gives the dashed rectangle, with unit tests.
2. Add a view for the outline and the dashed rectangle next to `PlannedLinesView` in `src/PlannedLines.tsx`, and pass `renderOverPicture` from `App.tsx` also when the dashed rectangle shows.
3. Screen tests against the stand-in Supernote.
4. Update the empty-page step of [[TST-0006-One-Main-Page-On-Device]] and the README.

## Definition of Done
- [x] Unit tests: the dashed rectangle is the page inside the four margins on a page with no walls; it is null when one wall lies inside the margins, when a split of the empty page is planned, and when the margins leave no room; it follows unequal margins. (`__tests__/edits.test.ts`, "its dashed rectangle is the page inside the margins, and only where a tap would select it": passed.)
- [x] Screen tests: on an empty page the picture shows the page outline and the dashed rectangle; a tap inside it selects and shades it; a changed margin moves it; on a page with panels neither shows. (`__tests__/screen.test.tsx`, "an empty page shows its edge and a dashed rectangle at the margins; a tap inside selects it; a margin moves it; a page with panels shows neither" and "with no picture an empty page still shows its edge and the dashed rectangle": passed.)
- [~] Tablet check: on a blank page of a copy of a note, the owner sees the page's edge and a dashed rectangle at the margins, can tell the dashes on the e-ink screen, and a tap inside selects it. After Draw, nothing dashed is on the note. Moved to TST-0010 step 93: the tests on the computer pass (`__tests__/screen.test.tsx`); nobody has seen this on the Supernote yet.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides. (2026-12-20: `npx jest`: 21 suites, 453 tests passed, none failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing; `cmp` prints nothing for each of the six shared files against supernote-composition-guides.)

## Notes
- **What this settles of [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]:** what the empty page looks like, and that the area inside the margins is the one panel to select. **What it does not settle:** whether a page whose template has ruled lines, dots or a grid counts as empty. With the rule above, such a page shows no dashed rectangle, as today. The request, which is about a page without panels, leans towards counting such a page as empty; that choice stays with ISS-0003.
- Dashed borders (`borderStyle: 'dashed'`) in React Native on Android need the same width on all four sides. How they look on the e-ink screen is only known on the tablet.
- Risk scan: no trigger applies.

## Outcome
The code and the tests are done; the tablet check is not. The status stays `doing`.

- **What changes for the owner:** on a page with no panels, the main page's picture shows a thin black frame at the page's edge and a dashed black rectangle at the four margins. A tap inside the rectangle selects and shades it, as before. Changing a margin on the main page moves the rectangle at once. Once a split of the empty page is planned, the rectangle goes. Both also show when the picture could not be shown and the page is drawn as outlines.
- **Code:** `emptyPageArea(walls, page, margin)` in `src/edits.ts` gives the rectangle or null; `emptyPagePanel` now uses it, so both follow one rule. `EmptyPageView` in `src/PlannedLines.tsx` draws the two frames, 2 screen units wide (`EMPTY_PAGE_FRAME_WIDTH`), the inner one with `borderStyle: 'dashed'`. `App.tsx` passes `renderOverPicture` also when the rectangle shows. No shared file changed.
- **Readings chosen:** the rule for when the rectangle shows is today's rule for selecting the empty page, with the walls that include the plan. A page whose template has ruled lines or dots therefore shows no rectangle; that question stays with [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]. The rectangle stays visible under the shade while the page is selected.
- **Preview only:** the screen test plans a split of the empty page and taps Draw; Draw gets exactly one change, the split.
- **Tests:** `npx jest`: 21 suites, 453 tests passed, none failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing; `cmp` prints nothing for each of the six shared files against supernote-composition-guides.
- The README's Split page section and [[TST-0006-One-Main-Page-On-Device]] steps 1, 2 and 4 describe the frame and the dashed rectangle.
- **Changed by [[TASK-0033-Page-Edge-Shows-On-Every-Page]] (2026-12-20):** the frame at the page's edge now shows on every page, also on a page with panels, so the owner can see where the page ends. The dashed rectangle keeps the rule above. `EmptyPageView` became two views, `PageEdgeView` and `EmptyAreaView`.

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
