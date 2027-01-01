---
type: "[[plan]]"
title: "One main page plan"
status: superseded
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, about one main page", "Cockpit card 3c062a377c4a, 2026-12-19, the proposal and its four questions"]
implements: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
related: []
---

# One main page plan

## Delivery sequence
1. The rules of planned changes, pure and unit-tested in `src/plan.ts` and `src/layouts.ts`: the four ways to split, merge, the empty-page panel, the walls with planned lines and marks, and the template border's thickness ([[TASK-0016-Rules-For-Planned-Splits-And-Merges]]).
2. The device side in `src/supernote.ts`: Draw runs the planned clears, puts in the black lines and the white marks, and closes ([[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]).
3. The main page, the Split page and the Clear page in `App.tsx`, with screen tests against a stand-in Supernote ([[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]).
4. Install the build and walk the device check with the owner on a copy of a note ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]], [[TST-0006-One-Main-Page-On-Device]]). This run also walks [[TST-0004-Template-Read-Natively-On-Device]], which the superseded [[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]] was to walk.
5. After the first walk of 0.0.9 (2026-12-20): [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] puts log lines into build 0.0.10 and then fixes the white marks, and [[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]] turns the Layer row into a drop-down. The two can be built at the same time: TASK-0021 changes `drawPlan` in `src/supernote.ts` and the log texts in `src/plan.ts`; TASK-0022 changes the Layer row in `App.tsx`. Both may touch the main page's opening in `App.tsx`, so the second to land merges with care.
6. After the requests about the Split page (2026-12-20): [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]] takes away the Split button, adds Reset, drops One cut, makes Grid 1 by 1 plan nothing, and fixes where Cut where I tap lands, with log lines and a tablet check. Then [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]] turns the one margin of the empty page into four. Both change `src/SplitPage.tsx`, so they are built one after the other, TASK-0023 first.
7. After the requests about Reset and several cuts (2026-12-20): Reset keeps the chosen way and its settings, an amendment to [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]], built first in its own commit. Then [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]: several cuts with Cut where I tap, each slanted by dragging its ends. Both change `src/SplitPage.tsx`, as does [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]; whichever lands second merges with care.

8. After the requests of 2026-12-20 (after 0.0.11 was installed), in this order: [[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]] (merge lines a pixel off; a defect, found and pinned by a failing unit test first), [[TASK-0028-Margins-Row-Moves-To-The-Main-Page]] (Margins row to the main page), [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] (the empty page's outline and dashed rectangle, which follow the margins on the same page), [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]] (finer gaps, one each way; after [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] is in its final shape, because both change the cut code), then [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]] (border colour). The last four all add rows to the main page in `App.tsx` and `src/plan.ts`, so they go one after the other.
9. After the page-19 measurements and the decisions of 2026-12-20, in this order: the fix of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] (white marks end so their round ends clear the old border's corners), then [[TASK-0031-Border-Width-Offers-Same-As-The-Template]] (split lines as wide as the template border). Both change how a split places lines and marks in `src/edits.ts`, and the mark rule depends on the black line's width, so TASK-0021 goes first. Which template lines count as panel borders waits on a choice in [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]].
10. After R1 was chosen for [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]] (2026-12-20): [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]. Template lines thinner than 4 px or shorter than 48 px stop counting as panel borders, so a ruled, dotted or grid page counts as empty. It changes the shared `src/pixels.ts` and `InkCells.kt`, so supernote-composition-guides TASK-0031 and supernote-perspective-guides TASK-0118 take the same change.
11. After the requests of 2026-12-20 on 0.0.12, in this order: [[TASK-0033-Page-Edge-Shows-On-Every-Page]] (the page's edge shows on every page), [[TASK-0034-Border-Colour-Shows-Grey-Squares]] (Border colour as three grey squares), [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] (the settings in a column beside the picture), then [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]] (Manual cuts: the rename, the marked selected cut, cuts of both directions). The first three change the main page in `App.tsx` one after the other, and the layout moves what the first two add. The fourth changes `src/edits.ts` and `src/SplitPage.tsx` only, so it can be built beside them. None of them touches the files of [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]], which goes on first.

## Dependencies
- **Hard:** step 2 and step 3 need step 1. Step 3 calls Draw from step 2; it can start against the stand-in before step 2 is done. Step 4 needs steps 1 to 3, the owner and his Supernote.
- **Soft:** [[TASK-0015-Border-Width-Picks-From-A-Drop-Down]] (Border width as a drop-down) lands first, because its row moves to the main page. [[TASK-0008-Read-The-Template-In-Native-Code]] (the native template reader) is already in; step 1 measures the border from the same template picture.
- **Shared:** the shared files stay byte-identical with supernote-composition-guides; a change to one copy goes to the other.

## Open questions
- The questions in the feature note, "Open questions": the margin of the empty page (answered 2026-12-20: four margins), when the empty page counts as one panel, and Cut where I tap with several panels.
