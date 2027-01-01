---
type: "[[task]]"
id: TASK-0058
title: "Planned changes keep what was asked and are worked out again"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, about doing without the main page", "Chat, 2026-12-22, about Done and Cancel, new pages and thin lines", "Chat, 2026-12-22, answering three questions on the plan", "Chat, 2026-12-22, answering the questions on TASK-0058 and on slanted template borders"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]"]
blocks: []
related: ["[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Planned changes keep what was asked and are worked out again

After this task, the plan remembers what the user asked for, not only the lines that came out. When an earlier line moves, every later change is worked out again from it. This is the largest piece of the feature.

## Why finished lines are not enough
- A planned change is stored today as finished lines (`PlannedChange` in `src/edits.ts`, `steps` in `App.tsx`). A later change that takes an earlier planned line away finds it by its two ends (`sameEnds`). Move the earlier line and the ends no longer match, so the old line stays and the later cut hangs in the air.
- `planSplit` already takes exactly what must be kept: which panels, which way, which options.

## What is kept
A list of **requests**, in the order of the presses. Each holds its kind, the panels it was for, its settings (width, colour, gaps) and its own numbers. The kinds are: line, grid, layout, merge, remove, style, moved border, clear, and Start again.
- **Working out.** One pure function takes the page as it was read and the requests, and gives the finished changes that `wallsWithPlan`, the picture and Draw use today. It runs each request on the walls the earlier ones left. Draw and its safety rules do not change.
- **Which panel a request meant.** A page point is not enough: after a line moves, the point may lie in the gap or in the panel next door. A panel made by an earlier request is kept as that request and the number of the piece (reading order); a panel of the page is kept as its point; the area inside the margins is kept by name.
- **Undo** takes back the last press. A press that changed an earlier request (a moved line, one more column) puts back what that request held before. Each undo entry also holds the selection and the ticks under Panel layers, because Start again changes both.
- **Changing an earlier request** is tried on a copy first. When any later request can no longer be done, the change is refused with one sentence that names the reason, for example "The line cannot go there: a panel cut later would be narrower than 24 px.", and the plan stays as it was.
- **Removing an earlier line** that a later request was built on is refused the same way.
- **A planned clear** is counted again when its panel changed shape, and the page shows the new number before Draw. Draw still refuses when its own count differs.

## Decided
- **Every planned line stays movable until Draw** (decided 2026-12-22). No press may put in finished lines that cannot be worked out again.
- **The Split and Edit pages follow this too** while they still exist. Each of their changes goes in as a request that keeps what was asked. To page edge goes in as a moved border. New panel and Cover gaps get a kind each, which go with the pages in [[TASK-0066-The-Split-And-Edit-Pages-Go]].
- A single move can still be refused when a later change could not be done after it ("Changing an earlier request" above). The line itself stays movable to other places.

## What it costs on the device
- The panel search blocks the JavaScript thread, so the page is frozen while the plan is worked out (`screenTap` in `App.tsx`). Every change builds new walls, and the panels kept for the old walls are lost.
- The cost grows with the number of requests after the one that changed: each needs its walls built and its panels found.
- No time for this has been measured on the Supernote. Two older measurements show the scale: a first panel search took about 3 s before it was made faster, and drawing the strokes into the walls one whole-page grid at a time took 2.4 s.
- So: keep the walls and panels after each request, and work out only from the request that changed; never work the plan out while the pen drags, only when it lifts; show "Working it out…" for one frame first, as `screenTap` does for "Looking for the panel…"; ignore taps made meanwhile, by their touch time.
- [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]] says when this is too slow and what to do then.

## Assumptions the owner can overrule
- Undo goes back one press, also inside a run of presses: three presses of + take three presses of Undo.

## Definition of Done
- [x] Unit tests in a new `__tests__/requests.test.ts`: working out a list of one request of each kind gives the same change as the planner called directly.
- [x] Unit tests: a line moved 200 px keeps a later cut in the same piece, also when the old point now lies in another piece; a later merge, removal, style and Grid each follow the moved line; no line of the old place is left.
- [x] Unit tests: a move that leaves a later panel under 24 px is refused with its sentence and the plan is the same as before; removing a line that a later cut needs is refused.
- [x] Unit tests: Undo after a move, a changed stepper, and Start again gives back the plan, the selection and the ticks.
- [x] Unit test: after a change to request k, requests before k are not worked out again (count the calls).
- [x] Unit test: a line planned before a change of each kind, those of the Split and Edit pages included, can still be moved, and the later change follows it.
- [x] The existing screen tests of Split, Merge, Edit, Clear and Undo pass on the new store.
- [x] A `CPTIME replay` log line for each working out: how many requests, from which one, and the ms. A unit test pins its text.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: a new pure file such as `src/requests.ts`, `src/edits.ts`, `App.tsx`, tests.
- Risk scan: a runtime increase, [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]. No other trigger applies.

## Outcome
The plugin now keeps what the user asked for, press by press, and works the lines out from it. The pages look as before, with two differences: Undo last change also brings back the selection and the ticks, and "Working it out…" shows for a moment after a change of ticks or margins with lines planned. The rules let an earlier line move with every later change following it; no page offers that yet ([[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]] and [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]). Nothing has run on the Supernote.

- **`src/requests.ts`** holds the requests, the working-out, the names of the panels, the refusals and the Undo entries. It calls the planners of `src/edits.ts` as they are, so Draw gets the same `PlannedChange` values as before.
- **`App.tsx`** keeps the plan and its Undo entries in place of the list of finished lines. Merge goes in as a request. After other ticks, other margins or an Undo, the plan is put on the page as it is ticked now.
- **The Split, Edit and Clear pages** hand over a request at ‹. Split and Edit also hand over the answer their preview showed, so ‹ does not run the planner a second time.
- **`src/plan.ts`** holds the new texts: the sentences of a refusal, "Working it out…" and the `CPTIME replay` log line.
- **Draw** is unchanged. The same test presses were run on the old and the new store, and all 23 Draws of the screen tests got the same changes, the same settings and the same walls. A new screen test pins one Draw with a split, a merge and a clear, line by line.

### When "Working it out…" shows
- It shows when lines are planned and the ticks under Panel layers change, a margin changes, or an Undo brings back other ticks. Touches made meanwhile, on any control, are dropped by their touch time.
- It does not show for Merge, for ‹ on the Split, Edit and Clear pages, for an Undo with the same ticks, or with nothing planned. These run the planners no more often than before.
- A change to an earlier request must go through the same step (`workThen` in `App.tsx`) once a page offers it.
- The log line comes after each press that adds a request, and after each change of ticks or margins with lines planned. For the second kind it says "from request 1", since the walls are built again under all the planned lines; the requests themselves are not worked out again.

### Screen tests changed
Undo now brings the selection back, so a test that tapped the same panel again after Undo would unselect it. Six tests lost or changed that one tap, and no expectation about Draw changed: "Reset takes back the pending split…", "Layout and Manual show their rows…", "a panel with a slanted side that this plugin drew…", "two taps give two cuts…", "Remove of a panel this plugin drew…" and "Move border shows Side and Position…".

### Left for the tasks that let an earlier line move
- **The number of a planned clear is not counted again on the page yet.** The rule is built (`countClear` in `PlanPage`), but `App.tsx` does not supply it. The opening does not read the points of handwriting, so it needs the page's items from `readPageItems` in `src/supernote.ts`. No press can change an earlier panel today, and Draw still counts every clear itself.

### What one working-out costs
Counted in `__tests__/requests.test.ts` for a plan of lines on a page of 1404 x 1872, each line in a piece the one before made. The walls for the picture are included. The times are from a Mac and say nothing about the Supernote.

| Requests in the plan | Changed | Requests worked out | Walls built | Panel searches | Time on the Mac |
| --- | --- | --- | --- | --- | --- |
| 1 | the only one | 1 | 1 | 0 | 8 ms |
| 5 | first | 5 | 9 | 4 | 55 ms |
| 5 | last | 1 | 2 | 0 | 11 ms |
| 10 | first | 10 | 19 | 9 | 138 ms |
| 10 | last | 1 | 2 | 0 | 13 ms |

- Each request costs about two sets of walls and one panel search. One set of walls is built by the planner itself, to look at the page without the lines it takes away.
- Undo works nothing out: the earlier plan comes back with its walls and panels.
- Finding the pieces also takes one pass over the page for each request whose pieces a later request names. It is not in the counts, but it is in the times.

### Readings chosen
- **Start again leaves the earlier requests out of the plan**, planned clears too, since the page is empty after it. Undo brings them back. So no line planned before Start again is left to move.
- **A later line that misses one of the panels it cut before is refused**, not made shorter without a word.
- **A change that is already so is not refused:** a border style the borders have by now, or a side already at the page edge, stays in the plan and draws nothing.
- **A clear is counted again only when its panel changed shape.** A count of 0 stays in the plan, so moving the line back brings the number back.
- **Other ticks or margins leave the finished changes as they are**, as today. A later change to a request works the requests from there on out on the new page.
- Border style, Cover gaps and Clear do not rename a panel: it keeps the name from the request that made it.
- **New panel, "All panels" and Cover gaps on the whole page do not remember the selection**, and a moved border remembers only the first selected panel. Otherwise a panel they never used could stop an earlier line from moving.
- **A press whose clears were all left out after a Draw that found the page changed is dropped from Undo**, as before.

Tests: `npm test` gives 32 suites and 950 tests, all passing (53 new). `npx tsc --noEmit` and eslint are clean, and the six shared files are identical.
