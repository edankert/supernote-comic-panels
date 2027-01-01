---
type: "[[reference]]"
id: REF-0006
title: "The owner's list of fixes, 2026-12-28"
status: active
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["The owner's handwritten list, read from the Supernote on 2026-12-28, 18:54; the answers in the terminal the same evening"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]", "[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]"]
---

# The owner's list of fixes, 2026-12-28

These points were written on a page of a test note after 0.0.45 was tried. Each has what was found and what is suggested. Nothing is decided or built yet: all points are put together first, so that information can be added. Tasks are made after that.

## The points
1. **Partly erased strokes are not copied with "Template".** It was marked as something to repair at once, with the remark that an earlier investigation had shown such strokes can be copied. That is right. Event Probe copied ten pages with stickers on 2026-12-27, and all 577 strokes kept their place, partly erased ones too. The plan is TASK-0114, which is not built. Suggested: build TASK-0114. A page with one layer took 8 to 9 s in the probe, one with two layers 18 to 19 s. The Supernote refused such a sticker twice on 2026-12-22, for an unknown reason.
2. **It is unclear which page to keep, and the panel layer is still on the copied page.** The new page gets an empty layer "Panels": `src/template-run.ts` makes every layer of the old page, also one whose lines all went into the background (seen in the log of 16:26 and 16:32). The sentence that names the page to delete goes only to the device log, because Draw closes the screen. Suggested: leave that empty layer out, say before Draw that the next page is the new one, and after point 1 remove the old page (TASK-0113). No call of sn-plugin-lib changes the template of a page that exists, so a second page is always needed for a moment.
3. **Panels with a slanted side in a template are selected as a rectangle.** The template reader keeps ink only where it runs at least 48 px level or upright (`src/pixels.ts`, `InkCells.kt`). A border of 10 px is lost from 13 degrees off level. Every tool then works on the wrong shape. Border lines of this plugin on a layer are right. Suggested: the reader also keeps connected ink at least 4 px thick and 48 px long. A trial on the page's own template gave the right shapes. Costs: a change in Drawing Guides first (`src/pixels.ts` is shared), a thick drawing in a template can become a border, and reading took 125 ms instead of 30 on the Mac. Not measured on the tablet.
4. **Old lines and old panel sizes.** (a) A planned line that is selected keeps its ends and its snap places from before later changes (`linesOfStep` and `snapTargetsOf` in `src/requests.ts`). (b) While a line is dragged, its old place stays in sight by design, and after the pen lifts it takes about 1 s until the picture is new. Suggested: take the ends and the snap places from the panels as they are now, and hide the old place during the drag.
5. **Snap.** Required are the margin, the same angle as another line, 1/2, 1/3, 1/4, 1/5 and perhaps 1/10, the name of the place when it snaps, and better snapping to other panels. An outer border has no snap places at all today (`src/edits.ts:4595`). Suggested: all of these except 1/10. With today's reach of 40 px a panel 1,000 px wide would snap nearly everywhere with fourths and fifths, so fractions need a smaller reach than the margin and the other panels.
6. **The angle and the position show while a line is dragged.** Suggested: in the number rows in the column on the right, which stand still while the pen is down today. The name of the snap place can stand there too.
7. **The row Panels.** This reading was confirmed: the words "on top" go from the button, the row moves further down, and a description says what each choice does.
8. **Save the settings.** FEAT-0006 has it, parked by the owner on 2026-12-20. Suggested: the settings used last come back by themselves; named sets later.

## The owner's additions and the tasks, 2026-12-28, 19:22
| Point | Added | Task |
|---|---|---|
| 1 | copy them, as the probe showed | TASK-0114 |
| 2 | the old page is removed by the plugin, and this must work very reliably | TASK-0137, then TASK-0113 |
| 3 | nothing | TASK-0138 |
| 4 | nothing | TASK-0139 |
| 5 | the whole gap first and a slightly stronger pull, no single lines | TASK-0140 |
| 6 | X and Y, and − and + move the whole line | TASK-0141 |
| 7 | another name for the row | TASK-0142, name on a card |
| 8 | the choice between layer and template must be remembered in any case | TASK-0143 |

## Suggested order
Points 1 and 2 together, then 3, then 4, 5 and 6 together, with 7 in the first version that goes out, and 8 last.

## Also answered on 0.0.45
- A side dragged to the page edge and back becomes a normal border again: yes ([[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]]).
- "Border off", Draw, open again and "Border off" gives the panel back in the same shape: yes ([[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]).
- Clearly notice when a line snaps: not really. The snap options are not right yet either, which is a separate matter ([[TASK-0118-Snap-Shows-That-A-Line-Snapped]]). Points 5 and 6 are about this.
