---
type: "[[issue]]"
id: ISS-0009
title: "Moving a line of a Grid takes about four seconds"
status: fixed
phase: "[[PHASE-0002-Comic-Panels-1-1-Sideways-Landscape-And-Quicker-Changes]]"
owner: unassigned
created: 2026-12-29
updated: 2027-01-01
source: ["Device log of 2026-12-29, 14:43 to 14:45, version 0.0.51"]
reported_by: "agent"
question: ""
severity: medium
component: "src/requests.ts, src/edits.ts"
parent: ""
related: ["[[REF-0009-Owners-Remarks-On-0.0.51]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
tests: []
verification_waiver: "Closed by decision of 2027-01-01, on the times in the Manta's log: 106 moves of a line from 1.0.4 on, the middle one 176 ms and the slowest 416 ms. No test in npm test measures the speed of the tablet."
waiver_expires: 2027-04-01
---

# Moving a line of a Grid takes about four seconds

## Problem
On a Grid of 2 by 4, a moved line showed only after 3.6 to 4.5 s on the Supernote. It was found in the log, not reported.

## Repro
On an empty page: Grid 2 across, 4 down. Take away the selection of the lower panels, hold the upright cut, move it. Then move it or another piece again.

## Expected
A moved line shows within about a second.

## Actual
- 14:44:00: 3621 ms, 3 requests, 2 steps worked out; measure 1138 ms, cut 973 ms.
- 14:44:09: 4272 ms. 14:44:31: 4475 ms. 14:44:45: 4420 ms. 14:45:09: 4307 ms.

## Evidence
- The device log lines "tap time: move a line".

## Deferred, 2026-12-30
The slow move could not be repeated on the Mac. [[TASK-0176-Two-Small-Faults-The-Random-Changes-Found-Are-Gone]] replayed it with node's JIT (compiler) turned off and gets about 0.6 to 0.8 s on the tablet for the upright cut and about 1.3 s for the level cut, not 3.6 to 4.5 s. Why the tablet was that much slower on 0.0.51 is not known: the replay does not show the 1.1 s of measuring that the log showed. No change was made for speed, and nothing was tried on a Supernote. It is parked until a move takes seconds there again.

## Measured again, 2026-12-30

A moved line of a Grid now shows within about a second. On a planned Grid of 2 by 4, 1.0.0 (versionCode 58) on the Manta showed three moves after 943, 929 and 941 ms (log, 08:18:58 to 08:19:10). One move of a border on another page, with an old template, took 2.9 s (08:16:25).

**Slower again on 2026-12-31, version 1.0.2.** The Supernote was held sideways, on an upright note whose background holds panels of an earlier Draw. A moved line of three rows showed after 5734 ms (measure 2658, cells 1149, cut 919), and a second one after 10208 ms (measure 3317, cells 2737, cut 709, slant 385; 6 requests, 3 steps, 5 lines worked out on the cells). The cause has not been looked for. It was found in the log, not reported.

**And on 1.0.3 the same day, on the page of TASK-0196.** Slanting held lines over three rows showed after 5.3 and 9.3 s with the page upright (10:08), and after 7.8, 10.8, 11.1 and 14.0 s in the second round on the same page, held sideways (10:12 to 10:13; up to 47 lines worked out on the cells). The second round read a background with small bumps and stubs left by the first one. TASK-0197 draws that background clean, so measure again after it. [[TASK-0199-The-Plan-Is-The-Panels-Themselves]] (2026-12-31) has since replaced the planner these times came from, and these moves were not measured again.

The status stays `deferred`: the note links no test, so a person has to set `fixed` or give a verification waiver.

## Criterion met, 2027-01-01

The expected result, a moved line within about a second, is met by the Manta's log: 106 moves of a line from 1.0.4 on, the middle one 176 ms and the slowest 416 ms ([[TASK-0199-The-Plan-Is-The-Panels-Themselves]], "Tap times in the log"). Those are moves of lines on any page, not only of a Grid. No test measures the speed of the tablet, so the status waited for the owner.

## Fixed, 2027-01-01

Decided 2027-01-01: this issue is closed on those times. The new planner of TASK-0199 made the moves quick. Why 0.0.51 and 1.0.2 took seconds was never traced to one cause.

## Next Actions
- None. If a move takes seconds on the Supernote again, open a new issue with its "tap time: move a line" log lines.
