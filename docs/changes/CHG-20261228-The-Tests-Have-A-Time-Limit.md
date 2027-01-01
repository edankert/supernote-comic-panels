---
type: "[[change]]"
id: CHG-20261228-The-Tests-Have-A-Time-Limit
title: "The tests have a time limit and say when they go over"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0123; the owner, 2026-12-28, card f06305f6fb1d"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0123-The-Tests-Have-A-Time-Limit-And-Keep-To-It]]", "[[TASK-0115-The-Comparison-Run-Takes-Minutes-Instead-Of-Half-An-Hour]]"]
---

# The tests have a time limit and say when they go over

A test run that takes too long now prints a line that starts with "TIME LIMIT", and `npm test` takes 40 to 49 s instead of 66 s. The limits are 60 s for `npm test`, 20 s for one test file and 3 minutes for `npm run both-ways`. Going over never fails a run.

## Impact

- No screen changed: only the tests, their helpers, `jest.config.js` and `scripts/both-ways.js` changed.
