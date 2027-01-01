---
type: "[[change]]"
id: CHG-20261223-The-Slant-Check-Reads-The-Kept-Panels
title: "The check whether a held border may slant reads the kept panels beside a panel with a slanted side"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Coordinator task for TASK-0085 tenth round, 2026-12-23"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# The check whether a held border may slant reads the kept panels beside a panel with a slanted side

## Summary
Holding a level border on the owner's page now takes 11.7 ms before the grips show, against 20.9 ms before (0.18 s on the tablet instead of 0.31 s). The check decides whether the end grips show and what the message line says; its answers are the same. It now merges the two panels on the kept outlines, when a panel beside the border is kept by its cells, such as one with a slanted side. Beside two boxes it stays on the cells, which is faster there.

## Impact
- **Main page, holding or moving a border on the page.** The same grips and messages as before, sooner on a page like the owner's. Moving a level border there shows in 33 ms instead of 42 ms.
- **`src/requests.ts`.** New `slantPairOnOutlines`, used by `slantPair` (behind `whyNoSlant` and the moves of a border on the page). Snapping a new slant reads the facts of the kept state after the merge (`snapFacts`), and falls back to the cells when they cannot tell.

## Verification
- `npm test`: 1463 passed in 55 suites, none skipped (two more than before: seed 39 of the random plans and the four-sided shapes of `__tests__/deepPoint.test.ts`). `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`, for this round's two changes together: 300 seeds, 0 with a difference, in 1571 s. It started at 23:38:34 on 2026-12-23; the last source edit was at 23:37:41. The seeds now include 49 pages whose row cut slants, and the plans slanted a border on the page 22 times, 9 of them a border that was slanted before.
- `npm run speed:tablet`: no press slower by more than 15 % and 2 ms.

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
