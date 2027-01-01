---
type: "[[task]]"
id: TASK-0109
title: "A row \"Sides\" turns single borders of a panel off and on"
status: superseded
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten comment 10 on version 0.0.35, read 2026-12-27", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]]"]
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
superseded_by: "[[TASK-0119-The-Four-Side-Buttons-Go]]"
---

# A row "Sides" turns single borders of a panel off and on

After this task, the owner can take away one side of a panel and leave the other three. A row "Sides" in the column has four square ticks, Top, Right, Bottom and Left. Today only all four sides can go at once.

> [!note] Required — handwritten comment 10 on version 0.0.35, read on 2026-12-27
> A panel cannot be removed; only its border can go off. The comment leaves open whether single borders (top, left, bottom, right) have to go off too.

> [!note] Decided — 2026-12-27, after the review of the comments
> The review is accepted. The functions and screens of this project change first; saving a template and drawing on a new layer are tried in the probe project at the same time.

**The row is the main session's proposal.** Comment 10 only raises the question whether single borders must go off. The review that proposed this row was accepted as a whole, but nobody required the row itself.

## Changed on 2026-12-27: buttons in the toolbar, no row of ticks
Decided 2026-12-27: a toolbar with a row of border buttons ([[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]). It was still open how the buttons are used, and whether all are black for a selected panel with four borders. So the four ticks below become four buttons, and "All off" stands left of them. Where the text below says row, tick or "Sides", read these buttons. Decided 2026-12-27, card 6bfea39a6001: black stands for a side with a border.
- **A black button means that side has a border.** A panel with all its borders shows all four black.
- **A tap on a black side turns it off, and a tap on a white side puts it back,** in the Border width and Border colour of the column.
- **"All off" takes all four away and is black while there are none.** A tap on it then brings all four back.
- **With several panels selected,** a side is black only when all of them have it. A tap on a white one puts it on for all.
- **With no panel selected,** the five are grey. With an outer border selected, the button of its side can be used.

## What changes
- The row "Sides" is for the selected panels. A tick shows where that side has a border.
- Taking a tick off plans that side away: a line this plugin drew is taken away, and a border of the template or of the user's own drawing gets white marks.
- Putting a tick back plans the side again, in the Border width and Border colour of the column.
- A panel with one or more sides off can still be selected and changed, now and at the next opening, as a spot can ([[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]]).

## Handoff, 2026-12-27, 18:50
- **Done:** built in a copy, reviewed twice by the main session and merged into the project folder. Version 0.0.37 with these buttons is in `MyStyle` on the Supernote since 19:35 on 2026-12-27.
- **Next:** The owner installs 0.0.37 under Settings, Apps, Plugins, and walks step 35 of [[TST-0010-One-Working-Page-On-Device]].
- **Set aside:** making a panel with a slanted side tappable while another side is off. It needs a rule for a place that is no rectangle, which is more than this task.
- **Decided** (card 6bfea39a6001): a black button stands for a side with a border.

## Definition of Done
- [~] Failing unit tests come first: for each side, off and on again, on a border of this plugin, of the template and of the user's own drawing. The other three sides stay whole, and their corners stay clean. Evidence for the behaviour: `__tests__/sides.test.ts`, run on cells and on outlines. Not met: most of `sides.test.ts` was written after the code, so it was not seen to fail first.
- [x] Unit tests: a panel with one, two or three sides off is found again from the page alone, and the ticks show what is there. `sides.test.ts`: "the user's own straight lines…", "a new page: a lone panel with sides off…", "a panel taken apart on a page of its own comes back side by side".
- [x] Unit tests: with several panels selected, a tick works on that side of each. Each press is one step for Undo. `sides.test.ts`, "several panels…"; one Undo and Redo per press in `__tests__/screen.test.tsx`.
- [x] Unit test: a side that is also the border of the panel beside it, with no gap, stays, and the band says why. `sides.test.ts`, "a side shared with no gap stays, and the band says so".
- [x] Screen tests: the row stands at one place in every state and nothing in the column moves. At 1024 x 1365 and at 1404 x 1872 nothing is cut off, and each tick can be tapped (at least 46 high). For the buttons: `screen.test.tsx`, "stands five across at %s x %s…" at both sizes, "the picture, every button… stand at one place in every state", and "every tap target is at least 46 high".
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines. 300 of 300 plans, 0 differences. The random plans now press the five buttons.
- [~] `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note. Figures are under "Outcome". Not met: moving a planned line after a side was taken off takes 1100 ms on the owner's page, over the 1000 ms limit, and a few old rows are 20 to 30 ms slower.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. "Width, Colour and Gaps" or "Select, Merge and Remove" explains the row. "Select, Merge and Border off" says `"Top border" to "Left border" take one side off. Tap the empty place to use it again.`; the names are in `SIDE_LABELS` of `src/plan.ts`.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: select a panel, take off Top, Draw, open again, select it, put Top back and Draw. Step 35.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file. `README.md`, `docs/changes/CHG-20261227-A-Single-Side-Of-A-Panel-Can-Be-Taken-Off-And-Put-Back.md`; the sentences of `CLAUDE.md` are under "Outcome".
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass. `npm test` 75 suites, 2388 passed, 0 failed; `tsc` and `eslint` clean; `npm run both-ways` 300 of 300 plans, 0 differences; the shared files are unchanged; `validate-docs.sh` passes.

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the comment above is the main session's or the planner's reading.
1. The row is always there, and grey while no panel is selected, because the rows of the column never move ([[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]). The proposal said it shows with panels selected.
2. When the selected panels differ on a side, that tick shows as mixed, and a press turns the side on for all.
3. The row works for panels with four sides, a slanted one too. For an L shape it is grey.
4. A side turned back on lies where the spot rule puts it.

## The owner's feedback on version 0.0.37, 2026-12-27
> Reported 2026-12-27 on version 0.0.37:
> - A side dragged to the page edge cannot be dragged back to make a normal panel again.
> - When the borders of a panel go, its shape is not really kept.
> - It is doubted that one, two or three borders of a panel ever have to go.
> - Requested: research into the kinds of panels to support, and into what stays and what goes.

So the four side buttons are in doubt. The research in [[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]] found no need for them and advises to take them off. Nothing is removed before the owner answers.

## Notes
- **Room is tight.** By the sizes in [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] the column ends at 866 and the picture at 952 in a window of 1024 x 1365, so about 86 units are free. Settle the place of the row before the rules are built.
- With one side off, the panel is open to the gap beside it. The rule for a spot must not let the panel run on into that gap.
- Files: `src/edits.ts`, `src/requests.ts`, `src/cutOutlines.ts`, a new file for the row, `App.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
Built on 2026-12-27 in the copy. The toolbar's third row is Border off, Top, Right, Bottom, Left. A black side button means every selected panel has that side. In version 0.0.37.

### Speed
Figures are tablet milliseconds (the Mac figure times 15), the middle of three runs of `npm run speed:tablet`, before → after.

| Press | The owner's page | Six-panel page |
| --- | --- | --- |
| Take one side off (new) | 470 | 260 |
| Put the side back (new) | 170 | 170 |
| Take a second side off (new) | 340 | 360 |
| Take the other sides off (new) | 360 | 370 |
| Bring all four back (new) | 120 | 170 |
| Take a held outer border off (new) | 20 | 30 |
| Move a planned line after a side was taken off (new) | **1100** | |

- Old presses that got slower by 20 ms or more: "remove the borders of a panel" 450 → 480 on the owner's page and 140 → 160 on the six panels, "take its border off" 40 → 60 and 60 → 80, and a slanted line across both halves of a new page 460 → 480.
- Taking a second side off took 1570 ms in the first build. It now takes 340, with no wait before it: the panels that nothing near the change touched are taken from the last reading of the page (`panelsOnWalls` in `src/spots.ts`). The tests and `npm run both-ways` measure every panel taken over a second time and compare. The first attempt gave wrong plans because it kept every panel that held no pressed point, without looking whether its cells or lines had changed; `__tests__/spotCarry.test.ts` holds seed 1004, which showed it.
- The first side taken off while a line is still planned takes 520 ms.

### Readings chosen
- The button keeps the name "Border off"; TASK-0111 calls it "All off". The new buttons are named "Top border", "Right border", "Bottom border" and "Left border".
- A selected border that is not an outer border leaves the buttons grey.
- The button of a selected outer border works only when no panel is selected. It becomes usable just after the page shows, because finding the border takes too long to do while drawing the page.
- Taking a side off is the request "remove" with a side; putting it back is a new request, "add".
- The area inside the margins of a new page is no panel, so the buttons are grey for it.
- A Border width or Border colour pick on a panel with one to three sides off changes only the sides that are there. On a place with no borders it gives all four back. Each selected panel follows its own rule, and so does a pick with nothing selected.
- A straight stretch of wall counts as a side when it lies where a side can lie (a margin, in line with a border of a closed panel, or one gap beside it) or is at least 480 px long, a quarter of the page's width. A straight line of the user's is treated the same way while looking for what is left of a panel. Shorter stretches inside a panel are drawing.
- A side that has a border is brought in when every border beside it ends short of it: the border there belongs to the panel a gap further on, which has a side off too.
- After a side button on a panel with a slanted side, the band says "A panel with a slanted side cannot be tapped while a side of it is off, and Undo puts it back."
- "Select all", a line with none selected, "Merge" and "Clear drawing" leave a panel with a side off out, as they do an empty place.

### Limits
- A panel with a slanted side cannot be tapped again while one of its sides is off. The picture shows the side gone, the selection shading goes, the side buttons turn grey and the band says why. Undo puts the panel back. A tap on the place says the usual sentence about a slanted border.
- A panel of the template or of the user's own lines with sides off is not found by them when its sides are shorter than 480 px and lie neither on a margin nor in line with or one gap from another panel.
- A straight stretch of a drawing of 480 px or more can be taken for a side.
- After a side was taken off or put back, a change to an earlier request (a moved planned line, a Border width pick with nothing selected) is worked out on the cells, because on the outlines it refused changes the cells allow. Moving a planned line then takes 1100 ms on the owner's page.

### Sentences of CLAUDE.md that must change
- The toolbar list: "Border off" becomes "Border off, Top border, Right border, Bottom border, Left border".
- After "With a line selected, Merge takes it off, which joins the panels beside it; an outer border stays." add "The button of its side takes a selected outer border off."
- After "Border off takes the borders of the selected panels off the page…" add "Top, Right, Bottom and Left turn one side of the selected panels off and on: black means every selected panel has it. Border off is black while they have none, and a tap then brings all four back."
- "A tap in a spot selects it as a panel without a border." becomes "A tap in a spot selects it as a panel without a border; a panel with one to three sides off is found the same way and keeps the sides it has." The sentence about "Select all and a line with none selected" covers such panels too.
- In the sentence on `src/requests.ts`, add: "After one side was taken off or put back, a changed earlier request is worked out again on the cells."
- The sentence on `src/spots.ts` becomes "…holds the rule for a spot: the place of a panel with no borders, or with only some of them…".

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> Does version 0.0.37, with the four border buttons, go on the Supernote now?
> Decided: install 0.0.37. It replaces 0.0.36 in MyStyle, so everything is tested in one version.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> Do the buttons for the top, right, bottom and left border go?
> Decided: yes. Border off stays and switches the whole panel. A single outer side still goes off when it is dragged to the page edge.

The buttons are taken off again in [[TASK-0119-The-Four-Side-Buttons-Go]].
