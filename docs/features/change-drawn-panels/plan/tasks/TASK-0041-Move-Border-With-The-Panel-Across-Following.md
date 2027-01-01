---
type: "[[task]]"
id: TASK-0041
title: "Move border moves a drawn border, and the panel across the gap follows"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "L"
due: ""
depends: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0038-Cuts-Snap-And-Show-Their-Position]]", "[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]"]
blocks: []
related: ["[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
superseded_by: "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]"
---

# Move border moves a drawn border, and the panel across the gap follows

Superseded by [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]). Kept: `planMoveBorder` and `snapMove`. Its rows on the Edit page go; a border is tapped on the picture and moved by its grips. Moving a slanted gap, which was never built here, is part of the new task.

After this task, one side of a panel can be moved after it is drawn, and the panel across the gap follows, so the gap keeps its width. Today the user merges the two panels and cuts again, and loses any slant. This is item 1 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] (accepted 2026-12-20, see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]); Clip Studio Paint's "Keep gutters aligned" is the model. Decided the same day: covering with white is good enough, so a template border moves by covering it in white and drawing the new border.

## Where it lives on screen
Edit page, Change: **Move border**. Rows:
- **Side**: Top, Left, Bottom, Right, four buttons. It starts on the first side, in that order, that has a panel across the gap.
- **Position**: how far the side has moved, such as "+24 px" or "−12 px", with − and + moving it 4 px a press. Snap from [[TASK-0038-Cuts-Snap-And-Show-Their-Position]] applies (the middle and thirds of the two panels together, and gaps of other panels in line).
- In the preview, a round handle sits on the middle of the chosen side's gap. Dragging it moves the gap; the preview updates when the pen lifts. For a slanted side (after [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]), each end has a handle and slides along its side, as on the Split page.

## What it plans
"The gap" is the chosen side's border, the gap beside it, and the facing border of each panel across it. The panels across are the panels whose facing side runs along the same stretch, with corners within `OWN_SIDE_REACH_PX` (12 px) of the chosen side's corners.
- **The two facing borders move together** by the same distance, so the gap keeps its width.
  - A facing border that is this plugin's line: taken away and drawn again at the new place.
  - A facing border of the template or the user: a white mark along it (`coverStretch`), and a new black line at the new place, as wide as the old border measured to the pixel (`continuation`), in black.
- **The adjoining sides** of both panels (the sides that end at the gap) get longer on one panel and shorter on the other:
  - An adjoining side that runs on across the gap as one line (an outer border along the row) stays as it is.
  - This plugin's line that ends at the gap: taken away and drawn again to the new place.
  - A template border that ends at the gap and must get longer: a black line continues it to the new place, as wide as it and on the same pixels (`continuation`).
  - A template border that ends at the gap and must get shorter: a white mark over the part that now lies past the new border, its end placed by `markAlong`'s rules so it stops at the new black line.
- **A side with no panel across it** (it faces the margin or an empty area) moves alone. The panel grows or shrinks into the empty space, with the same rules for its adjoining sides.
- Drawing inside the panels stays where it is.

## What it refuses
- A move that leaves a panel narrower than `MIN_PANEL_PX` (24 px): "The border cannot go there: a panel would be narrower than 24 px."
- A move that would make the gap run into another panel or past the page edge: "The border cannot go there: it would run into another panel." or "The border cannot go there: it would run past the edge of the page."
- A panel across the gap that is longer or shorter than the chosen side (the gap meets other gaps in a T): "The panel across this side is longer or shorter, so the border cannot move on its own. Move the side of the other panel instead, or merge first."
- A panel with more than four sides: "This panel does not have four straight sides, so its border cannot be moved."
- A slanted side of the template or the user: the sentence of [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]].

## Assumptions the owner can overrule
- Only the gap along the chosen side moves. A gap that runs on across the page past other panels (a T) is refused rather than moved as a whole, because moving it would change panels that are not selected. Clip Studio Paint's "All" setting would move it; that can come later.
- New lines for a template border are black and as wide as the template border; the Border width and colour rows are not used. To change them, use Border style.
- The Position row shows the distance moved, not the place on the page.

## Definition of Done
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0041"): two panels this plugin drew, side by side, gap moved +48 px: the two facing lines are taken away and drawn 48 px further, the four adjoining lines are taken away and drawn longer and shorter by 48 px, no white mark; the same with a top outer line that runs across both panels: it stays; two template panels: two white marks over the old facing borders, two black lines at the new place, black continuations on the panel that grows and white marks on the part of the other's adjoining borders that now lies past the new border; a side facing the margin moves alone; each refusal above with its sentence; with Snap on, a drag near the middle of the two panels together lands there.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`, on page 19's numbers: after moving a template gap 40 px right, no pixel of the old facing borders is black, the new gap's width in pixels equals the old one, the corners of both panels are closed, and the borders that stay are not notched.
- [ ] Pixel test with a slanted gap (after [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]): moving one end 30 px keeps the gap's width square to the cut.
- [x] Screen tests against the stand-in Supernote: Move border shows Side and Position; + moves the gap and the preview shows it; a drag of the handle moves it; ‹ plans the change; Undo last change takes it back; Draw receives the lines to take away, the white marks and the new lines.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner: move the gap between two panels this plugin drew, and between two template panels, then Draw. Each gap has the same width as before, and no old border shows.

## Steps
1. The pure planner for a straight side, own and template, with tests.
2. Adjoining sides: run on, longer, shorter.
3. Slanted sides (after [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]).
4. The rows, the handle and Snap on the Edit page.
5. Notes and the log line.

## Notes
- Files: `src/edits.ts`, `src/EditPage.tsx`, `src/plan.ts`, tests.
- This is the largest change of the feature: it is a merge and a split at once, and its template case needs both white marks and continuations. Size L.
- Risk scan: no trigger applies. The white marks over the shortened ends add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].

## Outcome
Move border is on the Edit page's Change drop-down, first in the list. Its Side row starts on the first side, in the order Top, Left, Bottom, Right, that has a panel across. Position shows the distance moved ("0 px", "+24 px", "−12 px"); − and + move it 4 px, and a round handle on the middle of the gap drags it. With Snap on (the Split page's setting) a drag lands on the middle, a third or two thirds of the two panels together. The planner is `planMoveBorder` in `src/edits.ts`, with `moveStartSide`, `moveGap` and `snapMove` for the page.

Evidence, `npm test` (26 suites, 665 tests passed, 0 failed):
- `__tests__/edits.test.ts`, describe "TASK-0041": "two panels of this plugin, the gap moved +48 …", "the same two panels with one top line across both: the top line stays", "two panels of the user's lines: white marks over the old facing borders …", "a side facing the margin moves alone …", "each refusal plans nothing and says why", "with Snap on, a drag near the middle of the two panels together lands there", "the Side row starts on the first side …".
- `__tests__/whiteMarks.test.ts`, "Move border on page 19 …": the left/middle gap moved 40 px right and 40 px left, the same with top and bottom borders running across the row, and a side facing the margin moved alone (left side ±40 px, the middle panel's top −40 px). Each compares every pixel of the window with a template drawn with the gap in its new place: no black pixel outside the new borders and no missing one. That covers the old facing borders, the gap's width, the corners and the borders that stay. "Move border and To page edge on lines of this plugin …" does the same for this plugin's lines, with a neighbour and alone.
- `__tests__/screen.test.tsx`: "Move border shows Side and Position …" (+ three times shows "+12 px", the preview gains black lines, ‹ plans "Planned: 1 border move", Undo takes it back, Draw receives a 'move' change) and "Move border: the round handle on the gap drags the side, and Reset takes it back". The log line is checked as "CPTIME edit preview: move border right +12 px, 2 panels, … black lines, … white marks, 0 taken away".
- `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0; `cmp` finds the six shared files identical.

Not done: moving a slanted gap (one handle per end, step 3) is not built. A slanted side is refused with "This side is slanted, and Move border moves only level and upright sides. Merge the two panels and cut again to change the slant." The slanted pixel test box stays open, as does the tablet check.

Readings chosen: + moves the side right or down on the page, − left or up. The two-template-panel unit case runs on the user's lines, whose borders are measured from the cells as a template border is; the template itself, measured to the pixel, is covered by the pixel tests. A narrow enclosed space right past a side (as wide as a gap, at most 104 px, with a panel past it) counts as the gap, not as the panel across, so a top border running across the gap does not make the gap a panel. "Run into another panel" is checked only for a side that moves alone and outward. − and + do not snap; only a drag does.


## Open
Moving a slanted gap is not built. Step 3 asked for one round handle per end of a slanted gap, so the slant could change as the gap moves. Today Move border refuses a slanted side and says: "This side is slanted, and Move border moves only level and upright sides. Merge the two panels and cut again to change the slant." This stays as it is until the slanted move is requested; the slanted pixel test box and the tablet check stay open with it.
