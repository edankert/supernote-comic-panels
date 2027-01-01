---
type: "[[task]]"
id: TASK-0005
title: "Run Pick a panel on the Supernote"
status: superseded
phase:
owner: user:owner
created: 2026-12-17
updated: "2026-12-19"
source: ["Chat, 2026-12-17, with the go-ahead for the proposal"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "M"
due: ""
depends: ["[[TASK-0003-Shared-Files-And-Picker-Page]]", "[[TASK-0004-Clear-And-Split-From-The-Picked-Panel]]", "[[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]", "[[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]"]
blocks: []
related: []
tests: ["[[TST-0003-Pick-A-Panel-On-Device]]"]
superseded_by: "[[TASK-0019]]"
---

# Run Pick a panel on the Supernote

Superseded on 2026-12-19 by [[TASK-0019-Run-The-Main-Page-On-The-Supernote]]. [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] removes the picker page this run was to check, so the device run walks the new main page instead, and it also walks [[TST-0004-Template-Read-Natively-On-Device]].

The owner installs the build and goes through [[TST-0003-Pick-A-Panel-On-Device]] on a copy of a note. The device log (`adb logcat -d -s ReactNativeJS | grep CPTIME`) records what each call answered and how long each step took.

## Definition of Done
- [ ] Every step of the device check has a result in its evidence section.
- [ ] [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] is updated with what the run showed.
- [ ] The owner is told the new version of the plugin.

## Steps
1. `npm run install:device` with the Supernote on USB, then Settings, Apps, Plugins, Select Plugin Package.
2. Go through the device check, on a copy of a note.
3. Write the evidence, update the risk and tell the owner the new version.

## Notes
Open until the owner runs it. Version 0.0.4 is the version in MyStyle on the Supernote, installed on 2026-12-18 at 21:07. It holds the Replace and tap fixes of 0.0.3 (TASK-0006, TASK-0007), which the owner has not walked, and the native template reader (TASK-0008).

Walk [[TST-0004-Template-Read-Natively-On-Device]] first. It needs a fresh plugin host, so no template is cached: restart the Supernote or reinstall the plugin before step 1. Then walk [[TST-0003-Pick-A-Panel-On-Device]]. Its steps 3 and 4 now expect the first tap on a template panel to wait about half a second, not about 25 seconds.

## Next Actions
- The owner walks TST-0004, then TST-0003, on a copy of a note, and writes the evidence. Nothing has run on the tablet yet, so no test and no task that waits on one is marked done.
- After the walk: fill each test's Evidence, set the tests, update [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] and [[RISK-0002-Native-Template-Reader-In-The-Shared-Host]], and then move TASK-0006, TASK-0007, TASK-0008 and this task.
- Later, when Composition Guides' FEAT-0005 is done: nothing more is needed here. TASK-0009 already took the new picker file.

## What was done on 2026-12-18
- TASK-0008: the native template reader (Kotlin module `ComicPanelsTemplateDecoder`, package `com.comicpanels`) is built, tested on the Mac and installed in 0.0.4. Its device box is open.
- TASK-0009: the shared picker file was copied from Composition Guides with two optional props this plugin does not pass. Done.
- Checks: `npm test` 13 suites, 260 passed, 0 failed; `npx tsc --noEmit` clean; `cmp` finds the four shared files identical with Composition Guides; gradle JUnit 9 passed. The 0.0.4 package is 874,585 bytes and holds `app.npk` (678,779 bytes).

## Approaches set aside
- The full `app.npk` (about 7.0 MB in Perspective Guides): set aside for the small one with only this plugin's classes. It stays available as `FULL_NPK=1 npm run build:plugin` if the small one stops loading on a future firmware.
- Reading the template in JavaScript only: kept as the fallback, not removed. The native module is tried first.
- Moving the panel search, the guide lines and the preview to native code: not done. Only the template read moves (the brief of 2026-12-18). The draw runs in the note app and cannot move.

## Decisions
- 2026-12-18: look into a native solution like the one built for the perspective guides, and review and suggest what is best moved to it.
- 2026-12-18, on the proposal (the flow as described; Lines or Points per guide; the native reader in Comic Panels too): all three parts are agreed and get built.
- 2026-12-17, on versions: only the last number of the version rises unless another version is agreed. After an install, tell the owner the new version.
- 2026-12-12: other plugins are named only in the notes under docs/. Nothing else in the repo mentions them.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-19 (user:owner)
> 1. Should every panel be changed with white marks and black lines, including panels Comic Panels drew itself? Decided: own panels are redrawn. The plugin's own lines are deleted and drawn again, and only template panels get white marks. This gives a cleaner page and needs a second code path. Added condition: L-shaped panels are allowed too; where they are only possible with white marks, white marks are used for those unusual panels only.
> 2. May Merge make a panel that is not a rectangle, such as an L shape? Decided: L shapes are allowed. Any neighbours can be merged. Split refuses a panel that is not a rectangle for now.
> 3. When should Clear drawing delete the strokes in the selected panels? Decided: at Draw. The main page shows the count per panel, and the one Draw button deletes after the recount, with the splits and merges.
> 4. Which ways to split belong in the first build? Decided: all of those offered.
