---
type: "[[task]]"
id: TASK-0094
title: "The space under the picture has two rows, and the layer to draw on is chosen there"
status: superseded
superseded_by: "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]"
phase:
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Cockpit card 63e46206c967, 2026-12-23, question 1, on the row of buttons under the picture", "Cockpit card 63e46206c967, 2026-12-23, question 2, on where the layer for Draw is chosen", "Chat, 2026-12-23, after trying version 0.0.20"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]", "[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The space under the picture has two rows, and the layer to draw on is chosen there

This task is replaced by [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] (the owner, 2026-12-24). Version 0.0.34 has neither the two button rows nor the drop-down described below; the rest of this note says what was built before that.

After this task, the five buttons under the picture are two rows, and the text on them is big again. The first row is for the selection: Select all (or Deselect all), Merge and Remove. The second row holds Clear drawing, Undo and a drop-down "Draw on layer" that shows the layer Draw will draw on. The Layer row of Page set-up is gone, so the layer is chosen in one place, and the owner sees it before he taps Draw.

> [!note] Decided — 2026-12-23, card 63e46206c967
> 1. What changes about the row of buttons under the picture, now that Select all joins it? Decided: there are two rows. The first is for the selection and holds Select all, Merge and Remove. The second holds Clear drawing, Undo and the choice of the layer.
> 2. Where is the layer for Draw chosen? Decided: in a drop-down "Draw on layer" under the picture, next to the buttons or below them.

> [!note] What led to it — 2026-12-23, after trying version 0.0.20
> The buttons under the picture do not look good yet, and the choice of the layer for Draw has to return.

## Readings taken
These are the assumptions the task starts on. The owner can overrule each one.
- **Row 1** has three buttons of equal width, as wide together as the picture's column: Select all or Deselect all, Merge, Remove. Their text is 22, the size the row had before the fifth button ([[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]] cut it to 16).
- **Row 2** has Clear drawing, Undo and the layer control, in widths of 5, 3 and 7 parts. Clear drawing and Undo need less than the control, which must show a name such as "New layer: Panels" whole.
- **The control** is the existing `DropDown` with the name "Draw on layer", with the words "Draw on layer" in small type above it, because the drop-down shows only the layer's name. It offers exactly what the Layer row offered (`layerDropDownChoices`) and sets the same state (`layerPick`). What Draw receives is not changed.
- **A long layer name** is cut with "…" in the control, which has one line. The list that opens shows every name whole.
- **The Layer row leaves Page set-up.** The choice is in one place. Page set-up keeps Margins, Panel layers and Draw as.
- **Page set-up's summary** on the working page no longer names the layer, because the control under the picture does. It shows only what Draw makes, such as "Template" (`pageSetupSummary` takes one argument).
- **How the list opens.** `DropDown` draws its list in `DropDownHost`, which wraps the whole screen. The list opens under the control when it fits there, otherwise above it, scrolling when it is still too long (`listPlace` in `src/DropDown.tsx`). The control stands low on the page, so with five or six layers the list opens upward over the picture and is whole. With one or two layers it opens downward over the message line and Draw, and closes on a pick. So the shared drop-down is used as it is, no new component and no new page. One open and one close redraw the screen twice. A page of its own (like the list of Panel layers) would redraw the whole screen twice as well, and would hide the picture.
- **The picture.** Two rows, 146 units tall together, plus the five lines of room for the warnings of Draw as "Template", need more than the space under the picture had at the window of 1024 x 1365 (and at 1404 x 1872). The picture gives up the height it must (see Outcome) and the rows are as wide as the picture then. Nothing overlaps. The picture does not change size when the selection changes.

## Definition of Done
- [x] Failing tests come first in `__tests__/screen.test.tsx`: the two rows and what is in each; the control shows the chosen layer and changes it; Draw gets the layer chosen there; Page set-up has no Layer row; the layout test finds nothing cut off or overlapping at 1024 x 1365 and at 1404 x 1872.
- [x] Row 1 text is 22 and nothing in the rows is cut off or wrapped at both window sizes.
- [x] `src/DropDown.tsx` and the other shared files are byte-identical with supernote-composition-guides (`cmp`).
- [x] The README, the steps of [[TST-0010-One-Working-Page-On-Device]] that name the row or the Layer row, and a change note `CHG-20261224-The-Layer-To-Draw-On-Is-Chosen-Under-The-Picture` say the new place.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh` pass.

## Steps
- [x] Write this note.
- [x] Write the failing tests.
- [x] Build the two rows and the control in `App.tsx`; take the Layer row out of `src/PageSetUp.tsx`; change `pageSetupSummary` in `src/plan.ts`.
- [x] README, TST-0010, the change note.

## Notes
- Draw's functions, `src/supernote.ts`, `src/clear.ts` and the planning rules are not touched.
- `CLAUDE.md` is not edited here; the sentences to change are in Outcome.
- Impact: this changes the rows that [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] and [[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]] placed, and takes a row out of what [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] built. No `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. Risk scan: no trigger applies (no dependency, variable, path or long step).

## Outcome
The space under the picture is two rows, and the layer Draw draws on is chosen there. This is checked by automated tests only; nobody has seen it on a Supernote yet ([[TST-0010-One-Working-Page-On-Device]], steps 8, 19, 24, 26 and 27).

| Row | Holds | Height | Text |
| --- | --- | --- | --- |
| 1 | Select all (or Deselect all), Merge, Remove: three equal buttons | 64 | 22 |
| 2 | Clear drawing, Undo, and "Draw on layer" in shares of 5, 2 and 8, with the words "Draw on layer" (16) over the control | 82 | 22 |

- **How the list opens.** The shared `DropDown` is used as it is. Its list is drawn by `DropDownHost`, which covers the whole screen, so nothing cuts it off. It opens under the control when the space under it is large enough or larger than the space above, otherwise above it, and scrolls when it is still too long. With the control this low, five or six layers open upward and show whole. One or two layers open downward over the message line and Draw, and close on a pick. This is the fewest redraws: one to open and one to close, where a page of its own would redraw the whole screen both ways and hide the picture. No new component was needed.
- **The picture shrinks.** Both rows and the five lines of room for the warnings need 294 units under the picture. At 1024 x 1365 the picture goes from 644 x 859 to 597 x 796 (the picture column from 644 to 597 wide). At 1404 x 1872 it goes from 1024 x 1365 to 978 x 1304. The rows are as wide as the picture. The size is worked out in `App.tsx` from the window (`FOOT_AND_ROWS_HEIGHT`), and the picture space can still shrink by flex as a second guard. If five lines of warnings are not needed, lowering `WARNINGS_ROOM` gives the height back.
- **Page set-up** keeps Margins, Panel layers and Draw as. Its summary on the working page now shows only what Draw makes (decided: the control under the picture names the layer, so the summary no longer does).
- **A long layer name** is cut with "…" in the control (one line); its list shows it whole. "New layer: Panels 2" fits at both windows.
- **Not changed:** Draw's functions, `src/supernote.ts`, `src/clear.ts`, the planning rules and the shared files (`cmp` finds them identical).
- **Tests:** `npm test` 57 suites, 1488 tests pass; `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh` report nothing.

### Sentences of CLAUDE.md to change (not edited here)
- "the picture of the note page on the left with the selection row (Merge, Remove, Clear drawing and Undo) directly under it" becomes "the picture of the note page on the left with two rows directly under it (Select all or Deselect all, Merge and Remove; then Clear drawing, Undo and the Draw on layer drop-down)".
- "Page set-up (`src/PageSetUp.tsx`, with the margins, Panel layers, Layer and Draw as)" becomes "Page set-up (`src/PageSetUp.tsx`, with the margins, Panel layers and Draw as)".
- Where it says the Layer row, or "the layer in the Layer row", say "the layer in the Draw on layer drop-down under the picture".
