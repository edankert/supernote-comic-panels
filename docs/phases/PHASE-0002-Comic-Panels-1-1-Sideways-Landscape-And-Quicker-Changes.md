---
type: "[[phase]]"
id: PHASE-0002
title: "Comic Panels 1.1: sideways, landscape notes and quicker changes"
status: active
order: 2
owner: user:owner
created: 2027-01-01
updated: 2027-01-01
source: ["Chat, 2027-01-01, on phases for the finished, the other and the suggested features"]
goal: "Comic Panels works however the tablet is held and whichever way the note was made, and a change shows without a wait."
features: ["[[FEAT-0016]]", "[[FEAT-0017]]"]
requirements: []
tasks: ["[[TASK-0220]]", "[[TASK-0217]]", "[[TASK-0221]]", "[[TASK-0222]]"]
issues: ["[[ISS-0011]]", "[[ISS-0012]]", "[[ISS-0009]]"]
related: []
tags: []
---

# Comic Panels 1.1: sideways, landscape notes and quicker changes

## Goal
Comic Panels works however the tablet is held and whichever way the note was made, and a change shows without a wait.

## Scope
- FEAT-0016 and FEAT-0017, published as 1.1.0 ([[REL-0002-v1.1.0]]).
- TASK-0220: the repairs of the gap picks, for 1.1.1.
- ISS-0009: a moved line of a Grid shows at once. Fixed.
- ISS-0012 with TASK-0221: the public notes state decisions without quotes.
- ISS-0011 with TASK-0217: the unused planner code goes and `npm test` fits its time limit.

## Out of Scope
- New features. They are in PHASE-0003 to PHASE-0006.

## Exit Criteria
- [x] Every page works with the tablet held sideways and in a landscape note. Evidence: [[REL-0002-v1.1.0]], "Tried and not tried" (a Manta only) and FEAT-0017, "Acceptance".
- [x] A change shows at once. Evidence: the log of a Manta, middle time of a move of a line 176 ms, slowest 416 ms ([[REL-0002-v1.1.0]], "Tried and not tried").
- [x] 1.1.0 is published on GitHub. Evidence: [[REL-0002-v1.1.0]], 2027-01-01.
- [x] 1.1.0 is on InkHub. Evidence: confirmed 2027-01-01.
- [x] The repairs of the gap picks are tried on a Manta, with 1.1.1. Evidence: all three gap tests passed, 2027-01-01.
- [ ] 1.1.1 is published on GitHub, with notes that hold no quotes of the owner.
- [ ] The unused planner code is gone and `npm test` is within its 60 s limit.

## Notes
- FEAT-0016 and FEAT-0017 are done. Only ISS-0011 with TASK-0217 is left.
