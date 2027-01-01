---
type: "[[test]]"
id: TST-0003
title: "Pick a panel on a Supernote"
status: retired
owner: user:owner
created: 2026-12-17
updated: 2026-12-19
source: ["Chat, 2026-12-17"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button, then Action row"
command: ""
last_verified: ""
covers: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
issues: []
tasks: ["[[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]]", "[[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]", "[[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
---

# Pick a panel on a Supernote

Retired on 2026-12-19, before it was walked. [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] removes the Action row, the picker page and Next that these steps use. The main page is checked by [[TST-0006-One-Main-Page-On-Device]].

## Purpose
The picker finds the panel a user taps on a picture of the page, and Split and Clear work from that panel and the ticked layers, on the owner's Supernote. The run records which device call fails, if any, and what the log says about the picture and the taps.

## Setup
Work on a COPY of a note, because Clear removes drawing. The latest build is in `MyStyle` (`npm run install:device`) and installed under Settings, Apps, Plugins. The copy has a page with a few panels drawn by this plugin, a template box with one panel, freehand strokes inside a panel, and strokes on Main Layer and on another layer. The Supernote is on USB, so the log can be read afterwards (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
1. Tap "Comic panels" in the toolbar. Read the Action row.
2. Tap Split. Tap a panel this plugin drew, then tap it again.
3. Tap the panel that comes from the template, tap Next, and read the line at the top. Tap ‹.
4. Open the Panel layers list and untick the layer of the picked panel. Go back to the picture, then tick the layer again.
5. Pick a panel this plugin drew, tap Next, pick Split, Side by side, Half, and tap "Split panel".
6. Lasso the border of a panel this plugin drew, and tap the lasso button "Panel".
7. Pick a panel with drawing inside it, tap Next, then Clear. Read the layers listed and the counts.
8. On that Clear screen, untick every layer in the list of layers to clear.
9. Tick one layer, leave "Across the border" on Keep and tap "Clear N items". Then tap ‹.
10. Draw a stroke across a panel border. Open Clear on the same panel, set "Across the border" to Remove too, read the number on the button, and tap it.
11. Tap one panel on the picture, then tap another.
12. Close the note, open it again, and read the log.
13. Open a note with real-time recognition and tap "Comic panels".
14. In a normal note, open the picker. Tap a panel that was not tapped before, and tap it a second time at once, before it shades.

## Expect
1. The Action row shows Draw a layout, Split and Clear.
2. The picker opens with nothing picked. The panel shades in its real shape, and the second tap removes the shading.
3. The screen says Comic Panels did not draw this panel, and "Split panel" is off. ‹ brings the picture back with the panel still picked.
4. The list stays open while ticking. Back on the picture the panel is no longer shaded, a sentence says why, and Next is off. Once the layer is ticked again the panel is shaded again. The plugin does not read the page again for this.
5. The panel becomes two panels side by side. The old panel's lines are gone, not lying under the new ones. The outer edges are where they were, and the drawing inside is still there.
6. The picker opens with the lassoed panel picked.
7. The layers that hold drawing in the panel are listed with counts such as "34 inside, 2 across the border". One is ticked: the layer you were on, if it has drawing inside, else the layer with the most. The screen says how many items it keeps.
8. The screen asks the user to tick a layer, and nothing is deleted.
9. The button names the number to remove. The drawing in the ticked layers inside the panel is gone, and the screen says how many. The panel's border and the strokes across the border are still there. ‹ reads the page again and shows the new picture.
10. The crossing stroke is gone. The border lines are still there.
11. The pick moves: only the second panel is shaded.
12. The page is as it was left. The log has CPTIME lines for the picture, the taps, the split and the clear.
13. The screen says the note has no layers. Nothing is changed.
14. "Looking for the panel…" shows at once after the first tap. The panel ends up shaded: the second tap neither picks nor unpicks.

## Not this check
The shapes, counts and sorting rules are checked on the Mac by the unit tests of the feature. Whether Undo brings a clear back is not known and is not promised.

## Evidence (fill after running)
-
