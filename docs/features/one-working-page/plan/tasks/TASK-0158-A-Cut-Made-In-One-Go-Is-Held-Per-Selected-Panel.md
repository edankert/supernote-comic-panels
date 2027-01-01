---
type: "[[task]]"
id: TASK-0158
title: "A cut made in one go is held per selected panel, like cuts made one by one"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.49"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0147-Lines-In-Line-Are-Held-As-One]]", "[[TASK-0153-Lines-Held-Together-Also-After-A-Move-And-Beside-Selected-Panels]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A cut made in one go is held per selected panel, like cuts made one by one

A tap on a cut next to a selected panel must hold only the pieces next to selected panels, however the cut was made. Today a cut made in one go is always held whole.

> [!note] Reported — 2026-12-29
> What a tap selects depends on how the cut was made. A cut made in one go across several panels is always selected whole, even with only some of those panels selected. A line that was moved until it snapped to the one above or below can still be selected beside the selected panels alone. Required: the second behaviour, however the cut was made.

## The cause
A line planned across several panels is one request, and `heldLines` in `src/requests.ts` gives it as one line. `findAlong` counts such a line whole when it runs along a selected panel. Only separate lines are chosen piece by piece. A line of a Grid or a Layout that crosses several rows, and a line cut across later by others, are one line in the same way.

## The rule
| Selected | A tap on a piece of the cut holds |
|---|---|
| Panels beside the tapped piece | Only the pieces beside selected panels |
| Panels, but none beside the tapped piece | The whole line |
| Nothing | The whole line |

The rule is the same for one Vertical or Horizontal line across several panels, a line cut across later, a Grid, a Layout, a slanted cut, cuts made one by one, and borders already on the page.

## Definition of Done
- [x] Failing tests first, for each way to make the cut in the rule, level and upright.
- [x] What is held is what changes: a move, a slant, the numbers, Merge, and a Width, Colour or Gap pick change the held pieces only, as one step that one Undo takes back; the other pieces stay exactly where they were.
- [x] The picture shows the line and its grips only along the held pieces, also while the line is dragged.
- [x] After a part was moved away and back in line, a tap with nothing selected holds the whole line again.
- [x] README, help and CLAUDE.md are right; `npm test`, tsc, eslint and both-ways pass. Evidence: 2026-12-29 13:47, 3625 tests, tsc and eslint clean, both-ways 300 of 300 plans the same; one part-hold seed is left out (ISS-0008).
- [~] The owner sees it on the Supernote. Moved to TST-0010 step 72: the tests on the computer pass (`__tests__/oneGoCut.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome

A tap on a cut next to a selected panel now holds only the pieces next to selected panels, also when one cut went across them. Built and tested on the Mac; nothing is installed.

- **How:** a planned line that the selection covers only in part is not held through its request. Its pieces are held as borders of the panels, as a border already on the page is (`heldInStretches` in `src/requests.ts`). A change adds a request of its own on top of the plan. Splitting the request into one line per panel was not taken: a line cut across later is one request on one panel, so it has nothing to split.
- **After one piece was changed:** once a later press moved or slanted a piece, or gave it its own width or colour, the line is always held piece by piece. So a tap with nothing selected holds all the pieces, also a piece moved back in line.
- **Unchanged:** with nothing selected, or with every piece beside a selected panel, the one request changes and the later requests are worked out again. A tap or a selection plans nothing.
- **Reading chosen:** with some pieces beside selected panels and the tapped piece beside none, the whole line is held, and a change then goes piece by piece. The picture and the result are the same as with one request.
- **Tests:** `__tests__/oneGoCut.test.tsx` (50 tests, level and upright: one line over two panels, a line cut across later, a Grid, two Layouts, a slanted cut, cuts one by one, borders on the page, cells against outlines). 28 of them fail when the new rule is switched off.
- **Speed:** a probe with node's JIT off, 3 lines over 4 rows of panels: a tap on a line with nothing selected took 23 ms before and after. With one panel selected, on a line cut in one go, it took 23 ms before and 36 ms now; the same tap on lines cut one by one took 28 ms. `npm run speed:tablet` passes, but the Mac was too busy (load 49) for its figures to be compared.

### Two gaps closed afterwards (screen test, random changes)

- **Screen test:** `__tests__/screen.test.tsx` now plans one Vertical line over three rows, and a Grid of 2 by 4, holds the cut in one row, drags it away and back, presses Undo and Draw, and holds the whole line again. Both fail when the new rule is switched off.
- **Random changes:** `__tests__/partHolds.test.ts` and `__tests__/both-ways/partHolds.both.ts` move, slant, merge and restyle cuts held in part, compare cells with outlines, and check that no pixel of a row not held changes (a 1 px sideways shift of a slanted side drawn longer is allowed).
- **Found and fixed:** on a template row cut with no gap, moving or slanting the border of one half painted white over the border of the other half and did not draw it again, and moving the whole border was refused with "Select a panel on the main page first." `withCrossers` in `src/edits.ts` stops the white mark at the cut. This was so before this task.
- **Found and open:** on a page where two lines lie over each other, moving a side to the page edge can draw a short piece 32 px thick (seed 75). After borders moved to the page edge, a tap in the margin can find a panel on the cells and none on outlines (seed 42).
