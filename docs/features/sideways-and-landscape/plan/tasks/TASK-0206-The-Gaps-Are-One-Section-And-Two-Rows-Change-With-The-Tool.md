---
type: "[[task]]"
id: TASK-0206
title: "The gaps are one section, and two rows change with the tool"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["Chat, 2026-12-31"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: ["[[TASK-0205-One-Row-Moves-The-Selected-Point-Of-A-Line]]"]
blocks: []
related: ["[[TASK-0205-One-Row-Moves-The-Selected-Point-Of-A-Line]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The gaps are one section, and two rows change with the tool

The two gaps stand together with no line between them, and under them stands one section of two rows that says what it is for: the selected line, or Grid.

Required 2026-12-31: the two gaps are one section with no line between them. Under it comes a fixed section with two options, and it has to be clear that its contents change with what is chosen. Pictures of this and of other ways are shown first. Reported with it: the pictures of the gaps are not right. They are not in line with each other, and something else about them is off too.

## What is off with the pictures of the gaps
One is 34 units wide and 26 high, the other 26 wide and 34 high (`GAP_ICON_SIZES` in `src/toolIcons.ts`), and both start at the left. So their middles lie 4 units apart and their right sides 8, and one looks bigger than the other. The arrow between the panels is small.

## Suggestion (not decided)
![[2026-12-31-two-rows-in-a-frame.png]]
![[2026-12-31-two-rows-other-ways.png]]
![[2026-12-31-pictures-of-the-gaps.png]]

- **A frame with a name in its top side,** always there and always as high, under the gaps. "Line" with the rows Selected and Angle; "Grid" with Columns and Rows; "No line selected" in grey with the rows Selected and Angle and "–".
- **The row Angle** fills the second row and brings back the one thing [[TASK-0205-One-Row-Moves-The-Selected-Point-Of-A-Line]] took away: − and + turn the line to the next whole degree. With an end selected the line turns about the other end, with the middle selected about its middle.
- **Other ways:** B, a black bar with the picture of the tool; C, the frame right under the buttons, which moves Width, Colour and the gaps down.
- **Pictures of the gaps:** both in the same square. G1, two solid panels with the gap white between them; G2, the gap in black; G3, as now but evened out.

## The owner's changes and new images (2026-12-31, not decided)
Feedback of 2026-12-31: the frame "Line" is accepted. Whether the row Angle is needed is open, because it is unclear how it works with the dot at one of the ends selected instead of the middle one. The pictures of the gaps are too dark; they should show two panels with a gap between them, and a small gap is enough. With no line selected, the frame is empty or shows "Line" in grey; grey is enough, without the words "No line selected". New images were asked for, with other ideas and objections where there are any.

![[2026-12-31-frame-line-or-grid.png]]
![[2026-12-31-how-the-angle-row-works.png]]
![[2026-12-31-two-panels-with-a-small-gap.png]]

- **Frame A stays,** under the gaps.
- **Nothing selected:** "Line" and its row in grey, no other words. An empty frame is the other way.
- **No row Angle:** the label shows the angle, an end that is dragged snaps to 15, 30 and 45 degrees, and stepping an end by pixels changes it. The second row is then empty for a line. With the row, the selected point would move and the other end stay; with the middle selected both ends would move.
- **Pictures of the gaps:** two outlined panels with a small gap in the same square, with the line width and round corners of the pictures on the buttons (P2).

## What is built for 1.0.5 (the owner, 2026-12-31: with the row Angle)
The last decision: "Line" in grey, with the row Angle, and pictures in the style of the buttons (P2). This is the same as option 2 on the card. A message in between left the angle out; it no longer counts.

1. **Gaps:** the two rows stand together with no line between them.
2. **Frame:** under them a frame with its name in the top side, always there, always as high as two rows.
   - A line is selected: "Line", with the rows Selected and Angle.
   - Grid is on: "Grid", with the rows Columns and Rows.
   - Neither: "Line" and both rows in grey, with "–" for the values. No other words.
3. **Angle:** − and + turn the line to the next whole degree. With an end selected that end moves and the other stays; with the middle selected the middle stays and both ends move. The row is grey for a line that cannot slant. One tap is one step for Undo.
4. **Pictures of the gaps:** P2, two outlined panels with a small gap, in the same square for both, with the line width and round corners of the pictures on the buttons.

## Definition of Done
- [x] The section and the pictures are chosen. Evidence: card 7db5dc795b94, option 2, and the last decision in the chat: frame A, "Line" in grey, the row Angle, pictures P2.
- [x] Tests for the three states; nothing on the page moves when the state changes; − and + of Angle with each point selected; Undo takes back one step. Evidence: `__tests__/settingsLook.test.tsx`, `__tests__/screen.test.tsx` and `__tests__/edits.test.ts`.
- [x] The two pictures have the same size and the same middle. Evidence: `__tests__/settingsLook.test.tsx`, both fill one square of 30 units.
- [x] The three models, upright and sideways. Evidence: the page tests, and pictures of the column in its three states drawn in Chrome for the six windows; not seen on a tablet.
- [x] `npm test`, tsc and eslint show nothing new. Evidence: `npm test` 188 suites, 4458 tests passed (75 s on a busy Mac, over the 60 s limit); `npm run both-ways` 9588 comparisons, 0 differences; tsc clean; eslint 0 errors and no new warning; `npm run build:plugin` built.
- [x] The owner sees it on the Manta (2027-01-01, 1.0.11, step 15: passed).

## Outcome
The two gaps now stand together, and under them a frame named "Line" or "Grid" holds two rows. The frame is as high in every state, so nothing on the page moves. Built for 1.0.5 and not tried on a tablet.

- "Line" holds "Selected" and "Angle", "Grid" holds "Columns" and "Rows". With neither, "Line" and both rows are grey with "–".
- The frame reaches 6 units past the rows above it on each side, so its buttons stay in line with theirs and it keeps clear of the dividing line on a tablet held sideways. The button "Outer border" stands 8 units under it.
- The "Outer border" button of Grid stands under the frame. Its place is kept when it is not shown.
- "Columns" has about 2 units to spare beside its − button in the Chrome pictures, which use another font than the tablet.

## Handoff (2026-12-31 14:40)
- **Done:** TASK-0202 to TASK-0206 are built and committed for 1.0.5. I read the change and gave the frame more room (3ef886a). The last full `npm test` had 3 failures, all three the recorded places of the working page after that change; they were recorded again and the five screen files then passed (287 tests). The package builds.
- **Installed:** 1.0.5 (code 65) lies in MyStyle on the Manta since 2026-12-31 15:36, with the owner's yes on card ec9f4b38ba29; the checksum on the tablet is the same as on the Mac.
- **The owner's first results (2026-12-31 15:48):** slanted lines do not snap or line up as they should and the crosses go; see [[TASK-0207-A-Slanted-Line-Lines-Up-With-The-Slanted-Lines-Beside-It]]. The page with the new frame was seen on the screenshot.
- **Next:** The owner's results of the other steps: snap over several rows, marks, label and points, the frame, the first "Template" Draw on a copy of a note, Draw on the landscape note, Backup.
- **Not proven:** `deleteLayers` on a Supernote; the points of a short line on an upright Nomad; `npm test` takes 72 to 79 s, over the limit of 60 s.
- **Decided:** "Line" in grey, with the row Angle, and pictures in the style of the buttons (P2).

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Is it built like this for 1.0.5? Three new sheets show it.
> Decided: yes, with the row Angle of sheet 2.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Is 1.0.5 installed on the Manta? It is built, and checked on the Mac.
> Decided: install 1.0.5.
