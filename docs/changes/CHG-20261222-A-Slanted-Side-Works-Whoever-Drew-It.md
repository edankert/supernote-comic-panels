---
type: "[[change]]"
id: CHG-20261222-A-Slanted-Side-Works-Whoever-Drew-It
title: "A panel with a slanted side can be changed whoever drew that side"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0067."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]", "[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
---

# A panel with a slanted side can be changed whoever drew that side

## Summary
A panel with a slanted side can now be split, merged, removed and restyled when the page's template or your own drawing made that side. Before, the plugin refused with "a slanted side that this plugin did not draw". The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Split page.** Grid, Layout and Manual cut such a panel, and the cuts follow the slant. A slanted border of the template or of your own drawing on a ticked layer is covered with white along its slant and drawn again in one piece per new panel.
- **Edit page.** Remove and Border style work on such a side too. Move border and To page edge work on the level and upright sides of the panel; the slanted side itself still cannot be moved.
- **Main page.** Merge works across a slanted gap bordered by the template or your own drawing. A gap that is slanted on one side only, by a border this plugin did not draw, is refused with a sentence.
- **Refusal text.** A curved or ragged slanted side is still refused. The sentence now says the side "could not be measured as one straight border of even width".
- **Two fixes that also change what this plugin's own slanted lines do.** On the Split page, a line near 45° could be taken for the wrong side. A line of 9 px or more was not recognised as a side.
- **Unchanged:** Draw deletes only this plugin's lines, never a line of yours.

## Limits
- A steep slanted border of the template is not seen as a border: an 8 px border is found up to about 9° off level or upright. Whether the template reader should keep steeper ones is an open question in [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]].
- Where a user's slanted line meets a user's level line, the corner can sit about 2 px off.
- Move border (when the panel gets smaller), To page edge and Border style can leave a neighbour open when the two panels share a border with no gap. This also happens with upright borders. [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] must fix it.

## Migration
None.

## Verification
- The implementer's run on 2026-12-22: `npm test` 31 suites, 897 passed, 0 failed (852 before). `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- Pixel measurements of the white marks are in [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
