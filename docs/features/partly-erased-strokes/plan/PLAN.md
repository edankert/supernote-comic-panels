---
type: "[[plan]]"
title: "Partly erased strokes plan"
status: draft
owner: user:owner
created: 2026-12-22
updated: 2026-12-24
source: ["Chat, 2026-12-22, on reviewing and planning FEAT-0010"]
implements: ["[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"]
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]","[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]","[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
---

# Partly erased strokes plan

## Delivery sequence
Draw first, because every Draw through the note file does harm that cannot be undone:
1. [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]] (M): three buttons in supernote-event-probe; the owner presses them.
2. [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] (M): the file way of Draw in `src/supernote.ts` uses the calls found safe. Install, and part A of [[TST-0011-Partly-Erased-Strokes-On-Device]].

Rebuilding a stroke:

3. [[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]] (M): the shared code and its tests, after supernote-plugins-common has them.
4. [[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]] (L): read, make, write, read back, delete.

What uses it:

5. [[TASK-0072-Clear-Removes-Partly-Erased-Strokes]] (M): Clear, its count and its messages.
6. [[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]] (L): the choice "Cut" on the Clear page, for whole and partly erased strokes.
7. [[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]] (M): "Update this page".
8. [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]] (M): the clean-up.
9. [[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]] (S): install and walk [[TST-0011-Partly-Erased-Strokes-On-Device]].

## Dependencies
- **Hard:** each task's `depends:`. Step 3 needs nothing from steps 1 and 2 and can be built beside them.
- **The owner and the tablet:** step 1 (three presses), step 2 (part A), step 9.
- **Clear:** steps 5 and 6 wait for step 4, because Clear changes only once the rebuilding is built (decided 2026-12-22). Step 4 waits for the measurement of step 1. Step 6 also waits for steps 2 and 5, which change the same code.
- **Other features:** step 7 waits for the walk of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] ([[TASK-0048-Draw-As-Template-On-The-Main-Page]]). Step 8 waits for [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]], which is in the backlog.
- **Other repos:** step 1 needs a task in supernote-event-probe, and step 3 one in supernote-plugins-common. Neither is opened yet.

## Open questions
- None. The two about Clear were answered on 2026-12-22 (feature note, decisions 5 and 6).
- Whether a sticker is still the best way to put rebuilt strokes in at step 4. The pieces are deleted by number afterwards, which empties undo, so the sticker's gain is lost. `insertPageElements` places strokes without a lasso or a wait. Look at the times of step 1 before building.
