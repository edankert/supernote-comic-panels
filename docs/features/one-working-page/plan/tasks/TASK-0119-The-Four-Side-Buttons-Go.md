---
type: "[[task]]"
id: TASK-0119
title: "The four side buttons go"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27, on version 0.0.37", "Chat, 2026-12-27"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]", "[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The four side buttons go

After this task, the toolbar no longer has Top border, Right border, Bottom border and Left border. Border off stays, as one switch for the whole panel.

> [!note] Reported — 2026-12-27, on version 0.0.37
> - A side dragged to the page edge cannot be dragged back to make a normal panel again.
> - When the borders of a panel go, its shape is not really kept.
> - It is doubted that one, two or three borders of a panel ever have to go.
> - Requested: research into the kinds of panels to support, and into what stays and what goes.

## What changes
- The four buttons, their icons, their screen words and their help go.
- Border off moves to the fourth place of the second row, right beside Clear drawing: Select all, Deselect all, an empty place, Border off, Clear drawing. The row of side buttons then goes, so the toolbar has three rows (decided 2026-12-27).
- Border off stays: black while the selected panels have no border, and a tap then brings all four back.
- A tap on Border off with a panel that has some sides off gives one clear result; this note names it.
- The rules that only served single sides go too, where nothing else uses them. A side at the page edge ([[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]]) is no longer a border either, so check each rule against it before it goes.

### What can go and what stays, from the reading of 2026-12-27
- **Go:** `planAddSide`, `lostToSlant`, `outerBorderSide`, the side parts of `sidesShown` and `sidePress` in `src/edits.ts`; the request `add` and `remove` with a side in `src/requests.ts`, with the replay on cells they caused; `sideTool` in `App.tsx`; `SIDE_LABELS`, the icons and the help.
- **Stay, so pages from 0.0.37 still open:** the bars, `maySide`, `toSharedSides`, `spotSidesShown` and `toSideEnds` in `src/spots.ts`; `isWhatIsLeft` and `partialAt` in `src/requests.ts`; `spotSides` in `src/edits.ts`.
- A side at the page edge needs none of these rules; its panel is an ordinary closed panel. Check this again once [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]] is in.
- Border off on a panel with one to three sides off gives it all four borders.

## Definition of Done
- [x] Unit tests: the toolbar has three rows with Border off beside Clear drawing and no side buttons, and Border off works on one panel, on several and on a panel with a side at the page edge.
- [x] A page drawn with 0.0.37 that has a panel with one to three sides off can still be opened, and Border off gives that panel its four borders.
- [x] A selected outer border can still be taken off by dragging it to the page edge, and the help page says so.
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0010-One-Working-Page-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note.
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note.
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Outcome
Checks: `npm test` 2467 passed, 0 failed (77 suites); `npm run both-ways` 300 of 300 plans with no difference; `npx tsc --noEmit`, eslint and the `cmp` comparisons pass. `validate-docs.sh` passes in the project folder.

The toolbar has three rows, and Border off stands left of Clear drawing. The four side buttons, their icons, their words and their help are gone.

- Border off is black when none of the selected panels has a whole border left, so a panel 0.0.37 left with one to three sides counts, and the tap gives it all four. With any closed panel in the selection it is white, and the tap takes borders off those panels only.
- A selected outer border is taken off by dragging it to the page edge. The help page says so.
- Kept, against the "Go" list above: the engine still runs the requests `add` and `remove` with a side (`planAddSide`, the `only` part of `planRemove`, the replay on cells). No button makes them. `__tests__/edgeSide.test.ts`, which had to stay unchanged, asks for them.
- Gone: `sideTool` and the outer-border state in `App.tsx`, `sidesShown`, `sidePress`, `outerBorderSide`, `lostToSlant`, `SidesShown`, `SIDE_LABELS`, `SLANTED_SIDE_OFF_MESSAGE` and the four icons.
- Stayed from TASK-0109: the spot rules for partial panels in `src/spots.ts`, `partialAt`, `isWhatIsLeft` and `spotSides`.
- Step 35 of TST-0010 is rewritten and step 37 is new.

### Sentences of CLAUDE.md that must change
- In the list of toolbar buttons: "(Horizontal line, Vertical line, Grid, Merge, Snap; Select all, Deselect all, Border off, Clear drawing; Undo, Redo, Start again, Layout)".
- Replace "Top, Right, Bottom and Left turn one side of the selected panels off and on: black means every selected panel has it. Border off is black while they have none, and a tap then brings all four back." with "Border off is one switch for each panel: black means none of the selected panels has a whole border, and a tap then brings all four back."
- Replace "A tap in a spot selects it as a panel without a border; a panel with one to three sides off is found the same way and keeps the sides it has, and a Border width or Border colour pick changes only those." with "A tap in a spot selects it as a panel without a border; a panel that 0.0.37 left with one to three sides off is found the same way, and a Border width or Border colour pick changes only the sides it has."

### Speed
The figures are in [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]], "Outcome".

## Notes
- It is built together with [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]] and after [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]], because all three change the rule for a panel without all its borders.
- Impact: no `REQ-*` or `ADR-*` note exists. Risk scan: no trigger applies.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> Do the buttons for the top, right, bottom and left border go?
> Decided: yes. Border off stays and switches the whole panel. A single outer side still goes off when it is dragged to the page edge.
