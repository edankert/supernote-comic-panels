---
type: "[[task]]"
id: TASK-0075
title: "Install the finished feature and walk it on the Supernote"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-22
updated: 2027-01-01
source: ["Chat, 2026-12-22, on the plan of FEAT-0010"]
parent:
origin: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "S"
due: ""
depends: ["[[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]","[[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]","[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]","[[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]]","[[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]]"]
blocks: []
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0011-Partly-Erased-Strokes-On-Device]]"]
---

# Install the finished feature and walk it on the Supernote

After this task, the owner has walked the whole feature on a copy of a note, and the time it takes on a real comic page is known.

Part A of [[TST-0011-Partly-Erased-Strokes-On-Device]] is walked earlier, with [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]. This task covers the rest. Part B is Clear: Keep and "Remove too" ([[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]), and Cut ([[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]). It can be walked before the template and the clean-up parts, which wait for other work.

## Definition of Done
- [ ] `npm run install:device` has put the finished build in `MyStyle`, and the owner is told the version.
- [ ] The owner has walked parts B, C and D of [[TST-0011-Partly-Erased-Strokes-On-Device]] on a copy of a note, and the results are in its Evidence.
- [ ] The walk of Cut says how the new ends look at the border for a pen and for a marker, whether the lasso and the eraser work on a cut stroke, and whether the numbers shown were the numbers removed and cut.
- [ ] The times of a real comic page, from the `CPTIME rebuild:` lines, are in the Evidence. When a run takes longer than the owner accepts, native code is filed as its own task.
- [ ] [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]] says what is left of the risk, or is closed.
- [ ] New facts about the Supernote are in supernote-plugins-common REF-0016.

## Notes
- Files: notes only, unless the walk finds a defect.
