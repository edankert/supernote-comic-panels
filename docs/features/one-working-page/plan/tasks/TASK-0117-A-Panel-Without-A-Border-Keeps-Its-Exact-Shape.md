---
type: "[[task]]"
id: TASK-0117
title: "A panel without a border keeps its exact shape"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27, on version 0.0.37"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]]", "[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A panel without a border keeps its exact shape

After this task, a panel whose border is turned off keeps the exact place and size it had, and turning the border on again puts it back in the same place. Today the plugin works the place out again from the panels around it, so it can come out larger, smaller or moved.

> [!note] Reported and required — 2026-12-27, on version 0.0.37
> Dragging a panel to the side of the page works, but it cannot be dragged back to a normal panel. The borders of a panel can be taken off, but its shape is then not kept well. There seems to be no use for taking off only some of the four borders. Required: find out which kinds of panels must be supported, which functions stay and which go.

## What goes wrong today
`spotRect` in `src/spots.ts` stores nothing. It takes the largest rectangle round the tap that lies inside the margins and one gap away from the panels beside it, with the Gaps value of that moment. So the shape changes when:
- the Gaps value differs from the gap the panel really had;
- the panel ran to the page edge, because the rectangle stops at the margins;
- the panels beside it are also without a border, because the empty places then run together;
- the panel had a slanted side: that is refused.

This was read in the code. The tablet log does not show which of these the owner met.

## What changes
- While the plugin is open, the shape is kept with the plan. No rule has to guess it.
- After a Draw the shape is found again from a small white mark on the page (see "How the shape is remembered after a Draw").
- The rule of today stays only for an empty place that has no kept shape.
- The picture shows a grey dashed outline at the kept shape. It is only in the plugin; Draw puts nothing of it on the note (decided 2026-12-27).

## How the shape is remembered after a Draw
Draw puts one tiny white mark in the top-left corner of the page. Its tag holds the four corners of every panel without a border. This was chosen on 2026-12-27 from a reading of the code and the notes; nothing of it has run on a Supernote.

| Way | Why chosen or not |
| --- | --- |
| One white mark with the corners in its tag | Chosen. It travels with the note, lies away from the drawing, and Start again already takes it away |
| Thin white lines on the old borders | They cut through ink that crosses the border, and make more Draws delete the slow way, which empties the Supernote's undo |
| A file of the plugin | It is lost when the note is renamed, and points at the wrong page once a page is added, as Draw as template does |
| Something hidden in the template picture | It does nothing for a Draw as lines |

- A mark holds the whole list and a counter; the highest counter counts. No Draw has to delete an old mark, so Draw's safety steps stay as they are.
- A mark is no border: `wallEntries` in `src/plan.ts` skips it. A kept shape that a closed panel now covers is not used.
- With Draw as template the mark is not copied to the new page, so no layer stays only for it (decided 2026-12-27). As today, the panels around it then give the shape, which may differ. `src/template.ts` does not change.
- An L shape keeps the rule of today. So does a page without a mark: one made by Draw as template, one drawn before this version, or another page that uses a saved template.

### The work in two parts
1. **While the plugin is open** (no device question): Border off stores the corners in the plan, `spotOn` asks for them before `spotRect`, border on, a line and Grid use them, and the picture shows the grey dashed outline. This is built first, with [[TASK-0119-The-Four-Side-Buttons-Go]], after [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]].
2. **After a Draw** (the mark). Measured on 2026-12-28 in the probe project (its TST-0024):
   - A sticker with only this mark, a white line of 100 units from (2, 2) to (10, 10), lands within 1 px of its place.
   - A tag of 4000 characters came back whole after closing and opening, copying and renaming the note, and moving, adding and copying a page. At about 40 characters for each panel that is far more than needed.
   - The eraser over the corner, and "erase all", take the mark away. A mark cut in two keeps the whole tag in each piece, without end points, so the tag must be read and not the place. When the mark is gone, the rule of today finds the shape.

### Assumption the owner can overrule
When a Draw as lines did nothing but take borders off, undo on the Supernote may need two taps: the first takes the unseen mark away. The card named this beside the empty layer, and only the layer was turned down.

## Handoff, 2026-12-27, 22:15
- **Done:** 0.0.38 is in `MyStyle` on the owner's Supernote since 22:10, after the decision on card f2c591e0ce13 to install only once the "Panels" row and the "Templates" page were built and checked. It holds [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]], [[TASK-0118-Snap-Shows-That-A-Line-Snapped]], [[TASK-0119-The-Four-Side-Buttons-Go]], [[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]], [[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]] and part 1 of this task.
- **Checks on all of it together:** `npm test` 2540 passed, 0 failed, in 81 files; `npm run both-ways` 300 of 300 with 0 differences; `npm run speed:tablet` 8 of 8; tsc, eslint, `cmp` of the shared files and validate-docs pass. The release build compiled the Kotlin change.
- **Waiting for the owner:** steps 35 to 39 of [[TST-0010-One-Working-Page-On-Device]] and steps 2 and 14 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]]. Not measured on a Supernote yet: deleting a file in `MyStyle`, `modifiedTimes`, tiles that show a picture from `MyStyle`, and adding a page while the plugin stays open.
- **Measured on 2026-12-28:** Event Probe 0.0.43 was run. Steps 4 to 7 passed: white gaps and whole borders. Everything part 2 and [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] waited for works; the answers are in both notes and in TST-0024 of the probe project.
- **Part 2 is built and read through on 2026-12-28** (see "Outcome of part 2"); it is in version 0.0.39, in `MyStyle` since 11:12 on 2026-12-28. All boxes are ticked; the task stays `doing` until the owner has walked step 40 of [[TST-0010-One-Working-Page-On-Device]].
- **Next:** [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] is built. Then the owner is asked whether the version with both may be installed.

## Definition of Done
- [x] Failing unit tests come first: for each of the four cases above, border off and on again gives the same four corners.
- [x] The same after a Draw as lines, and after closing and opening the plugin. The help page says that after Draw as template the shape is worked out again and may differ. (Evidence: `__tests__/shapeKept.test.ts` for an upright and a slanted panel, both ways; `__tests__/draw.test.ts`, "the mark that remembers the shape"; `__tests__/helpTopics.test.ts`. Not yet seen on a Supernote: step 40 of TST-0010.)
- [x] Two panels without a border side by side stay two panels.
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0010-One-Working-Page-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note. (Evidence: help page, README, CHG-20261228, RISK-0015 and step 40 of TST-0010; no screen word in `src/plan.ts` had become untrue; "Outcome of part 2" below.)
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note.
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Outcome
Checks: `npm test` 2467 passed, 0 failed (77 suites); `npm run both-ways` 300 of 300 plans with no difference; `npx tsc --noEmit`, eslint and the `cmp` comparisons pass. `validate-docs.sh` passes in the project folder.

Part 1 was built first and is in 0.0.38. Part 2 is described under "Outcome of part 2".

- Border off keeps the four corners and the border widths of each panel with the plan (`src/kept.ts`, `shapes` on a planned change). A tap asks for a kept shape before the rule of `spotRect`.
- The outline is grey (#808080), 1 px wide, with 6 px dashes and 6 px gaps, only along the panel and with no grips. A selected line has black 12 px dashes, 4 px wide, with round grips. The line under the pen has 8 px dashes, 3 px wide, and runs across whole panels.
- A side with no border that did not lie on the page edge gets the panel's widest border width when the borders come back. A side on the page edge gets none.
- A kept shape is dropped when more than half of nine points inside it lie in closed panels.
- A line with no panel selected, and Select all, leave panels with a kept shape out.
- A side counts as still having its border only when the border runs all along it, the 8 px at each end left out. A smaller panel's border along part of a side does not count. Where the borders put back would still leave an opening, all four are drawn.
- A line or Grid in a kept shape draws the borders back and cuts, as one Undo step. A 1 by 1 Grid only draws the borders back.
- A drawing inside an empty place no longer makes the place smaller while its shape is kept.

### Speed
`npm run speed:tablet`, one run before the first change and one after the last, on the Mac with node's JIT off. The figures are Mac milliseconds; the tablet takes about 15 times as long.

| Press | Before | After |
| --- | --- | --- |
| Take a panel's borders off, the owner's page | 32.9 | 6 |
| Take a panel's borders off, six panels | 11.1 | 4.8 |
| Bring all four back, the owner's page | 8.9 | 8.2 |
| Bring all four back, six panels | 11.8 | 11.1 |
| Slanted line across both halves | 32.6 | 31.1 |
| Level line, none selected, the owner's page | 29.6 | 31.2 |
| Upright line, none selected, the owner's page | 39.5 | 40.9 |

The two "Bring all four back" rows start from different plans: before, the borders had been taken off side by side; after, by one press. The other presses that exist in both runs differ by a few milliseconds or less.

### Sentences of CLAUDE.md that must change
- After the sentence on `src/spots.ts` add: "`src/kept.ts` holds the shape Border off keeps for each panel while the plugin is open: its four corners and border widths, asked for before the rule of a spot."
- After the sentence on spots in "The plugin changes the note only when Draw is tapped" add: "A panel whose border is taken off keeps its exact corners until Draw and shows as a grey dashed outline on the plugin's picture only. Border off draws the borders back on those corners, and a line or a Grid draws them back and cuts as one press."

## Outcome of part 2
Part 2 is built and tested on the Mac. It is not installed and has not run on a Supernote.

A Draw with "Layer on top" now puts a white mark in the top left corner that holds every panel without a border. A plugin that is opened again reads it, so Border off, a line and a Grid put the border back on the same corners.

### The tag
`cp1|<id>|s1|<counter>|<width>x<height>|<shapes>|<check>`. The part `s1` means shapes, version 1. Each shape is `x,y` of the top left, top right, bottom right and bottom left corner, then the top, right, bottom and left width, in page pixels with at most one decimal. Shapes are separated by `;`. The check is FNV-1a, 8 hex digits, over the three fields before it. The highest readable counter counts. A damaged or unknown tag, or one for another page size, is ignored. See [[RISK-0015-The-Shape-Mark-Tag-Is-A-Stored-Format]].

**Very many panels:** the tag is at most 2000 characters, about 38 upright panels and fewer when the numbers have decimals. The oldest shapes are left out of the mark first. Those panels are then found by the rule of today once the plugin is opened again.

**For TASK-0121:** a white gap line with this plugin's tag needs its own part letter. `w` is a white mark over a border, `b` a border, `s` this mark.

### Readings chosen where the note left room
- No mark is written by a Draw that only clears drawing, or by a Draw that goes by the file and draws no new line, so that `insertElements` never runs for the mark alone. In those Draws the shape of a panel turned off now is not kept; an older mark stays.
- When the Supernote makes no sticker for a mark alone, the mark is left out and the Draw goes on.
- A mark has a lasso of its own, after the lasso round the old lines. When that lasso cannot take an old mark, the mark stays and the newer one overrules it; this is the one case where "Start again" leaves a mark.
- A mark on another layer than the lines that go sends the Draw the file way, like any other line of this plugin on two layers. This can happen after the layer under "Draw on layer" was changed.
- A line that goes within about 13 px of the top left corner could catch the mark in its lasso. The Draw then goes the file way, as for any item in the lasso.
- The mark's layer is still a panel layer for Draw as template, as before. The mark is one of this plugin's items on a panel layer, so it is not copied, and `src/template.ts` is unchanged. A mark alone does not turn Draw on.
- When the mark is the only thing to draw, it goes on the layer of the mark it overrules, or else on the chosen layer. No layer is made for it.
- Versions 0.0.38 and older read the mark as a white mark of this plugin, so their "Start again" deletes it.

### Checks
`npm test` 2571 passed, 0 failed (83 suites). `npm run both-ways` 300 of 300 plans with no difference. `npx tsc --noEmit`, eslint on `App.tsx`, `src`, `__tests__` and `testing` (no errors), the `cmp` comparisons and `validate-docs.sh` pass. The new tests of `src/shapeMark.ts` were written before the module; the Draw and reopen tests were written after the code.

`npm run speed:tablet` passed 8 of 8 before the first change and after the last one. Mac milliseconds with node's JIT off:

| Press | Before | After |
| --- | --- | --- |
| Six-panel template: first line | 3.5 | 3.3 |
| Seven cuts: slanted line across both halves | 31.1 | 31.1 |
| Seven cuts: level line, three panels | 36.0 | 34.7 |
| Seven cuts: border width | 29.1 | 28.4 |
| Panels of this plugin: move the oldest line | 3.0 | 3.4 |

The printed tables of the owner's page from the run before the change were cut off, so those presses have no "before" figure. After the change: take a panel's borders off 5.9, bring all four back 8.6, level line 18.6, upright line 40.4.

### Sentences of CLAUDE.md that must change (part 2)
- Change "`src/kept.ts` holds the shape Border off keeps for each panel while the plugin is open: its four corners and border widths, asked for before the rule of a spot." to "`src/kept.ts` holds the shape Border off keeps for each panel: its four corners and border widths, asked for before the rule of a spot. `src/shapeMark.ts` holds the tag of the white mark that keeps those shapes on the note after a Draw (RISK-0015), and which mark of a page counts; it has no device calls."
- Change "A panel whose border is taken off keeps its exact corners until Draw and shows as a grey dashed outline on the plugin's picture only." to "A panel whose border is taken off keeps its exact corners and shows as a grey dashed outline on the plugin's picture only. Draw as lines keeps them on the note in one white mark, a line of 100 units from (2, 2) to (10, 10), in the same sticker or insert as the new lines; the highest counter counts, so no Draw has to delete an old mark, and the mark is no border and no white mark over one. Draw as template does not copy it."
- In "A Draw that only takes lines away puts in no sticker" add: ", unless the panels without a border changed: then the sticker holds the mark alone".
- In the sentences on Start again add: "Start again takes the marks away too, with a lasso of their own."

## Notes
- Impact: no `REQ-*` or `ADR-*` note exists. Risk scan: storing the shape in a file would be a new contract and needs a `RISK-*` note.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> How does the picture of the plugin make clear that a panel with its border off keeps its shape?
> Decided: a grey dashed outline, which shows the place and the size of the panel. It appears only in the plugin and never on the note.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> Are the buttons for the four single sides taken out?
> Decided: yes. Border off stays and works on all borders of the panel at once. One outer side can still be taken off by dragging it to the edge of the page.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card c7a633d978e8)
> May Draw leave a tiny white mark at the top left of the page, so that the shape of a borderless panel is kept? After a Draw that only takes borders off, undo on the Supernote may then need two taps. After Draw as template the panel layer would stay on the new page and look empty.
> Decided: yes, but without the empty layer (option 3). After Draw as template the shape is worked out from the panels beside it, as before, and may differ.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> What does a tap on a saved template do? A page that exists keeps its background, since the plugin can only add pages. Figure Guides uses a saved head at a tap.
> Decided: it adds a page with the template (option 1). The plugin asks first: "Add a page with this template after this one?". The open page does not change. The Supernote's undo cannot remove the new page; the user can delete it.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> Is 0.0.38 installed now? New in it: a side can be dragged back from the page edge, snapping shows, and a panel whose border is off keeps its shape until Draw. Not ready: the row "Panels" and the page "Templates".
> Decided: wait for the templates (option 2). One version then holds everything, once the row "Panels" and the page "Templates" are built and checked.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> May the test plugin, Event Probe 0.0.43, be installed? The test takes about 4 minutes plus some steps by hand, and changes only a note it makes itself.
> Decided: install Event Probe 0.0.43. The Supernote is connected. The log is saved from then on, and a short list of steps follows.
