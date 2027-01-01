---
type: "[[change]]"
id: CHG-20261220-Version-0-0-11-Several-Cuts-Slanted-Cuts-Reset-Keeps-Settings
title: "Version 0.0.11: several cuts with draggable ends, and Reset keeps the way and its settings"
status: merged
owner: user:owner
created: 2026-12-20
updated: 2026-12-20
source: ["The owner, 2026-12-20: Reset should only reset the selected panel, not the selected options; several cuts where I tap on one panel; a diagonal option, by dragging the top or the bottom of a cut afterwards."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]", "[[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]", "[[CHG-20261220-Version-0-0-10-Layer-Drop-Down-Split-Reset-Margins-Sticker]]"]
---

# Version 0.0.11: several cuts with draggable ends, and Reset keeps the way and its settings

## Summary
On the Split page, Cut where I tap now takes several cuts in one panel, and each cut has a handle at both ends that can be dragged to slant it. Reset takes back the pending split and leaves the chosen way and its settings shown. Version 0.0.11 has this and is in `MyStyle` on the Supernote, replacing 0.0.10. Nothing in it has been walked on the tablet yet, so it is proven only by unit tests (`npm test`: 19 suites, 433 passed).

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Split page, Reset.** Reset takes back the split the preview shows, all cuts included. The way and its settings stay as they were. The ‹ button then plans nothing until a setting changes or the preview is tapped ([[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]).
- **Split page, taps.** A tap with Cut where I tap adds a straight cut through that point. A tap on or near an existing cut selects that cut instead ([[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]).
- **Split page, handles.** Each cut shows a round handle at both ends. Dragging a handle slides that end along the panel's border, so the cut slants. An end that comes to rest less than 8 px from straight snaps straight.
- **Split page, Cuts row.** "Remove cut" takes away the selected cut, or the last one added when none is selected. Changing Direction removes all cuts.
- **Refusals.** A tap or drag that would make two cuts cross, or leave a panel under 24 px wide, leaves the cut where it was, and the page says why. A panel with a slanted side cannot be split with Grid or Layout, or merged. Clear still works on it.
- **Draw.** A slanted cut is drawn as one straight line between its two ends. Its white marks follow the same rules as those of a straight cut, so the fault of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] probably shows on them too.

## Migration
None.

## Verification
- `npm test`: 19 suites, 433 passed, 0 failed. `npx tsc --noEmit` and eslint are clean. The six files shared with Composition Guides are identical (`cmp`).
- `npm run install:device` on 2026-12-20 ended with "Version 0.0.11 is in MyStyle on the Supernote."
- Not verified: dragging a handle on the e-ink screen, and whether a slanted cut lands on the note where the preview showed it. Both wait for the owner's walk on the tablet.
