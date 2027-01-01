---
type: "[[change]]"
id: CHG-20261230-Small-Drawings-Get-Their-Template-And-New-Border-Pieces-Lie-Level
title: "A page with a small drawing gets its template, and new border pieces lie level"
status: merged
owner: user:owner
created: 2026-12-30
updated: 2026-12-30
source: ["The owner's test 6 of 1.0.0 and its repeat, 2026-12-30"]
commit: "dce8f73"
pr: ""
impacts: ["src/sticker-file.ts", "src/template-run.ts", "src/plan.ts", "src/straightLines.ts", "src/supernote.ts"]
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0180-A-Page-With-A-Small-Drawing-Gets-Its-Template-Too]]", "[[TASK-0181-The-Small-Note-Takes-The-Wider-White-Marks]]", "[[TASK-0182-New-Border-Pieces-Lie-Level-With-The-Border-They-Join]]"]
---

# A page with a small drawing gets its template, and new border pieces lie level

## Summary
Draw with "Template" now replaces a page whose drawing is small, such as one short piece of handwriting. After a border is moved, the new pieces of the borders beside it should lie level with the old ones.

## Impact

- No screen changed: the change is in what Draw writes to the note.

## What changed
- The copy of a small drawing is moved to its place, where Draw stopped with "Draw did not finish" before. In 1.0.0 (versionCode 59), seen working on a Manta.
- The picture of a template over an old template now keeps the wider white marks. In versionCode 59, seen working on a Manta.
- Draw no longer counts the Supernote's 1 px reading error as part of how far its lines must move. This is dce8f73. It is not in the build on the tablet and has not been seen on a Supernote. Lines that were already stored 1 or 2 px off stay where they are.

## Tested
`npm test`: 4259 passed, as TASK-0182 records.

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
- snapshot: updated

## Follow-ups
- [ ] The owner moves a border twice with a build that holds dce8f73 (TASK-0182).
