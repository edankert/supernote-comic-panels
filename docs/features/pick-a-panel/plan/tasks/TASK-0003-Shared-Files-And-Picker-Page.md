---
type: "[[task]]"
id: TASK-0003
title: "Shared files and picker page"
status: done
phase:
owner: user:owner
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17, with the go-ahead for the proposal"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0004-Clear-And-Split-From-The-Picked-Panel]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Shared files and picker page

The shared pure files and the picker component are taken over from supernote-composition-guides. The toolbar screen gets the Action row, and the lasso button "Panel" opens the picker.

## Definition of Done
- [x] The pure files for panel sources, walls, regions and island fill exist here, and each matches its copy in supernote-composition-guides byte for byte (checked with `cmp`).
- [x] The shared picker component exists here, and it is the same component as in supernote-composition-guides.
- [x] The toolbar screen has an Action row with Draw a layout, Split and Clear. Split and Clear open the picker with nothing picked. Draw a layout keeps its current rows.
- [x] The lasso button "Panel" opens the picker with the lassoed panel picked.
- [x] A tap inside a panel this plugin drew is answered at once from its tagged lines, as today.
- [x] The picker shows the picture of the note page. When the picture cannot be made or shown, the panels are outlined on white and the page still works.
- [x] A tap shades the panel under it in its real shape. A second tap unpicks it. A tap outside every panel says no panel was found there.
- [x] The "Panel layers" list starts with "Background Layer", "Main Layer" and "Panels" (when the page has one) ticked. With nothing ticked, the screen asks the user to tick a layer.
- [x] Borders this plugin drew are walls on a ticked layer.
- [x] The picture and each tap are logged with the prefix `CPTIME`.
- [x] `npx jest`, `npx tsc --noEmit` and eslint are clean.

## Steps
1. Copy the shared files from supernote-composition-guides, then check the copies with `diff`.
2. Build the picker page and the Action row on the toolbar screen.
3. Add Panel layers, the ticks and the lasso "Panel" button.
4. Run the checks.

## Notes
The device check is [[TST-0003-Pick-A-Panel-On-Device]]. The picker rules are in REF-0012 of the shared docs repo.

## Outcome
The four shared files are copied byte for byte from supernote-composition-guides, and `cmp` reports each copy the same. The copies were checked with `cmp`, which compares bytes, not with `diff`. Before the copy, `diff` showed that this repo's old pixels.ts and geometry.ts held nothing the new copies lack; the removed lines in pixels.ts were the far-edge cut bug that the shared copy fixes. The picker is the shared PanelPicker component. The toolbar has the Action row, and the lasso button "Panel" opens the picker with the lassoed panel picked. A tap on a panel this plugin drew is answered at once from its tagged lines, before the template is read; no unit test covers that timing, so it is checked only by reading the code. A review after the first build found these faults, now fixed, each with a test that failed before the fix. When the template or the lines on the page could not be read, the picker went on as if there were no walls there, so the picked area could be too large. A white ruled line counted as a wall instead of clearing one. An error while reading was not shown, and "Reading the page…" stayed. A layer with another name than "Panels" that holds this plugin's panels did not start ticked. With no picture, slanted lines were drawn as black blocks (this one has no test). Checks after the review: 236 unit tests pass, tsc and eslint are clean for the plugin's code, and version 0.0.2 was copied to `MyStyle` on the Supernote. Nothing has run there yet.
