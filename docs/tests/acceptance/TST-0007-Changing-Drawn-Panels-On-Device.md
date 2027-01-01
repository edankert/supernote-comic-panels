---
type: "[[test]]"
id: TST-0007
title: "Changing drawn panels on a Supernote"
status: retired
owner: user:owner
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button, then Edit or Split on the main page"
command: ""
last_verified: ""
covers: ["[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"]
issues: []
tasks: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0038-Cuts-Snap-And-Show-Their-Position]]", "[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]", "[[TASK-0040-Border-Style-Changes-Drawn-Borders]]", "[[TASK-0041-Move-Border-With-The-Panel-Across-Following]]", "[[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]", "[[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: changing drawn panels"
after: ["[[TST-0006-One-Main-Page-On-Device]]"]
---

# Changing drawn panels on a Supernote

Retired on 2026-12-22: version 0.0.16 has no Edit or Split page, New panel or Cover gaps, because [[TASK-0066-The-Split-And-Edit-Pages-Go]] took them out, and [[TST-0010-One-Working-Page-On-Device]] checks what stays.

## Purpose
On the owner's Supernote, panels already on the page can be changed: split and merged with slanted sides, cut exactly, removed, restyled, moved, pushed to the page edge, added as a rectangle, and their gaps covered in white. Each change puts on the note exactly what the preview showed. Steps are added as each task of [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] lands; a step whose task is not built yet is skipped.

## Setup
Work on a COPY of a note, because Draw takes lines away. The latest build is installed (`npm run install:device`, then Settings, Apps, Plugins). The copy has two pages: one with a template of comic panels (2 x 2 or 3 rows), and one with panels this plugin drew (Grid 2 by 2) and some sketching across the borders. The Supernote is on USB, so the log can be read afterwards (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
1. On the page this plugin drew, select one panel, Split, Manual, drag one end of a cut to slant it, ‹. Select one half, Split, Grid 2 across, ‹. Draw.
2. Open the plugin again. Select the two halves of the slanted cut, Merge, Draw.
3. Select a panel, Split, Manual. Tap near the middle. Tap + three times. ‹, Draw.
4. Select one template panel, Edit, Remove, Selected panels, ‹. Draw. Then open again, Edit, Remove, All panels, ‹, Draw.
5. Select a template panel and a panel this plugin drew, Edit, Border style, Dark grey, 1.0, ‹, Draw.
6. Select a panel with a neighbour beside it, Edit, Move border, Side Right, + six times, ‹, Draw. Do the same on the template page.
7. Select a panel beside the margin, Edit, To page edge, Side Top, ‹, Draw.
8. With no panel selected, Edit, New panel, drag a rectangle across two template panels, ‹, Draw.
9. Pick the top layer in the Layer row. Edit, Cover gaps, Whole page, ‹, Draw. Then pick a lower layer and choose Cover gaps again.
10. After any one Draw that cleared nothing, tap the Supernote's undo once.

## Expect
- Step 1: the new cut follows the slant, and its ends meet the slanted line with no gap.
- Step 2: the panel is whole again, with no line left where the slanted cut was.
- Step 3: the cut lands in the middle, and moves 12 px with the three presses; the message line said "in the middle" before the presses.
- Step 4: the template panel's borders are white, with no stub in the gaps. After All panels, the page shows its template as before the plugin ran.
- Step 5: both panels have dark grey borders of the same width, with no trace of the old borders.
- Step 6: the gap moved 24 px and has the same width as before, on both pages; no old border shows.
- Step 7: the panel runs off the top of the page; no stub is left in the gaps beside it.
- Step 8: the new panel is closed, and no old border shows inside it.
- Step 9: the gaps and the margin are clean; strokes that cross a template border still show on the border. With a lower layer, the message line says "Cover gaps hides drawing only from the top layer. Pick the top layer in the Layer row, or move this layer to the top in the Layers panel." and Draw stays off.
- Step 10: the last Draw is taken back in one tap.

## Not this check
- The main page, Split, Merge and Clear as FEAT-0004 built them: [[TST-0006-One-Main-Page-On-Device]].
- Remembering settings ([[FEAT-0006-Remember-Settings-Between-Runs]]) and saving a page's panels ([[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]).
