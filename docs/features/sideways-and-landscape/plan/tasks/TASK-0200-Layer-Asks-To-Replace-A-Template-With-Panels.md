---
type: "[[task]]"
id: TASK-0200
title: "Layer asks whether a template with panels becomes a plain background"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["Chat, 2026-12-31"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0198-Layer-Lays-All-Its-Lines-Anew-At-Every-Draw]]"]
blocks: []
related: ["[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]", "[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Layer asks whether a template with panels becomes a plain background

With "Layer" on a page whose template has panels on it, the plugin asks whether to replace that template with a plain white background. After a yes, Draw puts the panels on the layer and makes the background white. No old border is then left to show inside a panel.

## What was suggested and required (2026-12-31)
Considered first: a white background in place of the template, when the template has panels and a layer is chosen. Then required, with the yes to that on the card in [[TASK-0199-The-Plan-Is-The-Panels-Themselves]]: a dialog asks whether the template becomes a plain background. It comes when the page is read and "Layer" is chosen, or later on a switch from "Template" to "Layer", and only when the template has lines that were read as panel lines. It may be a setting of its own on Page set-up, which a yes turns on. A review and a suggestion were requested.

So the background changes only after a yes, never silently.

## What is built
The first suggestion was a question at the opening and a row on Page set-up. The answer of 2026-12-31 named another option: ask only at the tap on Draw, with "Keep" or "Replace". That is what is built. It asks only when it matters, and needs no setting and nothing remembered.

1. **The question** comes when Draw is tapped with "Layer" on, and a border read as a panel's lies in the template. It is the Supernote's own dialog, as before the delete of a template: "This page's template has panels on it. Replace it with a plain white background? Ruled lines or other things on it go too, and undo cannot bring it back." The buttons are "Keep" and "Replace".
2. **"Keep"**, or no answer: Draw lays the panels on the layer and leaves the template.
3. **"Replace"**: Draw lays the panels on the layer first, and then makes the background white in the way of TASK-0194: backup, append, reload. When the second part stops, the panels are on the page and the old template is still under them, and the dialog after Draw says that the template was not replaced.
4. **It comes at every such Draw** while the template holds panels, also after a "Keep", since there is no other place to change one's mind. After "Replace" the template holds none, so it does not come again.
5. It does not come when the way to the background cannot be found in the note file, or when the Background Layer is hidden, since the plugin then reads no panels from it.
6. No writing starts before the answer. The question adds no row to Page set-up and nothing to the settings.
7. The band keeps saying before Draw when an old border stays in sight.

## Definition of Done
- [x] The question comes in the case of point 1 and in no other, before anything is written.
- [x] "Keep" gives the same device calls as "Layer" without the question.
- [x] "Replace" lays the panels first and then changes the background; a stop in between leaves the panels and the old template (the recorded device calls show it).
- [x] After "Replace", a new opening finds the same panels, all on the layer, and the next Draw asks nothing.
- [x] Upright and landscape pages, held either way.
- [x] The help says it; `npm test`, tsc and eslint pass.
- [x] Tried on the Manta, with the time in the log. (2026-12-31, 1.0.4, step 4: the message came up, "Replace" worked, and "Keep" seemed to work without a fault.)

## Outcome (2026-12-31)

Built. Draw with "Layer" asks "Keep" or "Replace" with the Supernote's dialog before any write, when at least four fifths of a panel's side has the template's ink under it (`templateHoldsPanels` in `src/panel-lines.ts`). "Replace" runs the "Layer" Draw and then the background change of TASK-0194 with a see-through picture of the page's size, so the page shows white, and with `keepLines`, so no line leaves the page.

- **Readings chosen.** The background is changed only after a Draw that drew, or found nothing to draw, and passed the same checks a "Template" run asks of it. Otherwise, and when the change stops, the dialog says "The panels are on the page, but the template was not replaced." A template layer unticked by hand gives no ink, so nothing is asked.
- **Added later the same day.** Tests lay and replace on landscape pages and with the tablet held the other way, and read a page after "Replace" from the layer's lines alone: the same two panels, and nothing left to lay. That reading gave each side the width of the finder's 4 px cells (12 for 8 px), since there is no old ink to measure; a side now takes the line of the page or the plan that lies along it (`panelsFromPlan.ts`).
- **Not shown.** Nothing was tried on a Supernote, so it is not known what the see-through picture looks like as a background there, or how long the step takes.

