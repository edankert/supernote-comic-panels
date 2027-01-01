---
type: "[[change]]"
id: CHG-20261223-A-Test-Compares-Planning-On-Cells-And-On-Outlines
title: "A test compares planning on cells and on outlines"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22, on planning with pixels"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0079-A-Test-Compares-Old-And-New-Planning]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# A test compares planning on cells and on outlines

## Summary
Nothing changes for the owner on the Supernote. A new test works every plan out twice, once on the page's cells (the old way) and once on panel outlines (the new way), and fails when the two plan anything different. In this step both ways still run the same code; the later steps of FEAT-0011 move one kind of change at a time to outlines.

## Impact
- No screen changed: the plugin plans and draws exactly as before; only a setting that no screen sets and the tests were added.

## Contracts
- `PlanPage.planOn` in `src/requests.ts` is `'cells'` (also when missing) or `'outlines'`. `onOutlines(page, work)` says whether one kind of work runs on outlines; its list `ON_OUTLINES` is empty. `panelsAt` is now exported.
- New test files: `__tests__/planBothWays.test.ts` runs every case of `__tests__/requests.test.ts` both ways; `__tests__/randomPlans.test.ts` runs six seeded random plans both ways and breaks the outlines way on purpose three times. Their helpers are `testing/bothWays.ts` and `testing/randomPlans.ts`.
- New script: `npm run both-ways` runs 300 random plans (or `BOTH_WAYS_SEEDS`) from `__tests__/both-ways/`, which `npm test` leaves out.
- Draw and `src/supernote.ts` are unchanged. The shared files are unchanged.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] `CLAUDE.md`, "Project-specific notes": name the comparison files and `npm run both-ways` (the main session edits it).
