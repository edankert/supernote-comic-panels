---
type: "[[test]]"
id: TST-0006
title: "One main page on a Supernote"
status: retired
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19: the panel solution does not work well; the plugin is to start from the panels on the page, select them there, and split and merge them with white marks and black lines, templates included", "Cockpit card 3c062a377c4a, 2026-12-19: the proposal is accepted, all of it for the first build"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button and \"Panel\" lasso button"
command: ""
last_verified: ""
covers: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
issues: []
tasks: ["[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels main page"
after: ["[[TST-0004-Template-Read-Natively-On-Device]]"]
---

# One main page on a Supernote

This check now holds only what [[TST-0010-One-Working-Page-On-Device]] does not walk: the Layer and Margins rows, the lasso button "Panel" (gone since 0.0.48), an L-shaped merge, Clear drawing, a narrow gap, the grey border colours, "Same as template" and closing without Draw. Walk TST-0010 first, on the same build (0.0.16 or later).

## Purpose
On the owner's Supernote, the parts of the working page listed above do what the page shows, and the run records which device call fails, if any.

## Setup
Work on a COPY of a note, because Draw can clear drawing. The build is in `MyStyle` (`npm run install:device`) and installed under Settings, Apps, Plugins. The copy has three pages: an empty page; a page with a template of comic panels (the owner's Sketchbook template); and a page with four panels this plugin drew (Grid 2 by 2), freehand strokes inside a panel, and strokes on Main Layer and on another layer. The Supernote is on USB, so the log can be read afterwards (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
1. On the empty page, open Comic panels. Open Page set-up, tap the Layer row, read the list, then tap outside it. Set the Top margin to 200 and go back with ‹.
2. (Gone since 0.0.48: the plugin has no lasso button "Panel", TASK-0155.) On the page with drawn panels, lasso the border of one panel and tap the lasso button "Panel".
3. On the same page, select three of the four panels so that they make an L shape, tap Merge, and Draw. Look closely at the note.
4. Open again. Select a panel with drawing inside, tap Clear drawing, read the layers and counts, leave "Across the border" on Keep, tap ‹, and Draw.
5. On the empty page, set both Gaps to 12 px and Border width to 1.0, then press "Vertical line" and tap halfway across. Set Border width to 0.2, add the line again, and Draw. Open again, select both panels, tap Merge, and Draw. Set both Gaps back to 48 px.
6. On the page with drawn panels, tap the dark grey square of Border colour, add a line in one panel, and Draw. Do the same in another panel with the light grey square. Open again, select the two dark grey halves, tap Merge, and Draw. Set Border colour back to Black.
7. On the template page, choose "Same as template" in the Border width row. Select a template panel, press "Vertical line", tap inside it, and Draw. Open again and read the Border width box. Then add a line in a panel this plugin drew, read the message line, and close with ✕. Set Border width back to 0.5.
8. Open the plugin, add a line, and close with ✕.
9. Read the log.

## Expect
1. The list shows the page's layers, top layer first, then "New layer: Panels" (or "Panels 2" when the page has a layer called Panels). The tap outside changes nothing. The dashed rectangle on the picture starts 200 px from the top edge.
2. (Gone since 0.0.48.) The working page opens with the lassoed panel selected.
3. The preview shows the joined L-shaped outline. After Draw no old line lies under a new one, there is no white mark over a side this plugin drew, and the user's strokes are untouched.
4. The list page shows counts such as "34 inside, 2 across the border", and the panel then shows the number to remove. After Draw the panel's drawing in the ticked layers is gone and the strokes across the border stay.
5. With Border width 1.0 the page says the gap is too narrow and plans nothing. With 0.2 the two lines do not touch on the note, each panel can be selected on its own, and the merge takes both lines away.
6. The three colour squares can be told apart on the e-ink screen. The new lines are in the chosen grey, the grey panels are found again, and the merge leaves one panel with a dark grey outline. Whether light grey is clear enough is written in the evidence.
7. The new line is as wide as the template panel's borders (the thinner where they differ), with no stub of the old border and no white past a line. The box still shows "Same as template" on the next opening. On the panel this plugin drew, the message line names the width used.
8. The note is as it was.
9. The log has CPTIME lines for the picture, the taps, the clears and the Draws.

## Not this check
The split and merge geometry, the walls and the sentences are checked on the Mac ([[TST-0001-Unit-Tests]]). Lines, grips, Grid, Layout, Start again and template panels are [[TST-0010-One-Working-Page-On-Device]]. The native template read is [[TST-0004-Template-Read-Natively-On-Device]].

## Evidence (fill after running)
-

## Retired
Retired on 2026-12-30, never walked in full. The main page, Split page and Edit page it walks are gone. The working page is walked by [[TST-0010-One-Working-Page-On-Device]].
