---
type: "[[task]]"
id: TASK-0065
title: "One column holds the tools, the settings and Page set-up"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on the split screen that jumps", "Chat, 2026-12-22, on the place of the layer rows", "Chat, 2026-12-22, on when a setting applies", "Chat, 2026-12-22, on the words horizontal and vertical", "Chat, 2026-12-22, on whether a main page is needed"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]"]
blocks: []
related: ["[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[TASK-0048-Draw-As-Template-On-The-Main-Page]]", "[[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]", "[[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# One column holds the tools, the settings and Page set-up

After this task, the plugin has one working page: the picture on the left, and one column on the right with the tools, the line settings and one row "Page set-up". Nothing in the column moves when the tool changes. Today the Split page's preview changes size because `splitPageRows` gives 1, 2, 4 or 5 rows.

## The column, from the top
1. **Tools, in a block of fixed height:** Vertical line, Horizontal line, Grid, Layout, Start again, and under them the rows of what is in use: Columns and Rows, or the two ends and the angle of the selected line, and Snap. The block is as tall as its tallest state, and empty where a state has fewer rows.
2. **Border width, Border colour, Gaps.** They show and change what is selected ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
3. **Page set-up**, at the foot: one row with a short summary and ›. It opens a list page with Margins, Panel layers, Layer and Draw as. The Template page opens from Draw as.

## The rest of the page
- **Selection row:** Merge, Remove, Clear drawing, Undo. Remove is today's Remove with "Selected panels"; with a line selected it takes that line off.
- **Foot:** the message line and Draw, as today.
- **List pages that stay:** the layouts, Clear drawing, the Template page, and the new Page set-up. Each has ‹.
- "Cannot be undone" and the sentence about thin borders ([[TASK-0048-Draw-As-Template-On-The-Main-Page]]) must still show on the working page before Draw, although Draw as is chosen behind Page set-up.

## Hand-over from TASK-0061
The rules for Grid and Layout as buttons on the selection are built in `src/requests.ts`, and no screen calls them yet.

- Use `waysOffered(plan, points)` to say whether Grid and Layout are offered ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).
- Use `waysShown(plan, points)` for the Columns, Rows and layout to show ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).
- Answer a press on Columns, Rows or a layout with `pressWay(plan, points, way, options)`; a `null` plan changes nothing, and its `message` is shown ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).
- Store the returned `plan` as one Undo entry ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).
- Store the returned `selection` as the new selection ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).
- On the area inside the margins, give a 1 by 1 Grid a press of its own to draw the outer border, because Columns and Rows already show 1 there ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).

## Hand-over from TASK-0062
"Start again" is built and works. It stands for now in the selection row, between Clear drawing and Undo last change, and the row's buttons were made a little narrower to fit it. This task gives it its final place among the tools in the column, takes it out of the selection row, and can give the other buttons their width back ([[TASK-0062-Start-Again-Plans-An-Empty-Page#Outcome|TASK-0062]]).

## Hand-over from TASK-0064
Lines are added, selected and gripped on the picture, with the controls under it ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture#Outcome|TASK-0064]]).

- The state is `lineRef`, `adding` and `snap` in `App.tsx`, and `LineTools` takes everything as props, so it can move to the column.
- By calculation, not measured on a Supernote, there are about 190 units of room under the picture and the two rows need about 135.
- With Draw as "Template" and a three-line message, the numbers can reach the selection row, and the column must end that.
- The Split page must keep importing from `src/LineGrips.tsx` until [[TASK-0066-The-Split-And-Edit-Pages-Go]] removes it.

## Also this task's: count a planned clear again on a change of ticks
Changing the ticks under Panel layers does not count a planned clear again today, although a line on the ticked or unticked layer can change what the clear removes. Draw counts for itself: it changes nothing and shows the new number. After this task, the number on the page is counted again as soon as the ticks change. Left open by [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]].

## Words
- Lines are "Vertical" and "Horizontal", after the way the line runs. Grid's rows are "Columns" and "Rows".
- Gaps are "Horizontal" (the space between two panels next to each other, measured left to right) and "Vertical".
- No screen text says "side by side", "above and below" or "one above the other". This covers `GAP_NAMES`, `GAP_DROP_DOWN_NAMES`, `GRID_ROW_NAMES`, `ROW_DESCRIPTIONS`, the messages and the README.

## Assumptions the owner can overrule
- **The names of the Gaps.** This was the reviewer's recommendation, and it was accepted. It has one catch: a Vertical line opens the Horizontal gap, because one is named after the line and the other after the direction it is measured in.
- The code's own values 'sideBySide' and 'stacked' stay, and so may the device log. Only words the user reads change.
- "Undo last change" becomes "Undo".
- Page set-up's summary names the Layer and Draw as, such as "Panels, Template", since those two decide what Draw does.
- With Start again beside the other tools, one mistaken press replaces the view; Undo takes it back, so it asks no question first.

## Definition of Done
- [x] Screen tests with a window of 1024 x 1365: the picture, the settings rows, Page set-up, the selection row and Draw are at the same place in every state of the tools; nothing scrolls; nothing is cut off.
- [x] Screen tests: Page set-up opens with its four rows, each changes what it changes today, and ‹ comes back with the plan untouched; the Template page still opens and "Cannot be undone" shows on the working page.
- [x] Screen tests: Grid's steppers change the lines on the picture at once; Layout is off unless the area inside the margins is selected; the width and colour rows show the selected panels' values and restyle them; Merge, Remove, Clear drawing and Undo each do their work.
- [x] Screen test: a change of the ticks under Panel layers that changes what a planned clear removes shows the new number before Draw.
- [x] A unit test goes through every text in `src/plan.ts` and finds none of the three phrases.
- [x] No way leads to the Split or the Edit page any more.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `App.tsx`, `src/MainLayout.tsx`, `src/GapsRow.tsx`, a new file for Page set-up, `src/plan.ts` (texts), tests. `src/PanelPicker.tsx` and `src/DropDown.tsx` are shared: use them, do not change them.
- [[TASK-0051-Clean-Up-Settings-On-The-Main-Page]] planned its settings for the main page. Its row goes in Page set-up.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.

## Outcome
The plugin now has one working page, and nothing on it moves when you take another tool. The Split page and the Edit page can no longer be opened. This is checked by automated tests only; nobody has walked it on a Supernote yet ([[TST-0010-One-Working-Page-On-Device]]).

The layout test measures the page at 1024 x 1365. It works the places out from the styles, since the test tools have no layout of their own:

| Block | Top | Height |
| --- | --- | --- |
| Picture (left) | 84 | 859 |
| Tools (right) | 94 | 328 |
| Border width (right) | 434 | 108 |
| Border colour (right) | 542 | 116 |
| Gaps (right) | 658 | 136 |
| Page set-up (right) | 794 | 116 |
| Selection row | 1107 | 68 |
| Message line | 1183 | 84 |
| Draw | 1275 | 70 |

- **The warnings** of Draw as "Template" stand under the picture, in a place of their own from about 951. They no longer share the message line.
- **A planned clear is counted again** when the ticks change. Undo gives back the ticks and the old number. A clear whose panel is not found with the new ticks keeps its number, and Draw still checks it.
- **"Outer border"** shows with Grid while only the area inside the margins is selected. It is the press of its own that TASK-0061 asked for.
- **Grid is off on a panel with a slanted side**, as TASK-0061 decided. Vertical line and Horizontal line still split such a panel.
- **"Done."** no longer starts the sentence after Draw.
- **These functions have no way in any more:** Manual cuts and Reset, Move border, To page edge, New panel, Cover gaps, and Remove with "All panels". Lines and Start again replace Manual cuts, Move border and "All panels"; the rest was dropped in [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]].

Tests: `npm test` passes with 34 suites and 1128 tests. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing, and `cmp` finds the six shared files identical.

Left for [[TASK-0066-The-Split-And-Edit-Pages-Go]]: `src/SplitPage.tsx`, `src/EditPage.tsx`, the rules, texts and tests only they use, and the page descriptions in `CLAUDE.md`. The README already describes the one working page.
