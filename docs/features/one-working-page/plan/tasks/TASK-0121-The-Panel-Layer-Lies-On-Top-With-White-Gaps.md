---
type: "[[task]]"
id: TASK-0121
title: "The panel layer lies on top, with white gaps"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The panel layer lies on top, with white gaps

After this task, a user who chooses a panel layer gets it as the top layer, with white in the gaps between the panels. Drawing under it that runs past a border is then hidden.

> [!note] Required — 2026-12-27
> - The button that takes borders off or puts them back stands beside Clear drawing.
> - One clear setting chooses between a panel layer and templates.
> - A panel layer lies on top and covers the gaps with white.
> - With either choice, the panels with the background, or the background alone, can be saved as a real template. The user gives it a name, and it is stored in `MyStyle`.

## What was decided before
Cover gaps was built in 0.0.15 ([[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]) and dropped after the decision of 2026-12-21 against painting white on the layers. Since 2026-12-27 white gaps are required on the panel layer. So the newest decision counts, and only for this layer: nothing white goes on a drawing layer.

## What changes
- Draw puts the panels on the panel layer, puts that layer on top, and fills the gaps with white lines that carry this plugin's tag.
- The white follows the panels: after a border moves, the next Draw takes the old white away and lays the new.
- White lines in the gaps are no white marks on an old border. Reading the panels again must not be changed by them, and Clear never counts them.
- Start again takes them away with the borders.
- The margin outside the panels turns white too. A panel that runs to the page edge stays open there (decided 2026-12-27).

## Measured on a Supernote, 2026-12-28
The test was run in the probe project (`../supernote-event-probe`, its TST-0024, version 0.0.43). It passed: the gaps came out white and the borders stayed whole.

- **`sortLayers` puts a layer on top.** The list holds the ids top first, without the Background Layer (with -1 it is refused, error 806). It takes 18 to 38 ms, the open layer stays open, and the hidden copies of partly erased strokes stay. It is one more step for the Supernote's undo, and none when the layer is on top already. A layer Draw has just made is on top already.
- **A white line is at most about 216 px wide.** It comes out narrower than asked: 48 gives 45, 100 gives 96, 200 gives 191. So the white runs under the borders, up to their middle, and a wide margin takes lines that overlap.
- **White and borders in one sticker keep the borders whole** when the white lines come first in the list.
- The page showed the new layer order with no `reloadFile`: on page one the white layer lay before the grey one, and the grey one before the black one (seen 2026-12-28), as the last sort asked. It is not certain that this was seen before the page was turned, so the step in TST-0010 looks at it again. Draw does not reload for it, because a reload empties the undo list.

## Rules for building it
- **Undo stays (added after reading the first build, 2026-12-28).** When old lines must go from a layer that holds only this plugin's own lines, and the lasso cannot hold exactly those lines, Draw takes everything on that layer with one lasso and puts everything that stays back in the same sticker as the new lines. The user's strokes lie on other layers, so the hidden copies of partly erased strokes stay too. The way by the note's file remains only for the cases that needed it before the white.
- A panel without a border is still a panel: its inside stays open. So does an empty place the rule of a spot would find on a page without a kept shape; white there would hide a drawing.
- White lies under a border only when that border goes in after it, in the same sticker. Everything else stays free of white: a border that is already on the page, one of the template, and one of the user's own drawing.
- White gap lines get a part letter of their own in the tag. They are no walls, no borders and no white marks over a border.
- With "Template" no white gaps are drawn, and white gap lines already on the page do not go into the template's picture and are not copied.
- On a page that has panels but no white gaps yet, or whose panel layer is not on top, Draw is on with "Layer on top" chosen, also with nothing planned, and the band says what it will do.
- The layer goes on top after the sticker and a save, only when it is not on top already, and `getLayers` is asked afterwards. When it is not on top then, the page asks the user to move it; nothing is taken back.
- The white and the new order come only on a layer that holds nothing but this plugin's own lines, or that Draw makes. When the chosen layer also holds the user's drawing, Draw draws the borders as today, and the band says before Draw that this layer gets no white gaps and why.
- The white lines go in the same sticker as the borders, before them, so undo takes both.
- The sticker's box has to be placed by the lines read back. The middle of the end points is wrong once the lines have different widths: in the test everything lay 7 px too far right and 9 px too high.

## Handoff, 2026-12-28, 11:12
- **Built and read through.** The four changes I asked for are in, and the way Draw takes a whole layer and lays it again is sound: nothing is deleted unless the lasso holds exactly what the fresh read lists on that layer. `npm test` on the final code: 2627 passed. The sentences of `CLAUDE.md` are changed.
- **Installed:** accepted on card 041da1267ae3. Version 0.0.39 is in `MyStyle` since 11:12 on 2026-12-28, with this task and part 2 of [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]].
- **Waits for the owner:** steps 40 and 41 of [[TST-0010-One-Working-Page-On-Device]]. Then copy the log of the Supernote over USB and read its `CPTIME draw` and "lasso: holds" lines.
- **Look at first on the Supernote:** whether a lasso over the whole page holds every line, also one at the page edge. If not, Draw goes by the note's file, without undo; the device log says so in its line "lasso: holds".
- **First try on the Supernote, 2026-12-28:** the drawing is hidden in the gaps and the margin, the borders are whole and the panel layer is on top. A white strip shows inside some panels ([[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]]), and the panels split by lines on Main Layer were not found ([[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]]). Undo and the erased part are not reported yet.
- **Read from the log:** the lasso over the whole page held exactly the 54 lines of the layer, so that Draw kept its undo. The first Draw put in 54 lines in 15.5 s, of which 7.2 s made the sticker. The second took 21.9 s: a small lasso was tried first, held 18 items instead of 14, and a second sticker had to be made.
- **Set aside:** a `reloadFile` to show the new layer order, because it empties the Supernote's undo list; white on a layer that also holds the user's drawing.

## Definition of Done
- [x] The three measurements are in this note.
- [x] Failing unit tests come first: every pixel of every gap is white and every border pixel is still black, for level, upright and slanted gaps and for a panel at the page edge. Evidence: `__tests__/whiteGaps.test.ts` counts pixels; level, unequal, slanted gaps and the page edge pass. One exception: with slanted borders already on the page, 3 single pixels of the gap stay without white.
- [x] A test: moving a border after a Draw leaves no old white and no open gap. Evidence: "after a border moves, the old white in the panel goes and no gap stays open" in `__tests__/whiteGaps.test.ts`, and "white that no longer fits goes" in `__tests__/draw.test.ts`.
- [x] Draw's safety steps are at least as strict as today, and its time on the owner's page is in this note. Evidence: the lasso check, the file way with read-back and the landing check are unchanged and now cover the white lines. The time is an estimate, not a tablet measurement: see "Outcome".
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0010-One-Working-Page-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note. Evidence: topic "White Gaps" and one step in "Draw and Undo"; `sharedLayerLine`, `gapsWaitingLine` and `layerNotOnTopLine` in `src/plan.ts`; README "White gaps and the panel layer on top"; CHG-20261228; step 41 of TST-0010.
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note. Evidence: see "Outcome".
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass. Evidence: see "Outcome".
- [x] Undo stays when a border is moved on a page with white: the whole layer goes with one exact lasso and comes back in one sticker, with a test for each step that can be refused. Evidence: the describe block "undo stays when an old line must go" in `__tests__/draw.test.ts`; see "Refusals" under "Outcome".
- [x] A Draw that only takes lines away uses the lasso wherever it did before this task, and Draw is off on a page that needs no white. Evidence: "keeps the lasso" in `__tests__/draw.test.ts`; "after a Draw that found no white to lay" in `__tests__/screen.test.tsx`. Draw is off only after one Draw has found nothing to lay, and only for that opening.
- [x] Working out the white takes under about 100 ms in node with the JIT off on both test pages, or this note says what takes the time. Evidence: see "Time of the white" under "Outcome". The slanted page stays above 100 ms.
- [~] The owner has walked step 41 of [[TST-0010-One-Working-Page-On-Device]] on the Supernote. Moved to TST-0010 step 41: the tests on the computer pass (`__tests__/whiteGaps.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
With "Layer on top", a Draw now lays white over the gaps and the margin, under the new borders, and moves the panel layer to the top. Nothing of it has been seen on a Supernote.

**Files.** `src/whiteGaps.ts` works out the lines (geometry only). `src/drawWhite.ts` decides from the page's items what is new, what is stale and whether the layer is the plugin's own. `whitePanels` in `src/requests.ts` lists what must stay open. The steps are in `src/supernote.ts`, the band and the Draw button in `App.tsx`. A gap line's part letter is `g`.

**Lines needed.** Six panels: 7. Unequal gaps: 7. The template test page of six panels: 7. The page like the owner's with slanted cuts: 10. One panel alone: 8. A panel in the middle of wide margins: 10.

**Undo.** When old lines must go and the lasso cannot hold them alone, and the chosen layer holds nothing but this plugin's straight lines, Draw lassoes the whole page on that layer. The lasso must hold exactly what the fresh read lists there. One sticker then holds the fresh white, the lines that stay in their order, and the new ones. Lines that stay keep colour and width, are written through `src/straightLines.ts`, and get new tag numbers. The mark of panels without a border is made again with a higher counter. The small lasso is still used whenever it works. A Draw without white on such a layer gets the same, so it no longer goes by the file either.

**Refusals in that case.**

| What goes wrong | What happens |
| --- | --- |
| The layer cannot be opened | Nothing is deleted; only the new lines go in by the file |
| The sticker file is not written | The same |
| The lasso is refused, or does not hold exactly the layer | The selection is closed; the same |
| The delete is refused | The same |
| The sticker is refused, or cannot be moved and is taken away again | The file way puts in every line, also those that stayed, then looks for every one |
| The file way is refused after that | No reload, and the page says to tap undo to bring the lines back |
| A line is not found after the file way | The page says lines may be missing |
| No selection box comes for the sticker | The page says lines may be missing and to tap undo until they are back |
| The sticker lands on another layer | The page names the layer, counts every line, and gives both undo taps |

**Lines and time of such a Draw.** A page of six panels drawn by this plugin holds about 24 border lines and 7 to 10 white ones, so the sticker has 31 to 34 lines. At 0.133 s a line that is 4 to 5 s for the sticker file, plus the white, the read and the lasso. Not measured on a tablet.

**Time of the white.** Node with the JIT off, fresh plan, before and after the speed work: `planGaps` 103 to 55 ms (six panels) and 251 to 102 ms (slanted page); the number of lines is unchanged (7 and 10). `whitePanels` takes 49 and 142 ms, of which the search for empty places is 11 and 27 ms and the rest is measuring the panels and their sides, which the working page also does while it waits and carries over. On the tablet (about 15 times) that is about 1 s and 1.5 s for the lines, and up to 2 s more where panels must still be measured.

**Readings chosen.**
- With nothing planned, Draw is on only when the chosen layer holds borders of this plugin and no white yet, or lies under another layer. A page whose borders are only in the template is not filled unasked; it gets white with the first Draw that draws a line, on the chosen or new layer.
- Borders on another layer than the chosen one stay free of white, and the white goes on the chosen layer.
- White that is only partly gone, say after the eraser, does not turn Draw on by itself. The next Draw that draws something fills it.
- An empty place inside the margins that the spot rule finds stays open. So with one panel alone, only the margins and a gap around that panel turn white.
- A saved template holds the white when "panels" is ticked, as the page shows it. While something is planned the white on the page is left out, because it belongs to the page before the plan.
- The picture in the plugin does not show the white.
- A panel that has no four straight sides, such as an L, is kept open as its cells grown by its border width, or by 12 px when no line of this plugin tells the width.

**Limits.**
- A lasso over the whole page was not tried on a Supernote. If it misses a line, for instance one at the page edge, Draw goes by the file without undo.
- A Draw still goes by the file when the layer holds a piece of a line the eraser cut, when old lines lie on another layer than the chosen one, or when a clear is planned.
- A Draw with nothing planned on a page that needs no white is on once at each opening.
- A template border is measured from 4 px cells, so a strip of up to about 4 px beside it may stay without white. With slanted borders already on the page, 3 single pixels stay without white.

**Checks, 2026-12-28.** `npm test`: 85 suites, 2627 tests passed. `npm run both-ways`: 300 of 300 plans alike. `npx tsc --noEmit` and eslint: clean. `npm run speed:tablet`: 8 of 8 passed before and after, the same figures apart from single-run noise. `cmp`: the shared files are the same as their other copies; `src/ListWindow.tsx` is compared with Tone Fill only. `validate-docs`: OK. RISK-0005 is set to `open`, and `sync-snapshot.py` carried that and the count of open risks into `SNAPSHOT.yaml`. A shared layer was compared with the code from before this task: the route is the same, except that Draw now reads the page first.

**Sentences of `CLAUDE.md` that must change.**
- After "Every device call lives in `src/supernote.ts`" add: "`src/whiteGaps.ts` works out the white lines over the gaps and the margin, and `src/drawWhite.ts` which of them a Draw adds or takes away; a gap line has the part `g` and is no wall, border or white mark."
- "The plugin changes the note only when Draw is tapped" stays. Add after "Every other tap only plans...": "With \"Layer on top\", Draw lays white over the gaps and the margin before the borders in the same sticker and moves the panel layer to the top with `sortLayers`, only when that layer holds nothing but this plugin's lines or Draw makes it; it is one more undo step, and Draw is then on also with nothing planned."
- In "A Draw that only takes lines away puts in no sticker", add "and lays no new white".
- In "Start again drops the plan, plans to take away every border line and white mark", add "and white gap line".
- After "Any other Draw deletes old lines only after the new lines are found..." add: "When the old lines cannot be lassoed alone and the chosen layer holds nothing but this plugin's lines, Draw lassoes the whole layer, which must hold exactly what the fresh read lists, and puts every line that stays back in the same sticker (`layerLines` in `src/drawWhite.ts`), so undo stays."
- "Draw inserts" sentences about `Draw deletes old lines only after the new lines are found` stay true.

## Notes
- The code of Cover gaps was taken out; its rules and pixel tests are described in TASK-0044.
- Impact: it takes back the "no white" decision of [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] for the panel layer only. [[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]] becomes current again.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 77462deeb4e9)
> Which parts turn white when the panel layer is on top, to hide the drawing below?
> Decided: the gaps and the margin, so nothing shows outside the panels. Where a panel runs to the page edge it stays open.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> Is there a time limit for the tests of Comic Panels? `npm test` takes 71 seconds now, and comparing 300 plans took 162 seconds the day before.
> Decided: a limit with a warning (option 1). `npm test` takes at most 60 seconds and one test file at most 20. The comparison takes at most 3 minutes and runs once, when a task ends. A run over the limit prints a warning, and before the task closes the tests are made quicker.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> Is version 0.0.39 installed? After Draw a borderless panel keeps its shape, and the panel layer goes on top with white over the margin and the gaps.
> Decided: install 0.0.39 in place of 0.0.38 (option 1). The white gaps had passed only on the Mac, so the first try is on a copy of a note, with a short list of steps.
