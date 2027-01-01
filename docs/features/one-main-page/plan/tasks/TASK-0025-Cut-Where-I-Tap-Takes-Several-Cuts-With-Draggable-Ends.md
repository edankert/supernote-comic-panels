---
type: "[[task]]"
id: TASK-0025
title: "Cut where I tap takes several cuts, and each cut's ends can be dragged to slant it"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, on Reset and on several cuts"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]", "[[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
superseded_by: "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]"
---

# Cut where I tap takes several cuts, and each cut's ends can be dragged to slant it

After this task, each tap on the Split page's preview with Cut where I tap adds one more cut to the panel, instead of moving the one cut. Each cut has a handle at both ends. Dragging a handle slides that end along the border, so the cut slants. A "Remove cut" button takes a cut away. Draw puts slanted cuts on the note as straight black lines with white marks, as it does for straight cuts today.

> [!note] Required — 2026-12-20
> - Reset works on the selected panel only and leaves the chosen options.
> - Cut where I tap can put more than one cut in a panel.
> - A slanted cut is possible, for example a cut that starts straight and whose top or bottom is dragged afterwards.

The first point (Reset keeps the chosen way) is [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]. The rest is this task. Build the TASK-0023 change first, in its own commit, because both change Reset in `src/SplitPage.tsx`.

## Assumptions the owner can overrule
The main session took these decisions on 2026-12-20 and told the owner in chat. The owner can change any of them.
- **A tap adds a cut.** Each tap on the preview adds a cut through the tapped point. The cut runs from border to border of the panel: straight down for Direction "side by side", straight across for "one above the other".
- **Handles slant a cut.** Each cut shows a handle at both ends. Dragging a handle slides that end along the border it sits on, so the cut slants. The preview follows the finger at least when the finger is lifted; following it during the drag is better if the e-ink screen keeps up.
- **Selecting and removing a cut.** A tap on a cut or its handle selects that cut; it does not add a new one. A "Remove cut" button takes the selected cut away, or the last cut added when none is selected. Reset takes all cuts away (and keeps the way chosen, as TASK-0023 now says).
- **Limits of the first version.** All cuts of one panel share one direction. Two cuts may not cross, and may not come closer than MIN_PANEL_PX plus the gap anywhere along their length. A cut may not come that close to the panel's own side either. When a tap or a drag would break this, the cut stays where it was and the message line says why in a plain sentence, for example "The cuts would be too close. Each panel must be at least 24 pixels wide."
- **What a cut draws.** A cut is two black lines, the gap apart measured along the border. Both run from the old border's outer edge to its outer edge, as a straight cut's lines do now. At each end a white mark covers the old border between the two lines, as for a straight cut now. Where a side of the panel is this plugin's own (a line of this plugin that the split takes away and redraws), no white mark goes there: the redrawn side is drawn in pieces that run between the cuts' ends.
- **Several panels selected.** The cuts are kept as shares of the panel (each end as a share along its border) and applied to every selected panel, as the single tap is now.
- **A slanted side makes a panel that is not a rectangle.** Split with Grid or Layout refuses such a panel with the existing sentence. Clear still works on it. Merge of such panels is out of scope: Merge must refuse with a plain sentence, such as "Panels with a slanted side cannot be merged yet.", and never plan wrong lines. A slanted line is never one of the panel's "own sides".

## Where the code assumes level or upright lines (impact analysis)
Each of these was written for lines that run level or upright. The implementer checks each one and covers the ones that matter with tests.
- `spanOf` in `src/edits.ts` returns null for a slanted line. `ownSides` skips such lines, which gives the rule "a slanted line is never an own side" for free. Every other caller of `spanOf` (the joining of a merge's pieces) must not get a slanted line, which the Merge refusal ensures.
- `ownSides` and `ownSidesOfPanel` in `src/edits.ts` look for an own line on the four sides of a rectangle. Splitting a panel that has a slanted cut on one side is refused, so they see only rectangles; a test should show that a slanted planned line next to a rectangular panel is not taken for its side.
- `isRectangle` in `src/edits.ts` counts filled cells inside the panel's bounds. A thin slant might fall inside `RECTANGLE_GIVE_SHARE` and count as a rectangle. Test a small slant (one end moved a few pixels) and decide: either it refuses, or a near-straight cut is snapped to straight.
- `canMerge` in `src/edits.ts` (with `stretches`) finds facing borders by walking level and upright. It needs an explicit refusal for a panel with a slanted side, with its own sentence in `src/plan.ts`.
- `panelFrame` in `src/edits.ts` measures the border on four sides at a quarter, half and three quarters along. It is right for the panel being cut, which is still a rectangle. It is wrong for a panel next to a slanted cut, which is why Split refuses such panels.
- `newPanels` and `splitLines` in `src/edits.ts` produce rectangles (`Rect[]`). Slanted cuts need a new route that produces two-point lines directly; the white mark at each end runs along the border (`markOver` takes a rectangle along the border, which stays right because the border is level or upright).
- `PlannedLinesView` in `src/PlannedLines.tsx` draws each planned line as the box `lineBox` returns. For a slanted line that box is the whole bounding rectangle, a big black block. It must draw a slanted line as a rotated thin view (or an SVG line, if a library is already present; adding a package is a risk-scan trigger).
- `lineBox` in `src/edits.ts` is also used for the lines a change takes away. Slanted lines are never taken away by Split, but Undo last change and a second visit must still show them right.
- `wallsWithPlan` in `src/edits.ts` hands planned lines to `applyPageStrokes` in the shared `src/panels.ts` as straight strokes. Check with a test that a slanted planned line becomes a slanted wall, so the panel finder finds the two slanted panels. If the shared file must change, the same change goes to supernote-composition-guides.
- `findOwnLine` in `src/plan.ts` matches a line by its two ends, so it works for a slanted line. A unit test must show it.
- `oldLinesLasso` in `src/plan.ts` builds the lasso rectangle from the old lines' ends and widths. A slanted line is never an old line Split takes away, but Undo of a Draw and a later Merge refusal must keep it so; a unit test must show the lasso box of a slanted line holds the whole line and nothing beside it, or that it is never asked for.
- The Draw route (`drawPlan`, the sticker and the file) already takes any two-point straight line; no change is expected.

## What changes
- `src/edits.ts`: the way Cut where I tap holds a list of cuts, each with two ends as shares along the panel's borders; the rules that add, move and remove a cut and refuse a cut that is too close or crosses; the lines of slanted cuts; the Merge refusal.
- `src/plan.ts`: the texts (Remove cut, the refusals) and the CPTIME log lines.
- `src/SplitPage.tsx`: taps add or select a cut; handles at both ends of each cut that can be dragged; the Remove cut button.
- `src/PlannedLines.tsx`: slanted lines drawn as slanted lines.
- `App.tsx` only if the remembered way must hold the list of cuts.

## Definition of Done
- [x] Unit tests of the cut geometry: one straight cut gives the same lines as today; one slanted cut; two cuts; cuts on an own side; cuts applied to two selected panels of different sizes; refusals for cuts that cross, come too close, or come too close to the panel's side.
- [x] Unit tests: Split with Grid or Layout refuses a panel with a slanted side; Merge refuses it with a plain sentence; Clear still works on it; `findOwnLine` finds a slanted line; the panel finder finds the two panels of a slanted cut (`wallsWithPlan`); a slanted line is never an own side.
- [x] Screen tests: two taps give two cuts; dragging a handle slants its cut and the preview shows the slanted lines; a tap on a cut selects it and Remove cut takes it away; Remove cut with none selected takes the last; Reset takes all cuts away and keeps Cut where I tap chosen; a drag that breaks the limits leaves the cut where it was and shows the sentence.
- [x] `src/PlannedLines.tsx` draws a slanted line as a thin slanted line, not as its bounding box; a screen test checks it.
- [x] One CPTIME log line per cut added, moved or removed: the cut's number, its two ends on the page, and the number of cuts.
- [x] The README and the Split steps of [[TST-0006-One-Main-Page-On-Device]] describe several cuts, the handles and Remove cut.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds the shared files identical with supernote-composition-guides.
- [x] Tablet check with the owner on a new build: dragging a handle works on the e-ink screen, and a slanted cut is drawn on the note where the preview showed it. The log lines are read if either fails. Passed 2026-12-29: at 19:25 the same line of 30 degrees, drawn again after a save, was right, and at 20:37 the lower rows could be moved and slanted.

## Notes
- [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] is still open: white marks land bigger than planned. Slanted cuts add white marks at their ends, so the same fault shows here; see [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].
- [[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]] also changes `src/SplitPage.tsx`. Whichever lands second merges with care.
- Slanted borders were "Later" in `ROADMAP.md` and out of scope in FEAT-0004. The request of 2026-12-20 brings slanted cuts from Cut where I tap into scope; other slanted borders (splitting or merging a slanted panel) stay out.
- The summary to the owner names the assumptions above, so he can overrule them.

## Outcome
Cut where I tap now takes several cuts. Each tap on the preview adds a straight cut through the tapped point, unless the tap lands on a cut, which selects that cut instead. Each cut has a round handle at both ends. Dragging a handle slides that end along the border, and the cut slants when the finger lifts. While the finger moves, only the handle and a thin black line from the other end follow it; the planned lines change on release. A handle touched and lifted without moving 8 screen units selects its cut. Remove cut, in a new Cuts row under Direction, takes away the selected cut, or the last one added. Reset takes all cuts away and keeps Cut where I tap chosen. Changing Direction takes all cuts away.

The rules live in `src/edits.ts`: the way holds `cuts`, each end a share along its border (`Cut`), and `cutsOnPage`, `cutProblem`, `cutAt`, `moveCutEnd` and `cutLines` add, check, find, move and draw them. An end that comes to rest less than 8 page pixels (`SNAP_STRAIGHT_PX`) from the other end along the border makes the cut straight. A straight cut plans exactly the lines it planned before. A slanted cut plans two parallel black lines from the old border's outer edge to its outer edge, and a white mark at each end over the old border between them; on a side this plugin drew, the side is taken away and drawn again in pieces between the cuts. Split with Grid or Layout refuses a panel with a slanted side, also one drawn on an earlier visit (`hasSlantedSide`, with the slanted lines on the page now listed apart by `pageLinesFor`). Merge refuses it with "Panels with a slanted side cannot be merged yet." Clear still works on it. `src/PlannedLines.tsx` draws a slanted line as a thin view turned to its slant (`lineStyle`). A slanted planned line becomes a slanted wall without any change to the shared files, which `cmp` finds identical.

Draw needed no change. The tests in `__tests__/drawPlan.test.ts` show that a slanted split of a panel this plugin drew goes in with its two points and takes the old four lines away, that `findOwnLine` finds a slanted line by its tag and both ends in either order, that the sticker way reads one shift from slanted lines, and that the lasso is never asked for a slanted line. Round a slanted line alone the lasso rectangle would also hold the other line of its cut, so that must stay so.

The page can say: "Tap again to add a cut. Drag a round handle along the border to slant its cut.", "Cut 2 is selected. Remove cut takes it away.", "The cuts would cross. A cut must stay between the cuts beside it.", "The cuts would be too close. Each panel must be at least 24 pixels wide." (or high), and "The cut would be too close to the side of the panel. Each panel must be at least 24 pixels wide." (or high).

New log lines, one per cut added, moved, removed or refused:
- `CPTIME split cut: moved cut 1, ends 430,100 and 480,900 on the page, 2 cuts`
- `CPTIME split cut: cut 1 not moved (cross), ends 430,100 and 480,900 on the page, 2 cuts`

[[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]] renames the way to Manual, shows handles only on the selected cut, keeps the cuts when Direction changes, and lets straight cuts of both directions cross. Its log lines name each cut's direction.

The tap line ends in "; selected cut 2" when a tap selects a cut, and the preview line names the cuts, as in "tap side by side, 2 cuts at 0.25 and 0.6 to 0.7".

Readings chosen: the limits are measured along the border at each end, so a panel must be at least MIN_PANEL_PX wide at both ends, the side rule included. A new cut is not selected on its own. The drag uses the touch handlers of the handle views (the same system PanResponder uses). The Merge refusal applies when the main page passes its page context, which it always does. `npm test`: 19 suites, 433 tests passed. `npx tsc --noEmit` and eslint are clean. The tablet check is still open.

## Handoff (2026-12-20)

### What was done
- The code of this task and the Reset amendment of [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]] are built and tested on the Mac: `npm test` 19 suites, 433 passed, 0 failed; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` clean; the six shared files are identical (`cmp`).
- Version 0.0.11 holds it. `npm run install:device` copied it to `MyStyle` on the Supernote on 2026-12-20 ("Version 0.0.11 is in MyStyle on the Supernote."). The owner has not selected the package yet, and nothing of this task has run on the tablet.
- The change note is [[CHG-20261220-Version-0-0-11-Several-Cuts-Slanted-Cuts-Reset-Keeps-Settings]].

### What is next
1. The owner selects the 0.0.11 package (Settings, Apps, Plugins, Select Plugin Package) and opens the plugin on page 16 of the Sketchbook note first, for the "on page:" log lines of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]].
2. The owner walks the tablet box of this task: two taps give two cuts, a handle drags along the border on the e-ink screen, and a slanted cut is drawn where the preview showed it. Read the "split cut:" log lines if it fails.

### Approaches set aside
- A package for drawing slanted lines. A rotated plain view draws them, so no dependency was added.
- PanResponder for the drag. The handles use the touch handlers it is built on, which are easier to test.
- Cuts that cross, cuts in two directions in one panel, and Split or Merge of a panel with a slanted side. All are refused with a plain sentence in this first version.

### Decisions
The decisions of 2026-12-20 are listed at the top of this note.

The limits above and the 8 px snap to straight are the main session's assumptions, told to the owner in chat on 2026-12-20; he can overrule them.
