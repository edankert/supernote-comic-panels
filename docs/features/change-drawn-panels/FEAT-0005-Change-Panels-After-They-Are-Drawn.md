---
type: "[[feature]]"
id: FEAT-0005
title: "Change panels after they are drawn, and place cuts exactly"
status: superseded
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, answer on the ten ranked items of REF-0001"]
goal: "On a Supernote, the user changes panels that are already on the page (moves a border, removes a panel, pushes a side to the page edge, restyles borders, adds a panel anywhere, covers the gaps in white), splits and merges panels with slanted sides, and places cuts exactly, all planned on the main page and put on the note with the one Draw."
requirements: []
tasks: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0038-Cuts-Snap-And-Show-Their-Position]]", "[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]", "[[TASK-0040-Border-Style-Changes-Drawn-Borders]]", "[[TASK-0041-Move-Border-With-The-Panel-Across-Following]]", "[[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]", "[[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]", "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
superseded_by: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
---

# Change panels after they are drawn, and place cuts exactly

[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] replaces the Edit page this feature built. Its rules for slanted sides, snapping, removing, restyling, moving a border and running a side to the page's edge stay and are reached on the picture. New panel and Cover gaps are dropped. Which task keeps what is in that note, "Impact on other work". The feature stays `doing` for the tablet check of [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]], now in [[TST-0010-One-Working-Page-On-Device]].

## Goal
After this feature, a panel on the page can be changed after it is drawn: its border moved, its borders removed, one side pushed out to the page edge, its border width or colour changed. The user can also add a panel anywhere by dragging a rectangle, cover the gaps in white, split and merge panels with slanted sides, and make cuts land exactly. Everything is planned on the main page and goes on the note with the one Draw, as Split and Merge do today.

This is the next round after [[FEAT-0004-One-Main-Page-With-Split-And-Merge]]. It builds eight of the ten items of the comparison with Clip Studio Paint, [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]. Item 6 (remember the settings) is filed for later as [[FEAT-0006-Remember-Settings-Between-Runs]]. Item 8 (save a page's panels) waits on the owner's choice in [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]].

> [!note] Decided — 2026-12-20, on the ten items of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]
> Items 1, 2, 5 and 9 also apply to borders of the template. Covering the old border in white and drawing a new one is an accepted way to change it, because the result is what counts for the user.
>
> Accepted: items 1, 2, 3, 4, 5, 7, 9 and 10. Item 6 is for later; another plugin already does it.
>
> Item 4 works only while its layer is the top one. It does not work when the panels are mainly made as templates on the background layer.
> Item 8 is open. The panels could be stored as a template, or as a layout in the plugin's folder, which is not backed up. Saving them as templates is the likely way.

**How the answer is read.** Items 1, 2, 3, 5, 7, 9 and 10 are accepted as REF-0001 describes them. Item 4 is accepted with the condition about templates, which [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]] records and reads. Item 6 is for later. Item 8 is not decided, so it is an issue, not a task. The first decision corrects REF-0001: a border of the template is moved, removed, pushed out or restyled by covering it in white and drawing the new border. REF-0001 now says so. Every guess in the task notes is marked as an assumption that the owner can overrule.

## Scope
In:
- **Slanted sides** (item 3, [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]): Split and Merge work on a four-sided panel whose slanted sides are this plugin's lines.
- **Exact cuts** (item 7, [[TASK-0038-Cuts-Snap-And-Show-Their-Position]]): Manual cuts snap to the middle and thirds of the panel, to the gaps of other panels and to set angles, and the selected cut shows its position as a number with − and +.
- **The Edit page and Remove** (item 2, [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]): a new Edit page, and Remove, which takes the borders of the selected panels off the page, or every line of this plugin with "All panels".
- **Border style** (item 9, [[TASK-0040-Border-Style-Changes-Drawn-Borders]]): a new width or colour for the borders of the selected panels.
- **Move border** (item 1, [[TASK-0041-Move-Border-With-The-Panel-Across-Following]]): one side of a panel moves, and the panel across the gap follows, so the gap keeps its width.
- **To page edge** (item 5, [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]): one side of a panel goes out to the edge of the page.
- **New panel** (item 10, [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]): a rectangle dragged anywhere on the page becomes a panel, also inside another panel.
- **Cover gaps** (item 4, [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]): white lines over the gaps and the margin, on the top layer, so drawing that runs over a border is hidden.

Out:
- Remembering the settings, and named sets of them: [[FEAT-0006-Remember-Settings-Between-Runs]], filed for later.
- Saving a page's panels and more built-in layouts: [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]].
- REF-0001 items 11 to 14 (several pages, a gap of 0, millimetres, zig-zag cuts), and everything under REF-0001 "What to leave out on purpose".
- Splitting an L-shaped panel, and a slanted side that comes from the template or from the user's own line. Both stay refused.

## Where the new actions live on screen
The main page keeps its shape. Its selection row gains one button, **Edit**, between Merge and Clear drawing: Split, Merge, Edit, Clear drawing, Undo last change. Edit opens the Edit page, built like the Split page:
- A title bar "Edit" with ‹. ‹ goes back to the main page and keeps what the preview shows as one planned change. Undo last change on the main page takes it back, as for a split.
- The preview: the first selected panel and the panels around it, 200 page pixels past its border, with every planned line drawn over it. With no panel selected, or with New panel or "All panels" chosen, the preview shows the whole page.
- A **Change** row: a drop-down with six choices, Move border, To page edge, Remove, Border style, New panel and Cover gaps. Reset sits at its right, as on the Split page. A drop-down keeps six choices on one line; six buttons and Reset would not fit beside each other. The page opens on the choice used last while the plugin runs. All six are built.
- Under it, the rows of the chosen change, and the message line.

Split stays a button of its own, because it is used most. Snapping and the position row (item 7) live on the Split page, and Move border and New panel use the same snapping. A choice that needs a selected panel shows "Select a panel on the main page first." and plans nothing while none is selected.

Assumption: Edit is on whenever the plan buttons are on (the page is read and a layer can be drawn on), also with no panel selected, because New panel and "All panels" need no selection.

## What stays as it is
- The note changes only at Draw on the main page. The Edit page, like the Split page, only plans.
- The Draw safety rules in `CLAUDE.md` stay word for word. Every change here takes lines away only through the `removes` list of a planned change, which Draw already handles: an old line is deleted only when it carries this plugin's tag and lies where the plan saw it, and the lasso way and the file way stay as they are.
- Clear never removes this plugin's lines or white marks. Cover gaps' white lines carry the tag, so Clear keeps them too.
- A border of the template or of the user's own drawing is never deleted. It is covered with a white mark (a white straight line over it, with this plugin's tag) and the new border is drawn as black lines. A border this plugin drew is taken away and drawn again.

## Build order and sizes
Sizes as in REF-0001: S is a day or two, M about a week, L more than that or with an unknown in it.

1. [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]], **L**. First, because it turns the panel from a rectangle into a shape with four straight sides, and Move border, To page edge, Border style and Remove then handle slanted sides with the same code instead of being written twice.
2. [[TASK-0038-Cuts-Snap-And-Show-Their-Position]], **M**. Split page only. Move border and New panel reuse its snapping. It can be built beside step 1; the second to land merges with care in `src/edits.ts`.
3. [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]], **M**. Builds the Edit page and the two helpers every later change uses: taking away a stretch of this plugin's line, and covering a stretch of a template border in white.
4. [[TASK-0040-Border-Style-Changes-Drawn-Borders]], **S**. Needs step 3.
5. [[TASK-0041-Move-Border-With-The-Panel-Across-Following]], **L**. Needs steps 1, 2 and 3.
6. [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]], **M**. Needs steps 1 and 3.
7. [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]], **M**. Needs step 3; uses step 2's snapping.
8. [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]], **M**. Needs step 3. Its first step, a device probe for the widest white line, can go into any build earlier, so the answer is there when the task starts.

All eight tasks were built. Only [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] is still open; the others are superseded or cancelled by [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]].

## Acceptance
- Each of the six changes on the Edit page, and Split or Merge of a panel with a slanted side, puts on the note exactly the lines the preview showed, with no stub of an old border and no notch in a border that stays.
- On a panel this plugin drew, the old lines are gone after Draw. On a template panel, the old border is under a white mark and the new border is black.
- Every refusal named in the task notes shows its sentence in the message line and plans nothing.
- A Manual cut tapped near the middle, a third or another panel's gap lands on it, and its position shows as a number that − and + change.
- Undo last change takes back each change, and the Supernote's undo takes back a Draw that cleared nothing, as today.

## Verification
Built so far, each with unit tests, pixel tests and screen tests against the stand-in Supernote, all passing under `npm test`; none has been seen on the tablet yet:
- [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]: Split and Merge of a panel whose slanted sides this plugin drew.
- [[TASK-0038-Cuts-Snap-And-Show-Their-Position]]: the Snap and Position rows of Manual.
- [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]: the Edit button, the Edit page, and Remove with "Selected panels" and "All panels". A Draw that only takes lines away now works on both ways.
- [[TASK-0040-Border-Style-Changes-Drawn-Borders]]: Border style.
- [[TASK-0041-Move-Border-With-The-Panel-Across-Following]]: Move border, for level and upright sides. Moving a slanted gap, with one handle per end, is not built yet: the page refuses a slanted side with a sentence.
- [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]: To page edge.
- [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]: New panel, a rectangle dragged on the whole-page preview, with four corner handles and Snap.
- [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]: Cover gaps, with "Selected panels" and "Whole page", refused on any layer but the top one. The device probe for the widest white line was not built; Draw's existing log gives the width each white line is sent with ("CPTIME plan:") and the next opening gives the width the Supernote kept ("CPTIME on page:"), so the tablet check settles it.

The tablet walk was [[TST-0007-Changing-Drawn-Panels-On-Device]], retired on 2026-12-22 when its pages went; [[TST-0010-One-Working-Page-On-Device]] checks what stays.

## Impact and risk scan, 2026-12-20
- No `REQ-*` or `ADR-*` notes exist, so no requirement conflicts.
- Tensions with [[FEAT-0004-One-Main-Page-With-Split-And-Merge]], whose tasks are still `doing` and keep their statuses: its "Split" section said Split refuses a panel that is not a rectangle, and its Merge section refused a slanted side. [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] changed both, and FEAT-0004 now says that a slanted side this plugin drew is split and merged. Its selection row listed four buttons; it lists five since [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]].
- `ROADMAP.md` listed slanted borders and "Clean the gaps" under Later. Splitting and merging a panel whose slanted sides this plugin drew moved to Now with [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]; slanted borders from the template or the user's own lines stay under Later.
- `CLAUDE.md`, "Project-specific notes", describes what Split and Merge plan. Each task here adds its own change there when it lands; the safety sentences stay unchanged.
- Space on the screen: one more button in the selection row. [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] has not been seen on the tablet yet, so [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]'s tablet box checks the row still fits.
- Shared files: no task plans a change to the six files shared with Composition Guides. If one turns out to need it, the same change goes to that plugin in the same session (`cmp` must stay clean).
- No phase gate applies; the project uses no phases besides the parking lot.
- Risk scan: no new package, path or environment variable. Cover gaps adds many white lines to a Draw (a runtime increase) and relies on two untested device facts, the widest white line and the layer order: [[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]. All other device behaviour is the insert and delete Draw already does, under [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]. White marks along new kinds of border stretches add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].

## Links
- Plan: `plan/PLAN.md`
- Tasks, in build order: [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]], [[TASK-0038-Cuts-Snap-And-Show-Their-Position]], [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]], [[TASK-0040-Border-Style-Changes-Drawn-Borders]], [[TASK-0041-Move-Border-With-The-Panel-Across-Following]], [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]], [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]], [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]
- Acceptance check: [[TST-0007-Changing-Drawn-Panels-On-Device]]
- Comparison it comes from: [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]
- Filed for later: [[FEAT-0006-Remember-Settings-Between-Runs]]. Waiting on the owner: [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]

## Superseded
Superseded on 2026-12-30 by [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]. The text above is history. New panel and the old Cover gaps were cancelled ([[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]], [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]). White gaps came back only with "Layer" ([[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]). The Edit page is gone. Moving, removing and styling a border, moving a side to the page edge, and splitting and merging slanted panels are on the working page.
