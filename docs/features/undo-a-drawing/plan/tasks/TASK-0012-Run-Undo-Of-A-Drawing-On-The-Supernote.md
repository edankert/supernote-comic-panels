---
type: "[[task]]"
id: TASK-0012
title: "Run undo of a drawing on the Supernote with the owner"
status: cancelled
phase:
owner: unassigned
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19: features, tasks and issues are created in Comic Panels and Figure Guides too, without repairing anything"]
parent: "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: ["[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]"]
blocks: []
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
tests: ["[[TST-0005-Undo-A-Drawing-On-Device]]"]
---

# Run undo of a drawing on the Supernote with the owner

The owner installs the build and walks [[TST-0005-Undo-A-Drawing-On-Device]] on a copy of a note. The device log shows which call changes the undo list. Only the owner can do the walk, because touches sent over adb are ignored on the page.

## Definition of Done
- [~] The build is installed with `npm run install:device`, and the owner is told the new version. Cancelled: the walk was written for the removed main page. The plugin has been installed many times since.
- [~] Every step of [[TST-0005-Undo-A-Drawing-On-Device]] has a result in its Evidence. The log is read over USB soon after each step, because the tablet keeps only the last minute or two: `adb logcat -d -v time | rg "CPTIME|RedoUndoStack|setUndoState"`. Cancelled with the walk. Undo after a Draw was seen on the Supernote on 2026-12-28 ([[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]).
- [~] Every point under "What only the tablet can show" in TST-0005 has an answer in its Evidence. Cancelled: [[TST-0005-Undo-A-Drawing-On-Device]] is retired.
- [~] [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] gets what the tablet showed. New facts about the SDK are drafted for supernote-plugins-common REF-0004, which is another repository, and handed to the owner. Cancelled with the walk.

## Steps
1. `npm run install:device` with the Supernote on USB, then Settings, Apps, Plugins, Select Plugin Package.
2. The owner walks the check; read the log after each step.
3. Fill in the Evidence and tick the boxes above.

## Notes
- Re-scoped on 2026-12-20: Draw on the main page replaces "Draw a layout" and Split. The build carries the per-line log of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], so the walk also compares where the sticker put each line with the plan.
- The Supernote empties its undo list when the page changes, so each step stays on one page.
