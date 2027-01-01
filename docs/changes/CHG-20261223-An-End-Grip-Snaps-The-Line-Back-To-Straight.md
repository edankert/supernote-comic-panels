---
type: "[[change]]"
id: CHG-20261223-An-End-Grip-Snaps-The-Line-Back-To-Straight
title: "An end grip let go near straight makes the line exactly level or upright"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-22; his words are quoted in TASK-0078."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# An end grip let go near straight makes the line exactly level or upright

## Summary
While Snap is on, the owner can let go of an end grip within 3 degrees of straight and the line becomes exactly level or upright. Before, the two ends had to lie less than 8 px apart. 15, 30 and 45 degrees snap as before.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, picture.** A planned line, or a border on the page, goes straight when an end grip is let go within 3° of level or upright. The other end stays. With Snap off only the old 8 px rule applies.
- **Main page, message line.** It says "The line is at 0°."
- **Main page, column.** The − and + beside Angle now stop at whole degrees: from 2.4° the next − gives 2°. The − and + beside an end still move it 4 px and never snap.

## Verification
- Tests in `__tests__/edits.test.ts` cover 1, 2, 3 and 3.5 degrees from straight, Snap off, and the − and + on Angle.
- On 2026-12-23 the build with this change, version 0.0.17, was copied to the Supernote; its test run had 1368 tests in 47 suites passing, with `tsc` and `eslint` clean.
- Not yet tried on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: not-applicable

## Follow-ups
- [ ] The owner tries it on the Supernote.
