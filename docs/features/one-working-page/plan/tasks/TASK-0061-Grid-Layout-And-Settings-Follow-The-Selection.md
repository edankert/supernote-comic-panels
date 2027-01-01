---
type: "[[task]]"
id: TASK-0061
title: "Grid, Layout and the line settings follow the selection"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on when the settings count", "Chat, 2026-12-22, on dragging a rectangle and on how a new page opens", "Chat, 2026-12-22, on making and editing panels"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]"]
blocks: []
related: []
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Grid, Layout and the line settings follow the selection

After this task, the rules let Grid, Layout, Border width, Border colour and Gaps act on what is selected, at once. Today a setting counts only for the next new line, and Grid and Layout are chosen on another page.

## Grid and Layout
- **Grid** has Columns and Rows, 1 to 6 each (`GRID_MAX`). A press puts the lines in; the next press changes the same request while the same panel is the one being worked on. After the selection changes, or another tool adds something, its lines are ordinary lines.
- Grid is offered for any rectangular panel.
- **Layout** is offered only when the selection is the whole area inside the margins (a new page, or after Start again). Picking another layout replaces the first one while nothing was added after it.

## Settings
- **Drawn panels selected:** the width and colour rows show those panels' values, and a change restyles them (`planStyle`).
- **A planned line selected, or panels with planned lines:** width, colour and the gap of that line's direction change its request, and the picture follows.
- A gap too narrow for the width (`gapTooNarrow`) is refused with today's sentence.

## Assumptions the owner can overrule
- The pieces of a panel stay selected after a line, a Grid or a Layout, so a second line or one more column works on all of them. This changes `addStep` in `App.tsx`, which empties the selection after each change.
- With several panels selected, Grid does the same in each of them, as the Split page does.
- With nothing selected, a changed setting applies to every line planned and not yet drawn, and to the next new ones.
- When the selected panels differ in width or colour, the row shows "Mixed", and nothing changes until the user picks a value.
- Gaps change planned lines only. The gap between two drawn panels is changed by moving a border.
- "Same as template" stays a choice of Border width for new lines. For drawn panels it is left out, as in Border style today.
- Where Grid is not offered (a panel with a slanted side), the lines still are. The Split page offers Grid there today.

## Points to decide here
Both are decided and built; see the Outcome. Found while [[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]] was built, and left as they are. Neither is a defect of that task.
- **A border shared with a panel that is not selected.** A line across the page leaves such a border whole, so that panel stays closed. A normal Split (`planSplit`) still opens it, so that panel is no longer closed. The lines that Grid and Layout put in should follow the page line's rule.
- **One line can change width between panels.** With Border width "Same as template", each panel takes the width of its own borders. A line across several panels then changes width where it passes from one to the next. Decide whether one line keeps one width.

## Definition of Done
- [x] Unit tests: Columns 2, 3, 2 leave one request with 2 columns; after another line, a press on Columns starts a new request; Grid 1 by 1 on the area inside the margins draws its outer border.
- [x] Unit tests: whether Grid and Layout are offered, for a rectangle, a slanted panel, an L shape, the area inside the margins and one drawn panel.
- [x] Unit tests: the values the rows show for one panel, for equal panels and for mixed panels; a change with drawn panels gives the change of `planStyle`; a change of width, colour and gap on a planned line changes its request.
- [x] Unit test: a gap that is too narrow is refused and the plan stays as it was.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Outcome

Border width, Border colour and Gaps on the main page now show the values of the selected panels and change them at once. The rules for Grid and Layout on the selection are built and tested, but have no buttons yet. The panels a split makes stay selected. Nothing was tried on the Supernote.

**The two points decided:**
- A Grid or Layout line leaves a border whole when the panel across it is not cut at the same place, as a line across the page does. This also changes the present Split page. Manual still opens such a border, because the note names only Grid and Layout.
- One line keeps one width. With "Same as template" it takes the thinnest template border of the panels it cuts.

**What TASK-0064 must call, in `src/requests.ts`:**
- After a line goes in, `selectionAfter(plan)` gives the panels to keep selected. `ask` in `App.tsx` does this already.
- With a line held, pass its ref instead of `null` to `settingsShown` and `changeSetting` in `App.tsx`. The rows then show and change that line. A border already on the page has no settings of its own: the rows stay with the selected panels.
- After a line has moved, `keptSelection(before, after, points)` finds the selected panels again. `moveLine` does not call it yet.

**What TASK-0065 must call, in `src/requests.ts`:**
- `waysOffered(plan, points)` says whether Grid and Layout are offered.
- `waysShown(plan, points)` gives the Columns, Rows and layout to show.
- `pressWay(plan, points, way, options)` answers a press on Columns, Rows or a layout. Store its `plan` as one Undo entry and its `selection` as the new selection. A `null` plan means nothing changes; show `message`. On the area inside the margins, 1 by 1 must be a press of its own, because Columns and Rows already show 1 there.

**Choices made here:**
- A picked value also becomes the setting for new lines, also when panels were selected. A refused pick does not.
- A new line takes the last picked values, not those the rows show for a selected panel.
- With nothing selected, a pick changes planned lines, Grids, Layouts, Manual cuts, merges and new panels. It leaves planned moves, slants and Border style changes as they are.
- The colour of a border of the template or of the user's own drawing cannot be told, so no square is framed. Its width shows only when it was measured to the pixel. Beside a known value the row shows "Mixed".
- A second pick on the same drawn panels replaces the first in the plan, and Undo still takes back one pick at a time.
- A Grid that is changed keeps its own width, colour and gaps. Back at 1 by 1 in a panel with a border, it leaves the plan.

## Notes
- Files: the requests file, `src/edits.ts`, `src/plan.ts`, `src/layouts.ts`, tests.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.
