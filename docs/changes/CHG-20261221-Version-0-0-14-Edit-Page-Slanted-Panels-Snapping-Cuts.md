---
type: "[[change]]"
id: CHG-20261221-Version-0-0-14-Edit-Page-Slanted-Panels-Snapping-Cuts
title: "Version 0.0.14: the Edit page, slanted panels, snapping cuts"
status: merged
owner: user:owner
created: 2026-12-21
updated: 2026-12-21
source: ["The owner, 2026-12-20, on the ten ranked items of REF-0001; his words are quoted in FEAT-0005."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0038-Cuts-Snap-And-Show-Their-Position]]", "[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]", "[[TASK-0040-Border-Style-Changes-Drawn-Borders]]", "[[TASK-0041-Move-Border-With-The-Panel-Across-Following]]", "[[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[CHG-20261221-Version-0-0-15-New-Panel-And-Cover-Gaps]]"]
---

# Version 0.0.14: the Edit page, slanted panels, snapping cuts

## Summary
The main page has a new Edit button, and a panel with slanted sides can now be split and merged. Version 0.0.14 is the first build with this. It was installed on the Supernote on 2026-12-21 and was replaced the same day by 0.0.15 ([[CHG-20261221-Version-0-0-15-New-Panel-And-Cover-Gaps]]). Nothing in it has been walked on the tablet, so it is proven only by unit, pixel and screen tests.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Slanted panels** ([[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]). A panel with four straight sides, some of them slanted, can be split (Grid, Layout, Manual) and merged when each slanted side is a line this plugin drew. A slanted side from the template or from the user's own drawing is still refused, with a new sentence. A rectangle takes the old code path.
- **Snap and Position** ([[TASK-0038-Cuts-Snap-And-Show-Their-Position]]). Manual on the Split page has two new rows. With Snap on, a tapped cut lands on the middle or a third of the panel, or in line with the gap of the panel beside it, when the tap is within 24 px of it. A dragged end of a slanted cut snaps to the next 15 degrees. Position shows where the selected cut lies, and − and + move it 4 px.
- **Edit page and Remove** ([[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]). The selection row has a fifth button, Edit, which opens the Edit page. Its Change drop-down starts with Remove, which takes the four borders of each selected panel off, or of all panels. This plugin's lines are taken away. A border of the template or of the user's drawing is covered with white marks that run on across the gap, so no stub is left. A Draw that only takes lines away used to do nothing; it now works, with the lasso (so the Supernote's undo brings the lines back) or the file way.
- **Border style** ([[TASK-0040-Border-Style-Changes-Drawn-Borders]]). Gives the four sides of each selected panel a new Border width and colour. This plugin's lines are taken away and drawn again. A template border is covered with white and a new line is drawn on its middle.
- **Move border** ([[TASK-0041-Move-Border-With-The-Panel-Across-Following]]). Moves the border between a panel and the one across the gap, with a round handle on the gap, or − and + for 4 px. A drag snaps with the Snap setting. Level and upright sides only.
- **To page edge** ([[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]]). Pushes one side of a panel out to the edge of the page. A template side runs on as a black line from the edge to 8 px inside the old side.

## Migration
None. A note drawn with an earlier version opens as before.

## Verification
- `npm test` after [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]], the last task in this build: 26 suites, 665 passed, 0 failed. `npx tsc --noEmit` and eslint exit 0. The six files shared with Composition Guides are identical (`cmp`). Checked by the main session on 2026-12-21.
- **Observation, not explained.** Once in the session, one jest suite failed to run in a full pass and passed on two re-runs. The cause is unknown. `__tests__/screen.test.tsx` takes about 78 seconds, so a timeout is one guess, and it is only a guess.
- **Not verified:**
  - Every tablet box of [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] to [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]] is unticked, so each task stays `doing`.
  - A slanted gap cannot be moved: Move border refuses a slanted side with a sentence, and the slanted pixel test box of [[TASK-0041-Move-Border-With-The-Panel-Across-Following]] stays open ("Open" in that note).
  - Remove of "All panels" cannot preview a template border that comes back when a white mark goes, because the picture holds no pixels under the mark.
  - White marks along the new kinds of border stretch add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]. Draw's device calls are still under [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]].
  - Whether the fifth button still fits the selection row on the real window is open ([[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]).
