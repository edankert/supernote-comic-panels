---
type: "[[issue]]"
id: ISS-0007
title: "A short thick piece can show when a side is moved to the page edge"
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

# A short thick piece can show when a side is moved to the page edge

## Problem
On a page where two lines lie over each other, moving a side of a panel to the page edge can draw a short piece of border 32 px thick. Undo takes it back before Draw.

## Repro
Seed 75 of the part-hold run in `testing/randomPlans.ts`.

## Expected
The two sides at the ends run on to the edge at their own width.

## Actual
One short piece is 32 px thick.

## Evidence
- `__tests__/both-ways/partHolds.both.ts` names the seed and leaves it out. Never seen on a Supernote.

## Next Actions
- [x] Find the smallest page that shows it, and mend it.

## Fix
Fixed by [[TASK-0176-Two-Small-Faults-The-Random-Changes-Found-Are-Gone]] (commit a833de8). The test is in `__tests__/edgeSide.test.ts`: a side dragged to the edge past a line that leaves a side at its end. Seed 75 now runs in `__tests__/both-ways/partHolds.both.ts`, so the line under "Evidence" that says it is left out is how it was on 2026-12-29. Seed 75 is odd, so that file checks only that no row outside the held part changes, and does not compare cells with outlines for it. Not tried on a Supernote.
