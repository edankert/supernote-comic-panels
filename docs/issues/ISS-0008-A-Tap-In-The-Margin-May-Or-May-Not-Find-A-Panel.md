---
type: "[[issue]]"
id: ISS-0008
title: "A tap in the margin can select a panel or not, depending on how the page was worked out"
status: fixed
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["Random changes in testing/randomPlans.ts, TASK-0158, 2026-12-29"]
reported_by: "agent"
question: ""
severity: low
component: "src/edits.ts, src/cutOutlines.ts"
parent: ""
related: ["[[TASK-0158-A-Cut-Made-In-One-Go-Is-Held-Per-Selected-Panel]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A tap in the margin can select a panel or not, depending on how the page was worked out

## Problem
After borders were moved to the page edge, a tap in the margin finds a panel when the plan is worked out on the cells of the page, and none when it is worked out on the outlines of the panels. The user sees that a tap there sometimes selects something.

## Repro
Seed 42 of the part-hold run in `testing/randomPlans.ts`.

## Expected
Both ways give the same answer.

## Actual
They differ.

## Evidence
- `__tests__/both-ways/partHolds.both.ts` names the seed and leaves it out. Never seen on a Supernote.

## Next Actions
- [x] Find the smallest page that shows it, and mend it.

## Fix
Fixed by [[TASK-0176-Two-Small-Faults-The-Random-Changes-Found-Are-Gone]] (commit a833de8). The test is in `__tests__/edgeSide.test.ts`: a space that two sides at the edge close off. Seed 42 is compared again in `__tests__/both-ways/partHolds.both.ts`, so the line under "Evidence" that says it is left out is how it was on 2026-12-29. One case is not covered by the check and was not tried: a space closed off only by new lines that stay away from the edge, against a line already on the page that runs to the edge. Not tried on a Supernote.
