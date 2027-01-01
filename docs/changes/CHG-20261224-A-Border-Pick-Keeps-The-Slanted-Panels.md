---
type: "[[change]]"
id: CHG-20261224-A-Border-Pick-Keeps-The-Slanted-Panels
title: "A pick of Border width, Border colour or Gaps keeps the panels with a slanted side"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Coordinator task for TASK-0085 eleventh round, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TASK-0088-A-Border-Width-Pick-On-One-Panel-Changes-Panels-That-Are-Not-Selected]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# A pick of Border width, Border colour or Gaps keeps the panels with a slanted side

## Summary
After a pick in the Border rows the main page no longer reads the cells of the whole page. With one panel selected after seven cuts, a Border width pick takes 61 ms in all instead of 94 ms (0.9 s on the tablet instead of 1.4 s). With a planned line held on the owner's page, the page measures for 46 ms after a Border width pick instead of 69 ms, and for 18 ms instead of 34 ms after a Border colour pick. What the picks plan and what the page shows are the same.

## Impact
- **Main page, the Border width, Border colour and Gaps rows.** The same plan and the same values shown, with less work after the press. A Border colour pick with one panel selected after seven cuts shows about 3 ms later, because the panel with a slanted side beside it is measured again in the press.
- **`src/cutOutlines.ts`.** `stateAfterChange` keeps a panel with a slanted side beside a new border style: it is read again as after a cut (`regionReadAgain`), and when the new width moved its edge it is kept with its new cells (new `changedSpace`). That needs each cell it lost to be a wall now, each cell it gained to have been a wall before, and the panel to be one space that is not a rectangle. Beside a Merge or a Remove such a panel is still measured on the cells.
- **`src/requests.ts`.** `lineStyleStep`, the pick with a planned line held, keeps the panels after it, worked out just after the press shows (`later`), as a pick on panels does.

## Verification
- `npm test`: 1463 passed in 55 suites, none skipped. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`, for this change and the one beside it together: 300 seeds, 0 with a difference, in 1602 s. It started at 00:26:32 on 2026-12-24; the last source edit was at 00:23:52.
- `npm run speed:tablet`: the figures are in TASK-0085, "Outcome, eleventh round".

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
