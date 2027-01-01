---
type: "[[feature]]"
id: FEAT-0004
title: "One main page: select panels, plan splits and merges, draw them all at once"
status: superseded
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, about one main page", "Cockpit card 3c062a377c4a, 2026-12-19, the proposal and its four questions", "Chat, 2026-12-20, after walking build 0.0.9 on the tablet", "Chat, 2026-12-20, about starting on an empty page", "Chat, 2026-12-20, about the Split page and the margins", "Chat, 2026-12-20, about the grid option", "Chat, 2026-12-20, after the main session guessed the e-ink screen", "Chat, 2026-12-20, about Reset and several cuts", "Chat, 2026-12-20, after 0.0.11 was installed, about 0.0.10", "Chat, 2026-12-20, answering open question 4 and ISS-0003", "Chat, 2026-12-20, after using build 0.0.12 on the tablet"]
goal: "On a Supernote, the user selects panels on one main page that shows the page with its panels, plans splits, merges and clears on them, sees every planned line over the picture, and puts it all on the note with one Draw that closes the plugin."
requirements: []
tasks: ["[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]", "[[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]", "[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]", "[[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]]", "[[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]", "[[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]", "[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]", "[[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]", "[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]", "[[TASK-0028-Margins-Row-Moves-To-The-Main-Page]]", "[[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]", "[[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]", "[[TASK-0031-Border-Width-Offers-Same-As-The-Template]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0033-Page-Edge-Shows-On-Every-Page]]", "[[TASK-0034-Border-Colour-Shows-Grey-Squares]]", "[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]", "[[TASK-0045-Border-Width-No-Longer-Offers-3-px]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0001-Comic-Panels-First-Version]]", "[[FEAT-0002-Pick-A-Panel-On-The-Page]]", "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]]", "[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
superseded_by: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
---

# One main page: select panels, plan splits and merges, draw them all at once

[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] replaces parts of this note once it is built. The Split page goes, a line on a layer counts as a border only from 4 px wide, Main Layer is no longer ticked by default, and a page with stray lines but no closed panel counts as empty. Until then this note describes the plugin as it is. Draw, Clear drawing and Merge stay as written here.

## Goal
Comic Panels gets one main page, and it is the only page that changes the note. The user selects panels on a picture of the page, plans splits, merges and clears on them, and sees the planned lines over the picture. One Draw puts everything on the note and closes the plugin. New borders are black lines. Panels this plugin drew are redrawn: their old border lines leave the note and the new panels are drawn whole. Template panels keep their old border, with white marks over the parts that must go.

> [!note] Requested — 2026-12-19
> The first version does not work well enough. Panels are selected on a picture of the page's present panels, as in Composition Guides. Panels of a template count too, and are split with white marks and black lines over them. There are more ways to split, and several panels can be merged. Options were to be proposed. The main page shows the layout in use, and no other page draws.

> [!note] Decided — 2026-12-19, cockpit card 3c062a377c4a, the proposal and its four questions
> The proposal is accepted, and all of it goes into the first build.

**How the answer is read.** The proposal is accepted with the proposed answer to each of its four questions. All four ways to split (Grid, Layout, One cut, Cut where I tap) and Merge go in the first build; none is left for later. This is the planner's reading; the owner can correct it.

The main page has the same shape as the main page of supernote-composition-guides FEAT-0005 ("Guides for each panel"). That note is the pattern for the selection row, the drawing over the picture and the Draw that closes.

## What it does
### The main page
- From the top: the picture of the page with its current panels; the selection row; the rows Panel layers, Layer (starts on "Panels"), Border width (a pen size from 0.2 to 2.0, or "Same as template", which gives a split's new lines the width of the panel's template border, [[TASK-0031-Border-Width-Offers-Same-As-The-Template]]) and Gap; one message line; one Draw button. Planned after the requests of 2026-12-20: a Border colour row under Border width ([[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]), two gaps in the Gap row ([[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]) and the Margins row last ([[TASK-0028-Margins-Row-Moves-To-The-Main-Page]]). Planned after the requests of 2026-12-20 on 0.0.12: the rows move into a column beside the picture, and the selection row, message line and Draw go across the foot of the screen ([[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]).
- The picture shows the page as it is, plus every planned change drawn over it: planned black lines in black, planned white marks in white. So the picture is the preview of the whole Draw.
- Draw is the only control that changes the note. After a Draw the plugin closes. No other page draws or deletes.
- ✕ leaves without changing the note. Every planned change is then lost.
- Draw is off and grey while nothing is planned.
- What goes: the Action row (Draw a layout, Split, Clear), Next, the "Pick a panel" page, the separate panel screen with its Split and Clear, and the "Old panels" row with Replace and Keep.

### The selection row
- Directly under the picture. At the left it says "No panel selected", "1 panel selected" or "2 panels selected".
- At the right, five buttons: Split, Merge, Edit, Clear drawing and Undo last change. Edit came with [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]] in [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]; it opens the Edit page.
- Split is on when at least one panel is selected. Merge is on when two or more selected panels are neighbours of each other. Edit is on whenever the plan buttons are on, also with no panel selected. Clear drawing is on when at least one panel is selected. Undo last change is on when anything is planned.

### Selecting panels
- A tap on the picture finds the panel under it, as today: from the template and the lines on the ticked layers (Panel layers). The panel is shaded. A second tap on a selected panel unselects it. Any number of panels can be selected. A tap opens no page.
- A tap outside every panel says that no panel was found there and changes no selection.
- When Panel layers changes, a selected panel whose point no longer lies in a panel leaves the selection; two selected points that now lie in one panel count once.
- The lasso button "Panel" opens the main page with the lassoed panel selected.
- The selection is not kept when the plugin closes.

### Planned changes
A planned change is a split, a merge or a clear that exists only in the plugin until Draw.
- Split and Merge change nothing on the note. Each adds planned black lines and planned white marks, which the picture shows at once.
- The panel finder counts planned black lines as borders, and planned white marks as taking borders away. So a planned panel can be selected, split or merged again before Draw.
- Undo last change takes the newest planned change back, whether it was a split, a merge, a removal or border style change from the Edit page, or a clear set-up. Pressing it again takes the one before.

### An empty page
A page with no panel at all counts as one panel: the page inside the margin (120 px, the start value of the first version). After [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]] it is the page inside four margins, top, left, bottom and right, each set on the Split page of the empty page. [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]] moves the four margins to the main page, and [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] shows the page's outline and a dashed rectangle at the margins while the page has no panel. Split on it draws its outer border as well as the cut. This replaces "Draw a layout": choosing Layout on the Split page of the empty page gives the twelve layouts of the first version. A page whose template is ruled, dotted or a grid counts as a page with no panel too: template ink is a wall only where it is at least 4 px thick and 48 px long, so the rulings, dots and thin grid lines are not walls ([[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]). A straight line on a ticked layer counts only from 4 px wide ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]).

### Split
Split opens the Split page for the selected panels. It has a preview of the first selected panel with the new borders, and three ways to split (since [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]; One cut went because Grid does the same):
- **Grid:** Across and Down, each with − and +. Grid 1 by 1 on a panel with a border plans no line; on the empty page it plans the outer border alone.
- **Layout:** the twelve layouts of the first version (`src/layouts.ts`), fitted inside the panel.
- **Manual** (called "Cut where I tap" until [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]; the stored value stays `tap`): the user taps the preview; the cut goes through that point. After [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]], each tap adds one more cut, a handle at either end can be dragged along the border to slant the cut, and a Remove cut button takes a cut away. Since [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]:
  - Each cut keeps its own direction. The Direction row sets the direction of the next cut only, so changing it keeps the cuts already made.
  - Straight cuts of both directions cross and make a grid of pieces. The pieces are planned by the code Grid uses, so a cut at the middle each way gives the same lines as Grid 2 by 2.
  - A slanted cut may not be crossed. A tap or drag that would cross one is refused with "A slanted cut cannot be crossed. Make it straight or remove it first."
  - While a panel has cuts both ways, a handle moves the whole cut, which stays straight.
  - A new cut is selected as soon as it is added. Only the selected cut shows its two handles and a dashed line along the middle of its gap; a tap on another cut selects that one. The dashes are only on the screen.

Split works on every selected panel, each in its own shape. The gap between the new panels is the Gap row of the main page. Split draws the new border lines. Where a new gap meets an old border, it puts white over that border for the width of the gap, so the old border opens into the gap. Split refuses a panel that does not have four straight sides, with a plain sentence, and plans nothing for it. Since [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] in [[FEAT-0005-Change-Panels-After-They-Are-Drawn]], a panel with four straight sides may have slanted sides when each slanted side is a line this plugin drew; a slanted side drawn by anyone else is still refused.

The preview shows the split live as the way and its settings change; there is no Split button. ‹ goes back to the main page and keeps what the preview shows as one planned change. A Reset button on the line of the way buttons puts the panel back as it was, and ‹ then plans nothing. Since 2026-12-20 Reset keeps the chosen way and its settings shown ([[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]). The page opens on the way used last.

### Merge
Merge works on two or more selected panels that are neighbours: each touches another across one gap. It puts white over the two facing borders along the stretch the two panels share, and draws short black lines that close the gap at both ends of that stretch. A facing border that is a line this plugin drew is taken away instead of covered (next section). The merged panel may be an L shape or another shape that is not a rectangle. Such a panel can be merged again, and cleared, but not split. Since [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]], the gap between the two panels may be slanted when its lines are this plugin's: merging the two halves of a slanted cut takes both of its lines away and gives back the panel from before the cut.

### Panels this plugin drew are redrawn; template panels get white marks
Decided 2026-12-19, question 1 of card 3c062a377c4a: panels this plugin drew are redrawn, and an L shape is allowed too. White marks are used for an unusual shape only where it cannot be made without them. This replaces the planner's earlier assumption, built in version 0.0.8, that every panel is changed the same way with white marks and that Split and Merge delete nothing. [[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]] builds the new rule:
- A side of a panel is this plugin's own when one of this plugin's black lines (never a white mark) lies along it and ends at the panel's corners, so it borders no other panel, and no template border or line of the user's lies under it.
- Split takes the lines of a panel's own sides away and draws each new panel whole on those sides, with no white mark there. A side from the template or from the user's own line still gets white marks where a gap meets it.
- Merge takes away this plugin's lines along the facing borders. It draws the parts of those lines outside the shared stretch again, and joins every new black line with this plugin's lines in a row with it. So the outline of the merged panel, an L shape too, is plain black lines. White marks go only over a facing border of the template or of the user's drawing.
- A planned black line that a later planned change replaces is left out of the plan, not covered with a planned white mark. Undo last change brings it back, and brings back a line of the page that the undone change took away.
- The picture and the Split page's preview cover a line planned for removal with white, and the panel finder no longer counts it as a border.
- The black lines carry this plugin's tag (`cp` and digits), as before. The white marks carry it too, so Clear never removes them and the next run can tell them from the user's white strokes. "Old panels: Replace" stays gone.
- Draw deletes only lines that carry this plugin's tag, found again on the page by their tag and their ends. It deletes them only after the new lines are found on the page: insert, reload, read back, then delete by the numbers of that read, then reload. When an old line is not where the plan saw it, Draw stops before anything changes. When the new lines are not found, nothing old is deleted and the page says so.

The white mark over a template border must be wider than that border. The plugin measures the border's thickness from the template picture. Over a border this plugin drew, it uses that line's width. Both widths get a few pixels added on each side ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]).

### Clear drawing
- Clear drawing opens the Clear page for the selected panels. It shows the layers that hold drawing in them, each with a tick and a count, and "Across the border" with Keep and Remove, as Clear does today. Nothing is deleted on that page.
- ‹ goes back to the main page and plans the clear. The main page shows the number to remove on each panel that has a clear planned.
- Draw deletes, with the safety rules of today (`src/clear.ts`): it saves the note, reads the page again, sorts again, and deletes only when the numbers to remove match the numbers the main page showed. It never removes this plugin's lines or white marks, white strokes, pictures, text, headings or links.

### Draw
Draw first runs the planned clears, then puts in the black lines and the white marks, all on the layer in the Layer row. Once the new lines are found on the page, it takes away the old lines of this plugin that the changes replace. It then closes the plugin. When a recount does not match what the page showed, or an old line to take away has moved, Draw changes nothing at all and the page stays open with a plain sentence, because the page changed under the plugin. Draw still empties the note's undo list, as every draw does today, until [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] is built.

## Scope
In: everything under "What it does".

Out: slanted borders from the template or the user's own lines (`ROADMAP.md`, Later). The slanted cuts of Manual ([[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]) are in, as requested on 2026-12-20. Splitting and merging a panel whose slanted sides this plugin drew came later, in [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] of [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]. Also out: filling a panel; cleaning the gaps; turning a rough sketch into panels; the undo of a drawing ([[FEAT-0003-Undo-A-Drawing-With-One-Tap]]); splitting a panel that is not a rectangle.

Limits that stay: `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` stay byte-identical with supernote-composition-guides; a change to one copy goes to the other in the same session. Device calls stay in `src/supernote.ts`; rules and texts in `src/plan.ts`, `src/layouts.ts` and `src/clear.ts`. With nothing ticked under Panel layers, the page asks the user to tick a layer, as today, because Clear deletes drawing.

## Acceptance
- The main page shows, from the top, the picture, the selection row, Panel layers, Layer, Border width, Gap, the message line and Draw. There is no Action row, no Next and no "Pick a panel" page.
- A tap selects and shades a panel; a second tap unselects it; any number can be selected; the selection row says how many.
- Split, Merge and Clear drawing change nothing on the note; their planned lines show over the picture at once.
- A panel made by a planned split or merge can be selected, and split or merged again, before Draw.
- Undo last change takes the newest planned change back.
- On an empty page, one tap selects the page inside the margin, and Split with Layout "2 x 2" plans the outer border and the four panels.
- Grid, Layout and Manual each plan the borders their unit tests state, inside every selected panel, with white over the old border where a new gap meets it.
- Split refuses a panel that does not have four straight sides, or whose slanted side is not a line this plugin drew, and plans nothing.
- Merge of two neighbours plans white over the facing borders along the shared stretch and black lines closing the gap at both ends; an L shaped result is allowed.
- Split and Merge delete nothing until Draw. Panels this plugin drew lose their old border lines at Draw and are drawn whole; template panels get white marks over the old border.
- The Clear page deletes nothing; Draw deletes only after the recount matches, and never removes protected items or this plugin's lines and white marks.
- Draw puts every planned change in and closes the plugin; ✕ leaves the note as it was.
- `npm test`, `npx tsc --noEmit` and eslint on the plugin's code pass ([[TST-0001-Unit-Tests]]).
- On a Supernote, [[TST-0006-One-Main-Page-On-Device]] is walked on a copy of a note. Not yet done: 0.0.8 waits in `MyStyle` for the owner.

## Verification
The unit and screen tests pass ([[TST-0001-Unit-Tests]]), run on 2026-12-19 after [[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]: `npm test` 17 suites, 339 passed, 0 failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` clean; `cmp` finds the six shared files identical with supernote-composition-guides. Version 0.0.9 was copied to `MyStyle` on the Supernote on 2026-12-19 and replaces 0.0.8, which the owner never walked. Nothing has been walked on the tablet: the owner selects the package and walks [[TST-0006-One-Main-Page-On-Device]], then [[TST-0004-Template-Read-Natively-On-Device]] ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]]). This feature stays `doing` until then.

## Findings
**Impact, 2026-12-19.** No `REQ-*` or `ADR-*` notes exist. Checked: [[FEAT-0001-Comic-Panels-First-Version]], [[FEAT-0002-Pick-A-Panel-On-The-Page]], [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] and their tasks. Tensions found, each settled by the design above or left as an open question below:
- [[FEAT-0002-Pick-A-Panel-On-The-Page]] says only one panel is picked at a time. This feature replaces that with any number.
- [[FEAT-0002-Pick-A-Panel-On-The-Page]] says a tap inside a panel this plugin drew is answered at once from its tagged lines (`ownPanels` in `src/plan.ts`, used in `App.tsx` as `ownAt`). After a planned or drawn split, those four lines still form the old rectangle, so that quick answer would select the old, unsplit panel. [[TASK-0016-Rules-For-Planned-Splits-And-Merges]] makes white marks and planned lines win over it, or drops it.
- [[FEAT-0002-Pick-A-Panel-On-The-Page]] says a region that reaches all four page edges is not a panel (`touchesAllEdges` in `src/pixels.ts`). The empty-page panel changes that only for a page with no panel at all; see open question 2.
- [[FEAT-0001-Comic-Panels-First-Version]] and [[FEAT-0002-Pick-A-Panel-On-The-Page]] say Split works only on panels this plugin drew, and removes the old four lines after the new ones are found. [[TASK-0006-Replace-And-Split-Find-Their-New-Lines]] (now `superseded`) built that read-back for Replace and Split. This feature drops the deletion, so that code goes with Split's old route.
- [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] (parking lot) plans [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]], which takes old lines away with the lasso for Replace and Split. Replace is gone, and since [[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]] Split and Merge delete this plugin's own lines again, with `deleteElements`, so that task is back in the parking lot as `backlog`, to be rewritten when the undo feature is taken up.
- [[TST-0002-Comic-Panels-On-Device]] and [[TASK-0002-Run-It-On-The-Supernote]] (first version on the device) walk "Draw a layout" and Old panels, which this feature removes.
- `ownPanels` groups this plugin's lines by drawing id. White marks with the same tag must not be read as part of a panel: give them their own part letter in the tag (for example `cp1|<id>|w1`), which [[TASK-0016-Rules-For-Planned-Splits-And-Merges]] settles.
- The shared `src/panels.ts` already reads a white straight line tagged `cp` on a ticked layer as clearing walls, so the white marks on the note need no change to the shared files. Planned lines are fed to the finder from Comic Panels' own code; if the shared files must change, the same change goes to supernote-composition-guides.

No phase gate applies: the project uses only the parking lot, and this feature has no phase.

**Risk scan, 2026-12-19.** Triggers that apply:
- *A contract with the user's drawing:* white marks cover part of a border instead of deleting it. If the mark is narrower than the border, a grey edge stays; white on the "Panels" layer does not cover drawing on a layer above it. New [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].
- *A dependency on device behaviour:* white straight lines (pen colour 254) put in by this plugin, and the template border measured from the template picture. Nothing has run on a Supernote. Added to [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]].
- *The undo list:* Draw still empties it until [[FEAT-0003-Undo-A-Drawing-With-One-Tap]]. Recorded in [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]].
- Not applying: no new package, no new setting or environment variable, no new path; the build and its runtime stay as they are.

**First walk of 0.0.9, 2026-12-20.** 0.0.9 was used on the tablet informally, without the device check. Reported:

> [!note] Reported — 2026-12-20, after walking build 0.0.9 on the tablet
> Drawn lines are not accurate: they stick out past the panel they split.
> Undo does not work; the sticker way does not seem to be used rightly.
> The layer should be picked from a drop-down, and the choice of several layers needs a control that suits it better.

> [!note] Reported — 2026-12-20
> No comic page can be started on an empty page. Options are wanted.

- **Lines stick out past the panels.** A screenshot shows the black lines of a split are right, but the white mark over the old border is about twice the planned size and nibbles the new lines. The cause is not known yet: [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] logs the planned lines and the page's own elements first, then fixes it. A defect in code this feature changed, so it is a task here, not an issue.
- **No undo.** The sticker way was never built here. [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] left the parking lot and is active work.
- **The Layer row should be a drop-down.** [[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]].
- **Panel layers needs a better control** and **a comic cannot be started on an empty page.** Only options were requested: [[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]] and [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]], both waiting on a choice. ISS-0003 shows that the rule assumed in open question 2 below is too strict.

**Requests about the Split page, 2026-12-20.**

> [!note] Reported — 2026-12-20
> "Cut where I tap" does not land precisely. The four page margins need settings of their own. On Split and Merge the save button at the foot goes; a Reset button, perhaps on the line of the way buttons, puts things back instead. One cut goes, since Grid does the same. Grid 1 by 1 still shows a line through the middle.

> [!note] Reported — 2026-12-20
> Grid goes wrong when the number of panels is made smaller.

> [!note] Reported — 2026-12-20, after the main session guessed the e-ink screen was to blame
> The e-ink screen is not the cause: lines elsewhere move or disappear.

- **Cut where I tap lands off the finger, a stale line when the grid count goes down, One cut, Grid 1 by 1 and the store button**: [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]. A defect in code this feature changed, so a task here. The page loses its Split button, gets Reset, and drops One cut.
- **Four page margins**: [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]. It answers open question 1 below.
- Impact, 2026-12-20: no `REQ-*` or `ADR-*` notes exist. The changes contradict this note's earlier text (four ways, the Split button, one margin), which is updated above. [[TST-0006-One-Main-Page-On-Device]] walks One cut and the Split button; both tasks update its steps. No phase gate applies. Risk scan: no trigger applies; no new package, path or setting outside the plugin's own screen.

**Requests about Reset and several cuts, 2026-12-20.**

> [!note] Requested — 2026-12-20
> Reset puts back the selected panel only and leaves the chosen settings alone. One panel can take several cuts with "Cut where I tap", where it takes one now. A cut can be slanted: it starts straight, and its top or bottom end can then be selected and dragged.

- **Reset keeps the chosen way and its settings**: an amendment to [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]].
- **Several cuts, and slanted cuts by dragging their ends**: [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]. Its note lists the assumptions that were reported, and the rules that assume level or upright lines.
- Impact, 2026-12-20: no `REQ-*` or `ADR-*` notes exist. Slanted cuts contradict this note's Scope ("slanted borders" out) and `ROADMAP.md` (Later); both are updated to bring in only the slanted cuts of Cut where I tap. The rule "Split refuses a panel that is not a rectangle" now also covers a panel with a slanted side, and Merge gains a refusal for such panels. No phase gate applies. Risk scan: no new package, path, setting or environment variable is planned; if drawing slanted lines needs an SVG package, that is a new dependency and a risk scan trigger. The white marks at a slanted cut's ends add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].

**Requests after 0.0.11 was installed, 2026-12-20.** They are about the version before it, 0.0.10.

> [!note] Reported — 2026-12-20, after 0.0.11 was installed, about 0.0.10
> Five points:
> - The upright lines a merge draws seem to lie one pixel off.
> - A page without panels shows blank. It should show the edge of the page and, dashed, the area inside the margins, which can then be selected.
> - The margins belong on the main page.
> - A choice of border colour is wanted.
> - Gaps need more and finer sizes, and probably one value for each direction.

- **Merge lines a pixel off**: [[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]. A defect in code this feature changed, so a task here, not an issue. The cause is found first, with a unit test that fails before the fix.
- **The empty page shows blank**: [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]. The picture shows the page's outline and a dashed rectangle at the margins, and a tap inside selects it. It does not settle whether a page with a ruled, dotted or grid template counts as empty; that stays with [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]].
- **Margins on the main page**: [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]].
- **Border colours**: [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]: Black, Dark grey or Light grey.
- **Finer gaps, and one each way**: [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]: 12 to 96 px in steps of 4, one gap for panels side by side and one for panels one above the other.
- Impact, 2026-12-20: no `REQ-*` or `ADR-*` notes exist. Tensions found: this note's "What it does" names one Gap row with three choices, black borders only, and margins on the Split page; each task updates those lines when it lands. [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]] put the margins on the Split page; [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]] moves them. `LASSO_REACH_MAX_PX` in `src/plan.ts` assumes the narrowest gap is 24 px; [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]] replaces it. The main page gains three rows and must still be usable on the A5 X2 screen, which only [[TASK-0019-Run-The-Main-Page-On-The-Supernote]] shows. [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] changes the same cut code as [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]. None of the five needs a change to the shared files. No phase gate applies.
- Risk scan, 2026-12-20: no new package, path or environment variable. Grey border lines are a new device behaviour, added under [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] by [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]'s tablet check.

**Requests after using 0.0.12, 2026-12-20.**

> [!note] Requested — 2026-12-20, after using build 0.0.12 on the tablet
> On the main page and the Split page:
> - The settings (gaps, line widths, margins and so on) stand beside the picture of the page. A layout was to be proposed.
> - The edge of the page shows at all times, with panels on the page too.
> - Border colours show as real colours, as the other plugins do.
> - On the Split page:
>   - "Cut where I tap" is called Manual.
>   - The selected cut is easier to tell from the others.
>   - Cuts stay when the direction changes between level and upright.
>   - Proposed: only the selected cut shows its handles, since it is hard to see now which one is selected. Another way is allowed.

- **Settings beside the picture**: [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]. The planner's proposed layout, with a sketch in screen units: the picture on the left, the settings in a 332-unit column on the right, each a short name over its control, and the selection row, message line and Draw across the foot of the screen. The main page stops using the shared `PanelPicker` component, so no shared file changes.
- **The page's edge always shows**: [[TASK-0033-Page-Edge-Shows-On-Every-Page]]. The thin frame at the page's edge shows on every page; the dashed rectangle keeps the rule of [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]].
- **Border colours as colours**: [[TASK-0034-Border-Colour-Shows-Grey-Squares]]. Three grey squares, as in supernote-perspective-guides and supernote-layer-tools; the Supernote's pen has no other greys.
- **Manual cuts**: [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]. "Cut where I tap" becomes Manual; the selected cut is marked with a dashed line and is the only cut with handles; each cut keeps its own direction, straight cuts of both directions cross and make a grid of pieces planned as Grid plans them, and a slanted cut may not be crossed.
- Build order: [[TASK-0033-Page-Edge-Shows-On-Every-Page]], [[TASK-0034-Border-Colour-Shows-Grey-Squares]], [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], then [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]. The first three change the main page in `App.tsx` one after the other. The fourth changes the Split page and `src/edits.ts`, so it can also be built beside them. None changes the files [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] is changing.
- Impact, 2026-12-20: no `REQ-*` or `ADR-*` notes exist. Tensions found, each with notes still `doing` whose statuses stay: "The main page" above names the rows under the picture ([[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] changes it); [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] shows the edge frame only with the dashed rectangle ([[TASK-0033-Page-Edge-Shows-On-Every-Page]]); [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]] built a drop-down ([[TASK-0034-Border-Colour-Shows-Grey-Squares]]); [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] kept one direction per panel and took the cuts away when Direction changed ([[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]). Each task updates those texts when it lands. No phase gate applies. No shared file changes.
- Risk scan, 2026-12-20: no trigger applies. No new package, path, setting or environment variable. The window size of 1024 x 1365 units is an assumption that only the tablet confirms; [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] logs it.

## Open questions
1. **Margin on the empty page.** Decided 2026-12-20: four margins, top, left, bottom and right ([[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]).
2. **When the empty page counts as one panel** (reopened by [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]). Today a tap in a region that reaches all four page edges finds no panel. Assumed rule: that region counts as the empty-page panel only when the whole rectangle inside the margin lies in it, so no wall crosses that rectangle. On a page with panels, a tap in the gutter then still finds no panel. Decided 2026-12-20 (R1 of [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]): template ink counts as a wall only where it is at least 4 px thick and 48 px long, so a ruled, dotted or grid page counts as empty. [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] built it in the template read (`templateWalls` in `src/pixels.ts` and `InkCells.kt`); the rule of this question is otherwise unchanged, so one stray line of a ticked layer inside the margins still makes the page not empty.
3. **Several panels in one Split.** Split applies the same settings to every selected panel, each in its own shape. With Manual, the tap is on the first panel's preview; the cut in the other panels is assumed to go through the same relative point. The owner may prefer Manual to work on one panel only.
4. **A Border width choice "Same as the template".** Decided 2026-12-20: yes. [[TASK-0031-Border-Width-Offers-Same-As-The-Template]] plans it; split lines take the width of the panel's template border. Decided the same day: a page with a ruled, dotted or grid template counts as having no panels, provided this brings no surprises. The rule must also work in the other plugins, without the tag in the user data. The designed rule, its risks and the choice it still needs are in [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]].

## Links
- Plan: `plan/PLAN.md`
- Tasks, in order: [[TASK-0016-Rules-For-Planned-Splits-And-Merges]], [[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]], [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]], [[TASK-0019-Run-The-Main-Page-On-The-Supernote]], [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], [[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]], [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]], [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]], [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]], [[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]], [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]], [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]], [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]], [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]], [[TASK-0031-Border-Width-Offers-Same-As-The-Template]], [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]], [[TASK-0033-Page-Edge-Shows-On-Every-Page]], [[TASK-0034-Border-Colour-Shows-Grey-Squares]], [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]
- Issues waiting on the owner: [[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]], [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]
- Tests: [[TST-0001-Unit-Tests]], [[TST-0006-One-Main-Page-On-Device]]
- Risks: [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]], [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]
- Replaces parts of: [[FEAT-0001-Comic-Panels-First-Version]] ("Draw a layout", Old panels and Split's deletion) and [[FEAT-0002-Pick-A-Panel-On-The-Page]] (the Action row, the picker page, Next and one pick at a time)
- Pattern: supernote-composition-guides FEAT-0005, "Guides for each panel"
- Roadmap: `ROADMAP.md`

## Superseded
Superseded on 2026-12-30 by [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]. The text above is history. The main page layout, the Split page with its four ways of splitting, the margins row and the rule "Draw closes, else the page stays open" are gone. Splitting and merging are done on the working page, and every Draw now closes the screen. The open questions below are closed with this note: the working page answers them or no longer has the thing they ask about.
