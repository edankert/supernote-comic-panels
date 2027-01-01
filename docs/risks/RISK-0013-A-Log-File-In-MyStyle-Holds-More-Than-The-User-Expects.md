---
type: "[[risk]]"
id: RISK-0013
title: "A log file in MyStyle may hold more than the user expects, or get in the way there"
status: closed
owner: user:owner
created: 2026-12-27
updated: 2026-12-27
source: ["Risk scan of TASK-0110, 2026-12-27: a new file on the user's storage"]
likelihood: low
impact: medium
mitigation: ["[[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]]"]
related: ["[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
---

# A log file in MyStyle may hold more than the user expects, or get in the way there

**Closed on 2026-12-27:** the log file will not be built. Decided 2026-12-27, card 8fc446cb6d46: no file, and the rule stays. After a problem, USB is connected before the tablet restarts, so that its own log can be read.

## Description
[[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]] plans a text file, `log.txt`, that the plugin writes into `MyStyle/Comic Panels` at every opening. Nothing of it is built. Four things could go wrong:
- **It says more than the user thinks.** The lines hold the name of the note and of templates today. `MyStyle` is a folder people copy and share.
- **It appears without being asked for.** Until now the plugin writes to `MyStyle` only when "Save as template" is Yes.
- **It gets in the way.** The Supernote lists the pictures in `MyStyle` as templates. What it does with a text file there was not checked.
- **It needs native code.** The library has no call that writes text, and a crash in native code can stop every plugin ([[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]).

## Mitigation
- At most 200 KB, started again at every opening, and nothing of the drawing in it.
- The help page says where the file is and what it holds.
- A write that fails changes nothing else in the plugin.
- Only `log.txt` is written; no other file in the folder is touched.

## Triggers
- The Supernote's list of templates shows the file, or an error.
- Another plugin stops opening after the build with the log file.
- A press or the opening gets slower.
