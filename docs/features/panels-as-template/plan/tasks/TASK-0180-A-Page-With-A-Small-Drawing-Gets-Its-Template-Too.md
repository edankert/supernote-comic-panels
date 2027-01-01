---
type: "[[task]]"
id: TASK-0180
title: "A page with a small drawing gets its template too"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["The owner's test 6 of 1.0.0 and its device log, 2026-12-30"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A page with a small drawing gets its template too

Draw with "Template" stopped on a page whose only drawing was one short piece of handwriting. It said "Draw did not finish", kept both pages, and left the handwriting in the middle of the new page. Nothing was lost.

## What was seen (test 6, 1.0.0, 2026-12-30)
Reported: the dialog says that Draw did not finish, and the handwriting of the key word stands in the middle of the new page.

## What the log shows (08:16:35 to 08:16:52)
- The page had one key word and six pen strokes. Their ink lay in the box 412, 899 to 617, 997, so it was 205 px wide and 98 px high.
- After the sticker (the copy of the layer) was put in, the Supernote answered with the selection box 404, 858 to 624, 1038. That is 180 px high, with the ink at half its height.
- `boxFitsInk` in `src/sticker-file.ts` refused that box, so Draw did not move the copy to its place.
- The proof before a page is removed then found all six strokes in another place, and no page was removed. That check did its work.

## Cause
The Supernote makes a small selection at least 180 px wide and high on a Manta. The rule allows for 40 px (`BOX_MIN`), a number taken from reading about the note app and never measured with small ink. The same log shows a second case: the mark that remembers shapes, about 8 px of ink, was answered with a box of 180 by 180.

The key word has nothing to do with it. Any layer whose drawing is less than about 150 px wide or high can stop Draw this way, such as one line of writing.

## Definition of Done
- [x] A failing test first, with the ink box and the selection box of the log above, and one with the whole run: a layer of small ink is moved to its place and the page is replaced.
- [x] Small ink in both directions, in one direction, and near an edge or a corner of the page is taken. What the Supernote answers near an edge was not seen, so say so.
- [x] A box that lies clearly elsewhere is still refused for large ink, as before. The proof before the removal is not changed.
- [x] A smallest selection box smaller than a Manta's 180 px is taken too, as the tests on the Mac show (`__tests__/stickerFile.test.ts`, "with the smaller smallest box another model may have").
- [x] `npm test`, tsc and eslint pass.
- [x] The owner repeats test 6 on a Supernote: the page is replaced and the handwriting stands in its old place. 2026-12-30, 1.0.0 (versionCode 59), passed at about 08:39. The log from 08:37 takes the box 404, 858 to 624, 1038, moves the copy back, finds 0 pixels missing and 0 new, removes the old page (30 pages, as before) and ends "done" after 21.2 s.

## Outcome

`boxFitsInk` in `src/sticker-file.ts` now takes a selection box that is larger than small ink. The rule is applied to the width and the height separately. The box must always hold the ink (3 px short is allowed, as before). Where the box is at most 180 px (plus those 3 px) in that direction, the ink may lie anywhere inside it. Where it is larger, each side must lie near the ink, as before.

- Draw sends the answered box itself to `moveSelection`, so nothing is scaled, for a small box too.
- Near an edge of the page both a box that reaches past the edge and a box shifted in are taken. What the Supernote answers there was not seen.
- A smallest box below 180 px is taken. See "Known limits" for the A5 X and the Nomad.
- For small ink the box may now lie up to about 180 px off and still be taken. The proof before a page is removed is unchanged and catches a wrong place.
- Tests: `__tests__/stickerFile.test.ts` (the boxes of the log, small, edge and corner boxes, and boxes still refused) and one whole run in `__tests__/templateRun.test.ts`. The taking tests and the whole run failed before the change.
- `npm test`: 4247 passed, none failed, 66 s on a busy Mac (over the 60 s limit, load 12 to 28). tsc and eslint are clean.

## Known limits
- The smallest selection box was not measured on an A5 X or a Nomad. A smallest box above 183 px there would still be refused, and Draw would keep both pages.
- What the Supernote answers for small ink near an edge of the page was not seen.

## Amendments
- 2026-12-30: the box "The rule works on an A5 X and a Nomad too" now says what the Mac tests prove, since it cannot be tried. No Nomad is there to test with (2026-12-29).

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Install the mended version when all tests pass, under the same number 1.0.0, since nothing is published yet? Only test 6 is then repeated.
> Decided: install it as 1.0.0.
