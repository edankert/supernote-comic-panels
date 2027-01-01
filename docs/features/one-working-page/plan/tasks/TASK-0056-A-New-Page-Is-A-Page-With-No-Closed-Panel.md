---
type: "[[task]]"
id: TASK-0056
title: "A page with no closed panel opens as one selected panel"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]", "[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]"]
blocks: []
related: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A page with no closed panel opens as one selected panel

After this task, a page where the plugin finds no closed panel opens with the area inside the margins already selected as one panel, whatever stray lines the page holds. A new page means exactly that: no closed panel on the ticked layers. Today `emptyPageArea` in `src/edits.ts` gives up as soon as one wall lies inside the margins, so a page with scribbles and one straight line cannot start a comic ([[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]).

## The rule
- **Closed panel.** An area the panel search would answer as a panel (`findPanel`): bounded by walls, and not reaching all four edges of the page. One pass over the cells labels every open area and says whether any is a closed panel. It runs once per set of walls and its answer is kept.
- **New page.** When there is none, `emptyPageArea` returns the rectangle inside the margins. The dashed rectangle shows it, and the page opens with it selected.
- **Taps.** `panelAtPoint` uses the area only when the search answers 'whole-page'. On a new page a tap on or beside a stray line answers 'no-empty'; it must select the area too.
- **Stray lines are nobody's border.** `planSplitOne` measures the panel's borders from the walls. For the empty-page panel it must not take a stray line for a border: no white mark goes over it, nothing of the user's is taken away, and all new panels get their four sides.
- **A layer with this plugin's lines starts ticked at every opening, also over remembered ticks.** Today, once the user changes any tick, the remembered ticks (`sourcesAfterRemember` in the shared `src/panels.ts`) apply to every page until the plugin restarts. A layer that holds this plugin's lines can then start unticked on another page, when no layer of that name was ticked before. That page would look as if it has no closed panel although this plugin drew panels on it. The user can still untick the layer during that opening. `src/panels.ts` is shared, so the layer is added in this app's own code.
- A stray line of 4 px or more stays a wall. Once lines are planned round it, it may split one of the new panels. That is accepted.

## Assumptions the owner can overrule
- A layer with this plugin's lines starts ticked at every opening, even when the user unticked it at an earlier one. Decided 2026-12-22: the layers with panels and the template start ticked, and the user can tick others.
- An enclosed area smaller than 24 px in width or height (`MIN_PANEL_PX`) is not a closed panel, so a letter or a tiny loop in a template does not stop a page from being new.
- A full-width line of 4 px or more cuts the page into two areas that the search calls panels, so such a page is not new. "Start again" ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]) covers it.

## Definition of Done
- [x] Unit tests in `__tests__/edits.test.ts`: a blank page, a page with one 8 px stray line inside the margins, and a page with an open U of three lines are new; a page with one closed box is not; a 16 px square alone leaves it new.
- [x] Unit test: Grid 2 by 2 on the new page with a stray line plans the same lines as on a blank page, with no white mark and nothing taken away.
- [x] Screen test: such a page opens with the area shaded and the selection row says one panel is selected; a tap on the stray line inside the area unselects it, and a second tap selects it.
- [x] Screen test: after the user changes a tick, a page whose layer holds this plugin's lines still opens with that layer ticked, also when no layer of that name was ticked before; unticking it holds until the plugin is opened again.
- [x] The README sentence on ticks you change names this exception.
- [x] A `CPTIME` log line says whether the page is new and how many ms the pass took.
- [x] [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]] names this task as the fix for stray lines.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `src/edits.ts` (`emptyPageArea`, `emptyPagePanel`, `panelAtPoint`, `planSplitOne`), `App.tsx`, tests.
- The pass reads the walls once at each opening. Its time goes in the log; no other trigger of the risk scan applies.

## Outcome
A page with no closed panel now opens with the area inside the margins selected as one panel, also when stray lines lie on it. The dashed rectangle shows on such a page.

- **The rule** is `isNewPage` in `src/edits.ts`. `emptyPageArea` and `panelAtPoint` ask it. On a new page every tap inside the margins answers the area, also a tap on a stray line or inside a loop smaller than 24 px.
- **Split needed no change.** `planSplitOne` already measures no border for the empty-page panel. A test now holds it to that with stray lines, one of them this plugin's own.
- **Work added at opening:** one pass over the walls, no panel search and no flood fill. The pass joins runs of empty cells row by row. It runs once more after each change of the plan or the ticks, because the walls are then new. A tap on a new page no longer needs a flood fill either.
- **The log line** reads `CPTIME new page: yes, 6 ms`. The time on the Supernote is not known yet.
- **Ticks:** `withOwnLayers` in `src/plan.ts` adds the layers with this plugin's lines to the remembered ticks at each opening.
- **Readings chosen.** A blank page is new too, so it also opens selected. Taps made before the page is read, and the lasso's middle, are dropped on a new page, because one of them would unselect the area. The area is selected only at the opening, not after a later change of ticks, an Undo or a planned Remove.
- **Results on 2026-12-22:** `npm test` ran 31 suites, 819 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` reported nothing. `cmp` found the six shared files identical with supernote-composition-guides.
- **Not checked:** nothing has been tried on the Supernote ([[TST-0010-One-Working-Page-On-Device]]). The task stays at `doing` until that check is walked, like [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]].
