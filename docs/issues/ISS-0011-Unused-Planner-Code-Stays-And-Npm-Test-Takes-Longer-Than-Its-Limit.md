---
type: "[[issue]]"
id: ISS-0011
title: "Unused planner code stays in the repo, and npm test takes longer than its 60 s limit"
status: open
phase: "[[PHASE-0002-Comic-Panels-1-1-Sideways-Landscape-And-Quicker-Changes]]"
owner: agent:claude
created: 2027-01-01
updated: 2027-01-01
source: ["TASK-0184, TASK-0198 and TASK-0199, parts put off until after the release"]
reported_by: "agent"
question: ""
severity: low
component: "planner and tests"
parent: ""
related: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]", "[[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]]"]
tests: []
tasks: ["[[TASK-0217]]", "[[TASK-0222]]"]
---

# Unused planner code stays in the repo, and npm test takes longer than its 60 s limit

## Problem
Someone working on the code still finds the old way of planning panels, although the app no longer uses much of it. `npm test` takes 82 s, and the limit is 60 s. A user of the plugin notices neither.

## Expected
Code that nothing uses is gone, and `npm test` takes at most 60 s on a Mac that is not busy.

## Actual
The old planner files, their tests and the unused code of "Add an empty page" are still there. The last full run: 4832 passed, 0 failed, 82 s.

## Evidence
- [[TASK-0199-The-Plan-Is-The-Panels-Themselves]], "Outcome".
- [[TASK-0198-Layer-Lays-All-Its-Lines-Anew-At-Every-Draw]], "Outcome".
- [[TASK-0209-Template-Always-Updates-The-Open-Page]], "Left unused, for the clean-up".

## Next Actions
- [ ] [[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]], after the release.
