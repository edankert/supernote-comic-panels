---
type: "[[test]]"
id: TST-0009
title: "Clean up outside the panels on a Supernote"
status: retired
owner: user:owner
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, approval of the plan, without the Border width 0.2", "Chat, 2026-12-21, about the clean-up and the marker", "Chat, 2026-12-21, about a clean-up with one press and no screen", "Chat, 2026-12-21, about a blank page during the clean-up", "A plan file outside the repo, Part 1"]
scope: feature
level: acceptance
entrypoint: "\"Clean up panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"]
issues: []
tasks: ["[[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]", "[[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]", "[[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]", "[[TASK-0053-Lasso-Button-Cleans-The-Lassoed-Strokes]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: clean-up outside the panels"
after: ["[[TST-0006-One-Main-Page-On-Device]]"]
---

# Clean up outside the panels on a Supernote

## Purpose
On the owner's A5 X2, one press of "Clean up panels" in the side toolbar, with no screen, cuts pen and marker strokes at the panel borders and deletes strokes wholly outside the panels on the ticked layers, and leaves everything else alone. Steps are added as each task of [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] lands; a step whose task is not built yet is skipped.

## Setup
Work on a COPY of a note: the clean-up cannot be undone. The latest build is installed and "Clean up panels" is switched on in the toolbar. The page has panels (a template of panels, or panels this plugin drew) and, on two drawing layers: pen strokes across borders and across a gap, strokes wholly in the margin, two marker strokes across a border, one stroke partly erased with the eraser that crosses a border and one partly erased stroke wholly in the margin, a white stroke, a picture, a text box, a heading and a link. The Supernote is on USB for the log (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
1. Open Comic Panels, open Clean up, tick both drawing layers, Cut. Close the plugin.
2. Press "Clean up panels" once. Watch the screen.
3. Read the box, if one shows. Tap outside it.
4. Look at each kind of stroke along the borders and in the margin.
5. Lasso a cut stroke and move it; erase part of a cut stroke; close and reopen the note.
6. Draw a few new strokes across a border and press again. Then press once more with nothing to clean.
7. Draw a few hundred strokes across borders and press again.
8. (After [[TASK-0053-Lasso-Button-Cleans-The-Lassoed-Strokes]]) Lasso two strokes across a border and press the lasso button.

## Expect
- Step 2: no screen opens and the page does not blink; or, when pieces had to be inserted, a plain cover with progress shows and closes.
- Step 3: the box counts the partly erased stroke that was left and says marker ends may be uneven; a tap outside closes it and leaves no mark.
- Step 4: no pen ink lies on or past a border; the stroke across the gap is in two pieces; margin strokes are gone, the partly erased one in the margin too; the partly erased stroke across the border is unchanged; the white stroke, picture, text box, heading, link and this plugin's lines are unchanged.
- Step 5: the cut stroke moves, erases and reopens as a normal stroke (first check of the plan's "What is not known yet").
- Step 6: the new strokes are cut; with nothing to clean, nothing shows.
- Step 7: the cover with progress shows; the log line gives the count and the time.
- Step 8: only the two lassoed strokes are cut.

## Not this check
- Clear inside one panel on the main page: [[TST-0006-One-Main-Page-On-Device]].
- Making the template: [[TST-0008-Panels-Become-The-Page-Template-On-Device]].

## Retired
Retired on 2026-12-30, never walked in full. Nothing it walks is built: [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] is deferred. Write it anew when that feature is taken up.
