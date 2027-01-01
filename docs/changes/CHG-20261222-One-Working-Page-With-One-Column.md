---
type: "[[change]]"
id: CHG-20261222-One-Working-Page-With-One-Column
title: "One working page: one column holds the tools, the settings and Page set-up"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0065."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0066-The-Split-And-Edit-Pages-Go]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# One working page: one column holds the tools, the settings and Page set-up

## Summary
The plugin now has one working page, and nothing on it moves when you take another tool. The Split and Edit pages can no longer be opened. The change is not on the Supernote yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, layout.** The picture of the whole page is on the left, and one column is on the right.
- **Main page, tools.** The top of the column is a block that never changes height: "Vertical line", "Horizontal line", "Grid", "Layout", "Start again" and Snap. Under them are the rows of the tool in use: Columns and Rows, or the selected line's two ends and angle.
- **Main page, settings.** Below the tools are Border width, Border colour, Gaps and one row "Page set-up".
- **Page set-up, new page.** It opens Margins, Panel layers, Layer and Draw as.
- **Layout page.** "Layout" in the tools opens the list of layouts.
- **Main page, selection row.** It holds Merge, Remove, Clear drawing and Undo. Remove takes off the selected line, or else the borders of the selected panels.
- **Main page, warnings.** The warnings of Draw as "Template" stand under the picture, apart from the message line.
- **Main page, planned clears.** A planned clear is counted again when the ticks under Panel layers change.
- **Split and Edit pages.** No button leads to them. These functions have no way in any more: Manual cuts and Reset, Move border, To page edge, New panel, Cover gaps, and Remove with "All panels".

## Screen texts that changed
"Before" is the text in the installed version 0.0.15, or in the page as it was just before this change.

| Where | Before | After |
| --- | --- | --- |
| Line directions | "Side by side", "One above the other" | "Vertical", "Horizontal" |
| The two Gaps drop-downs | "Side by side", "Above and below" | "Horizontal", "Vertical" |
| The same drop-downs, for a screen reader | "Gap side by side", "Gap one above the other" | "Horizontal gap", "Vertical gap" |
| The two rows of Grid | "Across", "Down" | "Columns", "Rows" |
| Selection row | "Undo last change" | "Undo" |
| Line button | "Remove line" | "Remove", in the selection row |
| Message with nothing ticked | "Tick a layer under Panel layers" | "Tick a layer under Page set-up, Panel layers" |
| Description of Gaps | "The space between new panels side by side, and one above the other." | "The space between new panels: Horizontal from left to right, Vertical from top down." |
| Message after Draw | Started with "Done." | No "Done." |
| New row and page | none | "Page set-up" |
| New button, with Grid on the area inside the margins | none | "Outer border" |

## The page at 1024 x 1365
The places are worked out from the styles, since the test tools have no layout of their own. They have not been seen on a Supernote.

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

The warnings of Draw as "Template" start at about 951, under the picture.

## Contracts
- New files: `src/Tools.tsx` (the tool block) and `src/PageSetUp.tsx`. `src/LineTools.tsx` is gone.
- Draw, `drawTemplate` and `src/supernote.ts` are unchanged, and no expected value of what Draw receives changed.
- The device log says "vertical" and "horizontal".

## Limits
- The message line holds three lines, so a longer sentence after Draw is cut off.
- `src/SplitPage.tsx` and `src/EditPage.tsx` are still in the code until [[TASK-0066-The-Split-And-Edit-Pages-Go]].

## Migration
None.

## Verification
- The implementer's run on 2026-12-22: `npm test` 34 suites, 1128 passed, 0 failed (33 suites and 1135 before). In `__tests__/screen.test.tsx`, 19 tests of the Split and Edit screens were removed because those pages cannot be opened, 11 were rewritten into 10 on the working page, and 8 were added. 5 tests were added in other files.
- `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
- [x] [[TASK-0066-The-Split-And-Edit-Pages-Go]] deletes the two old pages and rewrites the page descriptions in `CLAUDE.md`.
