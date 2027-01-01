---
type: "[[change]]"
id: CHG-20261223-A-Cut-Gives-The-Facts-Of-Its-Pieces
title: "A cut gives the facts of its pieces"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23: carry on the speed work of the working page, part 2 of the sixth round (TASK-0085)."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# A cut gives the facts of its pieces

## Summary
A level or upright line in a panel with a slanted side of this plugin now shows sooner: after the slanted line of the owner's seven cuts, the next line shows in about 0.7 s on the tablet instead of 1.1 s (predicted from `npm run speed:tablet`, 15 times its figures). What is planned does not change. Before, each new piece was measured on the walls as if nothing were known about it. Now its slanted sides come from the panel it was cut from, and only its level and upright sides are read, at three points each.

## Impact
- **Main page.** Nothing looks different. The figures before and after are in TASK-0085, "Part 2".
- **Pieces still measured.** A piece with a slanted side of the template or of the user's drawing is measured as before: that side is measured along the piece, and a shorter piece gets a slightly different line. So is a piece where a border of the page lies under one of this plugin's level or upright lines.
- **Code.** `quadOfCutPiece` in `src/edits.ts` works out the facts; `regionPiecesOf` in `src/cutOutlines.ts` calls it before measuring, and `measureCounts().fromCut` counts its pieces ("pieces from the cut" in `npm run speed:tablet`). `measureFlatEdge` no longer copies a growing list for every cell along a side.

## Verification
- `npm test`: 1452 passed, 5 skipped. `__tests__/linesOnOutlines.test.ts` adds a slanted line, a level line and an upright line on a page with no panel, compares both ways and counts the pieces from the cut. Before switching it on, the facts from the cut were compared with the measured ones for all 57 such pieces in `npm test` and in the measure, and all were the same.
- `npm run both-ways` with its 300 seeds, `ALLOWED_DIFFERENCES` empty, on parts 1 and 2 together: 0 seeds with a difference, 18 tests passed.
- Not yet tried on the Supernote: [[TST-0012-Panel-Outlines-On-Device]].

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: not-applicable

## Follow-ups
- [ ] The owner tries a level line after the slanted line on the Supernote and reads its CPTIME line.
