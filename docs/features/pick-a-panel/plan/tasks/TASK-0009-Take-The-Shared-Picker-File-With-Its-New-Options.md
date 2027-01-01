---
type: "[[task]]"
id: TASK-0009
title: "Take the shared picker file with its new options"
status: done
phase:
owner: user:owner
created: 2026-12-18
updated: 2026-12-18
source: ["Chat, 2026-12-18, on the proposal for panel-by-panel screens in Composition Guides"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0003-Shared-Files-And-Picker-Page]]", "[[TASK-0008-Read-The-Template-In-Native-Code]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Take the shared picker file with its new options

Nothing changes for a user of Comic Panels. The file `src/PanelPicker.tsx` is shared with supernote-composition-guides and must stay byte-identical in both repos. Composition Guides is rebuilding its screens (its FEAT-0005, TASK-0019): the picker page there gets rows under the picture, guide lines over the picture and a different button. Those arrive as optional props that Comic Panels does not pass. This task copies the new file here and proves the picker still behaves the same.

## Definition of Done
- [x] `src/PanelPicker.tsx` here is byte-identical with the one in supernote-composition-guides (`cmp`), and so are `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts`.
- [x] `App.tsx` here passes none of the new props, and the picker page looks and behaves as before: the screen tests pass without a change to what they expect.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.

## Steps
1. The implementer of Composition Guides' TASK-0019 copies the file here when its own tests pass.
2. Run the three checks here.

## Notes
The copy is made by the session that builds Composition Guides' TASK-0019, so the two files never differ at the end of a task.

## Outcome
Done 2026-12-18. `src/PanelPicker.tsx` here is now the copy from supernote-composition-guides, made by the session that built its TASK-0019. The file gained two optional props, `renderOverPicture` and `below`. Comic Panels passes neither, so its picker looks and behaves as before.

Checks, run 2026-12-18 in the foreground:
- `cmp` found no difference between the two repos for `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts` and `src/geometry.ts`.
- `rg` finds neither new prop in `App.tsx`, `src/` (outside `src/PanelPicker.tsx`) or `__tests__/`. No test was changed.
- `npx jest`: 260 of 260 passed in 13 suites, 0 failed, among them `__tests__/screen.test.tsx`. `npx tsc --noEmit` reported no errors. `npx eslint src __tests__ App.tsx index.js` reported 0 problems.
