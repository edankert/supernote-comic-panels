---
type: "[[task]]"
id: TASK-0022
title: "The Layer row picks from a drop-down"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after walking build 0.0.9 on the tablet"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0015-Border-Width-Picks-From-A-Drop-Down]]", "[[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
superseded_by: "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]"
---

# The Layer row picks from a drop-down

The Layer row on the main page says which layer the panels are drawn on. After this task, a tap on it opens a drop-down list, like the Border width row, instead of a page of its own. The user no longer types a name for a new layer.

> [!note] Reported — 2026-12-20, after walking build 0.0.9 on the tablet
> Three points. Drawn lines are not accurate: they stick out past the panel they split.
> Undo does not work; the sticker way does not seem to be used rightly.
> The layer should be picked from a drop-down, and the choice of several layers needs a control that suits it better.

This task answers the drop-down for the layer. The choice of several layers is the Panel layers row, which is [[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]].

## What changes
- Today a tap on Layer opens a sub-page (`subPage === 'layer'` in `App.tsx`) with a list of layers, "+ New layer" and a field to type the new layer's name.
- After this task, a tap opens a drop-down. It lists the page's layers, top first, and one entry for a new layer, named by `freshLayerName` in `src/plan.ts`, for example "New layer: Panels".
- The sub-page and the name field go. A new layer can be renamed in the Supernote's own Layers panel.
- The drop-down is `src/DropDown.tsx` as it is. It is shared byte-identical with supernote-composition-guides, so it is used, not changed.

## Definition of Done
- [x] The Layer row opens `DropDown` with the page's layers top first, then the new-layer entry. The row shows the chosen entry.
- [x] The list holds the same layers the sub-page lists today. The new-layer entry is left out when the sub-page today offers no new layer (for example a page that already has the most layers the Supernote allows).
- [x] The sub-page `'layer'`, its name field and the `newName` state are gone from `App.tsx`. Nothing else in the plugin asks the user to type.
- [x] Choosing the new-layer entry makes the layer with that name at Draw, as today.
- [x] Screen tests against the stand-in Supernote: the list order, choosing an existing layer, choosing the new layer, and no sub-page.
- [x] The README and the Layer step of [[TST-0006-One-Main-Page-On-Device]] describe the drop-down.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds `src/DropDown.tsx` and the other shared files identical with supernote-composition-guides.

## Notes
- [[TASK-0015-Border-Width-Picks-From-A-Drop-Down]] did the same for Border width; follow its pattern.
- The summary to the owner should say that the name can no longer be typed in the plugin, and that the Supernote's Layers panel renames a layer.

## Outcome
The Layer row is a `DropDown` (`src/DropDown.tsx`, unchanged). Its choices come from `layerDropDownChoices` in `src/plan.ts`: the page's layers top first (`layersTopFirst`), then "New layer: <name>" with the name from `freshLayerName`, left out when `freeLayerId` finds no free id. `layerChoiceOf` turns the pick into the `LayerChoice` Draw takes, so a new layer is still made at Draw under that name. The sub-page `'layer'`, its name field, the `newName` state and `SUBPAGE_TITLES.layer` are gone. `EMPTY_LAYER_NAME_MESSAGE` went too: only the name field could make a new layer's name empty. No `TextInput` is left in the plugin. Screen tests in `__tests__/screen.test.tsx` ("the Layer drop-down") cover the list order, an existing layer, the new layer, a page with no layer called Panels, a full page and no sub-page. The README and TST-0006 (step 1a) describe the drop-down.

The name of a new layer can no longer be typed in the plugin; rename it in the Supernote's own Layers panel.
