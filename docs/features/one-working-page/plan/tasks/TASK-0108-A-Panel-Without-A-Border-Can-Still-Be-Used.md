---
type: "[[task]]"
id: TASK-0108
title: "A panel without a border can still be selected, cut and given a border again"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten comments 6 and 10 on version 0.0.35, read 2026-12-27", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]]"]
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A panel without a border can still be selected, cut and given a border again

After this task, taking the border off a panel no longer leaves a hole that cannot be used. The empty place counts as a panel without a border: the owner can tap it, cut it, put a Grid in it and give it a border again. This also works after the plugin is closed and opened.

> [!note] Reported — 2026-12-27, handwritten on version 0.0.35
> - Comment 6: a deleted panel leaves an empty place that nothing can fill.
> - Comment 10: perhaps a panel should never be removed and only its border turned off. Open question: must the top, left, bottom and right border go off one by one?

> [!note] Decided — 2026-12-27, after the review of the comments
> The review is accepted. Changes to functions and screens come first in this project. Saving templates and drawing on a new layer are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35 (`src/edits.ts` line 3027, `src/panels.ts` lines 282 to 302). Remove takes the borders of the selected panels off. The place is then open to the edges of the page, which means "no panel", so a tap there finds nothing. Nothing stays selected.

## What changes
- **An empty place between panels can be used like a panel.** This note calls it a spot.
- **Its shape comes from what is around it.** Where the wall beside it is the border of a closed panel, the spot's side lies one gap from that border, by the Gaps value. Where it is the margin or a free line, the side lies on it.
- **A narrow place is no spot,** such as the gap between two panels. The least size is that of a panel that can be used.
- **Nothing is stored on the page for it.** The plugin finds it from what is there, in the plan and at the next opening.
- **With panels selected, the button is called "Border off".** It plans what Remove plans today.
- **With a planned line or a border selected, the button is still "Remove",** and the panels beside it become one. The toolbar of [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]] later drops this button: Merge then does this for a selected line.

## Definition of Done
- [x] Failing unit tests come first: on a page of 2 by 3 panels, take the border off one in the middle, at a side and at a corner. A tap in each finds a spot with the four sides the rule gives.
- [x] Unit tests: the same spot is found from the page alone, with an empty plan, as after a new opening.
- [x] Unit tests: a line and a Grid in a spot give closed panels, and a Border width or Border colour pick on a selected spot draws its four sides again.
- [x] Unit tests: the gaps between panels and a margin strip that is too narrow are no spots. A page with no closed panel still opens with the area inside the margins selected.
- [x] Unit test: a spot beside a slanted border either gets a slanted side or is refused with a sentence. This note says which. **It is refused**, with "A border beside this empty place is slanted, so it cannot be used."
- [x] Screen tests: the button takes the borders of the selected panels off, and Undo brings them back in one press. Changed by [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]: the button is always called "Border off", and a selected line is taken off with Merge. The merged screen tests also cover Redo after that Undo.
- [x] `src/panels.ts` and the other shared files are not changed here.
- [x] The opening gets no slower: a spot is looked for when a tap asks, or while the page waits. No spot is looked for unless a tap or a selected point lies in no closed panel.
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines.
- [~] `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note, and no press got slower. Partly: run on the merged version (figures under "Outcome"). "Remove the borders of a panel" is still slower than before this task.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. "Select, Merge and Border off" says what the button does and to tap the empty place to use it again.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: take the border off one panel and Draw. Open again, tap the empty place, set a Border width and Draw; then do it once more with a Grid in it. Step 34.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the decision above is the main session's or the planner's reading.
1. After "Border off" the spot stays selected, so its border can be put back at once. Today nothing stays selected.
2. The pieces of a spot get borders on all their sides, as on an empty page.
3. "All panels" leaves spots out: Select all does not select them, and a line with none selected does not cut them. Otherwise every such line would put panels into places the owner left empty.
4. Merge and Clear drawing are off while a spot is selected.
5. A pick of Border width or Border colour gives a spot its border again. The row of [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] adds a second way.

## Feedback on version 0.0.37, 2026-12-27
> Reported 2026-12-27 on version 0.0.37: not everything works. A panel can be dragged to the side of the page, but not from there back to a normal panel. A panel whose borders are taken off does not keep its shape. Taking off only one, two or three borders seems to have no use. Requested: research into which kinds of panel are needed, and which functions stay or go.

The shape is not kept because it is worked out again from the panels around it. That becomes [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]].

## Notes
- **The button itself is built in [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]],** at the same time as this task. Its name, icon and place, and the end of "Remove", belong there. Decided 2026-12-27, card 6afb9bf12d5a: Remove goes. This task changes only what happens to the place that is left.
- **Two empty places side by side become one spot,** because nothing on the page says where one ended. This follows from storing nothing.
- **The spot may differ a little from the old panel.** Its size follows the Gaps value of the moment, not the gap the old panel had.
- This lifts an accepted cost of [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "Out of scope": a page that has panels could not get one more in the free space beside them. The dragged rectangle stays out.
- The button shows only an icon, so its name shows on the help page and to a screen reader. The icon itself belongs to [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]].
- Files: `src/edits.ts`, `src/requests.ts`, `src/shapes.ts`, `src/openSpaces.ts` (it remembers which places are no panel), `App.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
The empty place a removed border leaves can now be tapped, cut, given a Grid or a Layout and given a border again. The rule of its shape is in the new file `src/spots.ts`, which [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] can call (`spotRect`). A spot is planned as a panel without a border, the way the empty page is, and always on the page's cells.

Readings chosen:
- A spot beside a slanted border is refused. So is a tap between a slanted border and the box round its panel.
- A free straight line bounds a spot with no gap. Only this plugin's lines and the user's straight lines count. Other drawing, and a free line of the page's template, do not bound it.
- A panel that is not a rectangle (an L) is kept away from by the pieces of its shape. One with more than 12 pieces counts as slanted all round.
- A Layout on a selected spot does what it does on a panel: it replaces the page's panels.
- A selected panel that a tick under Panel layers or a margin takes away still leaves the selection; its empty place does not take the choice over.
- While a spot is selected the grey line at the pen runs across the whole page until the pen lifts.

Sentences of `CLAUDE.md` to change (this task does not edit it):
- After the list of rules files, add: "`src/spots.ts` holds the rule for a spot, the empty place between panels that a removed border leaves: it is found from the walls and the lines, with nothing stored."
- Add: "A tap in a spot selects it as a panel without a border. A line, Grid and Layout work in it, and a Border width or Border colour pick gives it its border again. Select all and a line with none selected leave spots out; Merge and Clear drawing are off while one is selected; a spot beside a slanted border is refused."
- Change "Remove takes the selected line off, ... or else takes the borders of the selected panels off the page" to say that the empty places then stay selected.

After the merge with TASK-0107 and TASK-0111, "Border off" was slow, because the panels were all measured again to find the place it leaves. The place is now found from the panels the plan already keeps, and from the page's cells only when they cannot tell. `npm run speed:tablet`, tablet column in ms, middle of three runs ("before" is without this task):

| Row | Before | With the slow version | Now |
| --- | --- | --- | --- |
| The owner's page, remove the borders of a panel | 39 | 1623 | 450 |
| The owner's page, take its border off | not measured | 488 | 40 |
| Six panels, remove the borders of a panel | 36 | 465 | 140 |
| Six panels, take its border off | not measured | 399 | 60 |
| The owner's page, the undo after it | 0 | 59 | 0 |

The opening rows are unchanged. The first press on the owner's page is above the aim of 300 ms and under the limit of 500 ms: most of it measures the sides of four panels for the first time after the press.
