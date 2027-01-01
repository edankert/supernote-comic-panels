---
type: "[[task]]"
id: TASK-0043
title: "New panel drags a rectangle anywhere on the page, also inside another panel"
status: cancelled
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "M"
due: ""
depends: ["[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]"]
blocks: []
related: ["[[TASK-0038-Cuts-Snap-And-Show-Their-Position]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
---

# New panel drags a rectangle anywhere on the page, also inside another panel

Cancelled. [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] drops New panel. Decided 2026-12-22: dragging out a rectangle does not work well on an e-ink screen. It was built in 0.0.15, and no tablet check of it is on record. [[TASK-0066-The-Split-And-Edit-Pages-Go]] takes the code out. A page that already has panels can then not get one more in the free space beside them; that cost is accepted.

After this task, the user can drag a rectangle on the page and it becomes a panel, also inside or across other panels. Inset panels, such as a close-up set into a wide shot, cannot be made by splitting. This is item 10 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] (accepted on 2026-12-20, see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]); Clip Studio Paint's "Rectangle frame" is the model.

## Where it lives on screen
Edit page, Change: **New panel**. The preview shows the whole page. No panel needs to be selected.
- The pen goes down at one corner and lifts at the opposite corner. The rectangle shows when the pen lifts (e-ink redraws slowly).
- Four round handles then sit on its corners; dragging one moves that corner. Snap from [[TASK-0038-Cuts-Snap-And-Show-Their-Position]] applies to each side: the thirds and middle of the panel it lies in, and the borders and gaps of other panels.
- The message line shows its size and place: "New panel 600 x 400 px, at 240, 360."
- The new panel's lines take the main page's Border width and Border colour.

## What it plans
- **Four black lines**, one per side, their middle on the rectangle's edge, meeting at the corners with flat ends.
- **Borders inside the rectangle are cleared**, so the new panel is open inside:
  - This plugin's line that crosses into the rectangle: taken away, and its parts outside the rectangle drawn again, each ending at the new line's outer edge (`takeStretch`; a slanted line is clipped at the rectangle).
  - A template or user border that crosses into it: a white mark over the part inside, its ends placed by `markAlong`'s rules so they stop at the new black lines (`coverStretch`).
- Borders that end at the new panel's sides make T joins with it; nothing else changes outside the rectangle.
- A rectangle that reaches past the page edge is cut at the edge, and the side there is drawn on the edge.

## What it refuses
- A rectangle smaller than 48 px either way (twice `MIN_PANEL_PX`): "The new panel is too small. Make it at least 48 px each way."
- A rectangle that would leave a strip narrower than 24 px between its side and a border of the panel around it: "The new panel comes too close to a border. Move it onto the border or further away." Snap puts it on the border.

## Assumptions the owner can overrule
- No gap around the new panel. Its border is its four lines; Clip Studio Paint's white fill is not possible.
- Drawing already inside the new panel stays. On ‹, the message line says: "Drawing already inside the new panel stays. Clear drawing removes it."
- One rectangle per change; drawing a second one is a second change.

## Definition of Done
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0043"): a rectangle inside a template panel plans four black lines and no white mark; a rectangle across the gap of two template panels plans white marks over the two borders inside it and none outside; a rectangle across a line this plugin drew takes the line away and plans its two outer parts; a slanted own line is clipped at the rectangle; a rectangle past the page edge is cut at the edge; each refusal with its sentence; snapping puts a side on a border within 24 px.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`, on page 19's numbers: a rectangle across a template gap; inside the rectangle no template pixel is black; outside it no template pixel is white; the four corners are closed.
- [x] Screen tests against the stand-in Supernote: New panel shows the whole page; a press and a lift draw the rectangle and its handles; a handle drag moves a corner; ‹ plans the change; Draw receives the lines.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner: drag an inset panel inside a template panel and one across two panels, then Draw. Each new panel is closed, and no old border shows inside it.

## Notes
- Files: `src/edits.ts`, `src/EditPage.tsx`, `src/plan.ts`, tests.
- Risk scan: no trigger applies.

## Outcome
Built on 2026-12-21. On the Edit page, Change: New panel shows the whole page. The pen down at one corner and lifted at the other draws the rectangle; four round handles then sit on its corners. The message line gives the size and place, ‹ plans four border lines, and Draw receives them. Borders inside the rectangle are taken away (this plugin's lines, re-planned outside up to the new line's outer edge) or covered with white marks (the template and the user's lines).

Evidence, all on 2026-12-21:
- `npx jest __tests__/edits.test.ts __tests__/whiteMarks.test.ts -t "TASK-004[34]"`: describe "TASK-0043", 8 passed ("inside a template panel: four black lines with flat ends meeting at the corners, and no white", "across the gap of two template panels: white marks over the two borders inside, none outside", "across a line of this plugin: …", "a slanted line of this plugin is cut where it meets the new lines", "a rectangle past the page edge is cut at the edge, …", "each refusal plans nothing and says why", "snapping puts a side on a border within 24 px, or on the middle or a third of the panel it lies in", "planCounts and the main page count new panels"); "New panel on page 19: a rectangle across a template gap, pixel by pixel", 2 passed ("… no template pixel inside is black, none outside is white, and the corners are closed" and the same with the top borders running across). Each pixel test compares every pixel of the window with a template drawn with the new panel in it.
- `__tests__/screen.test.tsx`, "New panel shows the whole page; the pen down and lifted draws the rectangle with four corner handles; a handle moves its corner; ‹ plans it, and Draw gets four black lines (TASK-0043)": passed. It checks "New panel 600 x 600 px, at 1000, 1300.", the log line "CPTIME edit preview: new panel 600 x 600 at 1000, 1300, 1 panel, 4 black lines, 0 white marks, 0 taken away", the corner drag to "New panel 500 x 500 px, at 1000, 1300.", and a Draw that receives a 'new' change with four black lines.
- `npm test`: 26 suites, 687 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. `cmp` exits 0 for the six shared files.

Readings chosen:
- The new lines use the main page's Border width; with "Same as template" they take the default width, because a rectangle in open space has no template border to measure.
- A side that lies on an existing border keeps that border: it is not covered in white, and the new line goes over it.
- A band of a border inside the rectangle is covered up to one pixel past the new line's outer edge when it reaches that line, so no stub shows between them; otherwise its own ends are covered whole.
- Snap targets are the middles of the borders near the side and the middle and thirds of the panel the side lies in, measured between inner edges.
- After ‹ the message line shows "Drawing already inside the new panel stays. Clear drawing removes it." in place of the "Planned: 1 new panel" line, as for every other change that comes back with a sentence; the planned count still goes into the plan.

Not done: the tablet check with the owner.
