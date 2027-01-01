---
type: "[[task]]"
id: TASK-0198
title: "Layer lays all its lines anew at every Draw"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["The owner, 2026-12-31"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]"]
blocks: []
related: ["[[TASK-0196-A-Slanted-Border-Ends-At-The-Corner-Of-Its-Panel]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Layer lays all its lines anew at every Draw

With "Layer", Draw takes all lines of this plugin off the panel layer and lays every border and every white strip again, from the panels as the plugin shows them. Nothing is patched on to lines of an earlier Draw.

## What was decided (2026-12-31)
The panels that "Layer" puts on the top layer are made from scratch at each Draw too. The panels underneath are not rubbed out.

Decided 2026-12-31: "Layer" and "Template" are built together. So this is built with TASK-0197 and goes on the Manta in the same version.

## What Draw does now
- It takes away only the lines that change and adds new pieces to those that stay. So a border can be made of several pieces from several Draws, which may lie 1 px apart.
- When the old lines cannot be lassoed alone and the layer holds only this plugin's lines, it already takes the whole layer and lays all lines again (`layerLines` in `src/drawWhite.ts`).

## What is built
1. One line per side of each panel, from corner to corner, with the width and colour the plan holds, and the white over the gaps and the margin under them. The panels come from the same place as the picture of [[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]].
2. The layer stays on top. No white is laid inside a panel, so an old border of the template there stays in sight, as decided on 2026-12-28.
3. Only lines of this plugin are taken away. Drawing of the user on that layer stays, and the Supernote's undo keeps working wherever it works now.
4. A Draw with nothing changed lays nothing.

The time to watch is `convertElement2Sticker`: 84 lines took 6.8 s on the Manta (2026-12-31, 10:13), about 80 ms for each line.

## Definition of Done
- [x] After any number of Draws the layer holds exactly the lines of the panels as shown, one per side, and no remains of an earlier Draw. (`__tests__/draw.test.ts`, "\"Layer\" lays every line of the panels anew": the same lines again and again with nothing left of the Draw before, also on landscape pages and held the other way; `__tests__/panelLines.test.ts` for a layer with drawing; on the Manta three Draws in a row, step 5 of 1.0.4.)
- [~] Undo works on every page where it works now (the recorded device calls show it). (2027-01-01: not met on one kind of page, drawing of the user's between the old lines on the panel layer, and accepted: a warning before such a Draw is enough, and Draw stays as simple as it is. See the Decision record. The band warns before that Draw. A layer that holds only this plugin's lines keeps undo: `__tests__/draw.test.ts`, "takes the old line away with the lasso ... two undos bring the page back".)
- [~] The code that patched lines is gone where nothing uses it any more. (2027-01-01: not done; moved to [[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]].)
- [x] `npm test`, tsc and eslint pass.
- [x] Tried on the Manta: three Draws in a row on one page, held both ways, with the times in the log. (2026-12-31, 1.0.4: step 5 passed.)

## Outcome (2026-12-31)

Built. `src/panel-lines.ts` makes one line per side from `DrawPanels` and names the lines of earlier Draws they replace; `drawPlan` takes that in place of the changes' lines (`replace`). The sticker, lasso, file and undo ways are the ones that were there.

- **Ends.** A line runs from corner to corner of the middle lines. Where the border it meets is wider or thinner, its end is moved by half the difference, so it ends at that border's outer edge.
- **Level lines of an even width** may still be drawn by the Supernote 1 px higher than the pixel model says (TASK-0196). With whole lines there is no joint where it would show, so it is not corrected.
- **Readings chosen.** "All lines of this plugin" means those on the chosen layer and the ticked layers. A Draw whose lines are already right lays nothing. When the chosen layer also holds drawing, only the lines that are wrong are replaced, because a lasso of every line would hold the drawing and the undo would be lost. White gap lines that already fit stay.
- **Not done: the code that patched lines is still there** (`layerLines`, `whiteAfresh`, `coverWork`'s laying, the whole-layer relay in `drawPlan`). The app's Draw no longer reaches the relay, but many tests of `drawPlan` call it with the changes' lines, and `coverWork` still decides whether Draw is on with nothing planned. Taking it out means rewriting those tests.
- **The working page can differ from the note** in one case: with drawing on the chosen layer, no white gaps are laid, and the plan's white over an old border outside the panels shows on the picture but is no longer drawn.
- `drawCalls.json` was recorded again on 2027-01-01 with the replacement of lines the app passes (`replacement`), so a Draw that ignores it fails the pinned tests. The new way is also tested in `draw.test.ts` and `panelLines.test.ts`, on landscape pages and held the other way too.
- **Later on 2027-01-01** the band warns in two more cases: a stroke whose points cannot be read counts by its box (and warns when it has no box), and old lines round which no rectangle can be made ("the old lines cannot be selected").
- Nothing has been tried on a Supernote.

## Undo is lost with drawing on the panel layer (found 2027-01-01; the warning is built, the Draw is unchanged)

Tried in a throwaway test on the stand-in of `__tests__/draw.test.ts`. The page has two panels with this plugin's lines, and one stroke of the user's inside the left panel, on the panel layer, touching no line. The border between the panels is moved 100 px.

- Draw as it is: it takes 6 old lines away. The lasso round them holds 7 items, so the lines go out through the note file, the note is loaded again, no undo step is left (`undo: strokes`).
- The same page when only the 2 lines of the moved border are taken away and the longer top and bottom are added as pieces: the lasso holds 2 items, undo works, two undos bring the page back.

The cause is that the top and bottom lines of both panels change length, so all are replaced, and the rectangle round them takes in the panels. The band does not warn before such a Draw (read in the code, 2027-01-01): `foreseenNoUndo` in `src/drawWhite.ts` only answers whether a lasso can be made, not whether the user's drawing lies inside it. The drawing itself is not touched. Nothing was tried on a Supernote.

**First repair, whatever is decided below:** the band says before Draw that undo cannot take it back.

**Built 2027-01-01:** the band says "Undo cannot take this Draw back: drawing lies between the old lines." The rule is the lasso's: something on the layer of the old lines, other than the lines that go, lies at least partly in the rectangle round them. Looked at are straight lines and the user's pen strokes (also partly erased ones, by their outlines). Pictures, text boxes and circles are not looked at, so one of those alone gives no warning. The opening does not read where dark strokes lie, so they are read when a planned change takes lines off a layer that also holds drawing (`src/stroke-places.ts`). The warning comes a moment later than the change on a page with much drawing on that layer. `__tests__/draw.test.ts`, "the band says before Draw what the lasso will hold", compares the warning with what Draw does on the stand-in, with and without drawing in the way. Nothing was tried on a Supernote.

**Settled (2027-01-01):** the warning before Draw was chosen (Decision record below). Draw is unchanged.

## Amendments

- **2027-01-01:** taking out the code that patched lines is put off until after the release, which the owner knows of. It is in [[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]]. The last full `npm test` run took 82 s, over its 60 s limit; that is there too.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Whether a warning before Draw is enough when the panel layer also holds the user's drawing, or the Supernote's undo must keep working there.
> Decided: a warning is enough. Draw stays simple and lays every line of the panels anew.
