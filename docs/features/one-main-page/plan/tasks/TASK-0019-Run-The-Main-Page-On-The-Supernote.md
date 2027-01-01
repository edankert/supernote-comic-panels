---
type: "[[task]]"
id: TASK-0019
title: "Run the main page on the Supernote"
status: superseded
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, on starting from the panels that are on the page", "Chat, 2026-12-19, answering the proposal and its four questions (cockpit card 3c062a377c4a)"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: ["[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]","[[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]","[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]"]
blocks: []
related: ["[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]]"]
tests: ["[[TST-0006-One-Main-Page-On-Device]]","[[TST-0004-Template-Read-Natively-On-Device]]"]
supersedes: ["[[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]]"]
superseded_by: "[[TASK-0066-The-Split-And-Edit-Pages-Go]]"
---

# Run the main page on the Supernote

The owner installs the build and walks [[TST-0006-One-Main-Page-On-Device]] on a copy of a note. This task takes over [[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]], whose picker pages this feature removes. It also walks [[TST-0004-Template-Read-Natively-On-Device]], the native template read, which that task was to walk.

## Definition of Done
- [~] Every step of [[TST-0006-One-Main-Page-On-Device]] and [[TST-0004-Template-Read-Natively-On-Device]] has a result in its evidence section. Superseded by [[TASK-0066-The-Split-And-Edit-Pages-Go]]: the pages it walked are gone.
- [~] [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] and [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] are updated with what the run showed, including whether a grey edge stays beside a white mark. Superseded: what the Supernote showed since is in the two risk notes.
- [~] The owner is told the new version of the plugin. Done for 0.0.9 (below); tell him again if a later build replaces it. Superseded: the owner is told the version at every install.
- [~] The page fits the A5 X2 without scrolling. Moved here from [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]. Superseded by TASK-0167 and TASK-0168, which fit the working page to each window.
- [~] The four buttons of the selection row (Split, Merge, Clear drawing, Undo last change) and the count fit on one line on the A5 X2. Superseded: the selection row is gone, the buttons are in the toolbar.
- [~] The white marks end where the border ends. The device may draw a white line with square, round or flat ends; the marks stop half their width short of each end, which suits square and round ends ([[TASK-0016-Rules-For-Planned-Splits-And-Merges]]). Check the ends of the marks over a template border and over a border this plugin drew. Superseded by TASK-0172 and TASK-0174, which set the width of white marks.
- [~] The white marks line up with the picture: the mark lies over the border the picture showed, with no grey edge beside it ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]). The width is measured from the 4 px cell map, so it may be up to 4 px too wide on each side. Superseded by TASK-0172 and TASK-0174.
- [~] A split and a merge of a panel this plugin drew leave no old line under the new ones, and the read-back finds the new lines ([[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]). Check on the picture and on the note after Draw, and read the `CPTIME` lines for the read-back. A split or merge of a template panel still gets white marks. Superseded by [[TASK-0066-The-Split-And-Edit-Pages-Go]].
- [~] Draw takes an acceptable time with many lines. It puts in all lines and marks with one `insertElements` and deletes all planned clears with one `deleteElements`. Read the `CPTIME draw:` lines in the log for the time of each call. Superseded by TASK-0085, which measured Draw and presses on the Supernote.

## Steps
1. `npm run install:device` with the Supernote on USB, then Settings, Apps, Plugins, Select Plugin Package.
2. Restart the Supernote so no template is cached, and walk [[TST-0004-Template-Read-Natively-On-Device]].
3. Walk [[TST-0006-One-Main-Page-On-Device]] on a copy of a note.
4. Write the evidence, update the risks and tell the owner the new version.

## Notes
Open until the owner runs it. The log is read with `adb logcat -d -s ReactNativeJS | grep CPTIME`.

## Where it stands (2026-12-20)
Version 0.0.10 is the one to walk. It is in `MyStyle` on the Supernote, copied by `npm run install:device` on 2026-12-20, and replaces 0.0.9. The owner has not yet selected the package or walked anything on it. The first thing to do on the tablet is open the plugin on page 16 of the Sketchbook note, so the "CPTIME on page:" lines of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] are logged; the "CPTIME plan:" lines are logged at the first Draw. What 0.0.10 adds is in [[CHG-20261220-Version-0-0-10-Layer-Drop-Down-Split-Reset-Margins-Sticker]]. This task stays `backlog` until the walk.

## Where it stood (2026-12-19)
Version 0.0.9 is the one to walk. It is in `MyStyle` on the Supernote, copied by `npm run install:device` on 2026-12-19, and replaces 0.0.8, which the owner never walked. The difference: a split or merge of a panel this plugin drew now takes the old border lines off the note and draws the new panels whole ([[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]). It waits for the owner to select the package (Settings, Apps, Plugins, Select Plugin Package), to walk [[TST-0006-One-Main-Page-On-Device]] first, and then [[TST-0004-Template-Read-Natively-On-Device]]. Nothing has been walked on the tablet. This task stays `backlog` until he does.

**2026-12-20.** The owner used 0.0.9 on the tablet informally, without walking the device checks, and reported four points:
1. The new lines reach past the edges of the split panels. A screenshot shows the white mark over the old border is about twice the planned size and nibbles the new black lines: [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]].
2. Undo does not work: [[FEAT-0003-Undo-A-Drawing-With-One-Tap]], now active work.
3. The Layer row should be a drop-down ([[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]]), and Panel layers needs a better control ([[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]], options for the owner).
4. A comic cannot be started on an empty page ([[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]], options for the owner).

The next build, 0.0.10, carries the log lines of TASK-0021: every planned line at Draw, and every element with this plugin's tag when the main page opens. The walk of [[TST-0006-One-Main-Page-On-Device]] should use 0.0.10 or later and read those lines.

## What was done
- [[TASK-0016-Rules-For-Planned-Splits-And-Merges]]: the rules for planned splits and merges (`src/edits.ts`): Split in four ways, Merge, the empty page as one panel, white marks sized from the border, the panel finder counting planned lines.
- [[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]: `drawPlan` in `src/supernote.ts`: recount every planned clear, then one delete, one insert, one reload.
- [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]: the screens. One main page, a Split page and a Clear page. The Action row, Next, the "Pick a panel" page, the panel screen, "Draw a layout" as its own screen, "Old panels: Replace" and Split's deletion of old lines are gone.
- Checks run on 2026-12-19 (after [[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]): `npm test` 17 suites, 339 passed, 0 failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` clean; `cmp` finds the six shared files identical with supernote-composition-guides.

## What is next
1. The owner selects the 0.0.9 package, restarts the Supernote so no template is cached, and walks [[TST-0006-One-Main-Page-On-Device]], then [[TST-0004-Template-Read-Natively-On-Device]], on a copy of a note.
2. Write each step's result in the evidence section of each test, and tick the boxes above that the walk settles.
3. Update [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] and [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] with what the run showed.
4. When both tests have their evidence, set this task `done`, then [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] moves to review.

## Approaches set aside
- "Old panels: Replace", and deleting the border of a template or of the user's own drawing. Both are gone; white marks hide those borders. For panels this plugin drew, the other way was decided on 2026-12-19: the old lines are deleted and redrawn ([[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]), only after the new lines are found on the page.
- The quick answer from this plugin's own lines (`ownAt`, `ownPanels`). After a split those four lines still form the old rectangle, so a tap would select the old panel. Every tap is now answered by `src/edits.ts`.
- Several `deleteElements` calls for several planned clears. A delete shifts the numbers of the items after it, so a second call would remove the wrong items. All clears go in one call.
- Taking old lines away with the lasso so undo can bring them back ([[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]). It was cancelled on the belief that nothing is deleted any more, which stopped being true with TASK-0020; it is back in the parking lot. Draw deletes own lines with `deleteElements` and `reloadFile` for now.
- A Margin row on the main page. The empty page uses 120 px; the Split page shows Margin only when the empty page is selected.

## Decisions
> Required since 2026-12-19: the work starts from the panels that are already on the page, selected as on the composition screen. Templates are supported. White marks and black lines are laid over the page to split a panel. There are more ways to split, and several panels can be merged into one. The main page shows the layout in use and is the only one with Draw. The proposal had to review the options.

> Decided 2026-12-19, on the proposal and its four questions (cockpit card 3c062a377c4a): everything goes into the first build.

> Decided 2026-12-19, question 1 of card 3c062a377c4a (Redraw own panels): this plugin's border lines are deleted and drawn again, and white marks are for template panels. L shaped panels are allowed too. Where an L shape is only possible with white marks, those unusual panels alone use them.

> Decided 2026-12-19, question 2: L shapes are allowed, as proposed.

> Decided 2026-12-19, question 3: at Draw, as proposed.

> Decided 2026-12-19, question 4: all of the options.

Rules from the project that still hold: the version rises by its last number only, through `npm run install:device` (decided 2026-12-17); other plugins are named only in notes under `docs/` (decided 2026-12-12); never write "shape tool", the Supernote's feature is "Smart Straight Line".
