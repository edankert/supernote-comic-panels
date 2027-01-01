---
type: "[[task]]"
id: TASK-0167
title: "The front page lines up and does not jump"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.52, see REF-0010"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0010-Owners-Remarks-On-0.0.52]]", "[[TASK-0149-The-Settings-Look-Like-The-Other-Plugins]]", "[[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The front page lines up and does not jump

The − and + of the gaps stand exactly above those of the rows under them, and nothing on the page moves when a message comes or goes.

> [!note] Reported — 2026-12-29
> - The − and + of the gaps are out of line with those under them, and their letters look different.
> - The text of the row Templates is not right: the row only makes templates.
> - Required: the + of "New" on the Templates page looks like the + for a new sticker.
> - The page jumps too often, because text is added at the top. Proposed: room for two lines there at all times.

## What changes
- **One shape for every number row.** The rows of `src/Tools.tsx` (Grid, X, Y, ends, angle) take the measures of the gap rows: as wide as the drop-down of Width (`SETTING_DROP_WIDTH`), the same − and +, the same letter size, weight and grey. One set of sizes, used by both files.
- **The row Templates** says "Save this page as a template." The Templates page itself says how to add a page with a saved one, once there is one.
- **The + of "New"** is drawn from two lines like the one on the Supernote's own sticker page, with the sizes `PLUS_SIZE` and `PLUS_LINE` of `src/ManageBar.tsx` in Figure Guides.
- **The band is always at least two lines high**, on every page of the plugin, and in the other plugins with this band too (decided 2026-12-29, 18:20). So two lines are the usual height in `src/Look.tsx`. That file is shared: the session of Drawing Guides changes it first (its TASK-0161), then Comic Panels, Tone Fill and Figure Guides copy it. The longest messages that come often are checked: a warning with a sentence under it fits in two lines. The picture may give up the height that is needed; the rows under it stay on the screen.
- **The row Page set-up** keeps its margins on one line; four different ones took two (screenshot of 18:02).

## Definition of Done
- [x] Failing tests first: the sides of − and + are the same in all number rows; the band has the same height with no message, one line, and a warning with a sentence. (`__tests__/linedUp.test.tsx`; the band test is in `__tests__/screen.test.tsx`. The band test was written after the shared file arrived, so it did not fail first.)
- [x] A list in the Outcome of the messages of the front page that still need three lines, or none. (Below.)
- [x] Help, README and CLAUDE.md are right; `src/Look.tsx` is the same in Drawing Guides (`cmp`), and the other plugins' sessions are told.
- [x] `npm test`, tsc and eslint pass. (2026-12-29, 18:55: 3903 of 3903 in 149 files, 68 s at a load of 12 to 29; tsc clean, eslint 0 errors)
- [x] The owner sees it on the Supernote. Required 2026-12-29 19:23: two lines on the working page alone, one on the others; TASK-0170 built that.

## Outcome

The − and + of the gaps now stand exactly above those of the rows under them, and the band is always two lines high, so a second line no longer moves the page. The row Templates says "Save this page as a template.", the + of "New" is drawn from two lines, and four different margins stay on one line.

The number rows share their sizes in `numberStyles` (`src/NumberField.tsx`). Their − and + are 48 wide and the controls 240 wide, which leaves 92 for the name, so a long name such as "Bottom end" takes two lines inside the row.

The higher band comes from the shared file `src/Look.tsx`, changed in Drawing Guides and copied here (`cmp` is equal, also for its test). No page of this plugin passes a number of lines. On the working page the rows under the picture stand where the window has room for them and three more lines of band, and the picture is 615 x 820 (616 x 821 before).

Messages of the front page that still need three lines (worked out on the Mac from letter widths, not measured on the Supernote): no single message does. It happens when the warning is itself two lines and a sentence stands under it, for example "Draw replaces this page. Undo cannot take it back." with "An old border stays: it is in the template. Hide the Background Layer." and the plan's line, or with the key word warning.

Window sizes, measured by the layout stand-in of the tests with no message, one line, a warning with a sentence and three lines:

- Upright 1024 x 1365 (A5 X2) and 1404 x 1872: the working page is whole in all four. With three lines 52 units stay free under the last row.
- Turned 1872 x 1404: whole in all four.
- Turned 1365 x 1024 (A5 X2 on its side) and both ways of 749 x 998 (a Nomad, if its density is 300, which is not measured): the working page does not fit and does not scroll, so the rows under the picture are partly or wholly off the screen. It did not fit with the one-line band either: at 998 x 749 the last row was 492 units below the window and is 518 with the two-line band, and with three lines 544.
- The Templates page and New Template cut nothing at any of these sizes. The other pages scroll.

Tests: `__tests__/linedUp.test.tsx` (4) and one band test in `__tests__/screen.test.tsx`. Two places in `__tests__/screen.test.tsx` that had 47 as the band height now use `BAND_HEIGHT`, and the places under the band are counted from it. `npm test` as a whole is run once by the main session.
