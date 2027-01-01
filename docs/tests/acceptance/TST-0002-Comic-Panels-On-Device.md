---
type: "[[test]]"
id: TST-0002
title: "Comic Panels on a Supernote"
status: retired
owner: user:owner
created: 2026-12-17
updated: 2026-12-19
source: ["Chat, 2026-12-17, the request for a comic panels plugin", "Cockpit card a99d7ab5b8b5, 2026-12-17"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button and \"Panel\" lasso button"
command: ""
last_verified: ""
covers: ["[[FEAT-0001-Comic-Panels-First-Version]]"]
issues: []
tasks: ["[[TASK-0002-Run-It-On-The-Supernote]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
---

# Comic Panels on a Supernote

> Retired 2026-12-19: the screens it walks ("Draw a layout", Old panels, the Action row) are gone. [[TST-0006-One-Main-Page-On-Device]] replaces it.

## Purpose
The first build draws panel layouts, splits a panel and clears a panel on the owner's Supernote, and the run records which device call fails, if any, and how long each step takes.

## Setup
Work on a COPY of a note, because Clear removes drawing. The latest build is in `MyStyle` (`npm run install:device`) and installed under Settings, Apps, Plugins. The copy has a page with some freehand drawing, a few strokes on Main Layer and a few on another layer. The Supernote is on USB, so the log can be read afterwards (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
1. Tap "Comic panels" in the toolbar. Read the screen and open the Layout row.
2. Pick "2 x 2" with the other rows as they start, and tap "Draw panels". Wait for the screen to close.
3. Open the Layers panel. Look at the layer "Panels" and at the page.
4. Tap "Comic panels" again, pick "3 rows" and draw with Old panels on Replace.
5. Draw again with Old panels on Keep, border width 1.0 and a Wide margin.
6. Draw a few strokes of your own on the page. Lasso one panel's border or some strokes inside a panel, tap "Panel", pick Split, Side by side, Half, and tap "Split panel".
7. Split another panel One above the other, at Two thirds.
8. Move one panel's four lines a little with the lasso, then lasso inside it and split it.
9. Lasso inside a panel that has your drawing in it. Tap "Panel", pick Clear. Read the layers listed and the counts.
10. Tick one more layer, leave "Across the border" on Keep and tap "Clear N items".
11. Draw a stroke across a panel border, open Clear again, set "Across the border" to Remove too and read the number on the button. Clear.
12. On a page with a panel from the template only (no drawn border), lasso inside it, pick Clear and read what the screen finds.
13. Lasso a spot outside every panel and the template box, pick Clear.
14. On the page of step 12, ink one border of the panel by hand on another layer, and rule one line inside the panel on Main Layer. Lasso inside, pick Clear and read the counts. Do not clear yet.
15. Close the note, open it again and look at the page. Read the log.
16. Open a note with real-time recognition and tap "Comic panels".
17. Back in the copy of the note, tap "Comic panels" and tap the box of the Border width row. Tap outside the list. Tap the box again and pick 1.5.

## Expect
1. The screen has the rows Layout, Margin, Gap, Border width and Layer, one line of text under each name, and one black "Draw panels" button. There is a ✕ at the left of the title bar and no Cancel button. Each layout in the list has a small drawing of itself.
2. The screen closes. Four panels with equal gaps fill the page inside the margin.
3. A layer "Panels" holds the lines.
4. The four panels are gone and three rows stand in their place. Your own drawing is untouched.
5. Both drawings are on the page. The Old panels row is shown, because the layer holds panels.
6. The panel becomes two side by side panels with the same border width. The outer edges are where they were. What was drawn inside is still there.
7. The panel becomes two panels, one above the other, the upper one two thirds high.
8. The moved panel is still found and split where it now stands.
9. The layers that hold drawing in the panel are listed with counts such as "34 inside, 2 across the border". One layer is ticked: the layer you were on, if it has drawing inside. The screen says how many items it keeps.
10. The button names the number to remove. The drawing in the ticked layers inside the panel is gone and the screen says how many. Strokes across the border and the panel's border are still there.
11. The crossing stroke is gone too. The border lines are still there.
12. Recorded, not judged: whether the panel found from the template is the right one.
13. The screen says no panel was found and nothing was cleared.
14. Recorded, not judged: whether the inked border is counted among the items to clear. The ruled line is named under "Kept" as a panel edge.
15. The page is as it was left. The log has CPTIME lines for the draw, the removal and the clear.
16. The screen says the note has no layers. Nothing is changed.
17. The first tap opens the list of widths over the rows, below the box or above it, with a tick on the current width. No page titled "Border width" opens. The tap outside closes the list and the width stays as it was. The pick closes the list and the box shows 1.5.

## Not this check
The shapes and counts of the layouts and the sorting rules are checked on the Mac by [[TST-0001-Unit-Tests]]. Whether Undo brings a clear back is not known and is not promised.

## Evidence (fill after running)
-
