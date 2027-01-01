---
type: "[[change]]"
id: CHG-20261223-The-Selection-Buttons-Sit-Under-The-Picture
title: "Merge, Remove, Clear drawing and Undo sit directly under the page picture"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-22; his words are quoted in TASK-0077."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Merge, Remove, Clear drawing and Undo sit directly under the page picture

## Summary
The owner now sees Merge, Remove, Clear drawing and Undo directly under the picture of the page, in a row as wide as the picture. Before, the row ran across the whole width above the message line. The buttons do what they did before.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, selection row.** The four buttons stand under the picture, and nothing on the page moves when the selection changes.
- **Main page, column.** The column on the right runs down to the message line.
- **Main page, message line.** "N panels selected" now stands in front of the message, because it did not fit beside the buttons.
- **Main page, warnings of "Template".** They stand under the selection row.

## Verification
- The layout tests in `npm test` check the places at a window of 1024 x 1365.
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
