---
type: "[[issue]]"
id: ISS-0010
title: "The working page does not fit on a Supernote held sideways or on a Nomad"
status: fixed
phase:
owner: unassigned
created: 2026-12-29
updated: 2027-01-01
source: ["Check of the window sizes for TASK-0167, 2026-12-29, worked out on the Mac"]
reported_by: "agent"
question: ""
severity: medium
component: "App.tsx, src/MainLayout.tsx"
parent: ""
related: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]", "[[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]", "[[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The working page does not fit on a Supernote held sideways or on a Nomad

## Problem
The rows under the picture ("Draw panels in", "Templates", "Draw on layer", "Page set-up") lie wholly or partly below the edge of the screen when an A5 X2 is held sideways, and on a Nomad both ways up. The working page does not scroll, so a user cannot reach them. Draw and Cancel stay in sight, since they stand in the title bar.

## Repro
Worked out with the tests' own layout measure, not seen on a Supernote. Sizes are in the units of React Native; the density of a Nomad is assumed.

## Expected
Every row can be reached. Stated on 2026-12-17, in the shared notes: no Nomad is there to test with, and a page may scroll on a Nomad.

## Actual
How far the last row ends below the window, with the band of two lines:

| Window | Last row |
|---|---|
| 1024 x 1365, A5 X2 upright | fits, 52 to spare with a message of three lines |
| 1365 x 1024, A5 X2 sideways | 243 below |
| 749 x 998, Nomad upright | 269 below |
| 998 x 749, Nomad sideways | 518 below |

It was so before the band got its second line too (492 instead of 518 on a Nomad sideways).

**Seen on 2026-12-30, 10:04, on the Manta held sideways with a landscape note (1.0.0):** the rows do not run off the foot of the screen. The picture shrinks to about 640 × 480 units, and the four rows lie on top of the number rows "Left end", "Right end" and "Angle" of the right column. So the two sideways rows of the table, which were worked out on the Mac, are wrong about what happens there.

## Evidence
- The report of the helper that built TASK-0167. The test page is `__tests__/screen.test.tsx` with `testing/`'s measure.

## Next Actions
- [x] Decided on 2026-12-29: the page scrolls properly on the Nomad and at the other small sizes. Sideways needs no work on these pages, since the user can turn the tablet upright to change the page settings.
- [x] [[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]] builds it.

## Fix
Fixed on 2026-12-30. In a window narrower than 1024 units everything under the message band scrolls (`__tests__/screen.test.tsx`, windows of 749 × 998 and 994 × 1325). Sideways was left out here, as decided on 2026-12-29. That decision was replaced on 2026-12-30: both ways of holding the tablet must work. The sideways part of this issue is built in [[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]], first in [[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]. That is built, and the owner saw every page held sideways on a Manta on 2027-01-01 with 1.0.11. Nobody has tried it on a Nomad or an A5 X, since only a Manta is there.
