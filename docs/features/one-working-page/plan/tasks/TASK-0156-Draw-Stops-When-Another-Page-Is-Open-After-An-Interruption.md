---
type: "[[task]]"
id: TASK-0156
title: "Draw puts lines only on the page it was started on, also after an interruption"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["Found while reading the device log of the owner's test, 2026-12-29"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0008-Owners-Remarks-On-0.0.47]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw puts lines only on the page it was started on, also after an interruption

When something closes the screen while Draw runs, Draw goes on later only if the same page of the same note is open. Otherwise it stops and says so.

## What happens now
About a minute after a restart the Supernote starts its drawing app Atelier in the background by itself, and that closes any open plugin screen (seen with Event Probe on 2026-12-29 at 12:14:14, see [[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]). JavaScript timers stand still until the plugin's screen opens again. A Draw that waits on a timer then stands still, and goes on at the next opening.

Read in the code, not seen on a Supernote:
- Nothing checks the open note and page before the sticker with the new lines goes in, and nothing checks it before a sticker is sent a second time (`src/supernote.ts`, around lines 760, 767 and 907 to 911). If the user has turned to another page by then, the lines land there. The old lines of the first page may already be gone.
- The removal of an old page by "Template" is not affected: every proof is read after the last wait.
- Reopening clears the plan, but may keep the title "Drawing…" with Cancel and Draw off while the old run goes on.

## What changes
- Right before each insert into a page, and before a second try, Draw reads the open note and page. When they are not the ones Draw started on, it puts nothing in.
- The Supernote's dialog then says that Draw stopped, and what is missing on the page it started on. When old lines were already taken away, it names the Supernote's undo.
- Opening the plugin again while an old Draw still waits shows what is going on and does not leave the screen stuck.

## Definition of Done
- [x] Failing tests first: another page open after the wait, another note open, and the same with a second try of the sticker. Nothing goes in. (`__tests__/draw.test.ts`, TASK-0156: 9 of its 10 tests fail with the check switched off.)
- [x] The same page open after the wait: Draw finishes as it does today. (Test "finishes as before when the same page is open again at the insert"; the other Draw tests pass.)
- [x] A reopening during a waiting Draw ends in a page that can be used, with tests. (`__tests__/drawUnfinished.test.tsx`, TASK-0156: 5 tests, "Layer" and "Template".)
- [x] No safety step of Draw is weaker; `npm test`, tsc and eslint pass. (3486 of 3486 tests; tsc clean; eslint 0 errors and 5 warnings; `npm run build:plugin` built 0.0.48.)
- [x] A Draw right after a restart is tried on the Supernote. 2026-12-30, 1.0.0 (versionCode 58), test 1: the log shows the plugins loading at 07:58:15, the working page opened at 07:58:28 and the Draw finished at 08:01:12, about 3 minutes after the restart. It worked, with a margin typed in.

## Outcome
- Draw reads the open note and page right before each sticker, before a second try, before the selection of a sticker is moved, before the lasso that takes old lines away, and before the two file calls that delete and insert (`turnedAway` in `src/supernote.ts`). On another page, or with no answer within 60 s, it writes nothing more and does not load the note again.
- The dialog says why Draw stopped and what that means for the page it started on (`turnedLine` in `src/plan.ts`).
- Opened again while a Draw waits, the page says "The last Draw is still under way. Wait a moment." and Cancel works. The old Draw then does not close that screen, and the page is read anew when it ends.
- Not settled: a page added or removed before the open one during the interruption keeps the page number, so the check sees the same page. "Template" keeps its own check (`shows` in `src/carry-run.ts`). `rebuildStrokes`, which no page calls, has no such check.
- Tried on the Supernote on 2026-12-30; see the Definition of Done.
