---
type: "[[task]]"
id: TASK-0160
title: "The old place of a dragged line shows no white"
status: superseded
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.51, see REF-0009"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0009-Owners-Remarks-On-0.0.51]]", "[[TASK-0153-Lines-Held-Together-Also-After-A-Move-And-Beside-Selected-Panels]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
superseded_by: "[[TASK-0165-A-Moved-Line-Leaves-No-White-In-A-Selected-Panel]]"
---

# The old place of a dragged line shows no white

While a line is dragged, no white line or stub may stay at its old place between selected panels. TASK-0153 made the old place grey there, but the owner still sees white.

> [!note] Reported — 2026-12-29, on the Supernote
> White lines still stay behind when a line is selected and dragged.

## What changes
- **Replay it first.** Work out from the views of the page which pixels of the screen are white, grey or black during a drag, with the rounding to whole pixels that the screen does. Do it for the plan in the log of 14:43: a Grid of 2 by 4 on an empty page, a piece held beside selected panels, dragged; also for borders already on the page and for a slanted line.
- **No white under the grey.** Where the panel beside is selected, only grey is painted, and the two halves meet with no gap between them.
- **The ends too.** The cover reaches the border the line ends on, so no stub of the old borders or of the white gap stays, and that border itself stays whole.
- **After the lift** the same holds until the new picture shows.

## Definition of Done
- [x] Failing tests first, on the painted pixels: upright, level and slanted; a planned line and a border on the page; both sides selected, one side, none; a line held in several pieces. Evidence: `__tests__/oldPlacePixels.test.tsx` has 32 tests; with the old `OldPlace` put back all 32 failed, with the new one all 32 pass.
- [x] No white pixel is left at the old place between two selected panels, and no grey one between two that are not selected. Evidence: the same 32 tests, on pixels painted on the Mac; the Supernote has not shown it yet.
- [x] `npm test`, tsc and eslint pass. tsc and eslint pass on the files of this task, and the 16 test files that touch dragged lines pass (573 tests); the whole `npm test` is run at the end by the main session. Evidence: 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin tests pass, `npm run both-ways` 300 of 300 plans with 0 differences.
- [~] The owner sees it on the Supernote. (2026-12-29, version 0.0.52: white lines still stay after the pen lifts; TASK-0165 goes on with that.) Superseded by [[TASK-0165-A-Moved-Line-Leaves-No-White-In-A-Selected-Panel]].

## Outcome

While a line is dragged, its old place is now grey between selected panels and white elsewhere, up to the borders the line ends on. It has been checked only by painting the views on the Mac, not on the Supernote.

**The cause was not quite the one read in the code.** The replay found two things.

- The last 16 page pixels at each end were not covered. Between selected panels that left two black stubs with white between them, at every place where a piece of the line meets a crossing border. At the two ends of the whole line the round grips hide this.
- On a slanted line the two grey halves met over white, and a thin white line showed along the middle.

On an upright or level line no white showed between the white view and the grey ones.

**What it does now** (`OldPlace` in `src/LineGrips.tsx`).

- White is painted only where the panel beside is not selected, never under grey. Where both sides look alike, one view covers the whole width.
- The cover runs to the inner edge of the border the line ends on, along that border's slant.
- The plugin does not tell this view how wide that border is. It takes 8 pixels, or more where the shade of a selected panel beside the line shows a wider one.

**What it does not do.**

- A border of more than 8 pixels that runs on across the old place can lose a few of its pixels there while the line is dragged. Nothing on the note changes.
- The round grips stay at the old place during a drag, with their white rings.
- The shade of a selected panel stops 5 to 8 page pixels short of its borders, so a narrow white rim shows inside them also without a drag. This task did not change that.
- A selected side at the edge of the page was not tested separately.

