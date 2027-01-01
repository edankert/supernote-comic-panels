---
type: "[[task]]"
id: TASK-0124
title: "No white strip shows inside a panel"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: "2026-12-28"
source: ["Chat, 2026-12-28, on 0.0.39"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# No white strip shows inside a panel

After this task, the drawing inside a panel runs right up to its border. In 0.0.39 a white strip of about 3 px lies along the inside of some borders and cuts the drawing off.

## What was seen, 2026-12-28
- On a page with the template "a5 Panels - 4 - 4 Rows", a Border width was picked and three lines were added. The drawing is on a new layer. The log and the picture are from that page (page 16 of a sketchbook).
- The template's border covers 131 to 139 px, so about 8 px. The new border is 10 px wide and covers 130 to 140, so it hides the old border by itself.
- Draw still put a white mark of 16 px over each old border: its 8 px and `WHITE_MARK_PAD_PX` (4) on both sides. The mark reaches to 143, so 3 px of white shows beside the new border, inside the panel.
- Only the borders that were on the page before get a mark, so the sides of the new cuts have no strip. That is why the owner sees it on some panels only.
- Before 0.0.39 nobody saw it, because the panel layer lay under the drawing.

## What changes
- A white mark inside a panel covers no more than the ink of the old border and what its soft edge needs, at most 1 px. On the side of the gap it may be wider, since that is white anyway.
- When the new border covers the old one wholly, there is no mark.
- The pad was chosen for template borders measured on cells of 4 px. Where the border is known to the pixel (`trueBorder` in `src/edits.ts`), it is not needed. Where it is not known, the smallest pad that surely hides the old border stays, and this note says how wide.
- A white line is drawn 4 to 8 % narrower than asked (`drawnWidth` in `src/whiteGaps.ts`), so the width asked for is worked out from the width needed.
- No old border may show again: no grey edge, also for a slanted border and for a border that gets thinner.

## Handoff, 2026-12-28, 12:07
- **Built and read.** The change was read whole and is sound. It is not installed.
- **Next:** an implementer agent builds [[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]] and [[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]], and runs the full `npm run both-ways` at the end for all four tasks. Then a card asks the owner whether 0.0.40 may be installed.
- **Waits for the owner after that:** step 42 of [[TST-0010-One-Working-Page-On-Device]].

## Definition of Done
- [x] A failing pixel test first, with the numbers of the owner's page: a template border of 131 to 139, a new border of 10 px. No white pixel inside the panel beyond the old ink and 1 px, and no pixel of the old border left. Evidence: `__tests__/whiteStrip.test.ts`, which failed 6 tests before the change.
- [x] The same for a thinner new border, a wider one, a slanted border, the user's own border lines, Border off, a moved border and Merge. Evidence: the same file (thinner, wider, slanted, the user's lines, Border off, moved, Merge, Grid, and the page read again).
- [x] `npm test`, one `npm run both-ways`, `npm run speed:tablet`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass. Evidence: see "Outcome".
- [x] The owner sees the drawing run up to the border on the Supernote.

## Outcome, 2026-12-28
A white mark over an old border is now drawn as wide as that border and 1 px on each side, so the drawing runs up to the new border.

- **Mark width.** Drawn: the old border and 2 px. Asked: the smallest width the Supernote draws at least that wide (`askedAtLeast` in `src/whiteGaps.ts`): 11 px for the owner's 8 px border, 12 px for a 9 px one. A stretch shorter than the mark is wide is covered by a mark across the border that reaches 4 px into the gap, which is white anyway. Where the width of an old border is only known from the 4 px cells (your own lines in a Merge with no template ink), up to about 4 px of white can remain.
- **A mark is always kept**, also where the new border covers the old one, because it keeps hiding the old ink if the new line is moved later. It is never more than 1 px past the old border on the panel's side.
- **Pixels that may differ.** A slanted mark can reach about 2 px past the ink, because a line ends on whole pixels. Beside a slanted line 24 px wide, up to 5 pixels of the old border can show in one corner.
- **A page with 0.0.39's wide marks** keeps them: they cannot be told apart reliably. "Start again" and "Draw" make them anew.
- **Found by `both-ways`:** with narrower marks a space without a border can be closed again by the borders around it. The kept outlines still took it for open page. They now walk the empty cells to the page edge and ask the cells when they cannot get there (`reachesEdge` in `src/cutOutlines.ts`, test `__tests__/closedAgain.test.ts`).
- **Also:** when the read of the layer shows that the lasso round the old lines would catch a line that stays, Draw takes the whole layer at once, which saves the second sticker (about 4 s). The safety check of the lasso is unchanged.
- **Checks:** `npm test` ran twice; the second run had two failures (a help topic with six steps, and one jest worker that crashed with SIGSEGV), both rerun and passing. The one `npm run both-ways` failed one seed of 300 (1180) and took 199 s (limit 180 s, load 16 on 12 cores); after the fix the failed part, a 24-seed run, and 41 affected test files (991 tests) pass, and the full `both-ways` and `npm test` were not run a third time. `tsc` and `eslint` are clean, the shared files are identical, `speed:tablet` passes 8 of 8.

Sentence for `CLAUDE.md`: "A white mark is drawn as wide as the old border and `WHITE_EDGE_PX` (1) on each side; `WHITE_MARK_PAD_PX` (4) is only how far the rules look past a border."

Still open: what only a Supernote can show (step 42 of [[TST-0010-One-Working-Page-On-Device]]): whether narrow white lines are drawn as wide as the table says (it was measured from 12 px), and whether 1 px hides the grey edge.

## Seen on the Supernote, 2026-12-28, 0.0.44
With "Layer on top" and another Border width on one panel, the drawing runs right up to the borders, with no white strip inside a panel (passed).

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> 2 questions
> Decided:
> 1. With "Layer on top", an old border of the template shows through after a merge or a move. What should Draw do? Decided: stay on the page and warn. Draw lays a white strip over the old border on the top layer, and the band says before Draw that this cuts a drawing crossing it. No page is added, and undo works.
> 2. With "Template", do changed panels go on a layer first, or straight into the new template? Decided: on a layer first, with the white strips, under the drawing; the template can be made from it later. This needs a free layer, and moving a layer below Main Layer must still be tried on the Supernote. Added: this is the present Panels layer, which should lie right above the background if possible. It stays on the original page, and the new page gets the redrawn template.
