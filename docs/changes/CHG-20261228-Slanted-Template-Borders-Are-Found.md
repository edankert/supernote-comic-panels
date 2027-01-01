---
type: "[[change]]"
id: CHG-20261228-Slanted-Template-Borders-Are-Found
title: "Slanted panel borders in a page template are found"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0138; the owner, 2026-12-28, see REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0138-Slanted-Borders-Of-A-Template-Are-Found]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Slanted panel borders in a page template are found

## Summary
A tap on a panel with a slanted side in the page's template selects that panel with its slant. Before, it selected a rectangle.

## Impact
- **Lines, Grid, Merge and Border off** work on the real shape of a slanted template panel.
- **A slanted side** must be straight, about 140 px long or more, and about 5 px thick or more.
- **Ruled, grid and dotted pages** with thin lines still count as pages without panels.
- **Where it works now:** in the Android reader, which a build from this folder uses. The fallback reader in JavaScript follows when `src/pixels.ts` is copied from Drawing Guides.

## Verification
- `android` unit tests (`InkCellsTest`): 17 of 17, on the slant picture both readers share.
- In a private copy with the new `src/pixels.ts`: `npm test` 2799 of 2799.
- Not seen on a Supernote yet.
