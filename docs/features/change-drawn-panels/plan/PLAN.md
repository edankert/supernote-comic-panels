---
type: "[[plan]]"
title: "Change panels after they are drawn plan"
status: superseded
owner: user:owner
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, answer on the ten ranked items of REF-0001"]
implements: ["[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"]
related: ["[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]"]
---

# Change panels after they are drawn plan

## Delivery sequence
All eight steps were built. [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] then replaced the Edit page: only step 1 is still open, for its tablet check.

1. [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] (L): the panel model gains four-sided panels with slanted sides drawn by this plugin. Split (Grid, Layout, Manual) and Merge work on them. Files: `src/edits.ts`, `src/plan.ts` (sentences), `src/SplitPage.tsx` (handles slide along a slanted side), tests.
2. [[TASK-0038-Cuts-Snap-And-Show-Their-Position]] (M): Manual cuts snap, and the selected cut's position is a number with − and +. Files: `src/edits.ts` (pure snapping), `src/SplitPage.tsx`, `src/plan.ts`. Can be built beside step 1.
3. [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]] (M): the Edit button and the Edit page (`src/EditPage.tsx`, new), the Change drop-down, Remove with "Selected panels" and "All panels". Two helpers for every later step: `takeStretch` (take one stretch of this plugin's line away and plan the rest of it again) and `coverStretch` (a white mark over one stretch of a template or user border, ends placed by `markAlong`'s rules). The kinds of planned change, `planCounts` and the main page's "planned" line learn the new kinds.
4. [[TASK-0040-Border-Style-Changes-Drawn-Borders]] (S): Border style on the Edit page.
5. [[TASK-0041-Move-Border-With-The-Panel-Across-Following]] (L): Move border, with the panel across the gap following.
6. [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]] (M): To page edge.
7. [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]] (M): New panel.
8. [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]] (M): Cover gaps; its device probe can ship in an earlier build.
9. After each step that changes the screen: install a build (`npm run install:device`), tell the owner the version, and add its steps to [[TST-0007-Changing-Drawn-Panels-On-Device]].

## Dependencies
- **Hard:** steps 4 to 8 need step 3 (the Edit page and the two helpers). Step 5 needs steps 1 and 2. Step 6 needs step 1.
- **Soft:** step 7 uses step 2's snapping; without it the rectangle does not snap. Step 2 may land before or after step 1; both change Manual's code in `src/edits.ts`.
- **Outside this feature:** FEAT-0004's tasks still wait on the owner's tablet walk. This feature changes the code they built (Split, Merge, the Split page), so a defect his walk finds is fixed first under its FEAT-0004 task, before the next step here starts.
- **Shared files:** none planned. `cmp` against Composition Guides stays clean after every step.

## Open questions
- None blocks the work. Each task note lists its assumptions under "Assumptions the owner can overrule". The two with the most effect: Move border refuses when the panel across the gap is longer or shorter than the moved side ([[TASK-0041-Move-Border-With-The-Panel-Across-Following]]), and Cover gaps leaves strokes that cross a template border visible on that border ([[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]).
