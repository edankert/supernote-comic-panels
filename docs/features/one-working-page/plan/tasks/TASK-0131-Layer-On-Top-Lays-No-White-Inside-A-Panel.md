---
type: "[[task]]"
id: TASK-0131
title: "Layer on top lays no white inside a panel"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on 0.0.42"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]"]
blocks: []
related: ["[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Layer on top lays no white inside a panel

After this task, a Draw with "Layer on top" never covers an old border inside a panel with white, so it hides nothing of the drawing there. The white over the gaps between panels and over the margin stays.

## How it is in 0.0.42
A border of the template, or of the user's own straight lines, lies under the drawing. "Layer on top" lies over the drawing. When Merge, Move or Border off takes such a border away, Draw lays a white strip over it on the top layer. That strip also hides the drawing on every layer in between. On copy A of page 16 it cut the sketch across the merged panel.

The answer recorded on card 56566c87c983 was to do this, with a warning. Since 2026-12-28 the decision is that it must not be done: white on the top layer would hide drawing on the layers between it and the template.

## Handoff, 2026-12-28, 15:12
- **Built** (15:43) and read by the main session. The tests were written after the code, so "Failing tests first" stays open.
- **Next:** [[TASK-0133-The-Band-Shows-A-Warning-Sign]], then a card before installing 0.0.43. After the install the owner walks steps 46 and 47 of [[TST-0010-One-Working-Page-On-Device]].
- **Answered** (card e3d44d351d4e): a new page with a white background is not built, Draw only warns (decided 2026-12-28, for the time being); the user's own line stays and the band warns; the warning gets a triangle and bold text, [[TASK-0133-The-Band-Shows-A-Warning-Sign]]. It is built after this task.

## Decided, 2026-12-28 (card 66168edd883d)
Option 2: the change is possible and the old border stays in sight. Draw makes the change on the Panels layer and lays no white inside a panel. A merged panel therefore keeps the old line across it until the user chooses "Template" or erases a line of their own. Added condition: the template, or the old layers with those lines, should really go. The message at the top must make this clear before Draw is tapped, and Draw then closes the screen.

This replaces the first answer on card 56566c87c983, and the white over old borders that [[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]] built for "Layer on top".

Read as: the user removes the template or the old lines; the plugin only says so. Comic Panels takes no template and no line of the user's away. Set aside: refusing the change with "Layer on top" (the option I had recommended).

## Asked, 2026-12-28
Can the plugin take the template away?
- Not on a page that exists. No call of `sn-plugin-lib` changes the template of such a page (REF-0011 of supernote-plugins-common). A plugin can only add a page with another template and copy the drawing to it, and undo cannot take that page back.
- The user's own lines can be deleted. The lasso can hold them alone only when nothing else lies among them; otherwise undo is lost.
- Decided: in both cases the old border stays and the band warns before Draw. The new white page of card e3d44d351d4e is not built for now ([[TASK-0134-Layer-On-Top-Can-Draw-On-A-New-White-Page]]).

## What changes
- **No white inside a panel.** With "Layer on top", Merge, Move, Slant, Border off, a thinner border and Start again take this plugin's lines away and draw the new ones. They plan no white over a border of the template or of the user's own lines. White goes only over the gaps between the panels as planned, and over the margin. "Template" keeps its white as it is.
- **The band says it before Draw.** When the plan leaves an old border in sight, the band says where it is and what to do: the page's template, or the layer of the user's own lines by its name. It replaces "White will cut your drawing at old borders." and shows only while such a border is really in sight, so not when a new line covers it.
- **Draw closes the screen**, after every Draw ([[TASK-0132-Draw-Always-Closes-The-Screen]]).
- **The page is read back as drawn.** After such a Draw, the next opening must show the merged panel as one panel, though the old border is still on the page. So when the panel layer holds every border of the page, the page opens with only that layer ticked under Panel layers. The user can tick the others by hand.
- White marks that an earlier version laid inside a panel are taken away by the next Draw with "Layer on top".
- No safety step of Draw gets weaker, and undo still takes everything back.

## Definition of Done
- [x] The owner's choice is written here before any code changes.
- [~] Failing tests first: with "Layer on top" no plan holds white inside a panel; with "Template" the white stays as it is. The tests exist (`__tests__/layerOnTop.test.ts`) and pass, but were written after the code.
- [x] A test: a page with the panels in its template, drawn with "Layer on top", merged and drawn again, opens with the merged panel as one panel.
- [x] Screen tests: the band names the template or the layer of the user's lines, stays one line high where it is now, and Draw closes the screen.
- [x] README, help, a step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it, and the sentences for `CLAUDE.md` are written here.
- [x] `npm test`, one `npm run both-ways`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner sees on the Supernote that no drawing inside a panel is hidden.

## Outcome, 2026-12-28
With "Layer on top", Draw now lays no white inside a panel, the picture shows an old border that stays, and the band says where it is. Built and tested in node, not yet seen on a Supernote.

- **Where.** `whiteKeeper` and `oldBordersInSight` in `src/drawWhite.ts`, the warning texts in `src/plan.ts` (section "Warnings in the band"), the Draw in `src/supernote.ts`, the page in `App.tsx` and `src/PlannedLines.tsx`.
- **Tests.** `__tests__/layerOnTop.test.ts` (new), and new or changed tests in `draw.test.ts`, `drawFromTheApp.test.tsx`, `screen.test.tsx` and `shapeMark.test.ts`. They were written after the code, not before it, so the box "Failing tests first" stays open. Afterwards the behaviour was switched off by hand: the tests of `layerOnTop` and `draw` for the white, and the reading-back test, then failed.
- **Checks.** `npm test` 2763 of 2763 in 46 s, `npm run both-ways` 300 of 300 plans with no difference in 175 s, tsc, eslint, and `npm run speed:tablet` with no press slower than before.
- **Readings chosen.** The plan itself still holds the white; it is left out at Draw and on the picture, so a switch between "Layer on top" and "Template", Undo and Redo work on a plan already made. A white mark is left out whole when any part of it that no new black line covers lies inside a panel. When the page has no panel left, no white is drawn. The mark that says the layer holds every border is the shape mark with the part `s2` ([[RISK-0015-The-Shape-Mark-Tag-Is-A-Stored-Format]]); it wins over the ticks the plugin remembered, and the user's lines are then not ticked by themselves. The old border's warning takes the place of the sentence "Planned: …", so that the band stays one line high.
- **Not done.** Old borders round a panel that is not four straight sides, such as an L, get no line of this plugin, so such a page reads back as before.

Sentences for `CLAUDE.md`, written there on 2026-12-28: "With "Layer on top", Draw lays no white inside a panel, whatever the change; white over the gaps and the margin stays, and "Template" keeps all its white. A white mark an earlier version laid inside a panel goes at the next such Draw. An old border of the template or of the user's own lines that stays in sight shows on the picture and is named in the band before Draw (`oldBordersInSight` in `src/drawWhite.ts`). When the panel layer holds every border, the shape mark says so (part `s2`), and the page opens with only that layer ticked." The sentences "A change that takes such a line away also covers in white whatever old border of the template or of the user's lines would show again (`coverShowing` in `src/edits.ts`), and the band says "White will cut your drawing at old borders." when that white goes inside a panel.", and "Moving a level or upright border … gets a white mark", hold with "Template" only and need that added.

## Seen on the Supernote, 2026-12-28, 0.0.43
Tried on a copy of a page with "Layer on top" (16:12 to 16:17). Every step passed: the band warned on one line, the sketch is whole across the merged panel with the old border still there, the merged panel is selected as one panel, and three undo taps brought everything back. The device log agrees: the first Draw put 16 border lines on Panels, the merge drew 2 lines, took 7 old ones away and laid 0 white marks, and the page then opened with the mark `s2`.

That page held only the borders of its template. No line of the owner's own was a panel border there, so the warning that names the user's layer is not seen yet.

## Can the plugin hide a layer? Asked on 2026-12-28
Nothing is built for it.

- **A normal layer: yes.** `modifyLayers` with `isVisible: false` hid a layer on a copied page (supernote-event-probe TST-0021, page 8, A5 X2, 2026-12-27). Tried on an added layer only; Main Layer was not tried, and neither was the Supernote's undo after it.
- **The Background Layer, which holds the template: no.** `modifyLayers` refuses it with error 107, "layerId must be >= 0" (REF-0002 of supernote-plugins-common). The plugin API docs say its visibility can change, so hiding it by hand in the Supernote's own layer list may work. The owner is asked to look.
- **By hand it works.** Seen on 2026-12-28, 18:27: the Supernote lets the user hide it. The band says so from [[TASK-0136-The-Warning-Says-To-Hide-The-Background-Layer]] on.
- **What it means for an old border.** Hiding works on a whole layer. An old border on Main Layer would take the drawing there with it. It helps only for a layer that holds nothing but old lines.
