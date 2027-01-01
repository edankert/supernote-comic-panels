---
type: "[[task]]"
id: TASK-0016
title: "The rules of planned splits and merges, tested on the Mac"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19, on starting from the panels that are on the page", "Chat, 2026-12-19, answering the proposal and its four questions (cockpit card 3c062a377c4a)"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]","[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]","[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The rules of planned splits and merges, tested on the Mac

The pure rules behind the main page: where the new borders and the white marks go for each way to split and for a merge, and which panels the finder sees once planned lines are counted. No screen and no device call changes here. The rules are in [[FEAT-0004-One-Main-Page-With-Split-And-Merge]], "What it does".

## Definition of Done
- [x] Grid, Layout, One cut and Cut where I tap each return the planned black lines and white marks for a rectangular panel and a Gap. The unit tests check the panel count, no overlap, equal gaps, the outer edges unchanged and a white mark wherever a new gap meets the old border.
- [x] Layout fits each of the twelve layouts of `src/layouts.ts` inside the panel.
- [x] Split of a panel that is not a rectangle returns a refusal with its sentence, and no lines.
- [x] The empty-page panel: the rectangle inside the margin, and its outer border added to the split's lines. The rule for when a page counts as empty follows the feature note, open question 2, or the owner's answer.
- [x] Merge of two or more neighbours returns white marks over both facing borders along the shared stretch, and black lines closing the gap at both ends. Panels that are not neighbours return a refusal. An L shaped result is allowed and tested.
- [x] The finder takes planned black lines as walls and planned white marks as clearing walls, so a planned panel is found by a tap and can be split or merged again. A test splits, then merges two of the new panels, then splits the merged panel.
- [x] The quick answer for a tap inside a panel this plugin drew is dropped, as the Notes say: `ownPanels` skips white marks, and the selection functions of `src/edits.ts` never use it. `App.tsx` still calls `ownAt`; taking that call out is a box of [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]].
- [x] White marks carry this plugin's tag with their own part letter (for example `cp1|<id>|w1`), and `ownPanels` does not count them as border lines.
- [x] The thickness of a template border is measured from the template picture at the place a white mark goes. The mark's width is that thickness plus a few pixels on each side; over a line this plugin drew, its width plus the same. Tested on a picture with a thin and a thick border.
- [x] Undo last change: a list of planned changes, where taking the newest away leaves the rest as they were.
- [x] Every new sentence of the screens is in `src/plan.ts` and tested.
- [x] The shared files are unchanged, or changed in both repos and still identical (`cmp`).
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.

## Steps
1. Write the tests for the four ways to split and for merge from the feature note, and see them fail.
2. Write the geometry in `src/plan.ts` and `src/layouts.ts`.
3. Feed planned lines and marks to the finder, from Comic Panels' own code.
4. Settle the quick answer for own panels and the white mark's tag.
5. Measure the template border and set the white mark's width.

## Notes
- The shared `src/panels.ts` already reads a white straight line tagged `cp` on a ticked layer as clearing walls (`wallKind`), so the marks on the note need nothing new there.
- Merge with a gap: the two facing borders are two lines with the gap between them, so both get white, and the gap's two ends get a short black line each.
- The quick answer for a tap inside a panel this plugin drew is dropped, not kept behind the white marks. The four tagged lines of an old panel still form the old rectangle after a split, so the screens select panels only through the panel finder on the walls with the planned lines. `ownPanels` now leaves white marks out; [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]] removes `ownAt` and `panelAt` from `App.tsx`.

## Outcome
The rules are in a new file, `src/edits.ts`, with the sentences in `src/plan.ts` and two helpers in `src/layouts.ts` (`fitLayout` and `gridPanels`; `layoutPanels` now uses the same placement and gives the same panels). The tests are in `__tests__/edits.test.ts` (27 tests). `npm test` passes 316 tests in 17 suites; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. The shared files are unchanged.

- **Split.** `planSplit` takes the selected panels, a way to split (Grid, Layout, One cut, Cut where I tap) and the Gap and Border width rows. Each new panel gets a black line on every side that is not on the old border; where a gap meets the old border, one white line covers the border across the gap. A panel that is not a rectangle, or that would give a panel under 24 px, is left out with its sentence; the others are split.
- **The empty page.** A tap finds the empty-page panel only when no wall touches the page inside the margin. The margin is passed in (120 px unless the screen gives another, open question 1). Split on it draws every new panel's whole box and no white mark, the same lines "Draw a layout" drew.
- **Merge.** `planMerge` finds where the selected panels face each other across one gap, puts white over both facing borders and closes the gap at both ends with a short black line. Four panels around a crossing of gaps become one rectangle; an L is allowed and cannot be split.
- **The finder.** `wallsWithPlan` adds the planned lines on top of the walls in the order Draw puts them in (change by change, white marks before black lines), so `findPanel`, `toggleSelection` and `resolveSelection` find planned panels. The test splits, merges two of the new panels and splits the merged panel.
- **The white mark's width.** The border is measured on the walls, which hold the template's ink map, at the place the mark goes: the run of 4 px cells across it, so never thinner than the ink. The mark is that plus 4 px on each side. This is the cell map, not the picture's pixels: the device keeps only the cell map, so the measure can be up to 4 px too wide on each side. Over a line this plugin drew, the same measure covers its width.
- **Cut where I tap** uses the same relative point in every selected panel (open question 3).
- **Not done here:** `App.tsx` still uses the quick answer (`ownAt`); TASK-0018 removes it (see Notes). Whether a white line on the device has square, round or flat ends is not known; the marks stop half their width short of each end, which is right for square and round ends ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]).
