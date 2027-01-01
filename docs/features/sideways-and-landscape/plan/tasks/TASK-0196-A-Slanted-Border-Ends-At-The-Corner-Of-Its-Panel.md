---
type: "[[task]]"
id: TASK-0196
title: "A slanted border ends at the corner of its panel"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["Chat, 2026-12-31, on 1.0.3"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]", "[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]", "[[TASK-0173-A-Border-Moves-With-Several-Panels-On-One-Side]]", "[[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A slanted border ends at the corner of its panel

After a straight border was slanted, some of the new lines run 4 to 6 pixels past the corner of their panel. They must end where the other slanted lines end, on the middle of the border they meet.

## What was seen (1.0.3, 2026-12-31)
Reported: some lines run on past the corners of their panels. It looks like a new fault, so the question is what changed.

## What the log says (10:08, page 1920 x 2560, tablet upright)
The page had 3 rows of 3 panels, all of them ink of the template. The owner held the right upright line (three pieces, one per row) and slanted it, and then the left one. One Draw with "Template" followed.

| Line | Planned from | to | Where it should end |
|---|---|---|---|
| b3, left side of the right panel, row 1 | (1634, 85) | (1524, 864) | 89 or 90, and 858 |
| b6, the same in row 2 | (1521, 891) | (1411, 1670) | 896 and 1664 |
| b9, the same in row 3 | (1408, 1697) | (1299, 2470) | 1702 and 2470 |
| b13, b18, b23, right side of the middle panels | 89, 896, 1702 | 858, 1664, 2470 | right |
| b12, b14 and the other lines of the left cut | 89, 896, 1702 | 858, 1664, 2470 | right |

- The level borders lie at y 90 (10 px), 858, 896, 1664, 1702 and 2470 (9 px). The new lines are 9 px wide, so a line that ends at 85 or 864 has its round end 4 to 6 px outside the border.
- The first slant said "3 requests, 8 lines worked out on the cells", the second "6 requests, 4 lines worked out on the cells".
- The middle panels were worked out again by the second slant, the right panels only by the first. So the first slant may well have drawn both sides too long.

## Did anything change
`src/edits.ts`, `src/cutOutlines.ts`, `src/requests.ts` and `src/shapes.ts` are the same since commit dce8f73 (2026-12-30, 08:54), before 1.0.0 was published. So 1.0.3 did not bring this in, and 1.0.0 has it too. Which pages show it is part of this task.

## The cause
A slant merges the two panels beside the border and cuts them again. The merge closes the old gap with a planned line, and the template has no ink there. The top and bottom of the joined panel are measured at a quarter, a half and three quarters of its width (`frameOn` in `src/edits.ts`). With two panels of equal width, the middle place lands in that closed gap. It could only be measured on the walls' 4 px cells, which made the border 20 px thick instead of 10 or 9. The side then took the widest of the three and was no longer "read to the pixel", so a new line ran (20 - 9) / 2 = 5.5 px past the middle of the border: y 85 instead of 89.

- Which pages show it: any slant, or a move of a slanted line, where a measuring place of the joined panel falls in the old gap, on borders of the template. Two panels of equal width side by side, or of equal height one above the other, always do.
- Since when: the measuring rule is in the first commit of this repository (`51db10f`, after 0.0.57), so every published version has it.

## Outcome
- `sideOf` in `src/edits.ts` is the one rule for a side now: a place where the template has no ink at all is left out when another place found the border in the ink. The rectangle's frame and both ways of measuring a panel with a slanted side use it.
- `__tests__/slantedCorners.test.ts` is the page like the owner's: the right line, then the left one, then a move, each planned on cells and on outlines. All six cases failed before. A border with several panels on a side reads its sides through the same rule; its own tests pass, and no new case was added for it.
- With the ends now right, one older fault showed on the made page of `__tests__/slantSpecks.test.ts`: up to 3 pixels of the old border stayed beside the round end of a new slanted line. It was hidden because the lines ran past. A black line as wide as the border now gets a small second white mark there (`besideSlant`). This has not been seen on a Manta.
- The background of the owner's page after his first Draw, which has the small bumps, was read back in a throwaway test: slanting both lines again ends every new line on its border, before and after this change.
- The level step is not mended. By the pixel model a 10 px line at y 89 covers exactly the border's pixels 85 to 94. The picture the Supernote drew for his first Draw has it on 84 to 93 (84 grey), one row higher. The lines 9 px wide landed exactly. So the Supernote draws a level line of even width one row above the model, as TASK-0172 saw for white marks. Mending it means choosing how wide or where an even-width border is drawn, and trying that on the Manta.

## Definition of Done
- [x] The cause is found and written here, with the page or the kind of border that brings it out.
- [x] A failing test first, on a page like the owner's: slant the right line, then the left one, and every new line ends on the middle of the border it meets when both are as wide (else where its round end reaches the outer edge).
- [x] The rule is mended where it goes wrong, on the cells and on outlines alike, also for a move and for a border with several panels on a side.
- [x] The level borders have no step where a new piece joins: b1 lies at y 89 on a border whose middle is measured at 90. (2027-01-01: `__tests__/levelBorders.test.ts` slants both upright lines of a page of 3 rows of 3 template panels on the plan on outlines: all 18 level sides stay straight at the height they were read at, and "Layer" lays each as one line, so no new piece joins an old one. That the Supernote draws a level line of even width one row higher than asked is not changed and was not measured again.)
- [x] `npm test`, `npm run both-ways` (once), tsc and eslint pass.
- [x] The owner slants a border of a template on the Manta and sees no line past a corner. (2026-12-31, 1.0.4, step 1: passed.)
