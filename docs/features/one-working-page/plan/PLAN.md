---
type: "[[plan]]"
title: "One working page plan"
status: done
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22"]
implements: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
related: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"]
---

# One working page plan

## Delivery sequence
Rules first, then the screen. After every step the plugin still builds and works: the Split and Edit pages stay until step 14.

Rules that need no new screen:
1. [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]] (M): the 4 px limit for lines on layers, in the shared `src/panels.ts`.
2. [[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]] (S): the start ticks of Panel layers.
3. [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]] (M): what a new page is, and its area selected at opening.

Rules of lines and of the plan:
4. [[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]] (L): one line on the page cuts every selected panel it crosses.
5. [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]] (L): a slanted border of the template or of the user's own is cut and merged like an own one.
6. [[TASK-0058-Planned-Changes-Keep-What-Was-Asked]] (L): the plan keeps requests and works them out again. The largest piece.
7. [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]] (M): move, slant, snap, readout.
8. [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] (L): the same for borders already drawn.
9. [[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]] (M): Grid, Layout and settings follow the selection.
10. [[TASK-0062-Start-Again-Plans-An-Empty-Page]] (M): Start again.
11. [[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]] (M): the template after Start again.

The screen:
12. [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] (L): line buttons, line selection and grips on the picture.
13. [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] (L): the column, the selection row, Page set-up and the words.
14. [[TASK-0066-The-Split-And-Edit-Pages-Go]] (M): the old pages and dropped rules go; README, `CLAUDE.md`, install, and the tablet walk [[TST-0010-One-Working-Page-On-Device]].

After the owner tried version 0.0.16 (2026-12-22), in either order:
15. [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]] (L): every tap on the plugin's own pages, and opening it, gets faster.
16. [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] (M): the four buttons move from the foot to under the picture.

After the owner tried version 0.0.32 (2026-12-24):
17. [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] (L): the toolbar of icons and the two rows under the picture. It comes between the two tasks of [[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]], whose plan has the order.
18. [[TASK-0100-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets]] (L): no dot shows where two borders meet. It changes the planning rules, not the screen.

After the owner's comments on version 0.0.35 (2026-12-27, [[REF-0004-Owners-15-Comments-On-Version-0-0-35]]). They are built one after another, because they change the same files (`App.tsx`, `src/requests.ts`, `src/edits.ts`, `src/plan.ts`):

19. [[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]] (S): small, and he sees it at once.
20. [[TASK-0102-No-Template-Name-Shows-When-The-Template-Is-Not-Saved]] (S, under [[FEAT-0007-Panels-Become-The-Page-Template]]): small, and only words on the screen.
21. [[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]] (M): it puts two steps together that both exist.
22. [[TASK-0104-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel]] (M): the targets of Snap, which steps 24 and 25 use.
23. [[TASK-0105-An-Outer-Border-Can-Be-Slanted-And-A-Slanted-One-Moved]] (L): it comes before step 25, which moves several outer borders at once.
24. [[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]] (M): the rule for a new line.
25. [[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]] (L): the same rule for a move.
26. [[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]] (L): it needs the rule of step 24, to say what "all panels" means for an empty place.
27. [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] (L): a panel with one side off is found by the rule of step 26.
28. [[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]]: cancelled on 2026-12-27; the plugin writes no log file.
29. [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]] (L): the page edge is the second most common place for a panel side ([[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]), and it needs no answer from the owner.
30. [[TASK-0118-Snap-Shows-That-A-Line-Snapped]] (M): built in a copy beside step 29; the look and the reach were decided on 2026-12-27.
31. [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]] (L): after step 29. Decided 2026-12-27: a grey dashed outline.
32. [[TASK-0119-The-Four-Side-Buttons-Go]] (M): together with step 31. Border off then stands beside Clear drawing. Decided 2026-12-27: the buttons of step 27 go.
33. [[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]] (M): after step 32, because both change the working page.
34. [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] (L): it waits for three measurements on a Supernote.

[[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]] stands under [[FEAT-0007-Panels-Become-The-Page-Template]] and comes after step 33.

[[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]] stands outside this order, under [[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]. It waits for the owner's choice.

## Dependencies
- **Hard:** each task's `depends:`. Steps 1 and 2 can be built side by side. Steps 8, 9 and 10 can be built in any order once step 7 is in; step 8 also needs step 5, and step 10 needs only step 6.
- **Other repos:** step 1 changed the shared `src/panels.ts`, and supernote-composition-guides and supernote-perspective-guides hold the identical file.
- **Soft:** [[TASK-0048-Draw-As-Template-On-The-Main-Page]] is built and waits for its tablet walk ([[TST-0008-Panels-Become-The-Page-Template-On-Device]]). Steps 11 and 13 change the same code, so walk it first if the owner has the tablet at hand.

## Open questions
- Both questions of 2026-12-27 are answered: a setting picked with nothing selected still changes only planned lines, and the plugin writes no log file into MyStyle ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "Open for the owner").
- How long working the plan out takes on the Supernote. Step 6 logs it, and the walk in step 14 reads it ([[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]). An earlier look is worth having: install after step 6 and move a cut on a page with six panels.
- Whether the template reader must keep steep slanted borders. Today it loses an 8 px border from 10° off level or upright, so the panels beside it are found as one. Step 5 can be built before the answer ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]], "Open question for the owner").
