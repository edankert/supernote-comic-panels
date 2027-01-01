---
type: "[[task]]"
id: TASK-0091
title: "One button selects every panel, or unselects everything"
status: superseded
phase:
owner: agent:claude
created: 2026-12-23
updated: 2026-12-30
source: ["Chat, 2026-12-23, after trying version 0.0.20"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]", "[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
superseded_by: "[[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]]"
---

# One button selects every panel, or unselects everything

After this task the selection row has a fifth button, at its left end. It reads "Select all" while nothing is selected, and "Deselect all" while any panel or line is selected. One press changes the whole selection, so the owner no longer taps 20 panels one by one to cut them all with one line.

Required 2026-12-23, after trying version 0.0.20.

## Readings taken
The request leaves several things open. These are the assumptions the task starts on, and the owner can overrule each one.
- **Where.** The button is the first one in the selection row under the picture (Select all, Merge, Remove, Clear drawing, Undo).
- **What "all" means.** Every panel the page has now, the planned ones included: exactly the panels a tap could select, read from the kept outlines (TASK-0080). A panel narrower or lower than `MIN_PANEL_PX` (mostly the closed gap between two borders) is not kept, so it is not selected. On a page with no closed panel the area inside the margins counts as the one panel, as it does for a tap.
- **No panel.** "Select all" is greyed out while no layer is ticked, while the page is read or Draw works, and whenever there is nothing to select. A page with no closed panel is a new page, and a tap there selects the area inside the margins, so there "Select all" selects that area (the page opens with it selected, so the button first reads "Deselect all"). If the kept outlines ever hold no panel on a page that is not new, a press says "No panel was found on this page." and selects nothing; the button is not greyed in that case, because the outlines are measured only after the first press or tap.
- **Deselect all** unselects every panel and the selected line. It is on whenever a panel or a line is selected.
- **No plan.** Neither button plans anything. Undo does not count them, and the plan stays as it was. Undo brings back the selection it kept before the last planned press, as before.
- **One change.** Select all is one change of the selection, not one tap per panel. The settings shown for the selection, the Merge check and the repaint each run once (see Notes for the counts).
- **The message line.** It says what happened with the count line that is always there: "12 panels selected." after Select all and "No panel selected." after Deselect all, each followed by the usual hint. No other sentence is added, except the one for a page with no panel.
- **The row.** Five buttons share the width of the picture in equal parts with 4 units between them. To fit "Clear drawing" in a fifth of 644 units, the text of the row's buttons is 16 instead of 22. This is the one place to change when another look is decided for the row (`styles.selectionRow`, `styles.rowButton` and `styles.rowButtonText` in `App.tsx`).

## Definition of Done
- [x] A failing test comes first: the new tests in `__tests__/screen.test.tsx` failed before the button existed; `__tests__/selectAll.test.ts` covers the rule.
- [x] "Select all" selects every kept panel in one change; "Deselect all" clears the panels and the line in one change. Neither is a request in the plan, and Undo is off after either.
- [x] On a page of 20 panels, one Select all reads the selection once, the Grid and Layout offer once, the settings shown once and the Merge check once, and taps no panel. The screen test counts the calls (`selectionOf`, `waysShown`, `waysOffered`, `canMergeIn`, `settingsShown` each 1, `toggleAt` 0).
- [x] The device log shows one line "tap time: select all" (and "deselect all") with its time.
- [x] "Select all" is greyed out with no layer ticked.
- [x] The five buttons stand in one row, equal in width, no wider than the picture, and nothing is cut off. The layout test at 1024 x 1365 still passes.
- [x] The README names the button. [[TST-0010-One-Working-Page-On-Device]] has a step for it. The change note [[CHG-20261223-Select-All-And-Deselect-All-Buttons]] is written. README, TST-0010 step 26 and the change note.
- [~] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` set and `bash tools/scripts/validate-docs.sh` pass. Superseded by [[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]].

## Steps
- [x] Write this note.
- [x] Write the failing tests.
- [x] Add `src/selectAll.ts` (the points of every panel, no device calls) and its unit test.
- [x] Add the button and its two handlers to `App.tsx`, and the sentence for a page with no panel to `src/plan.ts`.
- [x] Make the row's five buttons equal in width.
- [x] README, the step in TST-0010, the change note. Done with the box above.

## Notes
- **Why one change matters.** On the Supernote, selecting one panel takes 0.2 to 1 s ([[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]). Twenty taps would take several seconds, with a repaint after each.
- **How it is read.** `selectAllPoints` in `src/selectAll.ts` takes the kept outlines of the plan (`outlinesOf`) and gives one point inside each kept panel, the middle of the panel's largest rectangle, in reading order. The main page sets them as the selection with one `choosePoints`. The renders that follow resolve the selection once (`selectionOf`), once for Grid and Layout, once for the settings and once for Merge, the same as after any one tap.
- **The clock.** The press runs under `tapped`, so the log line is "CPTIME tap time: select all, handler ..." or "deselect all".
- **Files owned by others.** This task reads `src/requests.ts` and `src/shapes.ts` and changes neither. It edits `App.tsx` and `src/plan.ts` in place, next to other work.
- **CLAUDE.md.** Its sentence on the selection row ("the picture of the note page on the left with the selection row (Merge, Remove, Clear drawing and Undo) directly under it") should list "Select all or Deselect all" first. Not edited here.
- Impact: this adds a button to the row that [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] placed under the picture. No `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. Risk scan: no trigger applies (no dependency, variable, path or long step).
