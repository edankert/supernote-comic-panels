---
type: "[[task]]"
id: TASK-0201
title: "Grey borders in a template are read as panels, with their colour"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["Review of TASK-0197, 2026-12-31"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: ["[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]"]
blocks: []
related: ["[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]", "[[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Grey borders in a template are read as panels, with their colour

Panels drawn in dark or light grey with "Template" are found again at the next opening, and keep their grey at the next Draw. Today the plugin does not see them: the page then opens as one large panel.

## Cause
The reader of the template counts a pixel as ink only when it is darker than half (299r + 587g + 114b below 128000, in `InkCells.kt` and `src/pixels.ts`). Dark grey is 157 and light grey 201, so both count as paper. This has been so since the first version. The new "Template" makes it matter more, since it paints every border from what was read, and what was not read is gone.

## What is built
1. The Kotlin reader counts the plugin's two greys as ink too: pixels that are opaque and exactly that grey. The plugin paints them with hard edges, so a soft edge of another template is not taken for a border.
2. The colour of a side is read along with its width, so a grey side stays grey in the next picture and shows grey on the screen.
3. `src/pixels.ts` is shared with another plugin and stays as it is. It is the way out when the Kotlin reader fails; whether grey is read there too is said in the outcome.

## Definition of Done
- [x] A picture painted with black, dark grey and light grey sides, some of them mixed in one panel, is read back with the same panels, widths and colours, straight and slanted.
- [x] A template with soft edges is read as before.
- [x] `npm test`, gradle, tsc and eslint pass.
- [x] Tried on the Manta: grey panels with "Template", opened again. (2026-12-31, the owner on 1.0.4: step 3, "good". The two greys come back unchanged from the Supernote.)

## Outcome (2026-12-31)

Built. `InkCells.isInk` counts an opaque pixel of exactly 157 or 201 as ink, the module answers which pixels those are (`dark`, `light`), and a side whose border is read from the old background takes the grey that more than half of the places along it have. The old ink kept for a border that is not straight keeps its grey too.

- **The JavaScript reader, used only when the Kotlin one fails, still does not see grey.** `src/pixels.ts` is shared and was not changed.
- **A template of another maker** that has pixels of exactly these two greys now counts them as ink, such as ruled lines in the pen's grey. Lines thinner than 4 px are still no walls.
- **Seen on the Manta (2026-12-31, 11:49).** A template with areas and 8 px lines of 157 and 201 is shown with exactly these values ([[FEAT-0018-The-Background-Of-A-Template-Takes-Another-Colour]]). That the picture `generateNoteTemplatePng` writes has them too is not shown yet.

