---
type: "[[task]]"
id: TASK-0089
title: "Draw checks that its lines landed on the chosen layer, and says so when they did not"
status: done
phase:
owner: unassigned
created: 2026-12-23
updated: 2026-12-27
source: ["Chat, 2026-12-23, version 0.0.20 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]", "[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]", "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw checks that its lines landed on the chosen layer, and says so when they did not

After this task, Draw never says it drew on a layer the lines are not on. When the lines land on another layer than the one chosen in Page set-up, the page names the layer they are on and points to the Supernote's undo. Draw takes nothing away to repair it.

> [!note] Reported — 2026-12-23, version 0.0.20 on the Supernote
> After the first Draw on a page the panels were not on the layer Panels. After a second opening and Draw, the changed panels were on it.

## What the tablet's log shows
The log is the CPTIME lines of the plugin, read with `adb logcat -d -s ReactNativeJS`. The first Draw, at 14:54, was on a page with no lines of this plugin and only Main Layer. Page set-up said "New layer: Panels, Template".

- `draw: getLayers: ok, 2 items` (Background Layer and Main Layer).
- `draw: convertElement2Sticker 52: ok`, then `draw: insertLayer 1: ok`.
- `draw: setLassoBoxState 2: No lasso action has been performed. Cannot call the API! (code 904)`. No selection was open, so this is the normal answer.
- `draw: modifyLayers, open 1: ok, 2 items`, then `layer: opened 1, waiting 1000 ms for the note to load`.
- `draw: insertSticker: ok`, a selection box came at the second ask, and `draw: getLassoElements, the new lines: ok, 52 items`.
- `draw: modifyLayers, open 0: ok, 2 items`, then `route sticker, undo works ... outcome drawn, 52 inserted`.
- The page said "Drew 52 lines on Panels." It was not true.
- At 15:00 the plugin opened again and read every one of the 52 lines as `layerNum 0`: they are on Main Layer. The template step at 14:54:15 already found them there (`picture keeps 0, clears layers [0,1]`), so the lines landed on Main Layer and did not move later.

The second Draw, at 15:01, found 3 layers. The old lines lay on Main Layer and the chosen layer was Panels, so Draw went the file way (`route file, undo layers`): `insertElements 8` named layer 1, `reloadFile`, and `deleteElements old lines 4` after the read-back. Those 8 lines are on Panels.

## Why the lines went to Main Layer
**Likely, not proven:** the note open on the screen did not know the layer that `insertLayer` had just made, so `modifyLayers` could not open it, and the sticker landed on the layer that was open, Main Layer.
- A sticker lands on the open layer, whatever layer its elements name (supernote-plugins-common REF-0004, "Undo").
- `insertLayer` and `modifyLayers` are calls on the note's file (`PluginFileAPI`). The library's own comment on `modifyLayers` says "non-existent layers are ignored" (`sn-plugin-lib` 0.2.5, `src/sdk/PluginFileAPI.ts`).
- [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] already listed this as not known: "Whether the open note can open that layer with `modifyLayers` without a `reloadFile` is not known."
- **The wait was not too short.** The sticker was placed and its box came, so the note had finished loading. A sticker sent while the note loads is dropped, with no box (REF-0004).
- **The "2 items" proves nothing.** `modifyLayers` answered a list of 2 both times, once when the page had 2 layers in the file and once when it had 3. It hands back the 2 layers Draw sent, not the page's layers.
- **Disagreement with the common notes.** supernote-plugins-common REF-0019, "11. Layers", says "`insertLayer` needs no reload when `modifyLayers` follows." This log contradicts it for a layer made in the same Draw. REF-0002 says `modifyLayers` "works and makes the layer current"; that was seen with a layer that already existed.

**What would settle it (one button in the measuring plugin, described here, not built).** On a page with only Main Layer open: `insertLayer` 1 "Probe" with `isCurrentLayer: false`; `getLayers` and log each layer's `isCurrentLayer`; `modifyLayers` opening layer 1, logging its whole answer; wait 1 s; `getLayers` again; put in one tagged line as a sticker; `getLassoElements` and log each item's `layerNum`; close the selection; save; `getElements` and log the line's `layerNum`. Run it three ways on three pages: (a) as above; (b) with `reloadFile` and a wait of 1.5 s between `insertLayer` and `modifyLayers`; (c) with `insertLayer` and `isCurrentLayer: true` and no `modifyLayers`. Read the note app's own lines too: `adb logcat -d | grep -E "loadNoteData|isLoadNoteDateFinish|getStickerToLayer|RedoUndoStack"`. The answer says which of (a), (b) or (c) lands the line on the new layer, and whether `getLassoElements` gives the real layer of a sticker's lines or the layer 0 the sticker file names.

## What Draw does now
- After the sticker is placed, Draw checks the layer of each new line. It reads the layer from the lines the selection holds (`getLassoElements`). A sticker's lines all name layer 0 in the sticker file, so a 0 there cannot tell where they landed when the chosen layer is another one. Then, and when the selection gave no layer, Draw reads the page once more after its save (`getElements`) and finds each new line by its tag.
- When the lines are on another layer, the page says so plainly, for example: "The 52 new lines went onto Main Layer, not onto Panels. Close this screen and tap the Supernote's undo to take them away, then open Comic Panels and draw them again." The plugin stays open, nothing is deleted, and Draw as Template makes no template from them.
- When Draw cannot tell the layer, the page says that too, and the plugin stays open.
- A constant `NEW_LAYER_BY_FILE` in `src/supernote.ts` is off. Turned on, a Draw that has to make its layer goes the file way, as the second Draw did, and lands on the new layer. Its cost: the Supernote's undo cannot take that Draw away, and `insertElements` with `reloadFile` removes every hidden stroke of the page, so the user's partly erased strokes vanish ([[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]). Whether to turn it on is still to be decided; the measurement above may give a way that keeps undo instead.
- What Draw may delete is unchanged: no new delete, the lasso still holds exactly the old lines, and the read-back still comes before any delete.

## Draw opens a new layer with insertLayer itself (2026-12-27)
Decided 2026-12-27: all other plugins, Drawing Guides too, get this change as well, the first way together with the check, and the common plugin project documents it.

- A Draw that makes its layer and goes as one sticker calls `insertLayer` with `isCurrentLayer: true` and sends no `modifyLayers` to open it. It waits `LAYER_LOAD_MS` (1 s), reads `getLayers`, and puts the sticker in only when the new layer is the open one.
- When it is not, Draw opens it once with `modifyLayers`, waits and reads again. When it is still not open, no sticker is sent and Draw goes the file way, as it does today when the Supernote refuses to open a layer.
- Every way out after `insertLayer` opens the user's layer again, also an error, and not inside the first second after `insertLayer`.
- A selection the user left open is now closed before `insertLayer`, because `insertLayer` now changes the open layer.
- A Draw on a layer that exists keeps its calls. The check after the sticker (`checkLanding`) stays. `NEW_LAYER_BY_FILE` stays off. A Draw that takes the file way still calls `insertLayer` with `isCurrentLayer: false`.

## Definition of Done
- [x] The stand-in Supernote behaves as the probe measured it (a `modifyLayers` sent within 135 ms of `insertLayer` is written over), and a test of a Draw onto a new layer fails on the code from before this change and passes after it.
- [x] Tests: the new layer, the existing layer, a new layer that does not open, and a failure after `insertLayer` that puts the user back on their layer.
- [x] On the Supernote: on a page without the plugin's layer, a Draw puts its lines on the new layer, and undo is tried by hand (step 24 of [[TST-0010-One-Working-Page-On-Device]]). Seen 2026-12-30, 1.0.0 (versionCode 58): the log at 08:01 shows the new layer made and 23 new lines on it, the chosen one. Test 1 passed: two taps on undo removed the panels, and a third went back to the Background Layer.

## Outcome of the 2026-12-27 change
Built in `src/supernote.ts` (`openedNewLayer`, `isOpenLayer`, `drawPlan`, `runDrawPlan`), not yet run on a Supernote. Four of the new tests in `__tests__/draw.test.ts` failed on the code from before the change and pass after it. A layer that does not open uses the sentence Draw already has for a refused step of the way that keeps undo, because `src/plan.ts` was being changed by another session. The progress text and its time estimate are unchanged: the new way waits the same 1 s and makes one call fewer.
- [x] A test with the stand-in Supernote that answers as the tablet did (a layer made by `insertLayer` cannot be opened, the sticker lands on Main Layer) failed before the change: Draw said "drawn" on Panels.
- [x] The same test now ends with the lines reported on Main Layer, the plugin staying open, a sentence that names Main Layer and undo, no template, and no delete call.
- [x] Tests: the check reads the layer from the selection when it names the chosen layer, reads the page when it does not, and says so when neither tells; `NEW_LAYER_BY_FILE` on sends a Draw with a new layer the file way.
- [x] `npm test`, `npx tsc --noEmit`, the linter, both `cmp` sets and `validate-docs.sh` pass.
- [x] On the Supernote: the new step of [[TST-0010-One-Working-Page-On-Device]] has a result. Same check as the box under Definition of Done. Result in the release ledger, 2026-12-30.

## Notes
- **2026-12-27, waits for measurements in the probe project:** comment 3 on 0.0.35 requires that the first Draw already lands on the layer Panels. Comment 15 reports the same for the first guide of Drawing Guides and its layer. Saving a template and drawing on a new layer are measured in the probe project at the same time. The comments are on [[REF-0004-Owners-15-Comments-On-Version-0-0-35]].
- **Answered by the probe project (2026-12-27, test note 20 of supernote-event-probe, A5 X2, 0.0.36).** The cause is confirmed: the note app writes its old list of layers back 100 to 135 ms after `insertLayer` has answered, and a `modifyLayers` sent before that can be lost although it answers success. Two ways put the sticker on the new layer: (1) `insertLayer` with `isCurrentLayer: true` and no `modifyLayers` (2 of 2 pages, sticker 1.1 s after `insertLayer`); (2) a wait of 250 ms or more before `modifyLayers` (8 of 8 pages, also with 500 strokes on the page). Read `getLayers` before the sticker either way. Undo takes two taps after way 2: the first takes the drawing, the second opens the former layer again, and the new layer stays. The probe put in one line per page, not a whole drawing. The full facts are in supernote-plugins-common REF-0002. No code of this plugin was changed for it yet.
- Files: `src/supernote.ts` (`drawPlan`, `placeSticker`, `checkLanding`), `src/plan.ts` (the report's fields `landedOn` and `landing`, the sentences, `closesAfterDrawPlan`, the log line), `src/template.ts` (`templateMayFollow`), `__tests__/draw.test.ts`.
- `CLAUDE.md` should gain one sentence after "When an old line has moved, Draw changes nothing": "After a sticker, Draw checks the layer of every new line, and when they are on another layer than the chosen one the page names that layer and points to undo; it deletes nothing to repair it." Only the owner's session edits `CLAUDE.md`.
