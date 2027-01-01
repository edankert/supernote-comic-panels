---
type: "[[task]]"
id: TASK-0110
title: "The plugin writes its own log to a file in MyStyle/Comic Panels"
status: cancelled
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, after the review of the 15 comments on 0.0.35 was read"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]", "[[RISK-0013-A-Log-File-In-MyStyle-Holds-More-Than-The-User-Expects]]", "[[ISS-0006-A-Line-Was-Left-Over-After-A-Draw]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The plugin writes its own log to a file in MyStyle/Comic Panels

**This will not be built.** The plugin still writes nothing into MyStyle unasked. Decided 2026-12-27, card 8fc446cb6d46: no log file, and the rule stays as it is. After a problem the tablet is connected by USB before it restarts, so that its own log can be read. The tablet's own log is `/sdcard/Logs/<yy-mm-dd>/<start time>/log_android.txt`, and it holds only the time since the last restart.

After this task, a test on the Supernote can be read afterwards, also when the tablet's own log is gone. The plugin writes the lines it now sends to that log into one text file, `log.txt`. The tablet's log was empty four times when a test had to be read.

> [!note] Decided — 2026-12-27, after the review of the comments was read
> The review is accepted. The changes to functions and design of this project come first. Saving a template and drawing on a new layer are worked on in the probe project at the same time.

**Nobody asked for this directly.** It was the fourth choice of the withdrawn cockpit card 6afb9bf12d5a and part of the review that was accepted as a whole.

## What changes
- The file is `MyStyle/Comic Panels/log.txt`, at most 200 KB.
- It starts again each time the plugin opens.
- It holds the lines the plugin sends to the device log today: what was planned and what each Draw did.
- It holds nothing of the drawing.
- When the file cannot be written, the plugin works as before.

## Settle these first
- **`sn-plugin-lib` has no call that writes a text file.** REF-0019 in supernote-plugins-common, "What a plugin is", says so. The file needs native code, in the Kotlin part this plugin already has (`android/app/src/main/java/com/comicpanels/`). [[RISK-0002-Native-Template-Reader-In-The-Shared-Host]] is about that code.
- **Two rules in the code say the opposite.** `src/template.ts` (`settleTemplateChoices`) says the plugin never starts on a choice that writes a file to MyStyle without being asked. `src/template-run.ts` says nothing in MyStyle is ever written over. This file does both. The owner confirms the exception before it is built.
- **The tablet keeps a log file of its own.** It is `/sdcard/Logs/<yy-mm-dd>/<start time>/log_android.txt`. It survived an emptied log on 2026-12-18 (supernote-plugins-common REF-0005). Look first whether it holds the test of 0.0.35. If it does, this task may not be needed. **Answer (read over USB on 2026-12-27, 08:57):** it does not hold the test. `/sdcard/Logs` has one folder, `26-12-27/08-13-43`, which starts at this morning's restart, and nothing older. So the tablet's own log file covers only the time since the last restart, and the reason for this task stands.

## Definition of Done
- [ ] The three points under "Settle these first" have an answer in this note, before any code.
- [ ] Failing tests come first, with a stand-in for the native part: the file starts again at each opening, never passes 200 KB, and gets the lines in order.
- [ ] A test shows that a write that fails or a missing native part changes nothing on the screen, in the plan or in Draw.
- [ ] A test shows that no line holds the points of a stroke, typed text or the text of a tag that is not this plugin's.
- [ ] Lines are written in groups, not one file write per line, and the last lines of a Draw are in the file before the plugin closes.
- [ ] The Kotlin code catches every error and answers with a refusal, as the template reader does. The build still stops when the native part is missing from the package.
- [ ] Only `log.txt` is written. No other file in `MyStyle` is touched, and `FileUtils.deleteFile` is not called there, because without its permission it closes the plugin.
- [ ] `npm run speed:tablet` ran before and after and no press got slower. The `CPTIME open` line on the tablet is compared with the last one in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]].
- [ ] [[RISK-0013-A-Log-File-In-MyStyle-Holds-More-Than-The-User-Expects]] is brought up to date.
- [ ] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. The page says where the file is and what it holds.
- [ ] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: plan a line, Draw, and look for `log.txt` in `MyStyle/Comic Panels`; then check that the Supernote's list of templates looks as before and that another plugin still opens.
- [ ] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [ ] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Assumptions the owner can overrule
The whole task is read as covered by the accepted review. The owner can overrule it.
1. When the file is full, the oldest lines go, because the last ones are needed most.
2. The file may hold the name of the note and of a template, because the lines hold them today.
3. Opening the plugin again wipes the log of the opening before. After a problem, the file has to be copied first.

## Notes
- Reason for the file: [[ISS-0006-A-Line-Was-Left-Over-After-A-Draw]] cannot be explained, because the log of that test was gone.
- Files: `src/supernote.ts` (every device call lives there), the places that call `console.log`, the Kotlin folder, `buildPlugin.sh` if its check has to grow, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. The two rules in the code named above are the conflict.
- Risk scan: a new file in the user's storage and more native code apply. They are in [[RISK-0013-A-Log-File-In-MyStyle-Holds-More-Than-The-User-Expects]] and [[RISK-0002-Native-Template-Reader-In-The-Shared-Host]].
