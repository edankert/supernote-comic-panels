---
type: "[[reference]]"
id: REF-0007
title: "The owner's remarks on 0.0.46, 2026-12-28"
status: active
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["The owner's handwritten remarks, read from the Supernote on 2026-12-28, 22:56; the device log of 22:09; replays on the Mac"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]", "[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]"]
---

# The owner's remarks on 0.0.46, 2026-12-28

The owner tried 0.0.46 and wrote remarks on page 6 of a note, on the layer Panels. This note gives each remark, the cause that was found and the proposed solution. The causes come from replays of that page on the Mac; nothing was tried again on the Supernote. "Template" was not tried in this note: no page was added since the install at 21:29.

## Faults

| Remark | Cause | Proposed solution |
|---|---|---|
| A line too many, at the slanted gap of the top row | Draw joins two pieces of an outer border into one line when the template's border runs on between them. It does not see that the same Draw covers that border in white (`joinRuns` in `src/coverLines.ts`). The long line lies over the white. | Ink under planned white does not count. A page that already has the extra line keeps it. |
| A slanted panel is selected as if it were a rectangle | The page opened with the hidden template ticked, and a border of that template cuts the slanted panel. | A template whose layer is hidden is not ticked at the opening. |
| One of the cuts cannot be selected | Partly the hidden template. After it is unticked, each row's gap can be held, but as a line of its own, and a tap between the rows holds nothing. | The same, and a cut over several rows is held as one line, also between the rows. |
| A cut over several panels cannot be selected | As above. | As above. |
| A border does not move, and the message says that it runs into another panel | That "other panel" lies between the hidden template's border and the drawn one, 32 px apart. The first try took 6.3 s and gave a message that made no sense there. | The same, and a strip that is no panel is left out when borders move along. |
| A line that cuts several panels falls apart into single lines later, and the two cannot be moved together | Only level and upright lines are kept together after a Draw (`findAlong` in `src/requests.ts`). | Pieces of one slanted line stay together, for the middle grip and the end grips. |
| Snap does nothing for slanted lines | True: the middle grip of a slanted line never snaps, and an end grip snaps to angles only. | Snap to the slanted gap of the row above or below (64 px) and an end to a gap end or a corner (24 px), with a slanted guide line. |

The template was ticked because the second Draw no longer said that the layer holds every border. It does not say so when the layer holds handwriting (`src/supernote.ts`, `every`). So writing on the layer Panels did set this off, but handwriting is never read as a border.

## Also found

- The plugin puts the lines of a page in the order of `numInPage`, and on this page that is not the order they were drawn in. White of the later Draw then lies under older borders, and a gap that is open on the page is closed for the plugin (`readPageElements` in `src/supernote.ts`). The order of the list the Supernote returns was right on this page. `src/template-run.ts` sorts in the same way and needs the same check.
- Next to a slanted panel, Snap does not find the whole gap of the other row (`lineSnapTargets` in `src/edits.ts`).
- Everything the first Draw put on the page lies 32 px right and 34 px down from the template. This is most likely a fault of Draw. Draw reads back where the new lines came down and moves them to their place. When one of them differed by more than 1 px from the rest, it went by the middle of the Supernote's box instead, and that is 20 to 40 px wrong. The device log of 0.0.45 shows it twice on 2026-12-28 (18:26 and 18:41); after the second, the page read back shows every line 30 px right and 40 px down. The log of the Draw on the owner's page is lost. Solved in TASK-0150: Draw goes by most of the lines, and checks the page after the save.

## The owner's decisions, 2026-12-28

- Card 6ede4dcef0d0: option A for the look, with two additions: the layer option is off while "Template" is chosen, and the line under the options has to go, because it looks misplaced. Pieces of a slanted cut move and slant together. About the shifted lines: the answer was uncertain, and they were not taken for a fault.
- In the terminal: the same holds for straight cuts. Lines that line up can be selected together, also when they were cut one by one.

Built in TASK-0145 to TASK-0150.

## The look

| Remark | Proposed solution |
|---|---|
| The buttons "Layer" and "Template" do not match the way buttons look in the other plugins | The row of the other plugins: bold name with a sentence under it at the left, two separate buttons at the right. |
| These buttons belong above "Draw on layer" and "Page set-up" | "Draw panels in" becomes the first row under the picture. |
| The rows "Draw on layer" and "Page set-up" do not match the other plugins any more either | The same row: bold name, sentence, and the value with › at the right. |
| Border colour, border width and gaps have to look better; proposals requested | Option A or B, below. |
| The numbers for X, Y and the other positions have to look better; proposals requested | Option A or B, below. |
| Of the two lines under the position boxes, one has to go | The line under the numbers goes; the one above the first row stays. |

![[REF-0007-Options.png]]

- **Option A**: every setting is one row, name at the left and control at the right, and the two gaps have a small picture. The numbers are five equal rows with a bold value between − and +, as "Number of lines" in Drawing Guides. A number that cannot change is grey.
- **Option B**: border widths are five buttons that show the line, so 5 of the 10 widths and "Same as template" go. The numbers are five boxes; a tap makes one black, and one pair of − and + changes it, which costs one tap more.
