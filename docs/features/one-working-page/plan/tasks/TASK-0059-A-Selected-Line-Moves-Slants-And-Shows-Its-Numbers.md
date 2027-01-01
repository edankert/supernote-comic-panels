---
type: "[[task]]"
id: TASK-0059
title: "A selected line moves, slants and shows its position and angle"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]"]
blocks: []
related: []
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A selected line moves, slants and shows its position and angle

After this task, the rules can move a planned line as a whole, change its slant, snap it, and give its numbers. A selected line has three grips, the round handles the pen drags: the middle one moves the line parallel to itself, and the two at the ends change its slant. Today only end handles exist, and whether a handle moves or slants a cut depends on whether the panel has cuts both ways (`movesWholeCut`, `moveCut`).

## The rules
- **Middle grip:** both ends move by the same distance, across the line. The slant stays.
- **End grip:** that end moves along the border it lies on; the other end stays. Ends less than 8 px apart make the line straight, as today (`SNAP_STRAIGHT_PX`).
- **Snap** stays: the middle and thirds of the panel, the gap of a panel in line, and 15°, 30° and 45° for a slant (`snapTargets`, `snapEndAngle`). A line across several panels snaps to the targets of each panel it crosses, and the nearest one within 24 px wins. A snap that would be refused is skipped.
- **Readout:** the place of each end in px and the angle in degrees. Each has − and +. A press moves an end 4 px (`NUDGE_PX`) or turns the line 1° about its middle.
- **Any planned line** can be selected again and moved until Draw. Each move is a change to its request ([[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]), with that task's refusals.

## Also this task's, left open by TASK-0058
[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]] built both rules below. They start to matter when a press can change an earlier line.

- **The page must count a planned clear again when its panel changes shape.** The rule exists (`countClear` in `src/requests.ts`), but `App.tsx` does not supply it, because the opening read leaves out the points of handwriting. It needs the page's items from `readPageItems` in `src/supernote.ts`. Until then the page can show a stale number. Draw still does its own count and changes nothing when the numbers differ, so the gap cannot delete the wrong drawing; it can only make Draw refuse.
- **A change to an earlier request must go through `workThen` in `App.tsx`.** It shows "Working it out…" first and drops touches made meanwhile.

## Assumptions the owner can overrule
- The place of an end is measured on the page from the left edge (a vertical line) or the top edge (a horizontal line). [[TASK-0038-Cuts-Snap-And-Show-Their-Position]] measured from the inner edge of the panel's border, which has no single meaning for a line across several panels.
- The angle is 0° for a straight line and grows as it leans, up to the point where the line would leave through another side.
- A line that belongs to a Grid or a Layout can be selected and moved too. From then on it is an ordinary line, and the steppers no longer change that Grid.

## Definition of Done
- [x] Unit tests in `__tests__/edits.test.ts`: the middle grip keeps the slant of a slanted line; an end grip leaves the other end where it was; both work with lines of both directions in the panel; ends under 8 px apart go straight.
- [x] Unit tests: a line across two panels snaps to the middle of either; a snap that would be refused leaves the line where it was put; the slant snaps at 15°, 30° and 45°.
- [x] Unit tests: − and + on an end move it 4 px; on the angle turn it 1° with the middle in place; the readout text of a straight and a slanted line.
- [x] Unit test: moving a line of a Grid makes it an ordinary line and leaves the others where they were.
- [x] A screen test: a move that changes the shape of a panel with a planned clear shows the new number on the page before Draw, counted from the items `readPageItems` reads.
- [x] A screen test: every change to an earlier request shows "Working it out…" through `workThen`, and a touch made meanwhile does nothing.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `src/edits.ts`, `src/requests.ts`, `src/plan.ts` (texts), `App.tsx`, `src/supernote.ts` if reading the items needs it, tests.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.

## Outcome
The rules can now move, slant, snap and turn any planned line, and give its two positions and its angle. Nobody can use this on screen yet: the grips and the readout come with [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]. The present pages look and work as before. When a moved line changes the shape of a panel with a planned clear, that clear is counted again at once. Nothing has run on the Supernote.

- **`src/edits.ts`** holds the grips, the snap, the − and + steps and the numbers. It also turns a Grid, a Layout or Manual into separate lines.
- **`src/requests.ts`** finds a planned line under a tap and changes it. A line of a Grid, a Layout or Manual becomes an ordinary line, one request per line. Later changes are carried over to the new panels.
- **`App.tsx`** has the handler for such a change (`moveLine`), and it runs through `workThen`. The Clear page now reads the page's items with `readPageItems`, and the main page keeps them to count again. After a Draw that found the page changed, they are read again.
- **`src/supernote.ts`** is unchanged. Its function `analysePanels` has no caller left; [[TASK-0066-The-Split-And-Edit-Pages-Go]] removes it.
- **Tests:** the grips, the angle snap, the − and + steps and the readout are in `__tests__/edits.test.ts`. The cases that need a whole plan are in `__tests__/requests.test.ts`: lines of both directions, a refused snap, and a line of a Grid.

### Where this stands
The task stays doing until [[TST-0010-One-Working-Page-On-Device]] is walked. There is no change note: no press can change an earlier line yet, so nothing the user sees or does is different. The Clear page now reads the page's items with a different function, but it is the same read. [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] makes the moves reachable, and its change note has to cover them and the new count of a planned clear.

### What TASK-0064 must call
1. `heldLineAt(plan, point, reach)` when the user taps: it gives the planned line there, or null. `heldLines(plan)` lists them all.
2. `heldLine(plan, ref)` after every change, for the selected line. The grips go at its `ends[0]`, `heldMiddle(line)` and `ends[1]`.
3. `lineReadout(line.direction, heldNumbers(line))` for the three rows of the readout.
4. `onLine(ask)` of `MainPagePicture`, which `App.tsx` already connects. The ask is `{line: ref, grip: 'from' | 'middle' | 'to', to: point, snap}` when a grip is let go, and `{line: ref, nudge: 'from' | 'to' | 'angle', by: 1 | -1}` for − and +.
5. `moveLine` in `App.tsx` must hand on the line's name. `changeLine` returns it as `line`, with `snapped` and `degrees` for what it snapped to. A line of a Grid has a new name after its first move, and the page must select that one. The page drops these three values today.

TASK-0064 must also decide what happens to selected panels when a line moves past the tapped point: the selection keeps its points, so another panel can then be the selected one.

### Left as it was
Other ticks under Panel layers do not count a planned clear again, because the plan's finished changes are kept as they are then (`withPage`, TASK-0058). A line on a layer that is ticked or unticked can change what the clear removes. Draw counts for itself, so it then changes nothing and shows the new number. [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] counts again on a change of ticks.

### Readings chosen
- A line that leans the other way has a negative angle, so − and + turn the same way through 0°.
- − and + on an end can leave the two ends 4 px apart. The 8 px rule holds for the grips only, or a straight line could never be slanted with +.
- Ends less than 8 px apart go straight with Snap off too.
- Only a straight line snaps to the middle, a third or a gap. A slanted line moved whole goes where it is put.
- In a Grid over several panels, each panel has its own lines, and one of them moves alone.
