---
type: "[[test]]"
id: TST-0005
title: "Undo a drawing on a Supernote"
status: retired
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, about undo in Comic Panels and Figure Guides: file the notes, mend nothing yet"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button, Split or Merge on the main page and Draw, then the Supernote's undo and redo"
command: ""
last_verified: ""
covers: ["[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"]
issues: []
tasks: ["[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]", "[[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0003-Pick-A-Panel-On-Device]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
area: "Undo"
after: ["[[TST-0003-Pick-A-Panel-On-Device]]"]
---

# Undo a drawing on a Supernote

## Purpose
Shows on the tablet that one tap on the Supernote's undo takes a whole drawing of panels away, and that the user's earlier strokes can still be undone. It also shows that after a split or merge of panels this plugin drew, a second tap brings the old lines back, and settles what only the tablet can show about the sticker way. It checks [[FEAT-0003-Undo-A-Drawing-With-One-Tap]].

## Setup
The build of [[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]] is installed. Work on a COPY of a note, on an empty page with no template lines. Stay on one page during each step, because the Supernote empties its undo list when the page changes. The page has room for one more layer and no layer called "Panels" yet. The Supernote is on USB, so the log can be read after each step with `adb logcat -d -v time | rg "CPTIME|RedoUndoStack|setUndoState"`; the tablet keeps only the last minute or two.

## Steps
1. On Main Layer, draw one stroke by hand. Tap "Comic panels" in the toolbar. Tap the empty page to select it and tap Split. Choose Grid, 2 across and 2 down, and tap ‹. Leave Layer on "New layer: Panels" and tap Draw. Tap undo once and look. Tap redo. Tap undo twice.
2. Tap redo until everything is back. Open the Layers panel and look at which layer is open.
3. Open the plugin. Select the two top panels and tap Merge, then Draw. Tap undo once and look; tap undo again and look. Tap redo twice.
4. Open the plugin. Select one lower panel, tap Split, choose Grid with Across 2 and Down 1, and tap ‹, then Draw. Tap undo once and look; tap undo again and look. Tap redo twice.
5. Open the plugin. Select the wide top panel and one lower panel that touch, so the merged panel is an L shape. Tap Merge, then Draw. Tap undo once and look; tap undo again and look. Tap redo twice.
6. On the "Panels" layer, draw a stroke by hand inside one panel. Go back to Main Layer. Open the plugin, select that panel, split it, and Draw.
7. On a second empty page, split the whole page 2 across with the widest Border width (2.0) and "Side by side" on 28 px, the narrowest gap that width allows, and Draw. Open the plugin again, split the left panel 2 down with the same gaps and Border width, and Draw. Tap undo once.
8. (Gone since 0.0.48: the plugin has no lasso button "Panel", TASK-0155.) Lasso the border of a panel on "Panels", tap the lasso button "Panel", split the panel, and Draw. Tap undo once.
9. Open the plugin. Select a panel that holds a stroke on Main Layer, plan a split and a Clear drawing of that stroke, and Draw. Read the sentence on the page.
10. Read the log lines for all steps, and copy every "draw:", "lasso:", "layer:" and "sticker:" line into the Evidence.

## Expect
1. The plugin closes after Draw. The first undo takes all the panel lines away and leaves the hand stroke. Redo brings the panels back. The second undo takes the hand stroke away.
2. The open layer is the one that was open before the Draw (Main Layer). The panels are on "Panels".
3. The plugin closes. The first undo takes the new outline of the merged panel away; the second brings the two old top panels back whole. Redo goes the other way.
4. The same as step 3, for the two new panels and the old lower panel.
5. The same as step 3, for the L-shaped outline and the two old panels.
6. The hand stroke on "Panels" is still there after the Draw. The page stays open and says that undo can't take this drawing away, because other lines or drawing lie among the old border lines.
7. The right-hand panel stays whole, and one undo takes the two new panels away.
8. The split works as in step 4, and one undo takes the new panels away.
9. The stroke is removed and the panel is split. The page stays open and says that undo can't take this Draw back, because it removed drawing to clear.
10. Every Draw has one "CPTIME draw: route" line saying whether it went in by sticker or by file, and why. Every sticker Draw has a "CPTIME sticker: box" line saying where the box went.

## What only the tablet can show
Each is recorded in the Evidence from the steps above and the log; none blocks the work.
- Whether `convertElement2Sticker` takes elements that name layer 0 and the sticker lands on the open layer, "Panels" (steps 1 and 2).
- Where `insertSticker` puts the sticker, and whether `getLassoElements` gives back its lines so the box can be placed by them. The "sticker: box" line says "placed by the lines read back" or "placed by its middle" (step 1).
- Whether the lines land exactly where planned after the box is moved, or a pixel or two off (steps 1 and 4).
- Whether `modifyLayers`, to open "Panels" and to go back, leaves the undo list alone, and whether 1000 ms is long enough for the note to load the layer (steps 1 to 3; the `RedoUndoStack` lines).
- Whether `insertLayer`, the first time "Panels" is made, leaves the undo list alone, and whether the open note can open that new layer without a reload (step 1).
- Whether the user's own selection, still open when the Draw starts, has to be closed before `insertSticker`, and whether closing it is an undo step of its own (step 8).
- Whether `deleteLassoElements` is one undo step that brings all the old lines back (steps 3 to 5).
- What `getLassoElements` hands over: `userData`, `numInPage`, `layerNum` (the "lasso:" lines of steps 3 to 5). Without `userData` every such Draw goes in by file.
- Whether every line keeps its tag after the sticker, after undo and after redo (the next Draw's "lasso:" line).
- Whether the lasso round the old lines, which stops short of every other line on the layer, keeps out the neighbour's lines at the narrowest gap and the widest border (step 7).

## Not this check
- Whether the panels look right and Split cuts in the right place: [[TST-0002-Comic-Panels-On-Device]] and [[TST-0003-Pick-A-Panel-On-Device]].
- Clear: it is not part of this feature, and whether undo brings a clear back is not promised.
- The order of the calls and the fallback: the stand-in tests of [[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]] and [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]] check them on the Mac.

## Evidence (fill after running)
- Not run yet.

## Retired
Retired on 2026-12-30, never walked in full. The pages and the Draw it walks changed, and its task [[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]] was cancelled. Undo is looked at in [[TST-0010-One-Working-Page-On-Device]].
