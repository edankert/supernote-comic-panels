---
type: "[[issue]]"
id: ISS-0002
title: "Panel layers opens a page of ticks for a choice of at most five layers"
status: deferred
phase: "[[PHASE-999-Parking-Lot]]"
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after walking build 0.0.9 on the tablet"]
reported_by: "user:owner"
question: "Which control should Panel layers become? (a) a row of toggle buttons on the main page, one per layer, at most five; (b) a drop-down that stays open with a tick on each line; (c) keep the sub-page. Recommendation: (a). Any change goes into src/PanelPicker.tsx, which is shared with Composition Guides, so it lands in both plugins."
severity: low
component: "src/PanelPicker.tsx (Panel layers sub-page)"
parent: ""
related: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]]"]
tests: []
---

# Panel layers opens a page of ticks for a choice of at most five layers

## Problem
To choose which layers' lines count as panel borders, the user taps the Panel layers row and a whole page of tick rows opens. A more fitting control is requested. The page is drawn by `src/PanelPicker.tsx`, a file shared byte-identical with supernote-composition-guides, so a change lands in both plugins.

> [!note] Reported — 2026-12-20, after walking build 0.0.9 on the tablet
> The panels are not drawn accurately: lines reach past the panels they split.
> Undo does not work, and the sticker way does not seem to be used rightly.
> The layer is better chosen from a drop-down. For choosing several layers, a more fitting control is to be proposed.

The choice of several layers in the third sentence is this row. The single layer choice, the Layer row, is [[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]].

## Options
- **(a) A row of toggle buttons on the main page, one per layer (recommended).** A Supernote page has at most five layers: Background Layer, Main Layer and three more. Five short buttons fit on one row, each dark when ticked. The choice is visible at a glance and takes one tap, with no page to open and close.
- **(b) A drop-down that stays open, with a tick on each line.** It looks like the Border width and Layer rows. It closes only when the user taps outside it. `src/DropDown.tsx` closes on a choice today, so it would need a new mode, and that file is shared too.
- **(c) Keep the sub-page.** No work, and no change in Composition Guides.

With (a) or (b), long layer names must be cut to fit, and the rule that nothing ticked asks the user to tick a layer stays.

## Expected
The answer to the question above. Then a task under [[FEAT-0004-One-Main-Page-With-Split-And-Merge]], with the same change in supernote-composition-guides in the same session.

## Actual
A tap on Panel layers opens a page with a tick row per layer and a ‹ to go back.

## Intake notes
- Sibling search: no sibling found (searched `docs/issues/` for: layer, tick, Panel layers, PanelPicker, widget, drop-down).
- Impact analysis: no `REQ-*` or `ADR-*` exists. The only constraint is the shared-file rule in `CLAUDE.md`: `src/PanelPicker.tsx` stays byte-identical with Composition Guides.
- Risk scan: no trigger applies. No dependency, setting, path or long step is added.

## Next Actions
- [ ] The owner picks an option.
- [ ] If (a) or (b): plan a task under FEAT-0004 and the matching task in supernote-composition-guides.

## Deferred
Deferred on 2026-12-30: not needed for 1.0.0. Panel layers is now one row on Page set-up that still opens a page of ticks, and the layers tick themselves. No option was ever chosen.
