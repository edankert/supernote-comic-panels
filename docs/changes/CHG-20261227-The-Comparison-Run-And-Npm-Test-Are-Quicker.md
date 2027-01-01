---
type: "[[change]]"
id: CHG-20261227-The-Comparison-Run-And-Npm-Test-Are-Quicker
title: "The comparison run and npm test are quicker"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, on the time the comparison tests take"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0115-The-Comparison-Run-Takes-Minutes-Instead-Of-Half-An-Hour]]"]
---

# The comparison run and npm test are quicker

## Summary
`npm run both-ways` takes under 3 minutes instead of about 27, and `npm test` about 1 minute instead of 3. Both check what they checked before, except that the comparison now tests itself (cells against cells) on every tenth plan instead of on all 300.

## Impact
- `npm run both-ways` now starts `scripts/both-ways.js`, which runs 8 processes at the same time. `BOTH_WAYS_JOBS` sets another number and `BOTH_WAYS_SEEDS` still sets how many plans.
- A part whose process crashes starts again. The run fails when a plan was not compared.
- A new test in `__tests__/screen.test.tsx` or `__tests__/whiteMarks.test.ts` must not rely on the test before it, because the two may run in different files.

## Verification
- 300 of 300 plans compared, 0 with a difference. `npm test`: 70 suites, 2126 passed, 0 failed.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- readme: not-applicable
- risks: not-applicable
