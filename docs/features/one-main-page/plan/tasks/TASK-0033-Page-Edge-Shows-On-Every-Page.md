---
type: "[[task]]"
id: TASK-0033
title: "The picture shows the page's edge on every page, also when the page has panels"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after using build 0.0.12 on the tablet"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]","[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The picture shows the page's edge on every page, also when the page has panels

After this task, the main page's picture always has a thin black frame at the edge of the page. Today that frame shows only on an empty page. The dashed rectangle at the margins keeps its own rule: it still shows only where a tap would select the empty page.

> [!note] Reported — 2026-12-20, after using build 0.0.12 on the tablet
> 1. Required: the gaps, the border width, the margins and the other settings stand beside the picture of the page. A proposal for the layout was requested.
> 2. Required: the edge of the page shows on every page, with panels too.
> 3. Required: the border colours show as real colours, as in the other plugins.
> 4. Split page, required: the way "Cut where I tap" is named Manual. The selected cut stands out more, for example with drag handles on that cut alone; another way is fine too. Cuts stay when the direction changes.

This task answers the second point, the edge of the page. The first point is [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], the third [[TASK-0034-Border-Colour-Shows-Grey-Squares]], and the fourth, on the Split page, [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]].

## Today
- [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] added two frames over the picture: the page's edge, and a dashed rectangle at the four margins. `EmptyPageView` in `src/PlannedLines.tsx` draws both together, and `App.tsx` passes it only while `emptyArea` (from `emptyPageArea` in `src/edits.ts`) is not null.
- So on a page with panels, the white page melts into the white screen, and the owner cannot see where the page ends.

## What changes
Assumptions; the owner can overrule them:
- **The border meant here is the frame at the edge of the page**, not the dashed rectangle. The dashed rectangle marks where a tap selects the empty page, so showing it on a page with panels would promise a tap that does nothing.
- **The edge frame shows whenever the page's size is known**: with a picture, and when the picture failed and the panels are drawn as outlines. It is 2 screen units wide (`EMPTY_PAGE_FRAME_WIDTH`), black, drawn over the picture, and takes no taps.
- **Preview only.** Draw puts nothing of it on the note, as today.
- **The Split page's preview does not change.** It shows a part of the page round one panel, cut at its own frame.

## Steps
1. Split `EmptyPageView` in `src/PlannedLines.tsx` in two: a page-edge view, and the dashed rectangle. Keep the `testID` values `page-outline` and `empty-page-area`.
2. In `App.tsx`, pass `renderOverPicture` whenever the page is known. Draw the page-edge view always, and the dashed rectangle only while `emptyArea` is not null.
3. Update the screen tests, the README and the empty-page steps of [[TST-0006-One-Main-Page-On-Device]].

## Definition of Done
- [x] Screen tests against the stand-in Supernote: a page with panels shows `page-outline` and no `empty-page-area`; an empty page shows both; with no picture, a page with panels still shows `page-outline`; after a split of the empty page is planned, `page-outline` stays and `empty-page-area` goes. Draw receives only the planned changes.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the shared files identical with supernote-composition-guides (`src/pixels.ts` may differ only while [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] is being built).
- [~] Tablet check: on a page with panels, the owner sees the thin frame at the page's edge; on a blank page he sees the frame and the dashed rectangle; after Draw, neither is on the note. Moved to TST-0010 step 93: the tests on the computer pass (`__tests__/screen.test.tsx`); nobody has seen this on the Supernote yet.
- [x] The Outcome of [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] and the README say the edge frame shows on every page.

## Notes
- Impact: this changes one rule of [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] ("It shows whenever the dashed rectangle shows"). That task's tablet check is still open; its status stays as it is.
- [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] moves the picture into its own local view. Build this task first: the frame then moves with the rest of the picture's layers.
- Risk scan: no trigger applies. No new package, path, setting or environment variable.

## Outcome
The code, the tests and the texts are done; the tablet check is not.

- **What changes for the owner:** the main page's picture now has the thin black frame at the page's edge on every page, also when the page has panels and when the picture could not be shown. The dashed rectangle at the margins still shows only on a page where a tap would select the empty page. Draw still puts neither on the note.
- **Code:** `EmptyPageView` in `src/PlannedLines.tsx` became two views: `PageEdgeView` (testID `page-outline`) and `EmptyAreaView` (testID `empty-page-area`). `App.tsx` draws the edge whenever the page's size is known, and the dashed rectangle only while `emptyArea` is not null. The Split page's preview is unchanged.
- **Evidence (2026-12-20):** `__tests__/screen.test.tsx`, "every page shows its edge; an empty page also shows a dashed rectangle at the margins…": a page with panels has one `page-outline` (2 units, black, at 0,0) and no `empty-page-area`; the empty page has both; after a split of the empty page is planned, `page-outline` stays and `empty-page-area` goes; Draw gets one change, the split. "with no picture the panels are outlined, the page's edge still shows…": one `page-outline`, no `empty-page-area`. `npm test`: "Test Suites: 26 passed, 26 total" and "Tests: 559 passed, 559 total", none failed. `npx tsc --noEmit` exits 0. `npx eslint src __tests__ App.tsx index.js` exits 0 with no warning. `cmp` exits 0 for each of the six shared files against supernote-composition-guides (`src/pixels.ts` included).
- **Texts:** the README sentence about the frame, the Outcome of [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]], and expect 5 of [[TST-0006-One-Main-Page-On-Device]] (the frame on the template page).
- **Not proven:** how the frame looks on the tablet (the tablet box above).

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
