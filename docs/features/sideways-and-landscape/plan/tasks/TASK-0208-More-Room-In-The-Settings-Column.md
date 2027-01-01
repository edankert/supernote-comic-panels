---
type: "[[task]]"
id: TASK-0208
title: "More room in the settings column"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["Chat, 2026-12-31, on 1.0.5"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0206-The-Gaps-Are-One-Section-And-Two-Rows-Change-With-The-Tool]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# More room in the settings column

The rows in the frame "Line" get room on both sides, the boxes with − and + get narrower, and the two buttons of "Draw panels in" get a size of their own.

Reported 2026-12-31 on 1.0.5: the frame "Line" is cramped. "Selected" and "Angle" stand too near its border, and perhaps the + buttons too. The boxes with − and + seem wider than they need to be. The buttons of "Draw panels in" may have a width of their own and need not match the boxes above them.

## Suggestion (not decided)
The boxes do not need their width of 240 units: the longest number, such as "1836 px", fits between − and + with 196. That gives the room for the frame.

![[2026-12-31-more-room-in-the-column.png]]
![[2026-12-31-draw-panels-in-its-own-size.png]]

- **A:** narrower boxes, and the frame as wide as the column with 14 units inside it.
- **B, the suggestion:** as A, with the gaps in a frame "Gap" too, so all − and + stand in one line.
- **C:** no frame: the name "Line" on a line across the column.
- **Width** is as wide as its longest choice, "Same as template", needs.
- **D1, the suggestion for "Draw panels in":** each button as wide as its word with the same room beside it. **D2:** two equal buttons, smaller than now. Both leave the sentence on one line on an upright Nomad.
- **Page set-up** keeps its own widths.

## The choice and what it left open (2026-12-31)
Decided: C, if there is room to treat the gaps like "Line": a line for "Gaps", with Horizontal and Vertical under it.

![[2026-12-31-gaps-and-line-on-a-line.png]]

- **Decided:** C, no frames. "Gaps" and "Line" (or "Grid") each stand on a line across the column. Under "Gaps" the rows are named Horizontal and Vertical. There is room. The line under Colour goes, since the line of "Gaps" takes its place.
- **Meaning:** Horizontal is the gap between panels on top of each other: it runs from left to right, like the tool Horizontal line. Vertical is the gap between panels side by side. Decided on card 5741c437dc19. Until 1.0.5 the names for a screen reader and a message on Page set-up said it the other way round; they change with it.
- **Words alone (E1).** Decided 2026-12-31: the names get no pictures.
- **"Draw panels in":** D1, buttons as wide as their words, unless decided otherwise.

## What is built for 1.0.6
1. **"Gaps"** in bold at the left with a line beside it over the rest of the column. It takes the place of the line under Colour. Under it the rows Horizontal (the gap between panels on top of each other) and Vertical (between panels side by side), in that order, with no pictures.
2. **"Line" or "Grid"** the same way under it, with the two rows they have now. With no line selected the name, its line and both rows are grey. The frame goes. The place is always as high as two rows, and the button "Outer border" keeps its place under Grid.
3. **Boxes:** − number + is 196 units wide in all these rows, at the right edge of the column. The buttons keep their size. Width is as wide as "Same as template" needs. The colour squares stay as they are, at the right.
4. **"Draw panels in":** each button as wide as its word with 20 units on each side, 8 between them, 48 high.
5. **Page set-up:** the two gap rows are named "Horizontal gap" and "Vertical gap", in that order and with the same meaning, with no pictures, written like "Top margin" above them. Decided 2026-12-31. The widths there stay as they are.
6. **One meaning everywhere:** screen-reader names, messages and help say it the same way. The values kept in the settings do not change place: only the names do.

## Definition of Done
- [x] The look is chosen. Evidence: the decisions above: C, "Gaps" on a line, Horizontal and Vertical, no pictures.
- [x] Tests for the sizes: no name stands nearer than 12 units to its − button, every name and the longest number fit, and nothing moves when the state changes. Evidence: `__tests__/settingsLook.test.tsx`, "the sizes of the column" and "the section under the gaps", with widths measured in Roboto.
- [x] The three models, upright and sideways. Evidence: the layout tests of `__tests__/screen.test.tsx` in all six window sizes, and the places kept in `__tests__/uprightPlaces/`. Nothing was tried on a tablet.
- [x] `npm test`, tsc and eslint show nothing new. Evidence: 4473 of 4473 tests, tsc clean, eslint warnings only, on 2026-12-31.
- [x] The owner sees it on the Manta (2027-01-01, 1.0.11, steps 15 and 16: passed).

## Outcome
- **The column:** "Gaps" and "Line" or "Grid" stand on a line across the column, the frame and the pictures of the gaps are gone, the − number + boxes are 196 units wide and Width is 236. The buttons of "Draw panels in" are as wide as their words.
- **Names:** "Horizontal" is the gap between panels on top of each other and stands first, on the working page, on Page set-up, in the message of the arrow button and in the help. The values kept in the settings did not change place.
- **Not as suggested:** on an upright Nomad the sentence under "Draw panels in" still takes two lines. The buttons leave it about 435 units, and the sentences need 465 and 480. The suggestion D1 said it would fit on one line; that was wrong.
- **Width of Width:** 236 units, since "Same as template" needs 232 in Roboto. The mock-up showed less.
- **A test helper was corrected:** the layout measure in `__tests__/screen.test.tsx` counted a text that fits exactly as two lines, from a rounding error. With that corrected, the kept places of the pages "rename" and "templates, held" changed too.
- **Not proven:** nothing was tried on a tablet.

## Handoff
The owner looks at the column and Page set-up on the Manta. Pictures made on the Mac: `col-nothing.png`, `col-line.png`, `col-grid.png`, `panels-manta.png` and `panels-nomad.png` in the session's scratchpad folder `marks-107`; they are drawn by Chrome, not by the Supernote.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Which gap is "Horizontal"? The plugin already uses the name for the gap between panels side by side.
> Decided: the gap between panels on top of each other, since it runs from left to right like the tool Horizontal line.
