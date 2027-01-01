---
type: "[[plan]]"
title: "Pick a panel on the page plan"
status: superseded
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17, on building the picker as proposed"]
implements: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
related: []
---

# Pick a panel on the page plan

## Delivery sequence
1. Shared files and the picker page: the pure files for panel sources, walls, regions and island fill, the picker component, and the Action row on the toolbar screen ([[TASK-0003-Shared-Files-And-Picker-Page]]).
2. Split and Clear work from the picked panel and the ticked layers, with their safety rules unchanged ([[TASK-0004-Clear-And-Split-From-The-Picked-Panel]]).
3. Replace and Split find their new lines: read the page only after `reloadFile` ([[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]).
4. The first tap in a panel answers at once, with the shared files from supernote-composition-guides TASK-0010 ([[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]).
5. Install the build and run it with the owner on a Supernote, on a copy of a note ([[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]]).
6. Read the template picture in a small Kotlin module, with the JavaScript reader as the fallback, and check it on the Supernote ([[TASK-0008-Read-The-Template-In-Native-Code]], [[TST-0004-Template-Read-Natively-On-Device]]).

## Dependencies
- **Hard:** step 2 needs step 1. Step 4 needs supernote-composition-guides TASK-0010. Step 5 needs steps 1 to 4, the owner and his Supernote. Step 6 needs the native template reader built first in supernote-composition-guides, because `src/pixels.ts` comes over from there. It does not wait for step 5: version 0.0.3 is already on the Supernote for that run.
- **Shared:** the shared files are identical to the copies in supernote-composition-guides TASK-0003. A change to one copy goes to the other.

## Settled while planning (2026-12-17, by the agent)
- One panel can be picked at a time. Tapping another panel moves the pick to it.
- Ticking "Background Layer" later starts the template read then, when that template was not read before.

## Open questions
- Does the picture load in the picker from its file address on the device, and how long does the device take to make it?
- Does a tap on the picture land on the page point the plugin computes, on the device?
- Do the Split and Clear counts on the device match the counts shown on the screen?
