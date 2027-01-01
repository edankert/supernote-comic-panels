---
type: "[[task]]"
id: TASK-0010
title: "A Draw goes on the page as one sticker, so one undo takes it away"
status: done
phase:
owner: unassigned
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, on notes for the comic panels and figure guides plugins", "Chat, 2026-12-20, after walking build 0.0.9 on the tablet"]
parent: "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"
effort: "M"
due: ""
depends: ["[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]"]
blocks: ["[[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]", "[[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]"]
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A Draw goes on the page as one sticker, so one undo takes it away

After this task, a Draw on the main page that has no planned clears and takes no old lines away puts all its white marks and black lines on the page as one sticker. The Supernote's undo treats a sticker as one step, so one tap takes the drawing away. Today `drawPlan` in `src/supernote.ts` inserts them with `PluginFileAPI.insertElements` and calls `reloadFile`, which greys out undo.

Re-scoped on 2026-12-20, when undo was requested after the walk of 0.0.9. The task used to name `drawPanels` and `splitPanelOnPage`; both are gone, and Draw is now the one function `drawPlan`.

## Which Draw goes which way
- **No planned clears and no old lines taken away:** the sticker way, below.
- **Any planned clear:** today's route, because Clear deletes the user's drawing and reloads, which empties the undo list anyway ([[FEAT-0003-Undo-A-Drawing-With-One-Tap]], Out of scope).
- **Old lines taken away** (a split or merge of a panel this plugin drew): today's route until [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]] lands.
- **Any step of the sticker way refused:** today's route.
On today's route the page stays open and says that undo will not take this drawing away.

## How the lines go in
The steps are in [[FEAT-0003-Undo-A-Drawing-With-One-Tap]], "How the sticker way fits Comic Panels". In short:
1. Save the note and read the layers, as today.
2. Build the lines and marks with `createElement(700)` and this plugin's tag, white marks first. **Every element for the sticker names layer 0** (a constant such as `STICKER_LAYER`). The fallback keeps naming the Layer row's layer.
3. Write them to one fixed file in the plugin's own folder with `convertElement2Sticker`.
4. If the user's own selection is still open (they came from the lasso button "Panel"), close it with `setLassoBoxState(2)` first.
5. Open the Layer row's layer with `modifyLayers` when it is not the open one; make a new layer first with `insertLayer`. Leave the Background Layer out of the list, or the call fails with error 107 (supernote-plugins-common REF-0002).
6. `insertSticker`, wait until `getLassoRect` answers, move the box with `resizeLassoRect` keeping its width and height, then `setLassoBoxState(2)`.
7. Save the note and open the user's layer again. No `reloadFile`.

## Definition of Done
- [x] A Draw with no planned clears and no old lines taken away goes in by the steps above. Every other Draw takes today's route.
- [x] Every sticker element names layer 0, and white marks come before black lines in the sticker. A stand-in test refuses a sticker whose elements name another layer, as the tablet does, and a Draw on "Panels" still lands there.
- [x] The box is moved, never resized: a stand-in test fails if `resizeLassoRect` gets a width or height other than the box's own.
- [x] When a step is refused before the sticker is on the page, the Draw takes today's route. When the sticker is on the page but cannot be placed, it is taken away with `deleteLassoElements` and the Draw takes today's route.
- [x] The Draw's report in `src/plan.ts` says which way it went, for example `undo: 'works' | 'refused' | 'lost' | 'clears'`. The plugin closes only after `works`, as today after a Draw. Otherwise the page stays open with a plain sentence from `src/plan.ts`, such as "The panels are drawn, but undo can't take them away."
- [x] The device log has one `CPTIME` line saying which way the Draw went and why, and the times of `convertElement2Sticker` and `insertSticker`. The per-line log of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] is written on both ways.
- [x] A stand-in Supernote for jest (`__tests__/draw.test.ts`, following supernote-composition-guides) with layers, an open layer, a lasso, a sticker file and an undo list. Tests: one Draw is one undo step and an earlier stroke stays undoable; the sticker way calls none of `insertElements`, `reloadFile`, `deleteElements`, `deletePageElements`, `insertPageElements` or `batchUpdatePageElements`; the lines land on the chosen layer and the user's layer is open again; a Draw with a planned clear takes today's route; each refused step falls back and the page keeps its sentence.
- [x] Breaking the route once, for example with a `reloadFile` at the end, makes a test fail. Tried once, put back, written in Notes.
- [x] The steps of [[TST-0005-Undo-A-Drawing-On-Device]] are rewritten for the main page (they still name "Draw a layout" and "Old panels: Replace", which are gone).
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- The reference is the owner's own supernote-composition-guides `src/supernote.ts` (`writeSticker`, `placeSticker`, `drawThroughFile`, `drawGuideLines`) and its `__tests__/draw.test.ts`. It may be copied; it is not named in the code, comments or screen texts. None of the siblings' tablet checks has been walked, so the route is unproven on the tablet.
- Land step 1 of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] first. Both tasks change `drawPlan`.
- Breaking the route, tried on 2026-12-20: a `reloadFile` added at the end of the sticker way in `drawPlan` made 7 tests of `__tests__/draw.test.ts` fail (the undo steps were gone). It was put back, and all 30 pass.
- `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts` and `src/DropDown.tsx` are shared with Composition Guides and must stay byte-identical. This task should not need to touch them.

## Outcome
Built on 2026-12-20; not yet run on a tablet ([[TST-0005-Undo-A-Drawing-On-Device]] is rewritten for the main page and waits for [[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]).

- A Draw with no planned clear now goes on the page as one sticker in `drawPlan` (`src/supernote.ts`), with no `reloadFile`. The plugin closes only then. Every other Draw goes in by the note's file as before, and the page stays open with a sentence saying why undo can't take it away.
- The report has `undo` ('works', 'clears', 'layers', 'strokes', 'refused' or 'lost'), `refusedStep`, `lassoHeld` and `leftOnLayer`. The sentences and the rules live in `src/plan.ts`, under "A Draw that one undo takes away".
- The box goes where the lines read back from the selection say, so the lines land exactly where planned. When they cannot be read back, the box's middle goes on the planned lines' middle. The box keeps its width and height either way.
- When no selection box comes after 10 asks 200 ms apart, the sticker is sent once more. When neither brings a box, the page says the new lines may be in the wrong place and that undo takes them away (`undo: 'lost'`). Nothing more is drawn.
- Log: one `CPTIME draw: route …` line per Draw, `CPTIME sticker: box …`, `CPTIME layer: opened …` and the call times of `convertElement2Sticker` and `insertSticker`.
- Tests: `__tests__/draw.test.ts` (stand-in Supernote, 30 tests) and `__tests__/undo.test.ts` (the rules in `plan.ts`, 12 tests). `__tests__/drawPlan.test.ts` now refuses the sticker file, so it keeps testing the file way. `npm test`: 19 suites, 398 tests, all pass.

## Device check moved
On 2026-12-30 the link to TST-0005 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
