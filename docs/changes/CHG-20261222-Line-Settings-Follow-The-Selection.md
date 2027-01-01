---
type: "[[change]]"
id: CHG-20261222-Line-Settings-Follow-The-Selection
title: "Border width, Border colour and Gaps change the selected panels at once"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0061."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]"]
---

# Border width, Border colour and Gaps change the selected panels at once

## Summary
On the main page, Border width, Border colour and Gaps now show the values of the selected panels, and picking a value changes those panels at once as a planned change. Panels also stay selected after a split. The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, selected panels.** Border width, Border colour and Gaps show their values, or "Mixed" when they differ, and a pick changes those panels at once. The note itself changes only at Draw.
- **Main page, nothing selected.** A pick changes the lines planned so far. Planned moves, slants and Border style changes stay as they are.
- **Main page, after a split.** The pieces stay selected, so the next change works on all of them.
- **Split page.** A Grid or Layout line now leaves a border whole when the panel across it is not cut at the same place, so that panel stays closed.

## Not on any screen yet
The rules for Grid and Layout as buttons on the selected panels are built. The buttons come with [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]].

## Migration
None.

## Verification
- On 2026-12-22 the implementer's `npm test` ran 33 suites, 1045 passed, 0 failed (1014 before).
- `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- Three existing screen tests now expect the halves to stay selected after a split. Four "Working it out…" checks now hold the page's frames until they have looked.
- `src/supernote.ts` and the kinds of planned change are unchanged.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
- [x] [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] makes the rows follow a selected line.
- [ ] [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] adds the Grid and Layout buttons.
