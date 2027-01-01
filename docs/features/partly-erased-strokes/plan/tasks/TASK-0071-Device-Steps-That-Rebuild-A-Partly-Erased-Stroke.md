---
type: "[[task]]"
id: TASK-0071
title: "The device steps that rebuild a partly erased stroke"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-22
updated: 2027-01-01
source: ["Chat, 2026-12-22", "Cockpit card e33864f68f26, 2026-12-22, on the round end of a rebuilt stroke"]
parent:
origin: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "L"
due: ""
depends: ["[[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]]","[[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]]"]
blocks: ["[[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]","[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]","[[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]]","[[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]]"]
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]"]
---

# The device steps that rebuild a partly erased stroke

After this task, `src/supernote.ts` can turn partly erased strokes on the open page into normal pen strokes, and never loses ink when a step fails. No page calls it yet. The model is `src/erased-run.ts` in supernote-event-probe, which is read and not imported.

## Two parts
**Making the strokes** (changes nothing on the page):
1. Save the note and read the page's strokes from the note file, once for all strokes asked for.
2. Find the hidden stroke of each piece. Check that the piece has not been moved: at least 98 % of its corners lie inside the hidden stroke's outline.
3. Take the points inside the piece's outline. Cut them where the caller asks for a cut.
4. Make normal pen strokes from them, with the pen, width, colour, pressures and angles of the hidden stroke.

**Putting them on the page:**
1. Put the new strokes in as a sticker.
2. Read the page until every new stroke is found, by its tag and its ends.
3. Only then delete the pieces, by the numbers of that read, with the delete call [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]] found safe. The pieces count as gone only after this.
4. When the new strokes are not found, the pieces stay and the answer says so.

## What is left alone and counted
- A piece the user moved.
- Every piece, when the note file has a layout other than `noteSN_FILE_VER_20260016` or cannot be read. This is the default for open question 4 of the feature.
- A piece whose hidden stroke is gone. The probe can estimate its points from its outline, but the result is not exact. Assumption the owner can overrule: leave it.

## A choice made here
The probe's sticker way deletes the pieces first, with the lasso, and so keeps undo. Here the new strokes go in first. Reason: a plugin cannot press undo itself, so a sticker that fails after the delete would cost the user ink until they press it. The price is the undo list, since a delete by number empties it. A Draw with a clear and the clean-up empty it already.

## Definition of Done
- [x] Tests against the stand-in Supernote: the order above; strokes not found leave every piece; a refused sticker or delete leaves the page readable and says so; no piece is deleted that is not the one planned.
- [x] Tests for each kind that is left, with its count, and for an unknown layout: no write call at all.
- [x] A test that only the strokes asked for are rebuilt.
- [x] Each run logs one `CPTIME rebuild:` line with the counts and the time of reading the page, reading the file, making and writing.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged.
- [ ] The delete of the pieces is bound to the call that [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]] finds safe. Until then it refuses.

## Notes
- Files: `src/supernote.ts`, a new `src/rebuild-run.ts` for the steps, a new `__tests__/rebuildRun.test.ts`.
- Traps the probe met (supernote-plugins-common REF-0016 and REF-0004): a sticker sent just after the open layer changed is dropped while the call answers success; `Math.min(...list)` stops on long lists; a new stroke's outline can take in ink of the same colour close by, so the probe sends the new strokes once more after the pieces are gone.
- The new strokes need a tag to be found by, but a tag of this plugin makes Clear and Remove treat a stroke as a border line. Find them by their ends, or use a mark those rules do not match, and test that Clear still removes a rebuilt stroke.
- Decided 2026-12-22 (card e33864f68f26): a rebuilt stroke may end round. A stroke that is partly erased and lies across a border is rebuilt first and then cut as all others are.

## Outcome
The steps are written and tested against a stand-in Supernote, but on a real one they still write nothing. The delete of the pieces is not bound, because no measurement says yet which call keeps the hidden strokes. A rebuild therefore stops before its first write and answers "Not measured yet". The one open box above is that binding.

- `src/rebuild-run.ts` holds the steps. `makeStrokes` makes the new strokes and changes nothing on the page. `putStrokes` puts them in, finds every one of them, and then deletes the pieces. `runRebuild` does both and writes the log line.
- `src/supernote.ts` holds the device calls: `rebuildDevice`, and `rebuildStrokes` for a page to call. The delete sits in one commented block there, `PIECE_DELETE`, which says what to change once TASK-0068 is measured.
- Tests: `__tests__/rebuildRun.test.ts` and `__tests__/rebuildDevice.test.ts`, 40 tests. `npm test` passes with 1163 tests in 38 suites.

Choices made while building:
- **A piece too small to hold a point of its hidden stroke** gets its points from its outline, as the probe does. Its hidden stroke is there and it was not moved, so it is none of the kinds this note leaves. When even the outline gives no two points, the piece is left as "not-made".
- **Width, colour and layer** come from the piece and not from the hidden stroke. The two are the same unless the user changed the piece after erasing.
- **The tag** of a new stroke is `rebuilt|<id>|<number>`. The rules for this plugin's own lines do not match it, so Clear removes the stroke like any other; a test shows it.
- **A piece is found again before it is deleted**, by its number and its outline, in the read that found the new strokes. A number that now belongs to another item is not deleted.

**To solve before this code is used (review of TASK-0151, 2026-12-29).** `originalOf` in `src/erased.ts` finds the hidden stroke of a piece by the number the piece names. A piece copied to a new page by a sticker keeps that number, which may there belong to another hidden stroke, so `originalOf` takes the wrong stroke. Only `src/rebuild-run.ts` uses it, and no page calls that yet. `src/erased.ts` is a copy from supernote-plugins-common, so a change is made there.

Two more calls are not measured with hidden strokes on the page. Opening another layer (`modifyLayers`) is needed when a piece lies on a layer that is not open; TASK-0068 measures it. Sending the new strokes once more for a clean outline is not on the list of TASK-0068. It is off until it is measured, and a rebuild works without it.
