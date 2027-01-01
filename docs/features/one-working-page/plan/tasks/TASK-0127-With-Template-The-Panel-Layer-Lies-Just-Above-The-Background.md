---
type: "[[task]]"
id: TASK-0127
title: "With Template the panel layer lies just above the background"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Cockpit card 56566c87c983, 2026-12-28"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: ["[[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]]"]
blocks: []
related: ["[[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]]", "[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# With Template the panel layer lies just above the background

After this task, a Draw with "Template" puts the panel layer of the open page under all drawing, just above the background. The white strips over old borders then no longer cut through a drawing.

## How it is today
- A Draw with "Template" does two things. It puts the borders and white strips on the layer under "Draw on layer" of the open page. Then it adds a page with those panels as its background. The lines stay on the open page; the new page does not get them as lines.
- A layer that Draw makes lies on top, so its white strips hide the drawing on the open page.

## What changes
- After the lines are saved, Draw moves the panel layer to the bottom with `sortLayers`: all ids of the page, top first, the panel layer last, never -1. It does nothing when the layer is already the lowest.
- Only a layer that holds nothing but this plugin's lines, or that Draw makes, is moved. When it also holds the user's drawing it stays where it is.
- The open page keeps its panel layer, and the new page has the panels only in its background (decided 2026-12-28).
- When the move fails, the page asks the user to move the layer. Nothing is taken back.
- White gap lines of an earlier "Layer on top" may stay on the layer. They then lie under the drawing.
- Choosing "Layer on top" again moves the layer up at the next Draw, as now.

## Reading chosen
One Draw still does both steps, as now: the layer on the open page and the new page with the template. The answer on the card describes this as the way the panel layer works now. The card spoke of making the template "later"; a separate step is not built unless it is required.

## What is known about the call
`sortLayers` put Main Layer (id 0) under two other layers in the test of 2026-12-28 (order `[1, 2, 0]`, supernote-event-probe TST-0024), and a list in the other direction gave the reversed order. So a layer under Main Layer is expected to work. A layer just above the background has not been looked at on the page.

## Definition of Done
- [x] Failing tests first: the panel layer goes to the bottom on a page with one, two and four layers. No call is made when it is there already or when it holds the user's drawing, and a refused call gives the sentence.
- [x] A test: the new page has the panels in its background and no panel lines, and its other layers keep their order.
- [x] README, help, one step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it. The sentences of `CLAUDE.md` are written here.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner sees the drawing whole on the open page after a Draw with "Template", also where a template border went.

## Outcome, 2026-12-28

A Draw with "Template" now moves the panel layer of the open page to the bottom, just above the background. Built and tested in node, not yet seen on a Supernote.

**Evidence.** `__tests__/draw.test.ts`, "with Template the panel layer goes just above the background": two and four layers, no call with one layer or when already lowest, nothing planned moves an own-only layer and leaves a shared one, a refused call gives the sentence. `__tests__/templateRun.test.ts`: the new page has the panels in its background, no panel lines, and its other layers in order.

**Readings chosen.**
- One Draw does both steps, as the note says. The layer is also moved when nothing is planned but it is not yet lowest, and when Draw draws only the lines because "Update this page" is refused.
- Only a layer that holds only this plugin's lines, or that Draw makes, and that has border lines is moved.

**Sentences for `CLAUDE.md`.** Add: "With "Template", Draw moves the panel layer of the open page under all other layers, just above the background, with `sortLayers` (`lowerLayer` in `src/supernote.ts`), only when it holds only this plugin's lines or Draw makes it; when that fails the page asks the user to move it."

## Seen on the Supernote, 2026-12-28, 0.0.43, "Template"
A vertical line was added and moved across the four rows of copy B, and drawn with "Template" (16:26). The drawing on copy B stayed whole. Draw covered eight short stretches of template borders in white there. The device log shows the new Panels layer moved under all other layers (`sortLayers [3,1,0,2]: ok`).
