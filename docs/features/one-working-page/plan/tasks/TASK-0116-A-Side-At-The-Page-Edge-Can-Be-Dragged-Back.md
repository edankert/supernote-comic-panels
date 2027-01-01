---
type: "[[task]]"
id: TASK-0116
title: "A side at the page edge can be dragged back"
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
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A side at the page edge can be dragged back

After this task, a panel side that the owner dragged to the page edge can be dragged back, and the panel is a normal panel again. Today the side is gone once it reaches the edge, and nothing is left to take hold of.

> [!note] Reported — 2026-12-27, on version 0.0.37
> Not everything works. A panel can be dragged to the side of the page, but not from there back to a normal panel. A panel whose borders are taken off does not keep its shape. Taking off only one, two or three borders seems to have no use. Requested: research into which kinds of panel are needed, and which functions stay or go.

## What goes wrong today
- In `src/edits.ts`, `borderOfSide` gives nothing for a side with no border pixels, so a side at the page edge can never be held.
- The tablet log of 2026-12-27 shows it. At 19:50:30 and 19:50:44 a right and a left outer border went to the page edge. From 19:50:53 to 19:51:12 the owner tapped at the edge (x = 2 to 20), and each tap only selected or unselected the panel.
- At 19:52:02 to 19:52:28 a border held at (116, 985) was dragged three times, and each time the band said "The border cannot go there: it would run into another panel." The cause is not known. A left side had been put back at x = 120 on one panel just before, while other left sides were at the edge.

## What changes
- A tap close to the page edge, in a panel whose side lies on that edge, takes hold of that side. It shows as a dashed line just inside the edge, with the middle grip only.
- Dragged inward, the side becomes a straight border where the pen lifts, in the width and colour of the panel's other sides. The two sides at its ends stop at it again.
- With Snap on, it snaps to the margin and to the places a moved border snaps to today.
- The sides on the same edge go along by the rule of TASK-0107: those of the selected panels, or all when none is selected.
- It works right after the drag to the edge, after closing and opening the plugin, and after a Draw as template.
- Undo takes the drag back in one press.

## Handoff, 2026-12-27, 20:45
- **Done:** the cause is found, and the research is in [[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]].
- **Running:** an implementer agent builds this task in the project folder since 20:42. The files as they were before are in `before-0116` in the session's scratchpad.
- **Beside it:** [[TASK-0118-Snap-Shows-That-A-Line-Snapped]] is built in the copy `copies/w118` in the session's scratchpad since 20:46, and is merged into the project folder after this task, against `before-0116`.
- **State at 21:03:** built, and the change note and `CLAUDE.md` are written. The main session read the code change and ran `npm test` (2445 passed, 0 failed), tsc and eslint again. Its own run of `npm run both-ways` is still going, log `bw-0116-main.log` in the session's scratchpad. The task stays doing until the owner walks step 36 of TST-0010.
- **New requests at 20:56:** [[TASK-0119-The-Four-Side-Buttons-Go]] (place of the border button), [[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]], [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] and [[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]] hold them. Card 77462deeb4e9 asks four things about them; none holds up this task.
- **Next:** check its work and its test runs, write the change note, update `CLAUDE.md`, then ask the owner before installing.
- **Decided 2026-12-27 (card 9e09fef10cc4):** the side buttons go, a panel without a border shows a grey dashed outline, a snapped line turns black with a guide line, and Snap reaches about 2 mm. It decides [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]], [[TASK-0118-Snap-Shows-That-A-Line-Snapped]] and whether the buttons of [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] go.

## Definition of Done
- [x] Failing unit tests come first: each of the four sides at the edge can be held and dragged back; a drag to the edge and back to the old place gives a panel with its four borders where they were; the same on a page read from the note, for lines of this plugin, of the template and of the user.
- [x] A unit test repeats the three refused drags of 19:52. Either they work, or this note says why the refusal is right and the band says what is in the way.
- [x] A tap further in the panel still selects it. This note says how close to the edge a tap takes the side.
- [x] Draw is unchanged: no device call and no safety step of Draw differs.
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0010-One-Working-Page-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note. Checked 2026-12-30: help page, README, [[CHG-20261227-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]], TST-0010 step 36.
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note.
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Outcome (implementer, 2026-12-27)
A side at the page edge can now be held and dragged back, on the same page and on a page read again. The code is in `src/edits.ts` (`isAtEdge`, `edgeSide`, `planFromEdge`, `snapFromEdge`), `src/requests.ts` (`changeSideAtEdge`, `draggedOut`) and one line of `App.tsx`. The tests are in `__tests__/edgeSide.test.ts`. `src/cutOutlines.ts` did not need a change. Not done: the change note, the `CLAUDE.md` edit and the walk on the tablet.

**How close a tap takes the side.** A tap within 32 page px of the page edge, inside the panel, takes it. The side is held 8 px inside the edge, and the usual reach of 24 px counts from there.

**The three refused drags of 19:52.** They were a defect, and it is fixed. A unit test rebuilds a template page of seven panels with the left sides at the edge and drags the left side outward by 83, 95 and 15 px. Without the fix all three give the tablet's message, and with it all three work. The log does not hold enough to rebuild the owner's own page, so this is the most likely cause and not a proven one. The sides at the ends had been drawn on to the edge. On the page's 4 px cells such a line showed one row thicker than it was measured, and the check took that row for another panel. The check now stays one cell clear of each end side (`planMoveBorder`).

**Readings chosen.**
- Snap goes to the margin, to gaps and borders of other panels in line, and to the old place while the drag to the edge is still planned. There is no middle or third, because no second panel lies across the side.
- The new border takes its width and colour from the side across the panel, else from a side at its ends.
- A side counts as "at the edge" only with a border across from it, or with borders at both of its ends. A strip of the margin is not such a panel.
- Let go within 24 px of the edge, the side stays at the edge.
- While the drag to the edge is still planned, it is changed or taken out. Once something else was planned in that panel, the drag back is a request of its own.

**Limits.**
- A side at an end that is slanted and was drawn by the template or by the user is refused with "This side is slanted, and only level and upright sides can move."
- On a page read again, a line in the margin that was cut when the side went out stays cut.

**Checks.** `npm test` passed 2445 of 2445 tests in 76 suites, 57 of them in `__tests__/edgeSide.test.ts`. `npm run both-ways` compared 300 of 300 plans with 0 differences. `npx tsc --noEmit`, eslint, the `cmp` comparisons and `validate-docs.sh` passed. The fifth box above stays open only for the change note.

**Speed, `npm run speed:tablet`.** 8 of 8 passed before the first change and after the last. The presses it replays did not change beyond noise. The figures are "shown" ms on the Mac (tablet is 15 times that), before and then after:

| Press | Before | After |
| --- | --- | --- |
| Template of six panels: move the newest line | 3.5 | 3.4 |
| Template of six panels: move the oldest line | 8.0 | 8.0 |
| Seven cuts: slanted line across both halves | 31.3 | 31.7 |
| Seven cuts: level line, three panels | 34.8 | 35.7 |
| Seven cuts: border width, one panel | 27.0 | 27.7 |
| Template of six panels: start again | 12.6 | 12.7 |
| Panels of this plugin: move the oldest line | 7.9 | 9.9 |

It replays no drag of a side. A temporary test on the Mac, with node's JIT on, timed those on the template of six panels. One side came back in 6 to 10 ms, and moving one outer border took 4 ms. Three sides dragged out and back before Draw took about 50 ms, and moving three outer borders took 14 to 30 ms, because each changed request works out the later ones again.

**Sentences for `CLAUDE.md`.** After the sentence that begins "Let go near the edge of the page, it goes to the edge", add: "A side at the edge can be dragged back: a tap within 32 px of the edge, in its panel, holds it 8 px inside the edge with the middle grip only (`EDGE_HELD_INSET_PX`); dragged into the panel it becomes a border line as wide as the panel's other sides (`planFromEdge` in `src/edits.ts`), the two sides at its ends stop at it, and Snap takes it to the margin, to its old place or in line with a gap or border of another panel. While the drag to the edge is still planned, that request is changed or taken out (`changeSideAtEdge` in `src/requests.ts`). A margin line cut when the side went out stays cut on a page read again."

## Notes
- The slant of a side at the edge is left out: it has the middle grip only.
- Files: `src/edits.ts`, `src/requests.ts`, `src/cutOutlines.ts`, `App.tsx`, `src/plan.ts`, tests.
- Impact: no `REQ-*` or `ADR-*` note exists. Risk scan: no trigger applies.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> 4 questions
> Decided:
> 1. May the four buttons Top, Right, Bottom and Left border go? Decided: yes. Border off stays as one switch for the whole panel, and a single outer side goes by dragging it to the page edge.
> 2. What does the plugin's picture show for a panel whose border is off? Decided: a grey dashed outline, only in the plugin and never on the note.
> 3. How does a line show that it snapped while the pen is down? Decided: the grey dashed line turns solid black, and a thin guide line over the page shows what it lines up with.
> 4. How near must the pen come before a line snaps? Decided: about 2 mm, where it was a little over 1 mm. A line close beside another one may need Snap off.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> May the plugin put a tiny white mark in the top left corner of the page, to keep the shape of a panel without a border after Draw (TASK-0117)? The Supernote's undo may then need two taps after a Draw that only turned borders off, and an empty panel layer would stay after Draw as template.
> Decided: yes, but without the empty layer. After Draw as template the shape is worked out from the panels around it, as before, and may differ.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> 4 questions
> Decided:
> 1. Where does the choice between a panel layer and a template sit? Decided: in a row "Panels" under the picture of the working page, with the buttons "Layer on top" and "Template", so the chosen one is always in sight.
> 2. What turns white when the panel layer lies on top? Decided: the gaps and the margin. A panel that runs to the page edge stays open there.
> 3. What does "background only" hold in a saved template? Decided: only what lies on the background layer, such as ruled lines or a grid. Added: any layer can be ticked, and the proposed ones are ticked at the start.
> 4. When is a template saved? Decided: with a Save button of its own, after typing a name. The note does not change, and the template holds what the page shows then, planned changes too. Added as a question: whether this needs a button apart from the working page.
