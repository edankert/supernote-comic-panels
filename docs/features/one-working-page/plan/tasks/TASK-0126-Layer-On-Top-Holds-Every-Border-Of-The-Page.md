---
type: "[[task]]"
id: TASK-0126
title: "Layer on top holds every border of the page"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: "2026-12-28"
source: ["Chat, 2026-12-28, on the two ways to draw panels"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]]", "[[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]]"]
blocks: []
related: ["[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]]", "[[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Layer on top holds every border of the page

After this task, a Draw with "Layer on top" puts all borders of all panels on the panel layer, also the ones the user did not change. Today only changed borders go there; the others stay in the template, so drawing that crosses them still shows on them.

## Decided by the owner, 2026-12-28 (card 56566c87c983)
- When a border of the template has to go, Draw stays on the page. It covers the old border with white on the top layer, and the page says before Draw that this cuts a drawing that crosses it. There is no extra page, and undo works.
- Set aside: a copy of the page with a white background, always or only when a border has to go.

## What changes
- Draw adds a border line for each panel side that is not yet one of this plugin's lines on the panel layer: a side of the template, or of the user's own straight lines. It has the place, width and colour of the border it lies on, and covers it wholly, so it needs no white strip.
- After that Draw, the panels are read from the panel layer. The template is still read for one thing: to know which old border lies under a line that goes later, so that Draw can cover it.
- The warning shows only when the plan takes away or moves a border that also lies in the template or in the user's drawing, and white has to go inside a panel. Adding lines gives no warning.
- Draw is on with nothing planned when a page has panels whose borders are not all on the panel layer, and the band says what it will do.
- Everything stays one sticker, and undo takes it all back.
- Nothing changes on a layer that also holds the user's drawing (rule of TASK-0121).

## Handoff, 2026-12-28, 13:32
- **Fixed after the owner's try of 0.0.40:** Draw is on with nothing planned (below), the panels are found after Start again, with a quicker page under "Template" ([[TASK-0128-After-Start-Again-The-Page-Opens-With-Its-Panels]]), and a page with the user's own straight lines gets its new page ([[TASK-0129-A-Straight-Line-Of-The-User-Does-Not-Stop-Update-This-Page]]).
- **Checks on the final code:** the whole change was read. `npm test` 2718 of 2718, 109 files, 41 s. `npm run both-ways` 300 of 300 plans the same, and since [[TASK-0123-The-Tests-Have-A-Time-Limit-And-Keep-To-It]] closed it takes 161 s, within its limit. None of it was seen on a Supernote.
- **Installed:** agreed with card c6b170867d5f; version 0.0.41 is in `MyStyle` since 13:44 on 2026-12-28. The log of the Supernote is being saved in the scratchpad, `try41/log.txt`.
- **Waits for the owner:** steps 42 to 44 of [[TST-0010-One-Working-Page-On-Device]] on copies of page 16 that differ by a word.

## Fault found on 0.0.40, 2026-12-28
Reported: Draw cannot be used while nothing is changed. With nothing planned, Draw stays off on a page whose panels are only in the template. `layerTarget` in `App.tsx` is a new object at every render, so `coversFor` is new each time too, and the answer of the count is thrown away. The page also renders again and again while it waits, which wastes the tablet's time. No screen test covered it, and the reading of the change missed it.

- [x] A failing screen test first: such a page shows "Draw puts every border of this page on Panels" and Draw is on with nothing planned. Another one: the number of renders stops rising while nothing is touched.

### Outcome of the fix, 2026-12-28
Draw is now on with nothing planned on such a page, and the page stops rendering while it waits. Built and tested in node, not yet seen on a Supernote.

- **Cause and fix.** `layerTarget` in `App.tsx` was worked out at every render. It is now memoised on the layers and the chosen layer. No other hook in `App.tsx` depended on an object made new at each render.
- **Tests.** In `__tests__/screen.test.tsx`, "a page whose panels are only in the template has Draw on with nothing planned, and Draw gets every side" and "the page stops rendering while nothing is touched". `__tests__/drawFromTheApp.test.tsx` runs the whole app with the real Draw: Start again, Draw, open again, Draw lays 16 border lines and white, and Panels moves to the top. All failed before the fix.
- **Reading chosen.** The band says "Draw puts every border of this page on Panels." and no longer adds that white fills the gaps and the layer goes on top. That sentence stands in place of the hint "Tap a panel to select it", so the band keeps one line and nothing under it moves.

**Sentence for `CLAUDE.md`.** After the sentences about covering lines add: "Draw is also on with nothing planned while a border of the page is not on the panel layer, and the band says so."

## Fault found on 0.0.42, 2026-12-28

The owner tried 0.0.42 on copy A of page 16, where the panel layer already held a line on every border. Reported: the lines are there, but Draw takes no account of them. Draw with nothing planned laid 25 lines over borders that were already there.
- 21 of the 25 were not needed; the other 4 lie over the user's own upright lines and were right. Most were 20 px wide over lines of 10 px, and one was 32 px wide. So every border became about twice as thick.
- **Why.** The old border of the template and this plugin's line lie 1 to 2 px apart, so the side is measured on cells as 20 px wide. `uncovered` in `src/coverLines.ts` then finds the 10 px line 1 px too narrow to count. The 32 px side is this plugin's line at x 1353 together with the user's line at x 1339, 4 px beside it.
- One line was dark grey. `colourAlong` took the colour of a thin line on Guides, 2 px wide, that lies near the border.
- The merge of four panels after it left four short black pieces: from x 595 to 631 and from x 720 to 769, at y 1838 and y 1880. The gaps between the merged panels stayed closed there. The cause is not known yet.

- [x] Failing tests first: a page whose panel layer already has a line on every border gets no line more, also when the template's border lies 1 to 2 px beside it and when a line of the user's lies 4 px beside it. Done: a side now counts as covered when one of this plugin's lines lies within the side as measured, with at least half the line's width. `testing/borderedPage.ts` is a page built from the numbers above: it gives the same 20 px and 32 px sides, and now only the user's own borders at x 595, 631, 778 and 808 get a line.
- [x] A thin line of the user's, or one on a layer that is not ticked, never gives a border its colour. Done: only a straight line that is at least 4 px wide and on a ticked layer gives a colour.
- [x] A merge of four panels after such a Draw leaves no short pieces of border. Done: the pieces did not come from the doubled lines. They came from Merge itself, where two merged panels side by side both meet a third one: it closed the gap between the two and kept a piece of each long line there. It now draws no closing line there and takes the lines and the old borders across that place too.

Built and tested in node on 2026-12-28, not yet on a Supernote. The doubled borders that 0.0.42 already drew on the owner's copy stay on the note; this fix only stops new ones.

## Definition of Done
- [x] Failing tests first: after a Draw on a page with a template of six panels, every side of every panel is a line of this plugin on the panel layer, and a second Draw has nothing to add.
- [x] A page read again after such a Draw gives the same panels, with the same corners, also with slanted sides.
- [x] Merge, a moved border and Border off after such a Draw take the plugin's line away and cover the old template border. No pixel of it is left, and the warning shows.
- [x] The number of lines and the estimated time for the owner's page are in this note.
- [x] README, help, one step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it. The sentences of `CLAUDE.md` are written here.
- [x] `npm test`, one `npm run both-ways`, `npm run speed:tablet`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner sees drawing hidden under every border on the Supernote.

## Outcome, 2026-12-28

A Draw with "Layer on top" now lays a line of this plugin over every side of every panel that has none, so drawing is hidden under every border. Built and tested in node, not yet seen on a Supernote.

**Evidence.** `__tests__/coverLines.test.ts` (13 tests): the six-panel template page gets 24 lines, 8 px and black, that cover every ink pixel of every side; the second time there is nothing to add and the panels have the same bounds within 4 px; a slanted template is covered and read back with the same corners within 3 px; Merge, a moved border, Border off and a thinner width leave no old border pixel; Start again lays no white; a user's straight line gets one line of its colour; a page of 0.0.39 with some borders on the layer gets only the rest; the warning shows for Merge and Border off and not for a Grid.

**Lines and time on the owner's page** (4 rows of template, 6 upright lines of the user, 7 panels, built from the numbers in TASK-0125): 22 covering lines. With about 8 to 10 white lines (estimate from [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]) the sticker holds about 30 to 32 lines. At 0.29 s a line all in (the first Draw of 54 lines took 15.5 s) the first Draw takes about 9 s; the sticker alone about 4 s. Both are estimates.

**Readings chosen.**
- Lines are worked out from the closed panels of the planned walls, only when the layer holds nothing but this plugin's lines or Draw makes it.
- A spot, a panel whose border was taken off and a panel that is not four straight sides (an L) get no covering line.
- A side counts as covered when this plugin's black lines on the panel layer cover it geometrically. A line shared by several panels is one line.
- The template's ink has no grey levels, so a template border gets black; a user's line gets the nearest of black, dark grey and light grey.
- The band shows the warning for Merge, moved, restyled and removed borders whose white is not under a new black line, in place of "Tap Draw to put them on the note.", so the band does not grow.
- Draw is now on with nothing planned on a page whose panels are only in the template. This replaces the reading of TASK-0121 that such a page is not filled unasked.
- The corner pixels of a square corner may stay outside the round ends, as for every border of this plugin.

**Checks**, after the last code change. `npm test`: 106 of 107 files and 2679 of 2679 tests passed; the jest worker of `__tests__/coverLines.test.ts` died with a segmentation fault and that file passed 13 of 13 alone. Its TIME LIMIT line named four files at 20 to 22 s (load 4.5 at the start, 29.7 at the end). `npm run both-ways`: 300 of 300 plans, 0 with a difference, 226 s against a limit of 180 s, with a load of 26 at the start and 11 at the end; this run also counts for TASK-0124 and TASK-0123. tsc, eslint, the shared files and `validate-docs.sh` pass.

**Speed** (`npm run speed:tablet`, best of 4 alternating runs before and after, node without JIT): the only presses slower by more than 15 % are the third line on a ruled template (3.7 to 5.2 ms) and a line added after a slanted border (12 to 18 ms), from the new step that looks for old borders under lines taken away.

**Sentences for `CLAUDE.md`.** After "With "Layer on top", Draw lays white over the gaps and the margin in the same sticker, before the borders, and moves the panel layer to the top with `sortLayers`, which is one more undo step." add: "It also lays a border line over every side of every panel that has none on the panel layer (`src/coverLines.ts`), so the panels are then read from that layer; a change that takes such a line away also covers in white whatever old border of the template or of the user's lines would show again (`coverShowing` in `src/edits.ts`), and the band says "White will cut your drawing at old borders." when that white goes inside a panel."

## Seen on the Supernote, 2026-12-28, 0.0.43
On a page whose panels are all in its template, the owner drew with nothing planned and then merged two panels: the borders are single, the drawing is whole, and undo works. The device log says "Put 16 border lines on Panels." The fix for borders of the owner's own lines is not seen there, because that page has none.

## Seen on the Supernote, 2026-12-28, 0.0.44
After a Draw with "Layer on top", the drawing is hidden under every border, also those that were not changed. Passed.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> May version 0.0.40 go on the Supernote, in place of 0.0.39? It has the narrower white, the user's own lines as panels, every border on the top layer, and with "Template" the panel layer under the drawing.
> Decided: install 0.0.40.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> May version 0.0.41 go on the Supernote, in place of 0.0.40? It repairs three faults: Draw is off with nothing planned, no panels are found after Start again, and "Template" ends in a long error without a new page.
> Decided: install 0.0.41.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> With "Template", do straight lines that the user drew as panel borders become part of the new background? (Asked because the message before it broke off.)
> Decided: yes. A straight line that divides panels is painted into the new template with the other borders, and Main Layer of the new page gets no copy of it. A moved border is there at its new place only. The old page stays as it is, and the rest of the drawing is copied as before.
