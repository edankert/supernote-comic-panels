---
type: "[[task]]"
id: TASK-0093
title: "Clear drawing can cut strokes at the panel border"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-24
updated: 2027-01-01
source: ["Cockpit card 26beb63db64c, 2026-12-22, on a third choice \"Cut\" at \"Across the border\" (accepted)", "Cockpit card e33864f68f26, 2026-12-22, on the round end of a rebuilt stroke (accepted): partly erased strokes that cross a border are rebuilt and cut like any other stroke", "Cockpit card e33864f68f26, 2026-12-22, on correcting Clear drawing before the rest (declined: together with the rest)"]
parent:
origin: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "L"
due: ""
depends: ["[[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]]","[[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]","[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]","[[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]"]
blocks: ["[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]"]
related: ["[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]","[[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]","[[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]]","[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]","[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]"]
---

# Clear drawing can cut strokes at the panel border

After this task, "Across the border" on the Clear page has a third choice, "Cut". Draw then removes the part of a stroke that lies inside the cleared panel and keeps the part outside it. It does so for whole strokes and for strokes the user partly erased. Today Clear only removes a stroke whole or keeps it.

> [!note] Decided — 2026-12-22, cockpit card 26beb63db64c
> The choice "Cut" is added. With it, Clear cuts every stroke at the panel border, whole strokes and partly erased ones. Clear has never cut a stroke before, so this is a larger task.

## What the user sees
- **The choices are Keep, Cut and "Remove too".** The line under the row says what Cut does: "Cut removes only the part inside the panel."
- **The Clear page counts removed and cut strokes apart,** such as "Draw removes 34 items from 1 panel and cuts 2 strokes at the border." The counts per layer stay as they are ("34 inside, 2 across the border").
- **Strokes that cannot be cut are named before Draw,** such as "1 stroke across the border cannot be cut and stays as it is." The line is absent when there is none.
- **The working page** shows the removed and the cut strokes added up, in the label on the panel ("36 to clear") and in the message line.
- **After Draw** the message says "Removed 34 items to clear and cut 2 strokes at the border." It repeats how many were left. When a marker stroke was cut it adds the sentence of the clean-up: "Marker ends may be uneven where they were cut." (`MARKER_ENDS_MESSAGE` in `src/cleanup.ts`).
- **When the new strokes are not found on the page,** no old stroke is removed and no border line is drawn. The message says so, and that some strokes may be there twice.

## The rules
- **Which strokes are cut.** Clear's own sorting decides (`whereIs` in `src/clear.ts`). A stroke inside the panel is removed whole, also when it only touches the border (up to 12 px past the panel's inside). A stroke outside is not touched. Only a stroke across the border is cut.
- **Where it is cut.** At the inner edge of the border. The ink of the part that stays ends there, so no new end reaches into the panel. Ink that lies on the border itself stays.
- **Several panels.** A stroke is cut once, against every panel cleared with Cut on its layer. A stroke across the gap between two such panels keeps only the part in the gap. When one clear says "Remove too" for a stroke and another says Cut, it is removed whole. A panel cleared with Keep cuts nothing.
- **Nothing left outside.** When the part outside is too short to draw as a stroke (the clean-up's rule in `cutStroke`), the whole stroke goes, and it counts as removed.
- **What a piece keeps.** The pen, the colour, the width and the layer of the stroke, and the pressures of its points.
- **What Clear never touches stays as it is:** this plugin's lines and white marks, white strokes, pictures, text, headings and links, and ruled lines on a ticked Panel layer. None of them is cut either.

## One cutter, used from both sides
`src/cleanup.ts` already cuts a stroke at a border, and this task uses it. It does not add a second one.
- **The side that stays is the other one.** `cutStroke` keeps the ink inside the panels it is given, for the clean-up. Clear keeps the ink outside. So the function gets the area that stays as an argument: how far a point lies inside that area, and which way the border runs there (`clearanceAt`). For Clear that is the area outside all panels cleared with Cut. The clean-up's answers must not change.
- **Reused as they are:** the reach of each pen's end (`penReach`, `flatReach`), the placing of the new end (`placeEnd`), the lists of a piece (`pieceLists`) and its box (`withBox`).
- **The panel's edge must be known to the pixel.** Clear knows its panel as cells of several pixels, which is too rough for a cut. The corners and border widths are kept with the plan (`PanelSides`, read through `src/shapes.ts`), and `insideOfBorders` in `src/cleanup.ts` makes the inner edge from them. Draw needs the same edges the Clear page used, found on the page as it is after the changes planned before the clear.
- **A partly erased stroke** is rebuilt and cut in one step: `RebuildAsk` in `src/rebuild-run.ts` takes a `cut` function, and this task passes the same cutter.

## The count that Draw checks
Today a planned clear holds one number, how many items it deletes. Draw counts again and stops when the number differs. That is not enough for a cut, because a cut also puts new strokes in.
- **Three numbers per clear, all checked:** the items removed whole, the strokes cut, and the strokes across the border that cannot be cut. When one differs, Draw changes nothing, shows the new numbers and says the page changed, as today. `PlannedClear`, `recountClears`, `countClear` and the counts in `src/requests.ts` carry all three.
- **A stroke across two cleared panels** is counted in each panel's check, and once in the sentences the user reads.
- **The new strokes are made before anything changes.** Draw works out the pieces from the same read it counted. When the Supernote refuses to make a piece, Draw changes nothing. That stroke then counts as one that cannot be cut, so the next Draw can go through.
- **The new strokes are counted on the page too.** Each must be found by its tag, its layer and its ends before an old stroke goes. After the delete, the page must hold as many items fewer as were deleted.
- **A partly erased stroke needs the note file for its count.** Whether it can be rebuilt is only known from the file. The Clear page reads the file only when Cut is chosen and a partly erased stroke crosses the border. Reading 660 KB took 0.85 s in the probe. `makeStrokes` does more than this count needs, so the check is split off from it.

## The device steps
Whole and partly erased strokes go the same way, in this order:
1. Save the note, read the page, count every clear again. Stop when a number differs.
2. Make all new strokes. Nothing on the page has changed yet.
3. Put them in, each on the layer of its old stroke.
4. Read the page until every new stroke is found. When one is missing, stop: every old stroke stays.
5. Delete in one go, by the numbers of that read: the strokes that were cut and the items removed whole.
6. Read back, then go on with the border lines as Draw does today.

`putStrokes` in `src/rebuild-run.ts` has steps 3 to 5 for partly erased strokes. It finds an old stroke again only by an outline without points, so it must learn to find a whole stroke by its points.

Known from the probe (supernote-plugins-common REF-0004 and REF-0016):
- Strokes cut by their points are drawn right. Pen ink stopped 0 to 1 px short of a border at 29 of 31 ends. Marker ends come out uneven, with white wedges of about 5 to 15 px.
- A sticker and `insertPageElements` keep the hidden whole strokes of the page. `insertElements` with a reload removes them all, so this task never uses it.

Not measured yet:
- **Which delete keeps the hidden strokes,** when a new stroke is found by a read, and whether it lands on a layer that is not open. [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]] measures these. Until then `PIECE_DELETE` in `src/supernote.ts` refuses, and Cut writes nothing.
- **One delete for strokes on several layers.** The page call takes one layer, and a first delete may shift the numbers for the next. When it takes more than one call, the page is read again between them.
- **How long many cuts take this way.** 200 strokes took 28.5 s in the probe by another road. [[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]] measures the clean-up's road, not this one.
- **The lasso and the eraser on a stroke cut by its points.** The walk looks at both.

## Where it stands in the order
After [[TASK-0072-Clear-Removes-Partly-Erased-Strokes]] and before the walk, [[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]. It waits for:
- [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]]: the owner's three presses, which say which delete is safe.
- [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]: it changes the same steps of Draw.
- [[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]: the steps that rebuild a partly erased stroke, with the delete bound.
- [[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]: Clear sees and counts partly erased strokes.

Whole strokes could be cut without the rebuilding. They wait too, because it was decided on 2026-12-22 that Clear changes only together with the rebuilding.

## Assumptions the owner can overrule
1. **Keep stays the choice at the start.** Nothing in the decision changes what a user gets without choosing.
2. **The cut lies at the inner edge of the border,** so ink on the border line stays. The decision names the panel border as the place of the cut, and the question spoke of only the part inside the panel.
3. **A stroke that only touches the border still goes whole,** by Clear's 12 px rule. Its small part on the border goes with it.
4. **Straight lines and shapes across the border are left and counted.** The decision is about every stroke, and a circle or a ruled line is not a pen stroke. "Remove too" still removes them.
5. **Marker strokes are cut too, with a sentence about uneven ends.** This was decided for the clean-up: marker strokes are cut, and the weak spot is named.
6. **A stroke that cannot be cut stays whole and is counted.** That is a partly erased stroke that cannot be rebuilt, and a stroke across a panel whose borders cannot be measured to the pixel.
7. **A stroke another plugin made is cut like the user's own.** This follows from the rule that Clear treats such strokes like the user's own drawing. The pieces lose that plugin's tag, because Comic Panels cannot read it, so that plugin no longer knows them as its own.
8. **A cut stroke comes to lie on top of its layer,** because its pieces are new strokes. It shows only where it crosses ink of another colour on the same layer.
9. **The Supernote's undo cannot take a Draw with a cut back,** as with every clear today. The page already says so.

## Not in this task
- The "Clean up panels" button and its cuts outside the panels ([[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]], [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]]).
- Cutting straight lines, shapes, white strokes or this plugin's own lines.
- A flat cut end. New ends are round, which was accepted.
- Bringing back hidden strokes that an older build removed.
- Remembering the choice after the plugin closes ([[FEAT-0006-Remember-Settings-Between-Runs]]).

## Definition of Done
- [ ] Tests in `__tests__/cleanup.test.ts`: the cutter with the outside kept, for a stroke across one border, right through a panel, out and back in, across a slanted side, across an L-shaped panel, and across two cleared panels; for a round pen and the marker; and a stroke with nothing left outside. The existing tests of the clean-up pass unchanged.
- [ ] A test that no ink of a new pen end reaches past the inner edge into the panel, and that Clear with Cut finds nothing more to cut or remove in the result.
- [ ] Tests in `__tests__/clear.test.ts`: the three numbers for whole strokes, partly erased strokes, lines, shapes and every protected kind; "Remove too" wins over Cut; Keep and "Remove too" give the numbers they give today.
- [ ] Tests in `__tests__/drawPlan.test.ts` against the stand-in Supernote: the order of the six steps; nothing changes when any of the three numbers differs or a piece cannot be made; new strokes not found leave every old stroke and draw no border line; a refused insert or delete is reported; `insertElements` is never called in a Draw with a cut.
- [ ] Screen tests: the third choice, the count lines on the Clear page and the working page, the message after Draw, and the lines about strokes left and marker ends, each absent when its number is 0.
- [ ] Each Draw with a cut logs one `CPTIME` line with the strokes cut, the new strokes, the strokes left and the times.
- [ ] README, "Clear drawing", describes Cut. `CLAUDE.md`, "Project-specific notes", says that Clear can cut a stroke at the border, that Draw checks all three numbers, and that the old stroke goes only after its pieces are found. The sentence on what Clear never removes stays word for word. A change note is written.
- [ ] [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]] says that Clear now writes the user's strokes back, and how that is kept safe.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged.

## Notes
- Files: `src/cleanup.ts`, `src/clear.ts`, `src/rebuild-run.ts`, `src/supernote.ts`, `src/requests.ts`, `src/edits.ts` (`ClearChange`, `clearPanels`), `src/plan.ts` (`ACROSS_CHOICES`, the texts), `src/ClearPage.tsx`, `App.tsx`, `README.md`, `CLAUDE.md`, tests.
- `Item` in `src/clear.ts` holds no pen type, width or outline. The cut needs all three.
- When [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]] is built after this, it uses the same `cut` function with the inside kept.
