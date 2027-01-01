---
type: "[[task]]"
id: TASK-0023
title: "The Split page edits one pending split, with Reset and no Split button"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, on the Split page and the margins", "Chat, 2026-12-20, on Grid with fewer panels", "Chat, 2026-12-20, after the main session guessed the e-ink screen", "Chat, 2026-12-20, later the same day, on Reset and on several cuts"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]", "[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
superseded_by: "[[TASK-0066-The-Split-And-Edit-Pages-Go]]"
---

# The Split page edits one pending split, with Reset and no Split button

After this task the Split page has no black Split button at the bottom. The preview shows the split as the user changes it, and ‹ goes back and keeps that split as one planned change. A Reset button puts the panel back as it was. The way "One cut" goes, Grid 1 by 1 plans no line, and a tap with Cut where I tap lands where the finger was.

> [!note] Reported — 2026-12-20
> - A tap with Cut where I tap does not land exactly.
> - Required: settings for the four margins of the page.
> - Required: Split and Merge have no button at the bottom that stores the change. The way back is another one, such as a Reset button beside the way buttons.
> - Required: One cut goes, because Grid does the same.
> - Grid 1 by 1 still shows a line in the middle.
> - Lowering the count of Grid gives wrong lines. The e-ink screen is not the cause, because other lines change too.
> - Later the same day, required: Reset works on the selected panel only and leaves the chosen options. A panel can take several cuts, and an end of a cut can be dragged to slant it ([[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]).

The first reports name five things. Four of them are this task; the page margins are [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]].

## Assumptions the owner can overrule
The main session took these decisions on 2026-12-20. They are the reading the words most directly support; the owner can change any of them.
- **Reset, not a store button.** The black Split button at the bottom goes. The preview shows the split live as the way and its settings change. ‹ goes back to the main page and keeps what the preview shows as one planned change, which is what the Split button did before. A Reset button sits on the same line as the way buttons. After Reset no way is chosen, the preview shows the panel as it was, and ‹ then plans nothing. The page still opens on the way used last.
- **Reset keeps the chosen way (the owner, 2026-12-20, later).** This replaces the Reset part of the bullet above. Reset takes back only the pending split of the selected panel. The chosen way and its settings (grid counts, layout, direction) stay shown as they are. The preview shows the panel as it was until a setting changes or the preview is tapped. ‹ after Reset plans nothing. Today Reset unselects the way; that changes. The rest of that request (several cuts, slanted cuts) is [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]].
- **One cut goes.** The way "One cut" goes, with its Direction and Position rows where only it used them. Cut where I tap keeps its Direction row. The ways left are Grid, Layout and Cut where I tap.
- **Grid 1 by 1 is no split.** On a panel that has a border, Grid 1 by 1 plans no line at all and counts as no split, so ‹ plans nothing. On the empty page (a page with no panel, counted as one panel inside the margin) it stays the outer border alone.
- **A stale line when the grid count goes down.** Reading the code did not reproduce it: each change plans afresh in `planSplitOne`, and the preview adds `context.changes`, the changes stored before. The most likely cause: a split was stored with the Split button, then the count was lowered on a second visit, which adds a second change on top of the first instead of replacing it. One pending split per visit removes that path. It is not the e-ink screen, because the owner sees other lines move. Since the cause is a guess, the task adds a log line and a tablet check.
- **Why a tap lands shifted.** On the Split page the page picture is an `Image` placed at a negative offset inside the preview's `Pressable`. The picture can take the touch, and React Native gives `locationX` and `locationY` relative to the view that was touched. So the tap is measured from the picture's corner and not from the preview's corner. The fix: nothing inside the preview takes touches (`pointerEvents="none"` on the picture and the outlines).

## What changes
- `src/SplitPage.tsx`: no Split button; a Reset button in the row of way buttons; the preview plans on every change; ‹ hands the pending split back, or nothing after Reset or at Grid 1 by 1. The One cut button and its rows go. The picture and the outlines inside the preview get `pointerEvents="none"`.
- `src/plan.ts` and `src/edits.ts`: the way `one-cut` goes from the ways and their texts; Grid 1 by 1 on a panel with a border plans nothing; one CPTIME log line per preview plan.
- `App.tsx`: ‹ from the Split page adds the pending split as one planned change, or nothing; the remembered last way can no longer be One cut (fall back to Grid).

## Definition of Done
- [x] The Split page has no Split button. ‹ plans what the preview shows as one change; Undo last change on the main page takes it back in one step.
- [x] Reset sits on the line of the way buttons. After Reset no way is chosen, the preview shows the panel as it was, and ‹ plans nothing.
- [x] The ways are Grid, Layout and Cut where I tap. One cut and its Position row are gone; Cut where I tap keeps Direction. A last way of One cut remembered from before opens as Grid.
- [x] Grid 1 by 1 on a panel with a border plans no line and ‹ plans nothing. On the empty page it plans the outer border alone.
- [x] A unit test and a screen test: Grid 3 by 1, then 2 by 1, then 1 by 1 on one visit leaves exactly the lines of the last count, and none at 1 by 1. A screen test also covers a second visit to a panel that already has a planned split.
- [x] A screen test: a tap on the preview, delivered to the picture inside it, plans the cut through the tapped point of the preview (the picture and outlines have `pointerEvents="none"`).
- [x] One CPTIME log line per preview plan: the way, the counts, the number of black lines and white marks planned, and the number of earlier changes shown. One log line per tap with Cut where I tap: the tap's place in the preview and the cut's position on the page.
- [x] The README and the Split steps of [[TST-0006-One-Main-Page-On-Device]] describe Reset, ‹ and the three ways.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds the shared files identical with supernote-composition-guides.
- [x] Reset takes back only the pending split of the selected panel. The chosen way and its settings (grid counts, layout, direction) stay shown as they are. The preview shows the panel as it was until a setting changes or the preview is tapped, and ‹ after Reset plans nothing. A screen test covers it: Grid 3 by 1, Reset, the Grid button stays chosen with 3 across, ‹ plans nothing; then + plans 4 across.
- [~] Tablet check with the owner on a new build: Grid down from 3 to 1 leaves the right lines and moves no other line; a tap with Cut where I tap lands under the finger. The log lines are read if either fails. Superseded: the Split page is gone.

## Notes
- The shared files (`src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx`) are not expected to change. If one must, the same change goes to supernote-composition-guides.
- FEAT-0004 open question 3 still holds: with several panels selected, Cut where I tap cuts the other panels through the same relative point.
- The summary to the owner names the four assumptions above, so he can overrule them.

## Outcome
The Split page now plans when you leave it: ‹ plans the split the preview shows as one change, and there is no Split button. Reset sits after Grid, Layout and Cut where I tap on the same line; it chooses no way, so ‹ then plans nothing. One cut and its Position row are gone, and a remembered One cut opens as Grid (`knownSplitWay` in `src/plan.ts`). Grid 1 by 1 on a panel with a border plans no line and is not reported as a refusal (`isNoSplit` in `src/edits.ts`); on the empty page it plans the outer border alone.

The stale line has a likely cause in the code. The planned lines of the preview sat inside a view with no width or height, placed at minus the part of the page cut off. On Android a view of zero size does not pass a redraw up to its parent when a child view is removed, so a line that goes away (as when the count drops) can stay on the screen, while a line that moves does redraw. That matches what the owner saw. The picture, the outlines, the shades and the lines now sit in one layer the size of the page (`split-page-layer`), which takes no touch. Only the tablet can confirm this was the cause. The planning itself was correct: unit and screen tests of 3, 2 and 1 across on one visit show exactly the lines of each count, also on a panel this plugin drew, on two selected panels and on a second visit to a half of a planned split.

Because the layer takes no touch, a tap on the preview is measured from the preview, not from the picture under the finger.

Log lines, one per plan of the preview and one per tap with Cut where I tap:
- `CPTIME split preview: grid 2 across 1 down, 1 split, 0 left, 2 black lines, 2 white marks, 0 taken away, 0 earlier changes shown`
- `CPTIME split tap: 411,611 in the preview of 960x1227, page 450,600; cut side by side, gap 426 to 474`

Two readings of this note were chosen. First, ‹ plans what the preview shows, so opening the Split page on the remembered way and tapping ‹ plans a split; Reset is the way to leave with nothing planned. Second, the preview now plans every selected panel, not only the first, so the log line counts them all; the layout "One panel" is treated like Grid 1 by 1 and plans nothing on a panel with a border.

The step order of [[TST-0006-One-Main-Page-On-Device]] now uses ‹ in place of Split and gains step 3a for Reset; step 4 and step 1 of [[TST-0005-Undo-A-Drawing-On-Device]] also used the Split button and One cut and were changed to ‹ and Grid. `npm test`: 19 suites, 413 tests passed. `npx tsc --noEmit`, eslint and `validate-docs.sh` are clean, and `cmp` finds the six shared files identical. The tablet check is still open.

Amendment of 2026-12-20, Reset keeps the way. Reset now takes back only the split the preview shows and leaves the chosen way and its numbers as they are: after Grid 3 across and Reset, Grid stays chosen with 3 shown, the preview shows the panel as it was, and ‹ plans nothing. Changing any number, choosing a way, or tapping the preview plans again, so + then plans 4 across. With Cut where I tap, Reset also takes all cuts away ([[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]). In the code, `src/SplitPage.tsx` keeps the way and marks the preview as cleared until the next change. The screen test "Reset takes back the pending split and keeps Grid chosen with its counts" in `__tests__/screen.test.tsx` covers it, and the README and step 3a of [[TST-0006-One-Main-Page-On-Device]] say so. The second box above ("After Reset no way is chosen") describes the first version and is replaced by this one.

## Handoff (2026-12-20)

### What was done
- The code of this task is built and tested on the Mac: `npm test` 19 suites, 413 passed, 0 failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` clean; the six shared files are identical (`cmp`).
- Version 0.0.10 holds it. `npm run install:device` copied it to `MyStyle` on the Supernote on 2026-12-20. The owner has not selected the package yet, and nothing of this task has run on the tablet.

### What is next
1. The owner selects the 0.0.10 package (Settings, Apps, Plugins, Select Plugin Package).
2. With the Supernote on USB he opens the plugin on page 16 of the Sketchbook note, so the "on page:" log lines are written for [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]].
3. On the Split page he takes Grid from 3 across down to 1 and checks that only the lines of the last count show and no other line moves. Then he taps the preview with Cut where I tap and checks that the cut lands under the finger.
4. Read the log with `adb logcat -d -s ReactNativeJS | grep CPTIME`: the "split preview:" and "split tap:" lines say what was planned. Tick the last box of the Definition of Done with what the walk showed, or fix what it shows.

### Approaches set aside
- The e-ink screen as the cause of the stale line. Ruled out on 2026-12-20: other lines change at the same time.
- A cause in the planning. Tests of 3, 2 and 1 across on a template panel, on a panel this plugin drew, on two selected panels and on a second visit all plan the right lines. The fix that went in gives the preview's lines a page-sized layer instead of a container with no size; only the tablet can confirm it.
- Buttons to nudge the cut of Cut where I tap by a few pixels. Not built; the tap is now measured from the preview, and the walk shows whether that is enough.

### Decisions
The reports and decisions of 2026-12-20 are listed at the top of this note.

Open for the owner, not blocking: whether Reset should also take back splits planned for the panel on earlier visits (it clears only the pending one; Undo last change on the main page takes back earlier ones), and whether opening the Split page and tapping ‹ should plan the split of the way used last (it does now).
