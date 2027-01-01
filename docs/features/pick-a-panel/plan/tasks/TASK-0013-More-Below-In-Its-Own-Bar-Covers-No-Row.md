---
type: "[[task]]"
id: TASK-0013
title: "More below sits in its own bar and covers no row"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19, with the guide page of Composition Guides 0.0.5 on the tablet"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0009-Take-The-Shared-Picker-File-With-Its-New-Options]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# More below sits in its own bar and covers no row

"▼ More below" no longer looks like a label dropped on top of a row. It gets a bar of its own with a line along its top, and at the end of a list nothing lies under it. In supernote-composition-guides the old band was seen to cover a row's description, and the fix is required in every plugin. Every list in Comic Panels is the `ListWindow` of `src/PanelPicker.tsx`, the file shared with that plugin, so the fix arrives here as a copy of that file and of `src/geometry.ts` (its TASK-0022).

## What changes on the screen
- **Before.** "▼ More below" was a white band laid over the bottom of a list. It had no edge of its own, so it looked like part of the page with a row's text sliced through. On the guide page of 0.0.5 it lay over the Grid row and cut that row's description in half (screenshot taken over USB, 2026-12-19 12:42).
- **A bar with its own edge.** "▼ More below" is now a bar 40 px high at the foot of the list, with a black line across the whole width of the screen along its top. The rows' own lines stop 28 px from each side, so the bar's line reads as the edge of the list, and a row that runs past it reads as scrolled out of view, the same as under the title bar.
- **Nothing hidden at the end.** Every list has 40 px of empty room under its last row. When the list is scrolled to its end the bar goes, and what it leaves bare is that empty room, never a row.
- **Only for rows.** The bar shows while part of a row lies below the list's lower edge by more than 4 px. The empty room does not count. A list whose rows fit shows no bar.
- **The end of a scroll.** The list reads its position again when a drag ends and when a glide stops. Android sends no last scroll event when a list stops, so without this the bar could stay after the last row came into view.

This is the rule Tone Fill already has for its lists (its TASK-0038, tried by the owner on the tablet), plus the line along the top.

## Definition of Done
- [x] `src/PanelPicker.tsx` and `src/geometry.ts` here are byte-identical with the ones in supernote-composition-guides (`cmp`), and so are `src/panels.ts` and `src/pixels.ts`.
- [x] The unit tests of `showsMoreBelow` and the screen test of the list (`__tests__/listWindow.test.tsx`) run here too and pass.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.

## Notes
- The look on the tablet is judged once, in supernote-composition-guides (step 17 of its TST-0006), because the file is the same. The lists of Comic Panels are short and mostly fit the screen, so here the bar rarely shows.
- A list whose rows just fit can now be dragged up to 40 px into its empty room. No bar shows then.
- No commit. The version rises only through `npm run install:device`.

## Outcome
Every list in Comic Panels now shows "▼ More below" in a 40 px bar with a line along its top, and the bar covers no row at the end of a list. The look is judged once, on the tablet, in Composition Guides (its TASK-0022).

- `src/PanelPicker.tsx` and `src/geometry.ts` are copies of the files in Composition Guides.
- Tests: `__tests__/geometry.test.ts` gained two tests, and the new `__tests__/listWindow.test.tsx` has five.
- Checks run by the main session on 2026-12-19: `npx tsc --noEmit` clean, `npx eslint src __tests__ App.tsx index.js` clean, `npx jest` 14 suites and 267 tests passed. `cmp` found the four shared files the same.
- `npm run install:device` built version 0.0.5 and put it in `MyStyle` at 12:49 (874,727 bytes).
- Change note: [[CHG-20261219-More-Below-In-Its-Own-Bar]].
