---
type: "[[issue]]"
id: ISS-0001
title: "The back button ‹ in the title bar is much smaller than ✕ and the Supernote's own back icon"
status: fixed
phase:
owner: unassigned
created: 2026-12-18
updated: 2026-12-30
source: ["Chat, 2026-12-18, about the back button in all Supernote plugins"]
reported_by: "user:owner"
question: ""
severity: low
component: "src/PanelPicker.tsx (TitleBar)"
parent: ""
related: ["[[TASK-0003-Shared-Files-And-Picker-Page]]", "[[TST-0002-Comic-Panels-On-Device]]", "[[TST-0003-Pick-A-Panel-On-Device]]", "[[TASK-0014-Take-The-Shared-Picker-File-With-A-Back-Icon-As-Big-As-Close]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The back button ‹ in the title bar is much smaller than ✕ and the Supernote's own back icon

## Problem
On every sub-page of Comic Panels, the back button at the top left of the black title bar is a small, thin ‹. It is much smaller than the ✕ that closes the main page, and it was reported as much smaller than the back icon on the Supernote's own screens. A small back button is harder to see and to aim at with the pen.

> [!note] Reported — 2026-12-18 (user:owner)
> The back icon ‹ is too small in this plugin and in the other Supernote plugins, compared with the back icon people know. Requested: review it and file an issue in each plugin project.

The ‹ is a text character, U+2039 (a single angle quotation mark). It is drawn by `TitleBar` in `src/PanelPicker.tsx` (line 22), with the style `barIcon` (line 225): `{fontSize: 34, color: '#ffffff'}`. The ✕ uses the same style. `App.tsx` uses the same `TitleBar` (line 938). The same code is in all six plugins that show a ‹: perspective-guides, tone-fill, figure-guides, layer-tools, comic-panels and composition-guides. Each of them gets its own issue.

## Where the ‹ shows
The ‹ replaces the ✕ whenever a page has somewhere to go back to. In this plugin that is:

- the Layout, Layer and Border width pages, opened from a row of the Comic Panels screen (`App.tsx` line 940, `subPage` not `main`);
- the Panel page, which Split and Clear open after Next on the picker; its ‹ goes back to the picker (`App.tsx` line 940, `backToPicker`);
- the Panel layers page of the picker, opened from its layer row (`src/PanelPicker.tsx` line 154).

## Repro
1. Open Comic Panels on a Supernote and tap the Layout row.
2. Look at the ‹ at the top left of the title bar, and compare it with the ✕ on the main page and with the back icon on a Supernote system screen.

## Expected
The ‹ reads as large as the ✕ and as the Supernote's own back icon, with strokes about as thick as the ✕'s.

## Actual
The ‹ is less than half as wide as the ✕, about 70 % of its height, and drawn with thinner strokes.

## Evidence
- ‹ is a punctuation mark. Fonts draw it at the height of small letters, with thin strokes, so at the same font size it is much smaller than ✕.
- Measured on a tablet screenshot of Perspective Guides, which has the same title bar (2026-12-17, 1920 x 2560 px): the title bar is 135 px tall, against 72 in the style, so one style unit is 1.875 px. The ✕ is 41 px wide and 42 px tall. Font size 34 is therefore about 64 px.
- Drawn on the computer in Roboto at 64 px (the tablet's text looks like Roboto): ‹ is about 19 px wide and 30 px tall, against 46 px for a capital P. This is an estimate from the font, not a measurement on the tablet.
- Not measured: the Supernote's own back icon. A tablet screenshot of one of this plugin's sub-pages next to a Supernote system screen with its back icon would settle the target size.

## Suggested fix (not decided)
For whoever plans the fix:

- Draw the back icon as a shape instead of a text character. For example, a `View` with two borders, turned 45 degrees, sized like the ✕ (about 22 style units, stroke about 2). Or give the ‹ alone a larger font size.
- Keep the tap area at least the size of the current `barButton` (72 high, 20 padding on each side).
- Keep `accessibilityLabel="Back"`.
- Make the same change in all six plugins. The rule for the shared title bar will be recorded in `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`; link to it rather than copying it here.

The check after the fix: a tablet screenshot of a sub-page, with the ‹ measured against the ✕.

## Intake notes
- Sibling search: no sibling found (searched `docs/issues/`, which does not exist yet; this is the repo's first issue; terms: back, ‹, title bar, TitleBar, barIcon).
- Related: TASK-0003 brought the shared `PanelPicker` and its `TitleBar` into this repo. TST-0002 and TST-0003 tap ‹ in their steps.
- Risk scan: no trigger applies. The fix adds no dependency, setting, path or long step.
- Impact analysis: no `REQ-*` exists in this repo, so nothing conflicts.

## Next Actions
- [x] Built on 2026-12-19: the drawn ‹ is in version 0.0.6, copied to `MyStyle` at 13:24 (the same shared file as Composition Guides 0.0.7). The issue stays `open`: it has no linked test, so the verification gate (HC-003) leaves `fixed` to a person. The owner has not looked at it yet. Open check: step 26 of TST-0006 in Composition Guides, and a glance at the Layout page here. When the owner has seen it, a person sets `fixed` or adds a linked test or records a verification waiver.
- [~] Take a tablet screenshot of a sub-page next to a Supernote system screen, to fix the target size. The arrow is a drawn shape now, sized in `src/Look.tsx`. Its look on the Supernote is step 92 of [[TST-0010-One-Working-Page-On-Device]].
- [x] Plan the fix for the next release, under a task. Planned on 2026-12-19: [[TASK-0014-Take-The-Shared-Picker-File-With-A-Back-Icon-As-Big-As-Close]] takes the fixed `src/PanelPicker.tsx` from supernote-composition-guides, where ‹ becomes a 22 by 22 square with two 2-wide white sides turned 45 degrees. The look is checked on the tablet in that plugin.

## Fix
Fixed on 2026-12-30, with a test linked now. The arrow at the left of a sub-page is a drawn shape as big as the other title bar marks (built by [[TASK-0014-Take-The-Shared-Picker-File-With-A-Back-Icon-As-Big-As-Close]], now in `src/Look.tsx`). `__tests__/look.test.tsx` checks it. Nobody has confirmed its size on the Supernote: step 92 of [[TST-0010-One-Working-Page-On-Device]].
