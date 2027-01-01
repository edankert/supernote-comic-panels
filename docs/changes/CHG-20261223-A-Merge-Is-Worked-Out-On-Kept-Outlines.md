---
type: "[[change]]"
id: CHG-20261223-A-Merge-Is-Worked-Out-On-Kept-Outlines
title: "A Merge is worked out on kept outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23: carry on moving the working page's planning onto kept panel outlines, the eighth round of TASK-0085, part 1: Merge on outlines."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# A Merge is worked out on kept outlines

## Summary
A Merge on the owner's page now shows in about 0.10 to 0.43 s on the tablet instead of 0.64 to 0.81 s, and the work after it falls from up to 1.6 s to at most 0.42 s. What is planned does not change. Holding a border on the page and removing it got quicker too, because they use the same rules.

## Impact
- **Main page.** Nothing looks different. The figures before and after are in TASK-0085, "Outcome, eighth round", and in TASK-0083, "Part 4, Merge on outlines".
- **Holding a border on the page** (the tap before every move or Remove of it) shows in about 0.31 s on the tablet instead of 0.83 s on the owner's page.
- **Code.**
  - `'merge'` is in `ON_OUTLINES` in `src/requests.ts`.
  - `mergedPanel` in `src/cutOutlines.ts` keeps the joined panel, an L too, and names it after the part that holds most of its cells (`mainPart`).
  - `stretches` in `src/edits.ts` walks only the pieces of the selected panels (`labelSegments`).
  - `markAlong` and `rowSpan` keep the answers they work out pixel by pixel (`endReach`, `rowSpans`).
  - `pointInside` in `src/requests.ts` works a rectangle's deepest point out from its box.
- **Still on the cells.** A joined panel with a slanted part, or with notches at both ends of a row, is not kept. The next tap in it is answered from the cells.

## Verification
- `npm test`: 1460 passed, 0 skipped.
- `npm run both-ways`, 300 seeds, `ALLOWED_DIFFERENCES` empty: 0 seeds with a difference, 18 tests passed, in 1590 s.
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
- [ ] The owner merges two panels and an L on the Supernote and reads the CPTIME lines.
