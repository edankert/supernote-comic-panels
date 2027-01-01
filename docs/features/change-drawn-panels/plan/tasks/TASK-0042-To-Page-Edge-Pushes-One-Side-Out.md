---
type: "[[task]]"
id: TASK-0042
title: "To page edge pushes one side of a panel out to the edge of the page"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, answer on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "M"
due: ""
depends: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]"]
blocks: []
related: []
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
superseded_by: "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]"
---

# To page edge pushes one side of a panel out to the edge of the page

Superseded by [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]). Kept: `planToEdge`. "To page edge" is no longer a change of its own: an outer border moved near the edge of the page goes to the edge.

After this task, one side of a panel can be pushed out to the edge of the page, so the panel bleeds off the page. Today margins of 0 give that only to a whole new page. This is item 5 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] (accepted on 2026-12-20, see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]). The correction decided that day applies: a template side is pushed out by covering it in white and drawing the new borders.

## Where it lives on screen
Edit page, Change: **To page edge**. One row:
- **Side**: Top, Left, Bottom, Right, four buttons. It starts on the first side, in that order, that faces the margin.

The preview shows the whole page while this change is chosen, because the result reaches the page edge.

## What it plans
"The edge" is the edge of the page picture (a note has no trim line).
- **The chosen side goes.** This plugin's line: taken away, or only its stretch along this panel (`takeStretch`). A template or user border: a white mark along it (`coverStretch`). When the border runs on across a gap to a neighbour (the outer border of a row), the white mark runs across the gap up to the neighbour's border, so no stub is left in the gap.
- **The two adjoining sides go on to the edge.** This plugin's line: taken away and drawn again from its far end to the page edge. A template border: a black line continues it from its end to the page edge, as wide as it and on the same pixels (`continuation`). A slanted side (after [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]) continues along its slant until it meets the edge.
- **Lines in the margin** between the side and the edge: a line of the outer border that the adjoining sides now cross is cut there. This plugin's line: its stretch between the two adjoining sides is taken away (`takeStretch`). A template line: a white mark over that stretch.
- Drawing inside the panel and in the margin stays.

## What it refuses
- Another panel between the side and the edge: "Another panel lies between this side and the page edge. To page edge works on a side that faces the margin."
- A side already at the page edge: "This side is already at the edge of the page."
- A panel with more than four sides: "This panel does not have four straight sides, so a side cannot be pushed out."
- No panel selected: "Select a panel on the main page first."

## Assumptions the owner can overrule
- One side at a time. To push two sides, plan it twice; Undo last change takes back one at a time.
- The side goes straight to the page edge. Clip Studio Paint's first step, out to the neighbouring panel, is Move border ([[TASK-0041-Move-Border-With-The-Panel-Across-Following]]).
- New lines for a template border are black and as wide as the template border.

## Definition of Done
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0042"): a panel this plugin drew, top side out: the top line is taken away, the left and right lines are drawn again up to y 0; a template panel at the top left of a 2 x 2 template, Top out: a white mark over its top border running across the gap to the neighbour, black continuations of its left and right borders to y 0, and the neighbour's borders unchanged; a slanted adjoining side continues along its slant; each refusal with its sentence.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`, on page 19's numbers: after Top out on a template panel, no pixel of its old top border is black, the continuations cover the same columns as the borders they continue, every pixel row from the panel's old top to y 0 has the continuation's black pixels, and the neighbour's top-left corner is closed.
- [x] Screen tests against the stand-in Supernote: To page edge shows Side; the preview shows the whole page with the planned lines; ‹ plans the change; Draw receives the lines.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner: push the top of a template panel and the left of a panel this plugin drew to the edge, then Draw. The panels run off the page with no stub in the gaps.

## Notes
- Files: `src/edits.ts`, `src/EditPage.tsx`, `src/plan.ts`, tests.
- Risk scan: no trigger applies.

## Outcome
To page edge is on the Edit page's Change drop-down, second in the list. Its Side row starts on the first side, in the order Top, Left, Bottom, Right, that can go out to the edge, and the preview shows the whole page. The planner is `planToEdge` in `src/edits.ts`, with `edgeStartSide` for the page.

Evidence, `npm test` (26 suites, 665 tests passed, 0 failed):
- `__tests__/edits.test.ts`, describe "TASK-0042": "a panel of this plugin, Top out …", "a line of this plugin in the margin that the sides now cross is cut between them; its ends stay", "a slanted side at an end goes on along its slant to the edge", "each refusal plans nothing and says why".
- `__tests__/whiteMarks.test.ts`, "To page edge on page 19 …": a 2 x 2 template with four separate panels, the same with a top border running across the gap (one white mark runs to the neighbour's left border), the same inside a template frame (the frame's top is cut between the left and right borders), and the bottom-left panel's left out to x 0. Each compares every pixel of the window with a template drawn as the result should be: the old top is gone, the continuations cover the borders' own columns on every row up to y 0, and the neighbour's corner is closed. "To page edge, Top out of A …" does the same for this plugin's lines.
- `__tests__/screen.test.tsx`: "To page edge shows Side, starting on a side that faces the margin, and the whole page …" (the log line "CPTIME edit preview: to page edge left, 1 panel, 2 black lines, 0 white marks, 3 taken away", the refusal for Top, "Planned: 1 side to the page edge", and Draw receiving an 'edge' change).
- `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0; `cmp` finds the six shared files identical.

Not done: the tablet check stays open.

Readings chosen: the unit case "template panel at the top left of a 2 x 2" is proved in the pixel tests, where a template is measured to the pixel; the unit tests cover this plugin's lines. A template side at an end runs on as a black line on its own pixels from the edge to 8 px inside the old side, so the white mark's spill into the panel is covered. A line in the margin is found by walking from the middle of the side to the edge; a line that crosses only near a corner is not cut.

