---
type: "[[task]]"
id: TASK-0044
title: "Cover gaps lays white over the gaps, so drawing that runs over a border is hidden"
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
related: ["[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
---

# Cover gaps lays white over the gaps, so drawing that runs over a border is hidden

Cancelled. [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] drops Cover gaps. Decided 2026-12-21: the gaps are not to be solved with white paint on the layers. It was built in 0.0.15. [[TASK-0066-The-Split-And-Edit-Pages-Go]] takes the code out; `coverStretch` and `coverView` stay, because Remove and Move border use them.

After this task, the plugin can lay white lines over the gaps between panels and over the margin, so a sketch that ran over a border looks tidy. This is the nearest the Supernote comes to Clip Studio Paint's panel mask. It is item 4 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]], accepted on 2026-12-20 with a caveat (see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]).

## The caveat
> [!note] Reported — 2026-12-20
> White over the gaps has been tried. It works when its layer is the top one.
>
> Cover gaps is accepted, with one limit: it does not work when panels mainly come from templates on the Background Layer.

**What is understood.** White hides drawing only when the white lies on a layer above that drawing. The owner has tried this: it works when the layer with the white is the top layer of the page.

**What the caveat is read to mean.** On the usual way of working, the panel borders come from the page's template, which sits on the Background Layer under every other layer. The owner adds panel lines and white covers on Main Layer and draws on other layers (supernote-perspective-guides FEAT-0006 records this). White in the gaps then hides the drawing in the gaps and the margin. It does not tidy the border itself: a stroke that crosses a template border lies above it, and white over that stroke would hide the template border too. So on a template page the strokes stay visible where they cross the borders.

**What stays unclear.** The caveat may mean more: that on a template page Cover gaps should not be offered at all, or that it fails there in some way already seen. The planner could not tell which. The plan below builds the reading above, which refuses nothing, and says the limit in the message line. It also points at a way round: Border style ([[TASK-0040-Border-Style-Changes-Drawn-Borders]]) covers a template border in white and draws it again as this plugin's line on the chosen layer, after which Cover gaps tidies that border fully.

## Where it lives on screen
Edit page, Change: **Cover gaps**. One row:
- **Where**: "Selected panels" or "Whole page", starting on "Whole page" when no panel is selected, otherwise on "Selected panels".

The preview shows the white over the gaps as a light grey hatch, because white on white would not show.

## What it plans
- **The gaps**: for each pair of neighbouring panels, white lines filling the space between the outer edges of the two facing borders, along the stretch they share; the crossings where gaps meet are filled too.
- **The margin**: white lines filling the space between the outer edge of the outermost borders and the page edge, on all four sides (with "Selected panels": only the parts beside the selected panels).
- Each white line stops short of every border by the pixel model (`coversPixel`), so no border pixel turns white, whether the border is a template border or this plugin's line.
- A gap or margin wider than the widest white line the Supernote accepts is filled with several lines side by side, overlapping 2 px.
- The white lines carry this plugin's tag as white marks (part `w`), so Clear never removes them and Remove "All panels" ([[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]) takes them away.
- On a page whose borders come from the template, the message line says after ‹: "The gaps are covered. Drawing that crosses a template border still shows on the border."

## What it refuses
- The Layer row's layer is not the top layer of the page (`layersTopFirst`): "Cover gaps hides drawing only from the top layer. Pick the top layer in the Layer row, or move this layer to the top in the Layers panel."
- No gap or margin found: "There is no gap or margin to cover here."
- More white lines than `COVER_LINES_MAX` (assumed 200; set after the device probe): "Covering this would take about N seconds to draw. Choose fewer panels." Draw inserts about 0.175 s per line (`INSERT_SECONDS_PER_LINE`).

## Assumptions the owner can overrule
- Cover gaps does not move a layer to the top itself (`sortLayers` is in the SDK but has not run in these plugins); it asks the user to pick the top layer.
- The widest white line is not known. Until the probe below says otherwise, `COVER_LINE_MAX_PX` is 48 px, a guess: the white marks measured so far were about 20 px wide.
- Drawing on the same layer as the white, made before it, is covered too, because a later line lies over an earlier one on one layer. The probe checks this.

## Definition of Done
- [ ] Device probe first, in any build before this task: a log-only step that inserts three white lines of 48, 96 and 192 px on a copy page and reads them back, so the widest accepted line is known (CPTIME lines with the asked and the read width). Also: white on the top layer over a stroke made earlier on the same layer.
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0044"): a 2 x 2 template page with gaps of 48 px and margins of 120 px: white lines fill every gap and the four margins; a gap of 96 px with a 48 px maximum gets two lines overlapping 2 px; "Selected panels" covers only the gaps and margins beside the selected panel; a layer that is not the top layer is refused with its sentence; too many lines are refused with the seconds.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`: on page 19's numbers with a stroke drawn across a gap, after the cover every page pixel in the gap and the margin is white, and every pixel of the template borders and of this plugin's lines is still black.
- [x] Screen tests against the stand-in Supernote: Cover gaps shows Where; the preview shows the hatch; ‹ plans the change; with the Layer row on a lower layer, the sentence shows and nothing is planned; Draw receives the white lines with this plugin's tag.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner: on a copy of a template page with sketching over the borders, pick the top layer and Cover gaps, Whole page, then Draw. The gaps and margins are clean; the strokes across the borders show on the borders, as expected. Then on a page this plugin drew, the borders are clean too.

## Notes
- Files: `src/edits.ts`, `src/EditPage.tsx`, `src/plan.ts`, `src/supernote.ts` (probe only), tests.
- Risk: [[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]].

## Outcome
Built on 2026-12-21. On the Edit page, Change: Cover gaps shows the Where row and the covered parts in light grey. ‹ plans white lines over the gaps and the margin, and Draw receives them as white marks with this plugin's tag. Nothing of the user's drawing is deleted: the change only adds white lines, and Draw's and Clear's rules are unchanged.

Evidence, all on 2026-12-21:
- `npx jest __tests__/edits.test.ts __tests__/whiteMarks.test.ts -t "TASK-004[34]"`: describe "TASK-0044", 6 passed ("a 2 x 2 template page: white lines fill every gap and the four margins, and cover no border and no panel", "a gap 96 px wide between two lines of this plugin, with a 48 px maximum, gets two lines of 46 px overlapping 2 px", "\"Selected panels\" covers only the gaps and margins beside the selected panel", "each refusal plans nothing and says why", "the widths of lines side by side: …", "planCounts and the main page count gap covers"); "Cover gaps on page 19: white over the gaps and the margin, pixel by pixel", 1 passed ("every pixel of the gaps and the margin is white, the sketch in them is covered, and every border pixel is still black"). That test paints every planned line by the pixel model on page 19's template plus a panel of this plugin's lines and a sketch stroke across a gap, and checks every page pixel: no border pixel white, no gap or margin pixel left uncovered, no pixel inside a panel white.
- `__tests__/screen.test.tsx`: "Cover gaps shows Where, starting on Whole page with no panel selected; …" and "Cover gaps with \"Selected panels\" covers only beside the selected panel, and on a lower layer it shows the sentence and plans nothing" passed. They check the light grey preview, the log line "CPTIME edit preview: cover gaps whole page, N px left to 1 px lines, 0 panels, 0 black lines, N white marks, 0 taken away", "Planned: 1 gap cover", a Draw that receives a 'cover' change whose lines are all white with pen colour 254 and tagged w1, w2 …, and the top-layer sentence with Draw off on the layer "Sketch".
- `__tests__/drawPlan.test.ts`, "logs each white line of Cover gaps with the width it is sent with, …": passed.
- `npm test`: 26 suites, 687 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. `cmp` exits 0 for the six shared files.

Readings chosen:
- The caveat is read as the note reads it: Cover gaps is not refused on a template page; after ‹ the message line says "The gaps are covered. Drawing that crosses a template border still shows on the border."
- A layer that Draw will make counts as the top layer, because a new layer goes on top.
- The gaps and margin are found as the space between borders that touches the page edge, plus narrow enclosed spaces (as wide as a gap) that run round panels. A border cell with no template or line pixel in or beside it is the user's own line and stays whole.
- Each white line runs along the shut sides of its stretch, so its round ends lie where the stretch is open. Pixels the wide lines cannot reach, such as an inside corner, get 1 px white lines.
- The preview shows a flat light grey, not a hatch: the e-ink screen draws a flat fill faster and it reads the same.
- "Selected panels" covers the gap and margin next to each side of a selected panel, measured on the middle line of that side.
- `COVER_LINE_MAX_PX` stays at the guessed 48 px and `COVER_LINES_MAX` at 200.

Not done:
- The device probe on a copy page was not built. Instead, Draw already logs each planned white line with its width before it inserts it ("CPTIME plan: white mark cp1|…|w1 …, 48 px, 4608 units, colour 254"), and the next opening of the plugin logs each line of this plugin as the Supernote holds it ("CPTIME on page: … penWidth …, thickness …"). The first tablet Draw of Cover gaps therefore shows the widest width the Supernote keeps. Whether white covers a stroke made earlier on the same layer is not proved either.
- The tablet check with the owner.
