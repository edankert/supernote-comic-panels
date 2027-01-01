---
type: "[[task]]"
id: TASK-0039
title: "An Edit page, and Remove takes the borders of panels off the page"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0040-Border-Style-Changes-Drawn-Borders]]", "[[TASK-0041-Move-Border-With-The-Panel-Across-Following]]", "[[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]", "[[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]"]
related: ["[[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]", "[[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
superseded_by: "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]"
---

# An Edit page, and Remove takes the borders of panels off the page

Superseded by [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]). Kept: `planRemove`, `coverStretch` and the taking away of a stretch of a line. Remove becomes a button in the selection row, and "All panels" becomes part of Start again ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]). The Edit page goes.

After this task, the main page has an Edit button that opens an Edit page, and its first change, **Remove**, takes the borders of the selected panels off the page. "All panels" takes away every line and white mark this plugin put on the page, so a page that went wrong can start again. This is item 2 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] (accepted 2026-12-20, see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]). Decided the same day: white over an old border counts as removing it, because the user does not mind how it is done. So a template border is removed by covering it in white, which REF-0001 used to call impossible.

This task also builds what the later changes share, so it comes before [[TASK-0040-Border-Style-Changes-Drawn-Borders]], [[TASK-0041-Move-Border-With-The-Panel-Across-Following]], [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]], [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]] and [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]].

## Today
- Nothing takes a panel's borders off the page. Merge removes one shared border; Clear drawing removes the user's strokes, never borders.
- A planned change can take this plugin's lines away (`removes` on `LineChange`, TASK-0020), and Draw deletes them only when they carry this plugin's tag and lie where the plan saw them (`findOwnLine`).
- `ownPageLines` in `src/plan.ts` lists this plugin's black lines on the ticked layers; this plugin's white marks are not listed.
- `markAlong` places a white mark along a level or upright border with rules for each end (`EndRule`: what must be cleared, and how far the mark may reach).

## Where it lives on screen
- **Main page:** an Edit button in the selection row, between Merge and Clear drawing. It is on whenever the plan buttons are on.
- **Edit page** (`src/EditPage.tsx`, new), built like the Split page (`src/SplitPage.tsx`): title bar "Edit" with ‹; the preview; the Change row, a drop-down (`src/DropDown.tsx`) with Move border, To page edge, Remove, Border style, New panel and Cover gaps, and Reset at its right; the rows of the chosen change; the message line. Until the later tasks land, the drop-down lists only the changes that are built.
- The preview shows the first selected panel and its neighbours, 200 page pixels past its border (the Split page uses 60), with every planned line and the pending change drawn over it (`PlannedLinesView`). With no panel selected, or with "All panels", it shows the whole page.
- ‹ keeps the pending change as one planned change; Reset drops it and keeps the chosen change and its rows. The page opens on the change used last while the plugin runs. Nothing on the Edit page changes the note.
- **Remove** has one row, **What**: two buttons, "Selected panels" and "All panels", starting on "Selected panels".

## What Remove plans
For each selected panel, for each of its sides:
- **A side that is this plugin's line** (`ownSidesOfPanel`): the line is taken away. When the line runs on past the panel's corners, as the outer border of a row or a line joined by Merge does, only the stretch along this panel goes: the line is taken away and the parts outside the stretch are planned again as black lines of the same width and colour. This is the new helper `takeStretch`.
- **A side that is a template border or the user's line**: a white mark along the side, from corner to corner, placed by `markAlong`'s end rules: at a corner where another border stays, the mark stops at that border's near edge (no notch); where nothing stays, it clears the border's end fully. This is the new helper `coverStretch`.
- Where a border of this panel runs on across a gap to a neighbour (a template outer border along a row), the white mark runs across the gap to the neighbour's border, so no stub is left in the gap.
- With `coverStretch` and `takeStretch` both available, a panel whose sides are mixed (some own, some template) is handled side by side.

"All panels" plans one change that takes away every line with this plugin's tag on the ticked Panel layers: black lines and white marks. Taking a white mark away brings back the template border under it. The page then shows its template as it was before the plugin ran. A new list, this plugin's white marks on the ticked layers, joins `ownPageLines`.

## What it refuses
- No panel selected with "Selected panels": "Select a panel on the main page first."
- A side that is also the border of the panel next to it, with no gap between (one template line between two panels): that side is left, and the message line says "One side is also the border of the panel next to it, so it stays. Merge the two panels to remove it."
- A panel with more than four sides whose borders are not all this plugin's lines: "This panel does not have four straight sides, so only the lines Comic Panels drew can be taken off it." Its own lines are still taken away.
- "All panels" on a page with no line of this plugin: "Comic Panels has drawn nothing on the ticked layers, so there is nothing to take away." When the page has template panels, the line after it says "The template's panels stay. Select them and choose Remove to cover their borders in white."

## Assumptions the owner can overrule
- Removing a panel's borders leaves the drawing inside it, as Clip Studio Paint's "Delete only border" does. Clear drawing is still the way to remove drawing.
- "All panels" takes away only this plugin's lines and white marks. It does not cover the template's panels in white; selecting them and choosing Remove does that.
- "All panels" works on the ticked Panel layers, the layers the main page reads panels from.
- The Edit button sits in the selection row and not as a seventh way on the Split page, because Split splits and Edit changes what is already there.

## Definition of Done
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0039"): `takeStretch` of a line along three panels takes the middle stretch and plans the two ends again with the line's width and colour; `coverStretch` along a template side stops at the near edge of a border that stays; Remove of a panel with four own sides takes the four lines away and plans no white mark; Remove of a template panel plans four white marks and no black line; a mixed panel gets both; a side shared with a neighbour with no gap is left with its sentence; "All panels" takes away every tagged line and white mark on the ticked layers and nothing else (a user's line in the same place stays).
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`, on page 19's numbers: after Remove of a template panel inside a row of three, every pixel of its four borders is white, no pixel of the neighbours' borders is white, and no stub of the outer border is left in the gaps on either side.
- [x] Unit tests (`__tests__/plan.test.ts`): `planCounts` and the main page's planned line count the new kind of change ("1 removal"); the sentences above.
- [x] Screen tests against the stand-in Supernote: the selection row shows Split, Merge, Edit, Clear drawing, Undo last change; Edit opens the Edit page with Remove; ‹ plans the change and the picture shows it; Undo last change takes it back; Draw receives the lines to take away and the white marks; a Draw with lines to take away and no new black line works on both the lasso way and the file way (today's `drawPlan` has not had a change with nothing new to draw; check it and fix it under this task if it needs a line to insert).
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner, on a copy of a note: the selection row still fits on one line beside the counts; Remove of one panel this plugin drew, and of one template panel, then Draw; the Supernote's undo takes the first back. "All panels" on a page with this plugin's panels leaves the template as it was.

## Steps
1. `takeStretch`, `coverStretch` and the list of this plugin's white marks, with tests.
2. The Remove planner and the new kind of change.
3. The Edit button and the Edit page, with the Change drop-down and the What row.
4. Draw with nothing new to draw.
5. Notes and the log line.

## Notes
- Files: `App.tsx` (Edit button, the page switch), `src/EditPage.tsx` (new), `src/edits.ts`, `src/plan.ts`, `src/supernote.ts` only if step 4 needs it, tests. `src/DropDown.tsx` is shared and is used as it is.
- Impact: FEAT-0004's "The selection row" names four buttons; it gets the fifth when this lands. REF-0001's row "Delete a panel" changes from "missing".
- Risk scan: no trigger applies. White marks along a whole side add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]], whose rules they follow.

## Outcome
Built on 2026-12-20; not yet seen on the tablet. The selection row of the main page has a fifth button, Edit, between Merge and Clear drawing. It opens the new Edit page (`src/EditPage.tsx`), which has the Change drop-down with Remove and Border style, Reset, the What row (Selected panels, All panels), a preview and the message line. Remove takes the four borders of each selected panel off: this plugin's lines are taken away (only the panel's stretch of a longer line; the rest is planned again), and a border of the template or of the user's drawing gets white marks that run on across a gap, so no stub is left. A side shared with the panel next to it, with no gap, stays with its sentence. "All panels" takes away every line and white mark of this plugin on the ticked layers.

Defect found and fixed in `drawPlan` (`src/supernote.ts`): a change with old lines to take away but no new line returned "nothing" at once and never looked up the layer, so a Remove of this plugin's lines would have drawn nothing and deleted nothing. Draw now finds the layer the old lines lie on, writes no sticker when there is no new line, and takes the lines away with the lasso (so the Supernote's undo brings them back) or the file way. When the lines lie on more than one layer it takes the file way, and the page says the undo cannot take it back ("spread", `noUndoLine('spread')` in `src/plan.ts`).

Evidence, from `npx jest -t "TASK-003[89]|TASK-0040" --verbose` and the full run:
- edits.test, describe "TASK-0039": "takeStretch of a line along three panels takes the middle stretch and plans the two ends again in its width and colour", "Remove of a panel with four sides of this plugin takes the four lines away and plans no white mark", "Remove of a panel of the user's lines plans four white marks along its sides and no black line", "a mixed panel ...", "a side shared with the panel next to it, with no gap, stays with its sentence", "All panels takes away every line and white mark of this plugin on the ticked layers, and nothing else", "coverStretch stops before a border that stays, and clears the border to its end at the other end", all passing.
- whiteMarks.test, on page 19's numbers: "three boxes: the middle panel's borders turn white, the neighbours' stay black, and no stub is left in the gaps", and the same with top and bottom borders running across the row, passing.
- plan.test: "the main page counts removals and border style changes in its planned line", "the sentences of Remove and Border style", "one device log line per plan of the Edit page", passing. edits.test's `planCounts` test counts removals.
- screen.test: "the selection row shows Split, Merge, Edit, Clear drawing and Undo last change; Edit opens the Edit page with Remove, and ‹ goes back", "Remove of a panel this plugin drew: ‹ plans it, the picture shows the lines gone, Undo takes it back, and Draw gets the four lines to take away and nothing new", "Remove of a panel of the user's lines plans four white marks and no black line, and Draw gets them", passing.
- draw.test: "Remove of an own panel: the lasso takes the four lines, no sticker goes in, and one undo brings them back", "with the lasso refused, the file way deletes the four lines by the numbers of a fresh read, and inserts nothing", passing.
- The log line reads, for example, "CPTIME edit preview: remove selected panels, 1 panel, 0 black lines, 4 white marks, 0 taken away" (`editPreviewLogLine`).
- `npm test`: 26 suites, 637 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. The six `cmp` checks find the shared files the same.

Readings chosen: Edit is on whenever the plan buttons are on, also with no panel selected. The Change drop-down lists only the two changes built so far. A side counts as shared when another panel lies just past the border with no gap. A white mark over a template corner gets a narrow extra mark at the corner (at most 6 px wide) so no corner pixel is left. The preview of "All panels" cannot show a template border that comes back when a white mark is taken away, because the picture holds no pixels under the mark. The tablet check is still open.
