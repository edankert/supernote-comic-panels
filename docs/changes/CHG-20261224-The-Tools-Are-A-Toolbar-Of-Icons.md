---
type: "[[change]]"
id: CHG-20261224-The-Tools-Are-A-Toolbar-Of-Icons
title: "The tools are a toolbar of icons, and the layer is picked on its own page"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["The owner, 2026-12-24, handwritten on a page after trying version 0.0.32", "The owner, 2026-12-24, card 0c3222b9656d"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# The tools are a toolbar of icons, and the layer is picked on its own page

## Summary
On the working page every tool is now a square button that shows only an icon, at the top of the right column. Only two rows stand under the picture: "Draw on layer" and "Page set-up".

## Impact
- **The toolbar** has three rows: Horizontal line, Vertical line, Grid, Layout; then Select all (or Deselect all), Merge, Remove; then Snap, Undo, Clear drawing, Start again. A button that is on is black, and one that cannot be used is grey.
- **Under the toolbar** stand Border width, Border colour, Gaps and the number rows. They are always there, so the page does not jump.
- **"Draw on layer"** shows the chosen layer and opens the new page "Layer". This replaces the drop-down. "+ New layer" lets you type a name.
- **"Page set-up"** shows the margins, the ticked Panel layers and Draw as. The warnings of Draw as "Template" stand under it.
- **The picture** is 616 x 821 at a window 1024 wide (597 x 796 in 0.0.32).
- What each tool does, and what Draw does to the note, have not changed.

## Verification
- `__tests__/screen.test.tsx` checks the buttons, both rows, the page "Layer" and the layout; `__tests__/toolIcons.test.ts` checks the icons.
- After this change and the two made with it, `npm test` gave 62 suites with 1825 passed and 0 failed.
- Installed on the Supernote as version 0.0.34 on 2026-12-24. Nobody has seen it on the tablet yet.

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
- [ ] The owner walks TST-0013 and TST-0010, and the time to open the page is compared with the last one in TASK-0092.
