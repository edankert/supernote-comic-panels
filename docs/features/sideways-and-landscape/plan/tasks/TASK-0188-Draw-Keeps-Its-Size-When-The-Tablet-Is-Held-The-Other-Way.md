---
type: "[[task]]"
id: TASK-0188
title: "Draw keeps its size when the tablet is held the other way from the note"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: 2026-12-30
source: ["Drawing Guides session, 2026-12-30: guides put on the page as a sticker come out at three quarters of their size when the tablet is held the other way from the note (the owner's tries with Drawing Guides 2.0.4 on a Manta)"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]"]
blocks: []
related: ["[[RISK-0017]]"]
tests: []
---

# Draw keeps its size when the tablet is held the other way from the note

A user with an upright note can hold the tablet sideways, plan panels and tap Draw, and the panels land on the note as the picture shows them. As the code is now, they would land at three quarters of their size.

## What is known
- **Measured in Drawing Guides 2.0.4 on a Manta, 2026-12-30** (REF-0004 in supernote-plugins-common, "When the tablet is held the other way from the note"): `insertSticker` makes the lines, their pen width and the selection box smaller by short side / long side of the page. It happens both ways round. With note and tablet held alike nothing shrinks. `getLassoRect` and `resizeLassoRect` keep working in page pixels.
- **Read in the code of Comic Panels, not tried:**
  - "Layer": `placeSticker` in `src/supernote.ts` keeps the size of the box, so the lines stay small. The old lines of the plugin may be gone by then; the Supernote's undo brings them back. The user's own drawing is not touched.
  - "Template" with "Update this page": a layer from the saved note is refused by `boxFitsInk`. A layer by the lasso would have to pass the check that every stroke draws exactly what the original draws. So the old page should stay. `keepSize` in `src/carry-run.ts` leaves a sticker small on a landscape page.
  - "Add an empty page" and a template saved by name put no sticker on the page.
  - `src/rebuild-run.ts` has the same sum, but no page calls it.
- Version 1.0.0, public on GitHub, has the fault with "Layer" too. Its README says to hold the Supernote upright.
- An older measurement speaks for the repair: resizing a selection by 2 percent changed the lines and the pen width by 2 percent (supernote-event-probe TST-0007).

## Design
1. **"Layer":** after `insertSticker`, work out how much smaller the sticker came in. The lines read back from the selection give it, when they agree on one factor. The box against the known size of the lines gives it too. When the two differ, the box counts, and the log says both. Then `resizeLassoRect` asks for the full size in the right place. At factor 1 every call stays as it is now.
2. **After the resize**, Draw reads the size of the new lines once. When they are not at full size, the dialog says so and names the Supernote's undo.
3. **"Template" with "Update this page":** the user's drawing is never put in smaller and stretched again, since rounding would change it. When the window and the note are not held alike, the band asks to turn the Supernote, and Draw is off. Turning keeps the plan. The checks after the insert stay as the second guard.

## Acceptance
- [x] A stand-in for the Supernote that shrinks a sticker as measured gives, with "Layer", every line at its planned place, length and pen width: upright and landscape notes, all three page sizes. Evidence: `__tests__/draw.test.ts`, every end within 2.34 px in all cases, and the two Draws seen on a Manta within 2 px with exactly the rectangles seen there.
- [x] With note and tablet held alike, the calls to the Supernote are the same as before.
- [x] When the resize does not bring the full size back, the dialog says so.
- [x] "Update this page" with the tablet held the other way changes nothing on the note and says to turn the Supernote.
- [x] `npm test`, tsc and eslint pass. Evidence, 2026-12-30: `npm test` 4813 passed, 0 failed; the worker for `__tests__/borderUnderMark.test.tsx` was ended by SIGSEGV, and that file run alone passes its 8 tests. It took 118 s with a load of 14 to 53 on 12 cores, over the 60 s limit. `npx tsc --noEmit` is clean. `npx eslint App.tsx index.js src __tests__ testing`: 0 errors, 13 warnings (`npx eslint .` also reports 34 errors, all under `tools/`, which this task does not touch).
- [x] The repair was seen to work on a tablet in Drawing Guides 2.0.5, before Comic Panels is installed with it. Evidence: the owner on a Manta, 2026-12-30 (supernote-plugins-common REF-0004, "When the tablet is held the other way from the note"): landscape note held upright, box 1447 x 1449 made 1929 x 1932; upright note held sideways, box 1448 x 1927 made 1931 x 2569; pen width 99; line ends 0.7 px apart on average and 1.9 at most.
- [x] (Step 13 passed, 2027-01-01 with 1.0.11; "Layer" held the other way at 10:12 had its lines 0.7 px and 0.4 px off and took 18 s.) The owner sees it on the Manta ([[TST-0014-Sideways-And-Landscape-Notes-On-Device]]).

## Outcome

Draw with "Layer" now asks the Supernote for the lines at full size when it put them in small. "Update this page" waits until the tablet is held like the note, when it would copy drawing. Comic Panels itself has not been tried on a tablet held the other way; the same repair was seen to work in Drawing Guides 2.0.5.

- The factor comes from the size of the sticker file (`getStickerSize`, waited for 5 s) when it tells, else from the box, else from lines read back small, else from the window. The file is asked only when the window, the box or the lines speak for a small sticker, so with the tablet held like the note the calls are unchanged. A box that does not tell, with the window held alike and no line read back small, is therefore not asked about.
- A box near the smallest selection that is as large as its file does not tell: it is not known what the file of a very small sticker gives.
- When the lines are still not at full size, the dialog says: "The new panel lines did not come out at full size. Tap undo on this page until they are gone." No layer is moved and no template follows.
- Rounding: `resizeLassoRect` takes whole pixels. The sum puts a line end at most about 1.2 px off along a 1930 px box and 1.6 px along 2560 px, and the pen width about 1% thin. In the stand-in, which also rounds the shrunk lines and box, the furthest end was 2.33 px off.
- `boxFor` no longer takes a margin from the height of a box round one flat line, which was wrong also with the tablet held like the note.
