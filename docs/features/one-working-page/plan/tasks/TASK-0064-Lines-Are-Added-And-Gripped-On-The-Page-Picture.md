---
type: "[[task]]"
id: TASK-0064
title: "Lines are added, selected and gripped on the page picture"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, five messages: every change is made on the page picture, with no separate main page; no Done and no Cancel; a middle grip moves a line level or upright; the selected line shows its position and angle; the next opening can change the panels again"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0062-Start-Again-Plans-An-Empty-Page]]"]
blocks: []
related: ["[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Lines are added, selected and gripped on the page picture

After this task, lines are added, selected, moved and slanted on the picture of the whole page. The picture sits on the left and never changes its place or size. The Split and Edit buttons stay until [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] takes them off the page.

## What the user does
- **A tap only selects.** In a panel it selects or unselects the panel, as today. On a line it selects that line, planned or drawn. There is no Done and no Cancel.
- **Adding a line.** "Vertical line" or "Horizontal line" turns black and the message line says "Tap where the line should go". The next tap on the picture places the line and the button turns off. A press on the black button puts it down with no line added.
- **A selected line** is dashed and has its three grips ([[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]). While the pen drags, only the dashed line follows; the plan is worked out when the pen lifts. The readout with − and + sits in the column.

## Hand-over from TASK-0059
The rules for moving a line are built and no screen calls them yet. The details are in [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers#What TASK-0064 must call]]:

1. `heldLineAt` gives the planned line under a tap, and `heldLines` lists them all.
2. `heldLine` gives the selected line again after every change, with the places of its grips.
3. `lineReadout` with `heldNumbers` gives the three rows of the readout.
4. `onLine` of `MainPagePicture` takes a grip that is let go, and a press of − or +.
5. `moveLine` in `App.tsx` must pass on the `line`, `snapped` and `degrees` that `changeLine` returns, which it drops today.

A line of a Grid has a new name after its first move, so the page has to select the returned `line`.

Selected panels are kept as points. A line moved past such a point can leave another panel selected. This task settles it: keep the selection by the request's piece, the way `src/requests.ts` names panels (`PanelRef`).

## Hand-over from TASK-0060
A border that is already on the page can now be held, moved, slanted and removed, and no screen calls this yet. The details are in [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line#Outcome]]. All functions are in `src/requests.ts`:

1. `heldLineAt(plan, point, 24)` gives the line under a tap, planned or on the page, or null. Keep its `ref`, and use `heldLine(plan, ref)` for where it lies now.
2. `changeLine(plan, {line: ref, ...})` moves or slants it, through `moveLine` in `App.tsx`. Keep the `line` it answers with: a border gets another name at its first move. A border moved to the page edge is no longer held (`heldLine` gives null), and Undo brings it back.
3. `whyNoSlant(plan, ref)` gives '' or the sentence that says why the end grips are left out.
4. `removeHeld(plan, ref, options)` takes a held line or border away. After it, log `borderWorkLine(answer)`; `moveLine` does this already for a move.

## Hand-over from TASK-0061
The rules are in `src/requests.ts`.

- With a line held, pass its ref instead of `null` to `settingsShown` and `changeSetting` in `App.tsx`, so the rows show and change that line ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).
- Call `keptSelection(before, after, points)` in `moveLine`, so the same panels stay selected after a line has moved ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection#Outcome|TASK-0061]]).

## Defects to fix here
This task puts these sentences and taps on screen.
- **A refusal can advise a move that is refused too.** When the panel across a border is longer or shorter, the sentence says "Move the side of the other panel instead, or merge first" (`src/plan.ts`). In the pair the implementer of TASK-0060 tried, moving the other panel's side was refused too. The sentence must only advise what works.
- **A tap may miss a border between two L-shaped panels.** By reading the code, a tap does not find a border when both facing sides belong to L-shaped panels. This has not been tested. Test it, and fix it or give a refusal sentence.

## What to watch
- `MainPagePicture` takes taps, and what is drawn over it takes none (`pointerEvents="none"`). The grips need a layer that takes touches on the grips alone, so taps beside them still reach the picture. `CutHandle` in `src/SplitPage.tsx` holds the drag code; move it out, because that file goes.
- The picture is about 644 screen units wide for 1920 px, so one unit is about 3 px. A grip's touch square is 56 units, about 170 px. On a small panel the three squares overlap.
- "Working it out…" shows while the plan is worked out, and taps made meanwhile are dropped, as in `screenTap`.

- A tap on a new page (no closed panel) still shows "Looking for the panel…" for a moment, although no search is needed ([[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]). `screenTap` in `App.tsx` can call `onTap` at once there, which saves two e-ink redraws.

## Assumptions the owner can overrule
- A tap within 24 px of a line, or in its gap, takes the line rather than the panel.
- With no panel selected, a new line cuts the panel that was tapped. With panels selected, it cuts those, wherever on the line the user tapped.
- A new line is selected as soon as it is placed. The panels it cut stay selected as their pieces.
- A tap in a panel unselects the line. A tap outside every panel and line changes nothing.
- When the grips' touch squares overlap, the grip nearest the touch wins. A Zoom button is not built; it is added only if the walk shows the grips are crowded.

## Definition of Done
- [x] Screen tests in `__tests__/screen.test.tsx`: press "Vertical line", tap, and one line is planned across the two selected panels and the button is off again; pressing the black button plans nothing; the message line shows its sentence.
- [x] Screen tests: a tap on a planned line shows three grips; a drag of the middle one moves the line; an end one slants it; the plan is worked out once, at the lift; Undo takes each back.
- [x] Screen tests: a tap on a drawn border selects it; a refused move leaves the line in place and shows its sentence.
- [x] Screen test: the picture has the same place and size with nothing, a panel and a line selected, and with a line button pressed.
- [x] Screen test: a tap beside a grip still selects a panel.
- [x] `moveLine` in `App.tsx` passes on the `line`, `snapped` and `degrees` that `changeLine` returns. Screen test: a Grid's line is moved twice, and it is still the selected line after each move.
- [x] Screen test: a line moved past the point of a selected panel leaves the same panel selected. The selection is kept by the request's piece, as `src/requests.ts` names panels.
- [x] Unit test: where a move is refused because the panel across is longer or shorter, every step the sentence advises works; the pair where moving the other panel's side is refused too is one case.
- [x] Unit test: a tap on the border between two L-shaped panels either selects that border or gives a sentence that says why it cannot be selected.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Outcome
Lines can now be added, selected, moved, slanted and removed on the picture of the page. It is tested on a computer only, not on the Supernote. `npm test`: 33 suites, 1135 passed, 1135 total.

- **Where the controls stand.** They lie under the picture, in `src/LineTools.tsx`: "Vertical line", "Horizontal line", "Snap on" or "Snap off", and "Remove line". The two positions and the angle of the selected line, each with − and +, stand on the line below. The block lies on its own layer, so the picture never moves. The grips and the drag code are in `src/LineGrips.tsx`; the Split and Edit pages use the same drag code.
- **A refusal only advises what works.** The page tries the merge first and names it only when the move works afterwards, such as "Merge the 2 panels on its left into one first, then move it." Otherwise it says only why the border cannot move.
- **The border between two L-shaped panels.** The tap did miss it. Such a border still cannot be selected, and the page now says why: "This border cannot be selected, because a panel beside it does not have four straight sides."
- **For TASK-0065.** The selected line and the black line button are state in `App.tsx` (`lineRef`, `adding`, `snap`), and `LineTools` takes everything as props, so it can move to the column. By calculation from the styles, not measured on a Supernote, the block has about 190 units of room under the picture and needs about 135. With Draw as Template chosen and a message of three lines, the numbers can reach the selection row.

The task stays doing until [[TST-0010-One-Working-Page-On-Device]] is walked. The change note is [[CHG-20261222-Lines-Are-Added-And-Gripped-On-The-Page-Picture]].

## Notes
- Files: `App.tsx`, `src/MainPagePicture.tsx`, a new file for the line and its grips, `src/PlannedLines.tsx`, `src/plan.ts` (texts), tests.
- Working the plan out freezes the page while it runs: [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]. No other trigger of the risk scan applies.
