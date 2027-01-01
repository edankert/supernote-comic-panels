---
type: "[[task]]"
id: TASK-0185
title: "Draw puts everything in its place on a landscape note"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Chat, 2026-12-30, about mending landscape before the release", "Chat, 2026-12-30, for all plugins, about both orientations and landscape settings pages (supernote-plugins-common REF-0009)"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "L"
due: ""
depends: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]"]
blocks: ["[[TASK-0186-The-Texts-Say-That-Sideways-Works]]"]
related: ["[[RISK-0016-The-Sticker-File-Format-Can-Change]]", "[[RISK-0017-Stickers-On-A-Landscape-Page-Are-Measured-On-One-Manta-Only]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Draw puts everything in its place on a landscape note

On a landscape note, Draw puts the panels where the picture showed them, and "Template" makes the page with all of the drawing in its place. On an upright note Draw sends exactly what it sends today.

## What is known, and what is not
| | Seen on the Manta | Not seen |
|---|---|---|
| Page size | 2560 × 1920, read by Comic Panels 1.0.0 | 1872 × 1404 |
| A sticker made by the Supernote from lines | Its box is 1930 wide for lines over all 2560 pixels; the lines are whole | Lines that all lie right of 1920: the box could be empty |
| Reading the new lines back from the selection | Works on upright pages | On a landscape page |
| A sticker file the plugin writes | Works on upright pages | On a landscape page: which rotation and size it must name, and where the ink lands |
| A lasso over the whole page | Works on upright pages | Whether it takes items right of 1920 |
| The small note the template picture is made from | Works on upright pages | A landscape one; the code already asks for it and checks its size |
| Straight lines read and written again | Measured on 1920 × 2560 | The numbers for landscape pages are calculated (`src/straightLines.ts`) |

## Order of the work
**1. The stand-in for the Supernote learns the landscape page.** This comes first, since today no test can show the fault.
- In `__tests__/draw.test.ts` the box of a sticker stops at the short side of the page, as the tablet does it, while the lines stay whole.
- In `__tests__/templateRun.test.ts` the same holds for the stickers of the layers. `testing/stickerNote.ts` can write a page with ORIENTATION 1090.
- A behaviour nobody has seen is marked as a guess in the stand-in. Where it matters, both possible answers are tested, and neither may lose or misplace drawing.

**2. "Layer".**
- The way Draw places its lines stays: read them back, move them by the difference.
- When that read fails on a landscape page, the box goes by its left and top edge and not by its middle. Upright pages keep `boxFor` as it is.
- Lines that all lie right of the short side are tested with an empty box. Draw must then still put them in their place or change nothing and say so.
- The other steps are tested on a wide page too: the white over the gaps, taking old lines away with the lasso, the mark that remembers shapes, moving the layer, Clear, Start again, and the check after the save of where the lines lie.

**3. "Template"**, with "Update this page", with "Add an empty page", and for a template saved by name.
- `src/sticker-file.ts` accepts a page with ORIENTATION 1090 as well as 1000. Any other value is refused as today.
- The rotation and the size it writes into the sticker, and where it takes the ink to be (`inkOf`, `pixelPoint`), follow what a sticker of the Supernote itself from a landscape page holds. Such a file is read from the tablet first.
- The check that the selection box fits the ink (`boxFitsInk`) learns the narrow box for a landscape page only: the sides that are not cut must still fit as closely as now.
- The picture check, the comparison of every copied stroke and the proof before the old page goes run on landscape pages as they are.

**4. `src/rebuild-run.ts`** has the same sum with the middle of the box. No page uses that file. It takes the shared repair if that is one line, and otherwise a comment says it was left.

## When the file way cannot be proven
If the tablet shows that a sticker the plugin writes does not work on a landscape page, "Template" keeps the way by the lasso there, as today. After a restart it then needs one tap on a plugin's button in the lasso menu, and the dialog already asks for that. This is told to the owner with the test result, and the owner decides whether 1.0.1 goes out that way. A wrong guess is never built in to avoid the tap.

## Definition of Done
- [x] The stand-in cuts the box at the short side. With the code of 1.0.0, a test on 2560 × 1920 in which the lines cannot be read back then fails, with the lines 320 pixels too far right.
- [x] "Layer", on 2560 × 1920 and 1872 × 1404: every new line lands within 1 pixel of its place. This is tested for lines over the whole page, only in the right part, and across the short side's length, with the read back working and failing.
- [x] "Template", on both sizes: "Update this page", "Add an empty page" and a template saved by name each give a page of the same size and direction, with the panels in the background and every copied item in its place on its layer.
- [x] A page turned another way than 1000 or 1090 is refused as before.
- [x] Wherever the answer of the Supernote is missing, does not fit or was never seen, the old page stays and the dialog says so. A test shows it for an empty box, a box that does not fit and a read that fails.
- [x] On 1920 × 2560 and 1404 × 1872 the calls and their numbers are the same as before: `__tests__/templateCalls.json` is unchanged, and the calls of a Draw with "Layer" are compared in the same way.
- [x] No check, time limit or proof before a delete is taken out or made looser for an upright page. The outcome lists every check that got a rule of its own for landscape.
- [x] `npm test`, tsc, eslint and the Kotlin tests pass; `npm run both-ways` runs once at the end with no difference. (2027-01-01: `npx tsc --noEmit` clean and `npx eslint` without errors outside `tools/` (the unused names in `__tests__/templateRun.test.ts` and `testing/outlineCompare.ts` are gone; no test was removed); `npm test` 4833 passed, 0 failed, in 195 suites. The Kotlin tests passed and `npm run both-ways` had 300 of 300 plans alike earlier the same day; no app or Kotlin code changed since.)
- [x] (2027-01-01, 1.0.11, step 13: passed, both ways of drawing, held both ways; the lines lay at most 0.7 px off.) The owner sees it on the Manta with a copy of a landscape note ([[TST-0014-Sideways-And-Landscape-Notes-On-Device]]), and the device log shows where the lines landed.

## Notes
- Read REF-0019 and REF-0004 in `supernote-plugins-common` before changing a call to the Supernote.
- `src/note-file.ts` is a copy from `supernote-plugins-common` and is not edited here.
- Reading a file from the tablet, or putting a build on it, waits for the owner's yes. The try is on a copy of a note.
- What the tablet shows is handed to the main session for the shared notes, so that the other plugins can use it.

## Outcome
Draw on a landscape note now puts the lines of "Layer" within 1 pixel of their place in the tests, and "Template" either makes the page with the drawing in place or keeps both pages. None of it was tried on a tablet. Upright pages make the same calls with the same numbers (`__tests__/drawCalls.json`, recorded from the code before this task, and `__tests__/templateCalls.json`, unchanged).

Rules that apply to a landscape page only:
- The sticker of "Layer" is written at the left edge of the page, and moved back when it is placed (`stickerShift`, `placeSticker`).
- When the new lines cannot be read back and they are wider than the short side, the box goes by its left edge (`boxFor`).
- A sticker the Supernote saved from a layer is moved by the left and top edges of the original's box and keeps the size of the box it landed in (`keepSize` in `src/carry-run.ts`).
- A new page of another size or direction than the open one is taken away again, with the same proof as a new page that does not show the picture.
- The device log says what each sticker the Supernote saved holds (`stickerFacts`), the box after the insert and the original's box, and the sizes of the open page and the new page.

Different from the order of work above:
- `src/sticker-file.ts` still refuses a page turned 1090, and `boxFitsInk` has no narrow box. No sticker the Supernote saved from a landscape page was read, so every layer goes by the lasso there. After a restart, "Update this page" needs one tap on a plugin's button in the lasso menu.
- `src/rebuild-run.ts` has a comment that the repair was left. No page uses it, and it has no page size.
- A page added from a saved template is only logged with its size. Which size the Supernote gives it, also for a template saved upright, is not known.

Open: `npm run both-ways` was not run, since no planning code changed. `npm test` passed with 4352 tests, but took 96 s on a Mac with a load of 21 to 33, so the 60 s limit was not measured on a quiet Mac. The try on the Manta came later, see the last box above.
