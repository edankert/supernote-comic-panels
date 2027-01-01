---
type: "[[task]]"
id: TASK-0049
title: "Measure on the tablet: many strokes cut and deleted in one press with no screen"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-21
updated: 2027-01-01
source: ["Chat, 2026-12-21, on the clean-up and its plan", "A plan file outside the repo, Part 1"]
parent:
origin: "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[RISK-0008-The-Clean-Up-Press-Changes-The-Note-With-No-Preview]]"]
tests: ["[[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]"]
---

# Measure on the tablet: many strokes cut and deleted in one press with no screen

After this task, we know how long a no-screen press takes to cut and delete many strokes, and whether the page blinks, before [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]] depends on it. One line was measured (supernote-plugins-common `docs/reference/REF-0014-Plugin-Buttons-And-How-A-Plugin-Opens.md`, "Still open, not measured"); many were not. In an earlier test by another route, 200 strokes took 28.5 s (REF-0004, "Cutting or trimming a stroke").

## What to measure
On the owner's A5 X2, from a press with no screen, on a page with 50, 200 and 500 pen strokes crossing a line:
1. Shorten every stroke with `setRange` and send them with one `modifyPageElements` call, and with one call per stroke. Time each, and ask the owner whether the page blinked.
2. Delete 50, 200 and 500 strokes with one `deletePageElements` call. The same questions.
3. Insert the further pieces of strokes cut across a gap with `insertElements`: time, blink, and when a read finds them without `reloadFile`.
4. Rewrite a cut stroke's outline (`contoursSrc`) to fit its new points, and check whether the lasso and the eraser then see the shorter stroke (plan file, "How it is built", step 5).
5. Whether `saveCurrentNote` from a no-screen press blinks.

## Where it is built
The measurement belongs in supernote-event-probe, the repo that holds every probe of this kind (its `src/window.ts`, `src/window-run.ts`, `src/cut.ts` and `src/cut-run.ts` are the starting point). The main session files the probe as a task in that repo and records the results there, in supernote-plugins-common REF-0014 and REF-0004, and in this task's Outcome. No Comic Panels code changes in this task.

## Definition of Done
- [ ] The five measurements above are recorded with times and what the owner saw, in REF-0014 and in this task's Outcome.
- [ ] The Outcome says which way [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]] takes: one call or one per stroke; at what count the cover with progress is shown; whether inserts force the cover.

## Notes
- Measured so far (REF-0014): a single shorten 119 ms, a single delete 63 ms, both with no blink; `reloadFile` blinks.
