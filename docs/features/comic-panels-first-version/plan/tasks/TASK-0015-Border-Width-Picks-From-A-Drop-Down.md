---
type: "[[task]]"
id: TASK-0015
title: "Border width picks from a drop-down"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, about the new drop-down", "Cockpit card d723703dcf71, 2026-12-19, where the drop-down goes next"]
parent: "[[FEAT-0001-Comic-Panels-First-Version]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0014-Take-The-Shared-Picker-File-With-A-Back-Icon-As-Big-As-Close]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Border width picks from a drop-down

The Border width row opens a list in place, and a pick closes it. Today the row opens a separate page that holds nothing but the list of widths, so choosing a width costs a page change there and back. Decided 2026-12-19: the drop-down built for supernote-composition-guides becomes a file the plugins share. It goes first into pages that hold one value and rows with at least four buttons: Line width and Border width, and after those the rows of Tone Fill and Figure Guides.

## What changes on the screen
- **The row.** Border width shows the chosen width in a box with ▾ at the right of the row, where its value stands today. The name and the description stay.
- **The list.** A tap opens the list of every width in `BORDER_WIDTHS` over the page, with a tick on the current one. It opens below the box, or above it when there is no room below, and scrolls when it is longer than the screen.
- **A pick** sets the width and closes the list. A tap anywhere else closes it and changes nothing.
- **No page.** The page titled "Border width" is gone.
- Nothing else on the screen changes. Layout and Layer keep their own pages: Layout shows pictures, and Layer has "+ New layer" and a name box.

## Files this task may touch
- New `src/DropDown.tsx` and `__tests__/dropDown.test.tsx`, byte-identical copies from supernote-composition-guides (its TASK-0025).
- `App.tsx`, `src/plan.ts`, `__tests__/screen.test.tsx`, `__tests__/plan.test.ts`.
- `CLAUDE.md` and `README.md` where they describe the Border width page or list the shared files.
- [[TST-0002-Comic-Panels-On-Device]]: one new step.
- Not `src/supernote.ts`, not the other shared files, and nothing under `docs/features/undo-a-drawing/`.

## Definition of Done
- [x] `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are byte-identical with supernote-composition-guides (`cmp`), and the four older shared files still are.
- [x] The Border width row is a drop-down that lists every entry of `BORDER_WIDTHS` by its label. A screen test opens it, sees the tick on the current width, picks another and reads the new value in the row.
- [x] A screen test taps outside the open list: it closes and the width is unchanged.
- [x] The screen is wrapped in the drop-down's host, so the list lies over the rows below. No page "Border width" exists: `SUBPAGE_TITLES` has no `width`, and a screen test shows that a tap on the row opens no page.
- [x] The width picked is the one the draw uses and the one remembered, as today; the existing draw tests pass unchanged.
- [x] Every row description is still at most 85 characters.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.
- [~] On the Supernote: the new step of [[TST-0002-Comic-Panels-On-Device]] has a result. The owner judges the look and where the list opens. [[TST-0002-Comic-Panels-On-Device]] is retired. The owner used the list on 2026-12-23 to change a border width, and has not judged its look. Moved to TST-0010 step 25: the tests on the computer pass (`__tests__/dropDown.test.tsx`).

## Notes
- Other plugins are named only in notes under `docs/`.
- No commit. The version rises only through `npm run install:device`.

## Outcome
The Border width row is now a drop-down. A tap on its box opens the list of widths over the screen, and a pick or a tap outside closes it. The page titled "Border width" is gone.

- `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are copies of the files from TASK-0025 in supernote-composition-guides. `cmp` finds them, and the four older shared files, identical.
- `src/plan.ts`: new `BORDER_WIDTH_CHOICES` (each entry of `BORDER_WIDTHS` by its label). `SUBPAGE_TITLES` has no `width`. The row's name and description are unchanged.
- `App.tsx`: the row's control is `DropDown`, and the screen is wrapped in `DropDownHost`. The width subpage and its row press are gone. The drop-down takes no tap while a draw, split or clear runs, as the row took none before. Layout and Layer keep their pages.
- Tests: `__tests__/plan.test.ts` checks the choices and that `SUBPAGE_TITLES` has no `width`. `__tests__/screen.test.tsx` has three new tests. The first opens the list, sees every width with the tick on 0.5, and checks that the row is no page button and the screen stays the same. The second picks 1.0, draws, and checks that the draw used the pen width of 1.0 and that the next opening shows 1.0. The third taps outside and checks that the width is unchanged. The test stand-in for the device now records each draw's pen width; no existing test changed.
- `CLAUDE.md` lists the two new shared files. `README.md` does not describe the Border width page, so it is unchanged.
- [[TST-0002-Comic-Panels-On-Device]] has a new step 17 with its Expect. Its Evidence is untouched.
- Checks on 2026-12-19: `npx jest` 289 passed, 0 failed (271 before, plus 14 drop-down tests, 3 screen tests and 1 plan test). `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.
- Still open: step 17 of [[TST-0002-Comic-Panels-On-Device]] on the Supernote, which needs an install and the owner's eye on the look.

## Device check moved
On 2026-12-30 the link to TST-0002 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
