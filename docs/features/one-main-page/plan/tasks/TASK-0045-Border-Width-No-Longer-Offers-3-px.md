---
type: "[[task]]"
id: TASK-0045
title: "Border width no longer offers 0.2 (3 px), so the plugin draws no border under 4 px"
status: done
phase:
owner: unassigned
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, at the start of the plan", "Cockpit card fb039c6274f6, 2026-12-21, on borders under 4 px"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0031-Border-Width-Offers-Same-As-The-Template]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Border width no longer offers 0.2 (3 px), so the plugin draws no border under 4 px

After this task, the Border width drop-down on the main page starts at 0.3 (4 px), and so does Border width under Border style on the Edit page. Today both lists start at 0.2, which draws a 3 px border. A 3 px border is too thin to be found as a panel border once it is part of a template ([[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]), so a page drawn with it cannot be turned into a template of panels ([[FEAT-0007-Panels-Become-The-Page-Template]]). With 0.2 gone, the warning about thin borders in FEAT-0007 only meets pages drawn with an older build or by hand.

> [!note] Decided — 2026-12-21
> The width 0.2 goes, and work on the plan starts.

That answers the suggestion in the plan, which followed the question in cockpit card fb039c6274f6 whether the plugin can make such borders at all (TASK-0035, "Decision record").

## What changes
- `BORDER_WIDTHS` in `src/plan.ts` (about line 245) keeps the widths of 0.3 and up. `LINE_WIDTHS` stays whole: it is the shared line-width table, and other code reads widths through it.
- The main page's Border width row (`BORDER_WIDTH_CHOICES`, `App.tsx`) and the Edit page's Border width row under Border style (`WIDTH_CHOICES`, `src/EditPage.tsx`) follow from `BORDER_WIDTHS`, so they lose 0.2 with no change of their own.
- The README line on Border width says "0.3 to 2.0".

## What the task must check
- **A style read from an old 3 px border.** Border style starts on the main page's width; `src/EditPage.tsx` (about line 161) falls back to the default width, 0.5, when that width is not in `BORDER_WIDTHS`. Check that this still holds and add a screen test: with a start width of 288 units, Border style opens on 0.5 and does not crash or show an empty drop-down. The same for the main page's remembered width (`widthMemory` in `App.tsx`): a value that is not in the list falls back to 0.5.
- **A new line that copies the width of an old 3 px line.** With "Same as template", a split of a panel of this plugin's own 3 px lines draws its new lines 3 px wide today (`__tests__/edits.test.ts`, "a panel of this plugin's own 3 px lines"). List every place where a new border takes its width from a line already on the page (Same as template, the joined outline of a merge, Move border, To page edge, New panel) and say in the Outcome what each does now.
- **Lines planned again as they were.** When Remove, Border style or Move border takes away only a stretch of a longer line, the rest is planned again in its old style. A rest that was 3 px stays 3 px: it is the same line, not a new border.
- The unit tests that use 0.2 as "the thinnest border" (`__tests__/gaps.test.ts` THIN, `__tests__/whiteMarks.test.ts` with 288 units, `__tests__/plan.test.ts` on the width list) are changed to what the screen offers now. Tests that read a 3 px line already on the page stay.

## Assumptions the owner can overrule
- A new border that would copy the width of an old 3 px line of this plugin is drawn 4 px (0.3) instead, and the Split page's line says so ("No template border found here: new lines are 4 px."). A rest of an old line planned again as it was keeps its 3 px.
- The two thinner widths 0.1 and below were never offered for borders and stay out.

## Definition of Done
- [x] The main page's Border width drop-down lists 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.5, 2.0 and "Same as template"; Border style on the Edit page lists 0.3 to 2.0 (screen tests).
- [x] Border style opened with a start width of 288 units starts on 0.5 (screen test).
- [x] Every place listed under "What the task must check" has a unit test, and no new border line is planned under 384 units (4 px).
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides (none of them should change).
- [x] README and `CLAUDE.md` ("Project-specific notes") say nothing that still offers 0.2.
- [~] Tablet check with the owner: the Border width list starts at 0.3 on both pages. Superseded by [[TASK-0066-The-Split-And-Edit-Pages-Go]]: there is one page now. `__tests__/plan.test.ts` checks that the list starts at 0.3.

## Outcome
Border width on the main page and under Border style on the Edit page now starts at 0.3 (4 px), and no new border line is planned under 4 px. `BORDER_WIDTHS` in `src/plan.ts` keeps 0.3 and up; `LINE_WIDTHS` still holds 0.2. `THINNEST_BORDER` (0.3) names the thinnest border, and `newBorderWidth` in `src/edits.ts` turns a copied width under 4 px into 4 px.

A width the row does not offer falls back to 0.5. The main page's pick goes through `borderWidthChoice`, and Border style starts on `startBorderUnits`, both in `src/plan.ts`. The main page's remembered width (`widthMemory`) is only ever set from `borderWidthChoice`, so it cannot hold 0.2.

What each place that copies the width of a line already on the page does now:

- **Same as template** (`templateWidths`): a panel of this plugin's 3 px lines gets 4 px new lines, and the Split page says "No template border found here: new lines are 4 px." A template border measured under 4 px would also give 4 px lines.
- **The joined outline of a merge** (`joinPieces`): a group of lines with a new closing line in it is drawn at least 4 px. A group of rests alone keeps its width.
- **Two slanted lines joined by a merge** (`slantedJoin`) and **a closing line on one of this plugin's lines across a slanted gap** (`slantedGapClosers`): at least 4 px.
- **Continuing a border on its own pixels** (`continuation`, used by Merge, Move border and To page edge): a border under 4 px is continued by a 4 px line from the border's first pixel.
- **Move border**: the moved side and the sides drawn longer or shorter to meet it are drawn at least 4 px. Where the moved line runs on past the panel, its two ends stay where they were, 3 px.
- **To page edge**: the two sides that run on to the edge are drawn at least 4 px. A margin line cut between them keeps its two ends at 3 px.
- **New panel**: its four lines take the main page's Border width, which is at least 0.3. Parts of an old 3 px line outside the new panel stay 3 px.
- **Remove** and **Border style**: the rest of a longer 3 px line, planned again where it was, stays 3 px. Border style's new lines take the chosen width.

## Evidence
- 2026-12-21: `npx jest` 26 suites, 701 tests passed, 0 failed (exit 0). New tests: `__tests__/edits.test.ts` "TASK-0045: no new border line under 4 px, and rests of old 3 px lines stay 3 px" (11 tests), `__tests__/plan.test.ts` "line widths" (2 new tests), `__tests__/screen.test.tsx` "Border style on the Edit page opened with a start width of 288 units (TASK-0045)" and the explicit list in "the Border width drop-down". Eight of the new edits tests fail when `newBorderWidth` and `continuation` copy widths unchanged, and the Edit page test fails (an empty Border width box) without `startBorderUnits`.
- Changed to what the screen offers now: `__tests__/gaps.test.ts` THIN is 384, `__tests__/whiteMarks.test.ts` uses 384 in place of 288, `__tests__/plan.test.ts` lists 0.3 to 2.0, and the two TASK-0031 tests in `__tests__/edits.test.ts` expect 4 px lines.
- `npx tsc --noEmit` exit 0. `npx eslint --max-warnings 0 src App.tsx __tests__` exit 0, and `npx eslint src __tests__ App.tsx index.js` exit 0.
- `cmp` finds the six shared files identical with supernote-composition-guides; none of them changed.
- README says "0.3 to 2.0"; `CLAUDE.md` never mentioned 0.2.
- Not done: the tablet check with the owner.

## Notes
- Files: `src/plan.ts`, possibly `src/edits.ts` (widths copied from old lines), tests, `README.md`.
- Risk scan: no trigger applies (no new dependency, setting, path, long step or exposure).

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
