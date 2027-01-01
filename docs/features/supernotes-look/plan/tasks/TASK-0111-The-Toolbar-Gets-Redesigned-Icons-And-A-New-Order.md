---
type: "[[task]]"
id: TASK-0111
title: "The toolbar gets redesigned icons and a new order"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten on version 0.0.35, read 2026-12-27, comment 2", "Handwritten on version 0.0.35, read 2026-12-27, comment 9: a sketch of twelve icons in three rows of four", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0099-A-Help-Page-Names-Every-Icon]]", "[[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]]", "[[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]]", "[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# The toolbar gets redesigned icons and a new order

After this task, the toolbar's buttons are easy to tell apart and stand in an order that makes sense. **The icons and the groups were chosen on 2026-12-27.** The toolbar becomes four rows of icons without words.

> [!note] Reported (handwritten on version 0.0.35, read on 2026-12-27)
> - Comment 2: the buttons are not good as they are. Some need another icon, and the groups have to change.

> [!note] Decided (2026-12-27, after the review of the comments)
> The functions and the screen design of this project come first. Saving templates and drawing on a new layer are tried in the probe project at the same time. The icons are redesigned, with new ones and another order where that helps. What other apps use for each of these icons is looked at first. The faults of the present icons are listed below.

> [!note] Comment 9 is a sketch
> Twelve icons in three rows of four: horizontal line, vertical line, grid, layout; deselect all, select all (underlined), merge, remove; snap, undo, clear, start again. The picture is on [[REF-0004-Owners-15-Comments-On-Version-0-0-35]].

## What he named
- The new or clear page icon (Start again) does not fit with the others; it resembles the icon of a file.
- The icons for Select all and Deselect all are not good enough.
- The clear panel icon (Clear drawing) is unclear: it is a plain eraser, and nothing in it points to a panel.
- The snap icon does not do its job. A magnet may be the right picture, but it has to be drawn better.
- New icons, and a new ordering and layout of them, are open too.

> [!note] Decided (2026-12-27, after the sheet of proposals)
> - **Icons:** option A for the magnet and for Start again, option B for the eraser, and the new icons for Border off and Merge. The buttons show icons without words.
> - **Groups, not settled yet:** selection does not belong with the drawing icons. Proposed: Layout goes to the bottom row after Start again, Merge goes to the top row, and a gap stands between Select all and Deselect all (left) and Clear drawing (right).
> - **Asked:** what Remove does now, and whether taking a line off is the same as Merge. Also how the border buttons are used, for example whether all of them are on when the selected panel has all its borders.

## The toolbar
The sheet he chose from is `docs/reference/assets/2026-12-27-icon-proposals.png`; the toolbar with his groups is `docs/reference/assets/2026-12-27-toolbar-in-four-rows.png`.

| Row | Buttons, left to right |
| --- | --- |
| 1, lines | Horizontal line, Vertical line, Grid, Merge, Snap |
| 2, selection | Select all, Deselect all, a gap of two places, Clear drawing |
| 3, borders | All off, Top, Right, Bottom, Left ([[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]) |
| 4, page | Undo, Redo, a gap of one place, Start again, Layout |

- **Icons he chose:** Snap is a magnet over a dashed line (A), Start again is a round arrow around one panel (A), Clear drawing is an eraser in a panel (B), Border off is a dotted square and Merge two arrows pointing at each other.
- **Select all and Deselect all are the panels, B2.** Decided 2026-12-27: option B for both, and after three drawings of it, B2. Select all is three grey panels. Deselect all is the same three in white, struck through, with their lines stopping short of the strike. The drawings are in `docs/reference/assets/2026-12-27-toolbar-select-with-panels.png`.
- **The lines of every icon** are in `docs/reference/assets/2026-12-27-toolbar-icons.json`: each line as x1, y1, x2, y2 and each grey area as left, top, right, bottom, in the square of 41 with lines 3 thick.
- **There is no Remove button.** Decided 2026-12-27 on card 6afb9bf12d5a, which asked what Remove should do to a selected panel: the button goes. With a line selected, Merge joins the panels beside it. That is what Remove does with a line today (`removeHeld` in `src/requests.ts`).

## Definition of Done
- [x] The owner has chosen the icons and the order. Evidence: the decisions above.
- [x] Failing tests come first: the four rows with these buttons and gaps, each button 57 x 57, five across in the column of 332. Nothing is cut off at 1024 x 1365 and at 1404 x 1872, and nothing moves when the selection changes.
- [~] With a line selected, Merge does everything Remove did with it, also for a planned line across several panels and for a line another line ends on. The words of the refusals say Merge, not Remove. (All but one thing: Merge does not take an outer border off, see the next box.)
- [~] (Needs the side buttons of TASK-0109; until then nothing takes it off.) A selected outer border is taken off with the border button of its side.
- [x] Redo brings back what Undo took back, one press at a time, and is grey after a new change.
- [~] (The limit is 22 lines; the `CPTIME open` line needs an install and was not compared.) The icons are lines and grey areas that the shared help page can draw. The limit of 14 lines for one icon becomes the number the new icons need, and the `CPTIME open` line is compared with the last one.
- [x] The help page (`src/helpTopics.ts`), the README and a change note say what is true now.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh` pass.
- [x] After it is built, [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]] has one step for the owner in which he names each icon before he looks it up.

## Assumptions the owner can overrule
1. None left about Select all and Deselect all: he chose B2, see "The toolbar".
2. Redo comes in. The toolbar option he picked on card 6dd918f32ffe (2026-12-27, "1: Icons, five across") names it.
3. No Remove button, as said above, and no bin in its place. That Merge takes over its work for a selected line is the main session's answer to his question whether the two are the same. The option he picked on the card also names a bin for the selected line. His message in the chat about the groups came with the question whether that is the same as Merge, and was answered with a toolbar without the bin. So the groups of the chat are built, without the bin, unless he asks for it.
4. The two buttons of [[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]] and the name "Border off" of [[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]] are part of what the icons have to show.

## Notes
- **Built before the four side buttons.** This task puts only "All off" in row 3, and it plans what Remove plans for selected panels today. Top, Right, Bottom and Left come with [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]], so until then a selected outer border cannot be taken off. No version is installed for the owner in between without telling him this.
- It is outside the build order of the other tasks and can come in as soon as he has chosen.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
Built on 2026-12-27, not installed. The toolbar has the four rows and the chosen icons, "Border off" stands alone in row 3 with four empty places beside it, "Merge" takes a selected line off, "Remove" is gone and "Redo" is new. `src/HelpPage.tsx` did not change: it already draws grey areas, and an empty picture holds each empty place.

- **Tests:** `npm test` 70 suites, 2152 passed, 0 failed. `both-ways` 300 of 300, 0 with a difference. `tsc`, `eslint`, the `cmp` of the shared files and `validate-docs.sh` pass.
- **Not measured:** `npm run speed:tablet` was not run, because three builds shared the Mac. `__tests__/speed/tabletTimes.speed.ts` has a new row for Redo.
- **Outer border:** with one selected, Merge can be tapped and says "This border has no panel beyond it, so there is nothing to merge."
- **Redo** keeps what Undo keeps: the plan, the selection, the ticks under Panel layers and the selected line, as they were when Undo was tapped. A new change empties it, and so does a Draw that stops because the page changed.
- **Also changed:** step 9 of TST-0012 named "Remove" too.

**`CLAUDE.md` must change (not edited):**
- "Undo takes back the last thing planned." is followed by: "Redo brings it back, until something new is planned."
- "Remove takes the selected line off, which joins the panels beside it, or else takes the borders of the selected panels off the page" becomes: "With a line selected, Merge takes it off, which joins the panels beside it; an outer border stays. Border off takes the borders of the selected panels off the page".
- "for Remove" and "a Remove" in the sentences about `src/cutOutlines.ts` and `src/edits.ts` become "Border off".
- "a square button that show only an icon (Horizontal line, Vertical line, Grid, Layout; Deselect all, Select all, Merge, Remove; Snap, Undo, Clear drawing, Start again)" becomes: "(Horizontal line, Vertical line, Grid, Merge, Snap; Select all, Deselect all, Clear drawing; Border off; Undo, Redo, Start again, Layout)".
- "`src/toolIcons.ts` the lines of its icons (data only, at most 14 lines each" becomes "the lines and grey areas of its icons (data only, at most 22 lines each".
