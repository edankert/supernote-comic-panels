---
type: "[[task]]"
id: TASK-0175
title: "Clear drawing says when it leaves partly erased strokes"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: 2026-12-30
source: ["Triage for release 1.0.0, 2026-12-30"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Clear drawing says when it leaves partly erased strokes

## What is seen
"Clear drawing" removes the drawing in the selected panels, but it leaves every stroke the user partly erased. Nothing says so. The Clear page counts only what goes, and the help says that the drawing is removed. The cause is known: such a stroke has no points, so `protectionOf` in `src/clear.ts` calls it unreadable and `sortPage` skips it.

Removing these strokes waits for a version after 1.0.0 (decided 2026-12-30, [[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]). This task only makes the plugin say what it leaves.

## Done when
- [x] Failing tests first. The Clear page says how many partly erased strokes in or across the selected panels stay, for one panel and for several, and only for ticked layers. Evidence: 8 tests failed before the code, and pass now (`__tests__/clear.test.ts`, `__tests__/screen.test.tsx`).
- [x] The place of such a stroke comes from its outline (`contoursSrc`) or its box. When neither is there, it is not counted and nothing breaks. Evidence: `placeOfErased` in `src/clear.ts`, tested with an outline, a box, neither, and a list that cannot be read (`__tests__/clearErased.test.ts`).
- [x] A Clear that finds nothing but such strokes says why nothing goes. Evidence: the band reads "Nothing to clear. 2 partly erased strokes stay, because Clear cannot remove them."
- [x] The safety count before the delete is unchanged: Draw still deletes only when every planned clear counts the number the page showed. Evidence: `protectionOf`, `removalNumbers` and `recountClears` are unchanged, and the reads of Draw do not ask for outlines.
- [x] The help topic about Clear drawing and `README.md` say it in one short sentence. A help step keeps to 20 words.
- [x] Works in windows of 1024 × 1365, 994 × 1325 and 749 × 998 units. Evidence: the test measures the Clear page with the longer sentence at all three sizes and finds nothing cut off. Not tried on a Supernote.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass. Evidence: 4118 tests passed in 161 files (64 s with the Mac at load 12 to 20), `tsc` passed, eslint on `App.tsx`, `src`, `__tests__`, `testing` had no errors.

- [x] The owner looks once at the Clear page on the Supernote, with a partly erased stroke in a selected panel: the sentence and the "Kept:" line are whole and say what stays. 2026-12-30, 1.0.0 (versionCode 58), test 4. Passed. That the strokes stay is not ideal, and is accepted as a limit of this release.

## Outcome

The Clear page now says how many partly erased strokes in or across the selected panels stay. The sentence follows what Draw removes, and the line "Kept:" names the strokes too.

The count takes the ticked layers. When no layer has a box to tick, it takes every layer, so the page can say why nothing goes. A layer that holds only partly erased strokes has no box. Its strokes are counted too, also while other layers are listed (mended in [[TASK-0177-What-The-Independent-Reviews-Of-1.0.0-Found-Is-Mended]]). A layer that was left unticked is not counted.

The Supernote's eraser can leave one stroke as several pieces, and each piece counts as one. This has not been seen on a Supernote with this version, and neither has the reading of the outline.
