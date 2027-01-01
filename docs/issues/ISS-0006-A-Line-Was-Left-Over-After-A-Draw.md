---
type: "[[issue]]"
id: ISS-0006
title: "A line was left over on the page after a Draw"
status: deferred
phase: "[[PHASE-999-Parking-Lot]]"
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten on version 0.0.35, read 2026-12-27, comment 8"]
reported_by: "user:owner"
question: "Where did the left-over line lie on page 16, and what did you do just before it showed? Options: (a) you describe it; (b) it waits until it happens again with a log to read. Recommendation: (a) if you remember it, else (b)."
severity: medium
component: "Not known; Draw (src/supernote.ts) or the planning rules (src/edits.ts)"
parent: ""
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
tests: []
---

# A line was left over on the page after a Draw

## Problem
After a Draw with version 0.0.35, one line stayed on the owner's page that should not have been there. Which change left it is not known, because the log of that test is gone.

> [!note] Reported — 2026-12-27 (user:owner, handwritten on page 16 of the test note)
> One line too many stayed on the page after a Draw. This is to be mended.

## Repro
Not known.

## Expected
After a Draw, the page has the borders the picture showed, and no other line of this plugin.

## Actual
One line too many. Where it lay is not known.

## Evidence
- Page 16 of his note `EventProbe-20261222-141125-cut.note` holds 20 lines of one Draw: `cp1|w6ewse|b1` to `b19`, and `b21`. They are 6 px wide. `b20` is not in the file.
- **Likely, not proven:** `b20` was the left-over line, and the owner erased it by hand.
- The tablet restarted at 08:13 on 2026-12-27, and its log held nothing of the test.
- The picture of page 16 is on [[REF-0004-Owners-15-Comments-On-Version-0-0-35]].

## Intake notes
- No sibling found (searched `docs/issues/` for: left over, line, stub, border, remove).
- Impact: `b20` belongs to the same Draw as the lines that stayed, so it was a new line of that Draw and not an old one Draw failed to delete. This also rests on `b20` being the line he means.
- Risk scan: no trigger applies.

## Next Actions
- [ ] The owner answers the question above, if he remembers.
- [ ] With the Supernote on USB, look for the test in the tablet's saved logs: `adb shell ls /sdcard/Logs/*/*`, then `adb pull` the `log_android.txt` of the start-up before 08:13 on 2026-12-27. That file survived an emptied log before (supernote-plugins-common REF-0005).
- [ ] Otherwise it waits until it happens again. The plugin gets no log file of its own ([[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]] is cancelled). Decided 2026-12-27, card 8fc446cb6d46: no log file, as before. After a problem the tablet is put on USB before it restarts, and its own log is read.

## Deferred
Deferred on 2026-12-30: the cause is unknown, it was not reproduced and the log of the test is gone. It is not fixed. Draw now checks where its lines ended ([[TASK-0150-Draw-Checks-Where-Its-Lines-Ended]]), which may or may not cover it.
