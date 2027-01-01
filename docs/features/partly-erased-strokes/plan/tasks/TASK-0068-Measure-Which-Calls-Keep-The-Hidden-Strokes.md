---
type: "[[task]]"
id: TASK-0068
title: "Measure on the tablet which calls keep the hidden strokes when Draw changes a page"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: "2026-12-27"
source: ["Chat, 2026-12-22, on the plan of FEAT-0010", "Cockpit card e33864f68f26, 2026-12-22, about changing Draw before the walk of 0.0.16"]
parent: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]","[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]","[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]"]
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0011-Partly-Erased-Strokes-On-Device]]"]
---

# Measure on the tablet which calls keep the hidden strokes when Draw changes a page

After this task we know which calls Draw may use on a page with partly erased strokes without removing the whole strokes hidden behind them. No Comic Panels code changes here. [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] builds on the answer.

A partly erased stroke is on the page as pieces with no points. The whole stroke with its points stays hidden in the note file (supernote-plugins-common REF-0016). This note calls it the hidden stroke.

## Where the measuring code goes
In supernote-event-probe, as three new buttons in its erased strokes test, not in Comic Panels.
- **The probe can already count the hidden strokes.** Its `readFile` and `hiddenNumbers` read them from the note file. Comic Panels cannot, until [[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]].
- **The probe cannot harm a drawing.** It works only in a note it made itself (`isCutNote`). That is stricter than a copy of a note. Allowing a copy of a real note would mean loosening that guard.
- **Draw stays as it is while we measure.** A trial inside Comic Panels would put an unproven way of writing in the build the owner walks.
- **Most of it exists.** `runWriteOne` in `src/erased-run.ts` already tries one `insertPageElements` and counts before, after and at the end.

The main session opens the task in supernote-event-probe by that repo's rules, as it does for [[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]. The probe's list of buttons in its `CLAUDE.md` and `__tests__/App.test.tsx` changes with it.

## What is known, and what is not
Known (pages 5 and 6 of supernote-event-probe's device test of erased strokes; supernote-plugins-common REF-0004 and REF-0016):
- One `insertElements` with `reloadFile` removes every hidden stroke of the page.
- One `insertPageElements` on Main Layer, then a save and a reload, kept them.
- `insertPageElements` empties the undo list. So does the file way Draw uses today, so nothing is lost there.

Not known, and what the buttons answer:
1. Does `deleteElements` with `reloadFile` keep the hidden strokes? Draw uses it for a clear and for old lines. If it removes them, changing only the insert is not enough.
2. Does `deletePageElements` keep them?
3. When does `getElements` find lines put in with `insertPageElements`: at once, after a save, or only after a reload? Draw deletes old lines by the numbers of that read.
4. Do the lines land on the layer named in the call, also when another layer is open, and when the layer was only just made with `insertLayer`?
5. Do `insertLayer` and `modifyLayers` keep the hidden strokes? The sticker way of Draw uses both.
6. How long does each step take with 48 lines?
7. Is the Supernote's undo off afterwards?

## The three buttons
Each works on the open page of the cut note and counts the hidden strokes before, after every write, and at the end. Each needs one partly erased stroke and one whole stroke on the page, and stops with a sentence when one is missing. The lines carry the probe's own tag.
- **"12. Delete a stroke, by the file":** save, `deleteElements` on the whole stroke, `reloadFile`, save. Answers 1.
- **"13. Draw on the page":** put in 5 level lines with `insertPageElements` as the old lines and save. Then do what Draw does: delete the whole stroke with `deletePageElements`; put in 48 lines with one `insertPageElements`; read the page at once, after a save and after a reload, and log for each read how many of the 48 are found and their numbers; delete the 5 old lines by the numbers of the last read with `deletePageElements`; save, read back. Answers 2, 3, 6 and 7. A line is never deleted unless its tag and its ends match.
- **"14. Draw on a new layer":** make a layer with `insertLayer` and count; put 48 lines on it with `insertPageElements` while Main Layer stays open; read back and log each line's layer; open the new layer and then Main Layer again with `modifyLayers`, and count after each. Answers 4 and 5.

## What the owner presses
The Supernote is on USB and the new version of Event Probe is installed and picked under Settings, Apps, Plugins.
1. Tap "Event probe", then "Make the cut note". Open the new note from `MyStyle`.
2. On pages 1, 2 and 3, draw two wide strokes about 5 cm long, with 3 cm between them. With the Supernote's eraser, erase a short bit out of the middle of the first one. Leave the second one whole.
3. On page 1, tap "Event probe", then "12. Delete a stroke, by the file". Wait for the result and tap ✕. The second stroke is gone and the first looks as before.
4. On page 2, do the same with "13. Draw on the page". Tap ✕ and look: 48 lines, no older lines, the second stroke gone. Say whether the undo button is grey.
5. On page 3, do the same with "14. Draw on a new layer". Open the Layers panel and say which layer the lines are on.
6. Close the note, open it again, and look at the three pages.
7. Say that it is done, so the log is read before its lines leave the device log.

## What comes back in the log
One `erased summary` line per button, read with `adb logcat -d -s ReactNativeJS`. It holds the button, the page, `hidden` as a count per step, the lines found per read, the layer each line was found on, and the time of each step. The note app's own `setUndoState` lines say whether undo is off.

## Definition of Done
- [x] The probe has the three buttons, with unit tests against its stand-in device: the calls in the order above, a stop when a stroke is missing, and no delete of a line whose tag or ends do not match. Its `npm test` passes.
- [x] The owner has pressed the three buttons, and the seven answers with their log values are in supernote-plugins-common REF-0016 ("Which calls keep the hidden originals", "Not known") and in an Outcome section here.
- [x] The Outcome names, for each step of the file way of Draw (delete for a clear, make a layer, insert, read back, delete old lines), the call [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] uses.
- [x] When no set of calls keeps the hidden strokes and still lets Draw find its new lines, the Outcome says so and TASK-0069 stops for the owner.

## Notes
- Files, all in supernote-event-probe: `src/erased-run.ts`, `src/erased.ts` (texts), `src/supernote.ts` (`deletePageElements`, `insertLayer` and `modifyLayers` may already be there for other tests), `App.tsx`, `__tests__/erased-run.test.ts`, `__tests__/App.test.tsx`.
- A real comic page is not measured here. [[TST-0011-Partly-Erased-Strokes-On-Device]] does that with Comic Panels itself.

## Outcome (2026-12-27)
Draw can keep the hidden strokes when it uses the calls on the open page. The owner pressed the three buttons with Event Probe 0.0.39 on his A5 X2; the log values are in the Evidence of supernote-event-probe's device test "Draw's calls beside partly erased strokes".

1. **`deleteElements` removes the hidden strokes,** already before the reload. So changing only the insert is not enough.
2. **`deletePageElements` keeps them.**
3. **`getElements` finds the new lines at once** after `insertPageElements`: 48 of 48, before any save or reload, and with the same numbers afterwards.
4. **The lines land on the layer named in the call,** also when that layer is new and another one is open.
5. **`insertLayer` and `modifyLayers` keep the hidden strokes.**
6. **Times with 48 lines:** the insert 3.3 to 3.4 s, a delete 0.06 to 0.08 s, making a layer 0.07 s, opening a layer 0.04 s.
7. **`insertPageElements` switches undo off,** as the file way does today.

**The calls [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] uses in the file way of Draw:**

| Step | Call |
| --- | --- |
| Delete for a clear | `deletePageElements`, one call for each layer |
| Make a layer | `insertLayer`, as today |
| Put the lines in | `insertPageElements` with the chosen layer |
| Read back | `getElements`, right after the insert; no reload needed |
| Delete old lines | `deletePageElements`, by the numbers of that read |

- **Read the page again after each delete.** No item was renumbered by a delete in this run, but a new line took the number of the deleted stroke.
- **Not measured:** `deletePageElements` on the parts of a partly erased stroke. The delete inside `batchUpdatePageElements` is measured and kept the other hidden strokes (supernote-plugins-common REF-0016).
- **Not measured:** clears on several layers in one Draw.

## Notes
- **Set aside: a trial inside Comic Panels.** It would put an unproven way of writing into the build the owner walks for TST-0010.
- **Decided 2026-12-22 (cockpit card e33864f68f26).** The other call is measured on the tablet first, and Draw changes right after it. The walk then tests the changed Draw.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-22 (user:owner)
> 2 questions
> → Accept:
> 1. Clear drawing (FEAT-0010, TASK-0072) can keep or remove a stroke that crosses the border, but not cut it. Does "Across the border" get a third choice, "Cut", for only the part inside the panel? Decided: add Cut, for whole and for partly erased strokes. This is a larger task, since Clear has never cut one.
> 2. Does Clear drawing (FEAT-0010, TASK-0072) keep pen strokes that another plugin made? Decided: no, it removes them, as it does the user's own drawing.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-22 (user:owner)
> Where do Merge, Remove, Clear drawing and Undo go?
> Decided: in one row right under the page picture on the left, as wide as that picture. The column on the right gets longer.
