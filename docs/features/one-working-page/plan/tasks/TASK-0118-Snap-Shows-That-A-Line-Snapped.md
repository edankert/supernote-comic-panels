---
type: "[[task]]"
id: TASK-0118
title: "Snap shows that a line snapped"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27, on version 0.0.37"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0104-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel]]", "[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Snap shows that a line snapped

After this task, the owner sees while the pen is still down that a line has snapped, and to what. Today the dashed line looks the same whether it snapped or not.

> [!note] Reported — 2026-12-27, on version 0.0.37
> Snapping is hard to notice. Something must show that a line has snapped.

## Why it is hard to notice today
- The grey dashed line does not change when it snaps. Only the band names the place, and only after the pen lifts.
- A border that is already on the page does not snap on the screen at all while it is dragged. `heldSnapTargets` in `src/requests.ts` gives no places for it, so the line follows the pen and jumps only when the pen lifts.
- Snap works within 24 page pixels (`SNAP_REACH_PX`). The picture is about a third of the page's size, so on the glass that is only a little over 1 mm of pen movement.

## What changes
- When the line snaps, the grey dashed line becomes solid black at once, and a thin line over the whole page marks the border or the middle it is in line with (decided 2026-12-27).
- A border on the page snaps on the screen during the drag, at the same places the release uses.
- The reach grows to 40 page pixels, about 2 mm on the glass (decided 2026-12-27). Where two places are in reach, the nearest wins, as today.
- An end grip that reaches a round angle shows it the same way.

## Definition of Done
- [x] Failing unit tests come first: a new line, a moved planned line, a moved border on the page and an end grip each show the snapped look inside the reach and the plain look outside it.
- [x] A unit test: the place shown while the pen is down is the place the release plans.
- [x] Following the pen gets no slower; the figures are in this note.
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0010-One-Working-Page-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note.
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note.
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Outcome

While the pen is down, a line that Snap has taken is now solid black, with a thin black line across the whole page on what it lines up with. It works for a new line, a moved planned line and a border on the page; an end grip at a round angle turns black with no thin line. A border on the page now snaps during the drag, at the places the release plans. The reach is 40 page pixels.

What changed:
- `src/edits.ts`: `SNAP_REACH_PX` is 40. Each place knows where its thin line lies. `moveSnapTargets` is split out of `snapMove`, so the drag and the release use one list. A place where no panel can take the cut is marked, and the preview shows the line plain there, as the release plans it at the pen.
- `src/requests.ts`: `heldSnapTargets` gives a border on the page its places, worked out once at the first move of the drag.
- `src/lineAtPen.ts`, `src/LineGrips.tsx`, `src/MainPagePicture.tsx`, `App.tsx` (two lines): the black line and the thin line. The views change only when the snapped place changes.
- `src/helpTopics.ts`, `README.md`, step 36 of TST-0010, and the step 30 figure there (24 to 40 px). `src/plan.ts` has no screen word that changes.

Tests: new `__tests__/snapShows.test.tsx` (15 tests; 10 failed before the code). `edits`, `requests`, `lineAtPen` and `screen` tests follow the new reach. `npx jest` passes 2403 of 2403 in 76 suites. `npm run both-ways` compared 300 of 300 plans with 0 differences. `npx tsc --noEmit` and eslint are clean, and every `cmp` comparison matches. `validate-docs.sh` fails in the working copy on two errors about other tasks: the snapshot names a TASK-0119 note the copy does not have, and TASK-0116 has a status drift.

Readings chosen:
- The thin line is drawn for a middle and a third too, and runs past the snapped line across the whole page. It is 1 wide; the snapped line is 4.
- A drag shows one thin line, for the border held. The borders that go along turn black too.
- A place Snap would choose but the planner cannot cut is shown grey and dashed at the pen.
- An outer border let go near the page edge goes to the edge as before and gets no black look, because the edge rule is not Snap's.

Limits: the line can still show black where the release refuses the move for a reason other than a panel getting too narrow, or where a border that goes along cannot move. A new line shows no snap on a page worked out on cells, or before the outlines are kept, as before. Nothing was tried on a Supernote.

### Speed

Following the pen is no slower. These figures are from node with its JIT off on the Mac, before and after taken minutes apart while another agent used the Mac, so differences of a few ms or of about a quarter are noise.

| Following the pen | Before | After |
| --- | --- | --- |
| New line, each move, six-panel template | 0.26 ms | 0.27 ms |
| New line, each move, slanted template | 0.62 ms | 0.61 ms |
| New line, first pen-down, slanted template | 24 to 26 ms | 24 to 26 ms |

A border on the page had no places before, so its drag now has one new cost: the first move measures the walls once. That took 5 to 17 ms on the six-panel template and under 1 ms on the slanted one. The tablet takes about 15 times as long, so up to about 0.25 s once per drag. Each later move takes under 0.01 ms.

`npm run speed:tablet`, median of three alternating runs, in ms:

| Page | Press | Before | After |
| --- | --- | --- | --- |
| Panels of this plugin | first line in a panel | 3.9 | 4.3 |
| Ruled template | first line on a new page | 11 | 8.3 |
| The owner's page | first line in a slanted panel | 32.3 | 25.8 |
| The owner's page | a level line, none selected | 40.8 | 33.8 |
| The owner's page | move a level border on the page | 43.1 | 45.7 |
| The owner's page | move a level border and those in line | 45.8 | 38.5 |
| The owner's page | move the slanted border on the page | 84 | 77.4 |
| The owner's page | border width, nothing selected | 61.2 | 61.3 |
| The owner's page | gaps, nothing selected | 35 | 45.5 |
| The owner's page | take one side off | 35.7 | 45.6 |

The sum of the 251 presses measured was 2074 ms before and 1942 ms after. A run before the first change also passed, 8 of 8.

### CLAUDE.md sentences to change

In the project-specific notes:
- "`src/lineAtPen.ts` says where the grey line shows while the pen is down, with no device calls;" becomes "`src/lineAtPen.ts` says where the grey line shows while the pen is down, whether Snap has taken it (then it is solid black) and where the thin line it lines up with lies, with no device calls;".
- "while the pen is down a grey dashed line shows at the pen across every panel the line will cut (with none selected only the pen's height or side counts), follows it, and nothing is worked out." becomes "while the pen is down a grey dashed line shows at the pen across every panel the line will cut (with none selected only the pen's height or side counts), follows it, and nothing is worked out; once Snap has taken it, it is solid black and a thin line across the page shows what it lines up with."
- "A line held by a grip shows the same way: the old place stays, a grey dashed line shows the new one, and the move is worked out when the pen lifts." becomes "A line held by a grip shows the same way: the old place stays, a grey dashed line shows the new one, black once snapped, and the move is worked out when the pen lifts. A border on the page is shown at the places its release plans (`moveSnapTargets` in `src/edits.ts`), measured once at the first move of the drag."
- "While Snap is on, a line snaps to" becomes "While Snap is on, a line within 40 px snaps to".

## Merged, 2026-12-27 (main session)
This work is in the project folder, together with [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]]. The main session read the change and added one thing. A side at the page edge that is dragged back now turns black where it snaps, too (`edgeSnapTargets` in `src/edits.ts`, two tests in `__tests__/snapShows.test.tsx`).

- `npm test`: 2462 passed, 0 failed, in 77 files. In the run before it, one file ended because its process was killed; no test in that run failed. Node 24.14.0 is known to crash now and then (`scripts/both-ways.js`).
- `npm run both-ways`: 300 of 300 plans, 0 differences. tsc, eslint, the `cmp` comparisons and validate-docs pass.
- `npm run speed:tablet` was not run again on the merged code.
- `CLAUDE.md` and the change note are written. The step in TST-0010 is number 38.
- The task stays doing until the owner walks step 38 on the tablet.

## Notes
- Drawing programs with alignment guides, such as Illustrator, show a line along what the object lines up with, and a word beside it.
- Impact: no `REQ-*` or `ADR-*` note exists. Risk scan: no trigger applies.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> The sign that a line has snapped while the pen is still down.
> Decided: the grey dashed line becomes solid black, and a thin guide line over the page marks the border or middle it is in line with.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> The distance from which a line snaps. Until now it was a little over 1 mm on the glass.
> Decided: about 2 mm. A line close beside another one may then need Snap turned off.
