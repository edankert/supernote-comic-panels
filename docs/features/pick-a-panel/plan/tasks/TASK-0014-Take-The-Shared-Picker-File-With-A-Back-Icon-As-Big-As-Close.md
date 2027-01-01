---
type: "[[task]]"
id: TASK-0014
title: "Take the shared picker file with a back icon as big as ✕"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, after trying Composition Guides 0.0.5 on the tablet: the back icon is too small, among other remarks", "Chat, 2026-12-18, on the back icon in all Supernote plugin projects: it is much smaller than the usual one"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]]", "[[TASK-0009-Take-The-Shared-Picker-File-With-Its-New-Options]]", "[[TASK-0013-More-Below-In-Its-Own-Bar-Covers-No-Row]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Take the shared picker file with a back icon as big as ✕

On every sub-page of Comic Panels, the back icon ‹ becomes a drawn shape as big as ✕. Nothing else changes for a user of Comic Panels. The change arrives as a copy of `src/PanelPicker.tsx`, the file shared with supernote-composition-guides, which must stay byte-identical in both repos. This fixes [[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]].

## What arrives, and from where
Composition Guides changes the shared file in two tasks, in this order. Each copy is taken here when that task's own checks pass.
1. **Its TASK-0023.** `TitleBar` draws ‹ as a square 22 by 22 with only its left and bottom sides, each 2 wide and white, turned 45 degrees, with `marginLeft: 8`; the tap area (`barButton`) and `accessibilityLabel="Back"` stay. These are the sizes Tone Fill and Perspective Guides already use. Two optional props come with it: a narrower right column for `SettingRow`, and a description for the Panel layers row. Comic Panels passes neither. A new test file, `__tests__/titleBar.test.tsx`, is copied too.
2. **Its TASK-0024.** One optional slot under the picture in `PanelPicker`, and possibly opt-in props for a tighter footer. Comic Panels passes none of them, so its picker page looks as before.

## Files this task may touch
- `src/PanelPicker.tsx` (the copy) and `__tests__/titleBar.test.tsx` (the copy).
- Only if a screen test here finds the ‹ by its text character: that test, so it finds the button by its label "Back" instead. What it expects stays the same.
- This note, [[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]] and the snapshot.
- Must not touch: `App.tsx`, any other file under `src/`, and `docs/features/undo-a-drawing/`, which another session planned on 2026-12-19.

## Definition of Done
- [x] After each copy, `src/PanelPicker.tsx`, `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts` here are byte-identical with those in supernote-composition-guides (`cmp`).
- [x] `__tests__/titleBar.test.tsx` runs here and passes.
- [x] `App.tsx` here passes none of the new props, and the screen tests pass without a change to what they expect.
- [x] `npx tsc --noEmit`, `npx eslint src __tests__ App.tsx index.js` and `npx jest` pass.
- [x] At close-out, [[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]] is set to `fixed`, naming this task. 2026-12-30. The look at the size of the arrow is [[TST-0010-One-Working-Page-On-Device]] step 92.

## Outcome
The first copy, from Composition Guides' TASK-0023, arrived on 2026-12-19. `src/PanelPicker.tsx` and `__tests__/titleBar.test.tsx` were copied, and `cmp` finds `src/PanelPicker.tsx`, `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts` identical in both repos. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. `npx jest` passes 15 suites, 271 tests, 0 failed, with no change to the screen tests. The first box stays open until the copy from TASK-0024 has arrived and been compared too.

The second copy, from Composition Guides' TASK-0024, arrived on 2026-12-19. It adds two optional props to `PanelPicker`: `underPicture`, a row directly under the picture, and `compactFooter`, a tighter footer. `App.tsx` here passes neither, so the picker page looks as before. `cmp` again finds `src/PanelPicker.tsx`, `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts` identical in both repos. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. `npx jest` passes 15 suites, 271 tests, 0 failed, with no change to the tests.

## Notes
- The look of ‹ on the tablet is judged once, in Composition Guides (step 26 of its TST-0006), because the file is the same. The owner may also glance at the Layout page here after the next install; that is not a box of this task.
- No commit. The version rises only through `npm run install:device`, which the main session runs.
