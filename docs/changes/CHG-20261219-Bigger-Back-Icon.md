---
type: "[[change]]"
id: CHG-20261219-Bigger-Back-Icon
title: "The back icon ‹ is a drawn shape as big as ✕"
status: merged
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-18"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]]"]
features: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0014-Take-The-Shared-Picker-File-With-A-Back-Icon-As-Big-As-Close]]"]
---

# The back icon ‹ is a drawn shape as big as ✕

## Summary
On every sub-page of Comic Panels, the back icon ‹ at the top left is now a drawn shape as big as ✕. Nothing else changes on screen. Version 0.0.6 has it and was copied to `MyStyle` on 2026-12-19 at 13:24. The look is not yet judged on the tablet; it is judged once, in Composition Guides, because the picker file is the same.

## Impact
- **A drawn ‹.** It is a 22 by 22 square with two 2-wide white sides turned 45 degrees, the sizes the other plugins use. The tap area and the label "Back" are the same as before.
- **Nothing else.** The file also gained two optional props for the new rows of Composition Guides. Comic Panels passes neither, so its picker page looks as before.
- **Where the code is.** `src/PanelPicker.tsx` is a copy of the file in Composition Guides, byte for byte, with `__tests__/titleBar.test.tsx`. `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts` are still the same in both repos.

## Checks run on 2026-12-19
- `npx jest`: 15 suites, 271 passed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- `cmp` finds the four shared files the same in both repos.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: updated
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner looks at ‹ on the tablet, in step 26 of TST-0006 in Composition Guides, and glances at the Layout page here. A person then sets ISS-0001 to `fixed`.
