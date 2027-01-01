---
type: "[[task]]"
id: TASK-0018
title: "The main page, the Split page and the Clear page"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19", "Chat, 2026-12-19, on the proposal and its four questions (cockpit card 3c062a377c4a)"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "L"
due: ""
depends: ["[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]"]
blocks: ["[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The main page, the Split page and the Clear page

The screens in `App.tsx`: one main page that selects panels and draws, a Split page with a preview and four ways to split, and a Clear page that only plans. The pattern is the main page of supernote-composition-guides FEAT-0005.

## Definition of Done
- [x] The main page shows, from the top: the picture, the selection row, Panel layers, Layer (starts on "Panels"), Border width, Gap, the message line and Draw. The Action row, Next, the "Pick a panel" page, the separate panel screen and the Old panels row are gone.
- [x] A tap selects and shades a panel, a second tap unselects it, any number can be selected. The row says "No panel selected", "1 panel selected" or "2 panels selected".
- [x] Split, Merge, Clear drawing and Undo last change are on and off as the feature note says.
- [x] Planned black lines and white marks show over the picture at once.
- [x] The Split page has the preview and Grid (Across and Down with − and +), Layout, One cut and Cut where I tap. Its Split button plans and goes back; ‹ goes back without planning.
- [x] The Clear page shows the layers with ticks and counts and Across the border (Keep, Remove), and deletes nothing. The main page then shows the number to remove on each panel.
- [x] Draw is off while nothing is planned. Draw calls the device side and closes the plugin; when Draw stops on a changed page, the page stays open with its sentence. ✕ leaves with the note unchanged.
- [x] `App.tsx` no longer calls `ownAt` or `ownPanels` to answer a tap: every tap is answered by the selection functions of `src/edits.ts` (moved here from [[TASK-0016-Rules-For-Planned-Splits-And-Merges]]).
- [x] The old device routes `drawPanels` and `splitPanelOnPage`, with `readNewLines` and "Old panels: Replace", are deleted from `src/supernote.ts` and `src/plan.ts` once no screen calls them (moved here from [[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]], which only adds the new Draw so the old screens keep compiling until they go).
- [x] The lasso button "Panel" opens the main page with the lassoed panel selected.
- [x] The page fits the A5 X2 without scrolling. Moved to [[TASK-0019-Run-The-Main-Page-On-The-Supernote]] as a box there: only the tablet can show it. The page has no scrolling view, so what this task can check is done.
- [x] Screen tests (`__tests__/screen.test.tsx`) with the stand-in Supernote cover each item above.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds the shared files identical with supernote-composition-guides.

## Steps
1. Write the screen tests from the feature note.
2. Build the main page and the selection row in `App.tsx`.
3. Build the Split page and the Clear page.
4. Remove the old pages and rows.

## Notes
- If the shared `src/PanelPicker.tsx` needs a new prop (for example to draw white lines over the picture), add it in both repos at once.

## Outcome
The plugin now opens on one main page. From the top it shows the picture of the page, the selection row (the count, then Split, Merge, Clear drawing and Undo last change), Panel layers, Layer, Border width, Gap, the message line and Draw. A tap selects a panel and a second tap unselects it, through `toggleSelection` and `resolveSelection` in `src/edits.ts`. Planned black lines show in black and white marks in white over the picture (`src/PlannedLines.tsx`). A panel with a planned clear shows a label such as "3 to clear". The message line says what is planned, such as "Planned: 1 split and 2 clears (5 items)."

The Split page (`src/SplitPage.tsx`) shows a preview of the first selected panel with its new borders, the four ways (Grid, Layout, One cut, Cut where I tap) and the rows of the way chosen. Across and Down run from 1 to `GRID_MAX`. Margin shows only when the empty page is selected. Split plans the split for every selected panel and goes back; ‹ goes back without planning. The Clear page (`src/ClearPage.tsx`) reads the page once for all selected panels (`analysePanels` in `src/supernote.ts`), lists the layers with ticks and counts and "Across the border", and removes nothing; ‹ plans one clear per panel that has something to clear.

Draw calls `drawPlan` with the walls without the planned lines, the ticked Panel layers as edge layers and the margin. It closes the plugin after a clean draw. When the page changed, the page stays open with the sentence from `afterDrawPlanMessage` and the new counts (`applyRecounts`).

Removed: the Action row, Next, the "Pick a panel" page, the panel screen, Old panels and Replace, `drawPanels`, `splitPanelOnPage`, `readNewLines`, `runClear`, `ownPanels`, `panelAt`, `tapPick`, `pickedRegion`, the old report texts, and `__tests__/newLines.test.ts`. The README and `CLAUDE.md` describe the new pages.

Readings chosen:
- One Undo takes back everything one tap planned. A visit to the Clear page with two panels selected plans two clears, and one Undo removes both.
- The selection is emptied after a split, merge or clear is planned.
- The Across the border choices keep their existing labels, "Keep" and "Remove too".
- After a Draw that changed the note but left the page open (lines refused after clears ran, or a note that could not be reloaded), the plan buttons and Draw go off until the plugin is opened again.

Checks: `npm test` 17 suites, 319 tests passed, 0 failed (30 screen tests); `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` clean; `cmp` finds the six shared files identical with supernote-composition-guides. The page has no scrolling view, but whether it fits the A5 X2 is left for [[TASK-0019-Run-The-Main-Page-On-The-Supernote]], so that box stays open.
