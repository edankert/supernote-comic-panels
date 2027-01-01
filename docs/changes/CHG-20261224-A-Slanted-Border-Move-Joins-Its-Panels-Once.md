---
type: "[[change]]"
id: CHG-20261224-A-Slanted-Border-Move-Joins-Its-Panels-Once
title: "Moving the slanted border on the page merges its two panels once"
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
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# Moving the slanted border on the page merges its two panels once

## Summary
Moving or slanting a border between two panels on the page now shows sooner, with the same lines and messages. On the owner's page, moving the slanted border shows in 55 ms instead of 119 ms (0.83 s instead of 1.8 s on the tablet), measured together with the change that measures panels when asked. The press used to merge the two panels three times: in the check whether the border may slant, in the plan, and in the state after the press. Now the check's merge is kept and reused.

## Impact
- **Main page, moving and slanting a border on the page.** The same lines, white marks and messages, sooner.
- **`src/edits.ts`.** `joinPair` asks `joinedOn.once`, when the caller gives one, for a merge it already worked out.
- **`src/requests.ts`.** `joinedOnOutlines` keeps each merge per plan (`joinedOnce`) with the request, the two panels, the settings, the walls, the page, the ink and the changes before it. It reuses a merge only when all of these are the same and both panels have the same cells (`samePanelCells`). `slantPairOnOutlines` names the joined panel after the request it belongs to, as the plan does.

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
