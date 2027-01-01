---
type: "[[test]]"
id: TST-0011
title: "Partly erased strokes on a Supernote"
status: active
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on planning FEAT-0010", "Cockpit card e33864f68f26, 2026-12-22: the other call is measured on the tablet and Draw is changed right away, before the walk of 0.0.16; the walk then covers the changed Draw"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"]
issues: []
tasks: ["[[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]","[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]","[[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]","[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]","[[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]]","[[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]]","[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: partly erased strokes"
after: ["[[TST-0010-One-Working-Page-On-Device]]"]
---

# Partly erased strokes on a Supernote

## Purpose
On the owner's Supernote, strokes of which a part was erased survive a Draw, and Clear, "Update this page" and the clean-up treat them like other strokes. Part A belongs to [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] and is walked first. A part whose task is not built yet is skipped.

## Setup
Work on a COPY of a note, because some steps cannot be undone. The latest build is installed. The Supernote is on USB for the log (`adb logcat -d -s ReactNativeJS | grep CPTIME`).
- **Page 1:** two panels this plugin drew, side by side. In the left one, two whole strokes. In the right one, a wide stroke with a bit erased out of its middle.
- **Page 2:** one panel. A partly erased stroke wholly inside it, and one that crosses the border with a part on each side and a part across it.
- **Page 3:** panels, a whole stroke and a partly erased stroke, with no heading, link, text box, star or key word.
- **Page 4:** as page 2, plus a partly erased stroke wholly in the margin.
- **Page 5:** a real comic page of the owner's, with many strokes and some erasing.
- **Page 6:** two panels side by side with a gap. A whole pen stroke across the outer border of the left panel, one that runs from the left panel over the gap into the right one, a marker stroke across a border, and a partly erased stroke with a part across a border. One pen stroke wholly inside the left panel.

## Steps
Part A, Draw:
1. Save the note and copy it to the computer. On page 1, select the left panel, plan "Clear drawing" for it and one horizontal line through it, and Draw. Look at the partly erased stroke in the right panel. Copy the note to the computer again.
2. On page 1, plan a new line with another layer picked under Page set-up, Layer, so that an old border goes, and Draw. Copy the note once more.

Part B, Clear:

3. On page 2, select the panel and open "Clear drawing" with "Across the border" on Keep. Read the counts and the line about strokes that were left. Go back and Draw.
4. On a fresh copy of page 2, do the same with "Remove too".
5. On page 6, select both panels and open "Clear drawing" with "Across the border" on Cut. Read the counts and the line about strokes that cannot be cut. Go back and Draw. Look closely at the borders. Then lasso one cut stroke and move it, and erase a bit of another.

Part C, the template:

6. On page 3, set Draw as to "Template" and Page to "Update this page", and Draw.

Part D, the clean-up:

7. On page 4, press "Clean up panels" once with the setting on Cut. Look closely at the borders.

All parts, with the time:

8. On page 5, do steps 3, 5, 6 and 7, each on a fresh copy. Note how long each takes.
9. Close the note, open it again, and look at every page.

## Expect
- Step 1: the two whole strokes are gone, the new line is there, and the partly erased stroke looks as before. The note file has as many hidden strokes for it as before; the person reading the log checks this in the two copies.
- Step 2: the old border is gone, the new line is on the chosen layer, and the hidden strokes are still in the file.
- Step 3: the stroke inside is counted and gone after Draw. The parts that cross the border are still there.
- Step 4: both strokes are gone inside the panel and across the border. The number shown is the number removed.
- Step 5: no ink of the pen strokes is left inside the panels, and every part outside is still there. The stroke over the gap keeps only its part in the gap. The stroke wholly inside is gone. The numbers shown are the numbers removed and cut. Marker ends may be uneven, and the message says so. The lasso and the eraser work on a cut stroke; if not, write down what happens.
- Step 6: the new page shows both strokes. The ends where the eraser cut are round now.
- Step 7: no ink on or past a border. The part inside the panel is still there. The stroke in the margin is gone.
- Step 8: nothing is missing that should be there. The times are recorded, not judged.
- Step 9: nothing looks different after reopening.

## Not this check
- Clear, Draw and changing panels in general: [[TST-0010-One-Working-Page-On-Device]] and [[TST-0006-One-Main-Page-On-Device]].
- "Draw as: Template" in general: [[TST-0008-Panels-Become-The-Page-Template-On-Device]].
- The clean-up of whole strokes: [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]].
- Which calls keep the hidden strokes: [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]], in supernote-event-probe.

## Evidence
Not walked yet.
