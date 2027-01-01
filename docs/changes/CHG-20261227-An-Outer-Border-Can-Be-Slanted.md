---
type: "[[change]]"
id: CHG-20261227-An-Outer-Border-Can-Be-Slanted
title: "An outer border can be slanted, and a slanted one moved"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comment 14 on version 0.0.35, read 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0105-An-Outer-Border-Can-Be-Slanted-And-A-Slanted-One-Moved]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# An outer border can be slanted, and a slanted one moved

## Summary
An outer border, one with no panel across it, now has three grips. An end grip slants it, and the middle grip moves it with its slant kept. Before, it had only the middle grip, and a slanted one could not be moved.

## Impact
- **Slanting.** The border is drawn again as one slanted line from end to end. The sides at its two ends get longer or shorter to reach it. The old border goes the way it does in every change: a line this plugin drew is taken away, and a border of the template or of the user's own drawing gets white marks.
- **Refusals.** The border is refused, with a sentence, when the new line would cross the opposite side, leave the page, leave the panel under 24 px, or run into another panel. It is also refused when a side at one of its ends is slanted: "A side beside this border is slanted, so this border cannot be slanted." That side can still be moved.
- **Snap.** An end grip let go within 3 degrees of straight, 15, 30 or 45 degrees turns to that angle while Snap is on. A slanted outer border is not snapped to the page edge, because the edge is straight. A straight one still goes to the edge when let go within 24 px of it.
- **Screen words.** The two refusals "No panel lies across this border..." and "This border is slanted and no panel lies across it..." are gone. The help page lost its sentence about a border with no panel across it.
- Cells and outlines: a slant of an outer border is worked out on the cells (`planOn` 'cells'); outlines hand it over.

## Verification
- `__tests__/requests.test.ts`, `__tests__/edits.test.ts` and `__tests__/screen.test.tsx` cover all four sides, both ends, both ways, on lines of this plugin, a template and the user's own drawing, and the refusals, Snap, Undo and later changes. `npm test` gave 66 suites with 2095 passed and 0 failed on 2026-12-27.
- Not installed on the Supernote yet.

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
- [ ] The owner walks step 31 of TST-0010 after the next install.
- [ ] CLAUDE.md still says an outer border cannot be slanted; see the Outcome of TASK-0105.
