---
type: "[[change]]"
id: CHG-20261224-The-Page-Measures-Panels-When-Asked
title: "The main page measures a panel when a press first asks about it"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Coordinator task for TASK-0085 twelfth round, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# The main page measures a panel when a press first asks about it

## Summary
Opening the owner's page leaves half as much work after the picture shows: 70 ms instead of 145 ms (about 1 s instead of 2.2 s on the tablet). Several presses show sooner too: a Border width or Border colour pick on a selected panel shows in 7 ms instead of 17 ms, and holding a level border on the page in 0.1 ms instead of 11 ms. Every answer is the same. Before, finding the panel outlines measured the sides and the four-sided and slant facts of every panel at once. Now a panel is measured when a press first reads its facts, and the panels no press asked about are measured one at a time while the page waits for a tap.

## Impact
- **Main page.** The same picture, selection, lines and messages, sooner. After a press, the page measures one unmeasured panel per `setTimeout` until none is left or a new press comes. On the owner's page the longest of these steps is 22 ms (about 0.33 s on the tablet), and a tap made during it waits for it. The device log gets one line for this work (`whileWaitingLine`).
- **`src/shapes.ts`.** A kept panel's sides are measured on the first `sidesOfKept`. `keptPanels` lists the kept panels without measuring them, and `src/selectAll.ts` uses it.
- **`src/cutOutlines.ts`.** A kept panel's `known` and `ok` are worked out on their first read.
- **`src/edits.ts`.** `panelFinderOf` and `withPanelFinder` keep the panel finder a measuring done later needs.
- **`src/requests.ts`.** `measureOneMore(plan)` measures one more panel and says whether any is left.
- **`App.tsx`.** `measureWhileWaiting` calls it after each press.
- **Tests.** `__tests__/speed/tabletTimes.speed.ts` counts this work as "idle" and "idle, longest". Two tests in `__tests__/screen.test.tsx` about a tap that starts a panel search hold this measuring, so the tap meets a panel not yet measured.

## Verification
- `npm test`: 1466 passed in 55 suites, none skipped. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`, for this change and the one beside it together: 300 seeds, 0 with a difference, in 1601 s. It started at 01:25:33 on 2026-12-24; the last source edit was at 01:19:01.
- `npm run speed:tablet`: the figures are in TASK-0085, "Outcome, twelfth round".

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
