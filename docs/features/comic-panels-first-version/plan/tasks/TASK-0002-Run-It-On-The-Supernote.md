---
type: "[[task]]"
id: TASK-0002
title: "Run it on the Supernote"
status: superseded
superseded_by: "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"
phase:
owner: user:owner
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17, the first request for the plugin", "Chat, 2026-12-17 (card a99d7ab5b8b5), go-ahead for the first version"]
parent: "[[FEAT-0001-Comic-Panels-First-Version]]"
effort: "M"
due: ""
depends: ["[[TASK-0001-Build-The-First-Version]]"]
blocks: []
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
tests: ["[[TST-0002-Comic-Panels-On-Device]]"]
---

# Run it on the Supernote

The owner installs the first build and goes through [[TST-0002-Comic-Panels-On-Device]] on a copy of a note. The device log (`adb logcat -d -s ReactNativeJS | grep CPTIME`) records what each call answered and how long each step took.

> Superseded 2026-12-19: its device check walks "Draw a layout" and Old panels, which [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] removed. [[TASK-0019-Run-The-Main-Page-On-The-Supernote]] runs the new screens.

## Definition of Done
- [ ] Every step of the device check has a result in its evidence section.
- [ ] The risk note is updated with what the run showed.

## Steps
1. `npm run install:device` with the Supernote on USB, then Settings, Apps, Plugins, Select Plugin Package.
2. Go through the device check.
3. Write the evidence and update the risk.

## Notes
Open until the owner runs it.
