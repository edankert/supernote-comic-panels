---
type: "[[change]]"
id: CHG-20261219-More-Below-In-Its-Own-Bar
title: "More below sits in its own bar and covers no row"
status: merged
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19, with the guide page of Composition Guides 0.0.5 on the tablet"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0013-More-Below-In-Its-Own-Bar-Covers-No-Row]]"]
---

# More below sits in its own bar and covers no row

## Summary
The "▼ More below" hint of every list no longer covers a row at the end of a list. It sits in a bar of its own with a line along its top. Version 0.0.5 has it and was copied to `MyStyle` on 2026-12-19 at 12:49. The look is not yet judged on the tablet; it is judged once, in Composition Guides, because the list file is the same.

## Impact
- **A bar with its own edge.** The hint is a bar 40 px high at the foot of the list, with a black line across the whole width of the screen along its top.
- **Nothing hidden at the end.** Every list has 40 px of empty room under its last row. When the list is scrolled to its end the bar goes, and what it leaves bare is that empty room.
- **Only for rows.** The bar shows while part of a row lies below the list's lower edge by more than 4 px. The lists of Comic Panels are short, so the bar rarely shows.
- **Where the code is.** `src/PanelPicker.tsx` and `src/geometry.ts` are copies of the files in Composition Guides, byte for byte.

## Checks run on 2026-12-19
- `npx jest`: 14 suites, 267 passed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- `cmp` finds the four shared files the same in both repos.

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
- snapshot: updated

## Follow-ups
- [ ] The owner looks at the bar on the tablet, in step 17 of TST-0006 in Composition Guides.
