---
type: "[[task]]"
id: TASK-0184
title: "Every page works on a tablet held sideways"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Chat, 2026-12-30", "Chat, 2026-12-30, on Comic Panels 1.0.0 held sideways", "Chat, 2026-12-30, for all plugins (supernote-plugins-common REF-0009)"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0186-The-Texts-Say-That-Sideways-Works]]"]
related: ["[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]", "[[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Every page works on a tablet held sideways

With the tablet held sideways, every row of every page can be reached, and the picture of the note page stays large enough to work on. In the upright windows nothing changes.

## What is wrong today
- **The rows under the picture lie on top of the right column.** This was seen on the Manta held sideways, with a landscape note open (screenshot of 1.0.0, 2026-12-30, 10:04). The picture shrinks to about 640 × 480 units. The four rows under it cover the number rows "Left end", "Right end" and "Angle". [[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]] had worked out that the rows run off the foot of the screen; that is not what happens.
- **The page does not scroll there.** The rule looks only at the width: narrower than 1024 units scrolls (`SMALL_WINDOW`). A Manta and an A5 X held sideways are 1365 and 1325 wide. The picture and its column then give up height for the rows, and the right column is higher than what is left.
- **Scrolling alone is not enough.** On a page that scrolls, the picture takes the whole width of its column and no limit is set on its height. At 1365 wide the column is 957 units, so an upright page would be 1276 units high in a window of 1024. No row under it would show, and a finger on the picture draws and does not scroll.
- **New Template can hide its picture and its rows.** Its ticks lie in a plain `ScrollView` with no "▼ More below", and the picture gets only the room that is left (`src/TemplatesPages.tsx`). Six rows fill a window of 749 units. This is read in the code, not measured.

## Pages
The working page, Page set-up, its list of layers, Layer, Templates (with the bar of a held template, Rename and the delete question), New Template, the list of layouts, Clear and Help. Also every open drop-down.

## Open choice: the working page in a window wider than high
**Answered by card on 2026-12-30: A.** Card 713b06cecaf5, in [[REL-0001-v1.0.0]], "Decision record". Solution 1 was chosen: the four rows go under the picture, and the right column stays as high as the window allows. On a Manta all of it is in sight without scrolling. The condition: it has to work on a Nomad and the other models too.

**Also required (2026-12-30):** a line that divides the options on the right from the four rows on the left. In a window wider than high, one upright black line, as thick as the lines between the rows, stands between the two columns, from the top of the columns to the foot of the higher one. The space between the columns is 24 units there instead of 16, so the line stands about 12 units from each. On the Nomad it scrolls with the columns. Upright windows get no line.

**Seen before it was built (2026-12-30).** Drawings were required before the build. After the first one: the picture of a landscape note on a Manta has to fill the room down to the four rows. The second drawing was accepted.

What the layout does, in a window wider than high:
- The four rows go into the left column under the picture, as wide as that column. The right column stands beside both at its full height, and nothing lies over anything.
- 1365 × 1024 and 1325 × 994: everything is in sight and nothing scrolls, for an upright and a landscape note. There is no list and no room kept for its bar. The picture takes all the height down to the rows, with 5 units between them. A higher message band takes its height from the picture.
- The four rows are at least 64 units high there, not 77. A sentence that takes two lines makes its row higher.
- 998 × 749 (Nomad): the same arrangement, and everything under the band scrolls as one list with "▼ More below". The picture is as large as fits its column and is wholly in sight between the band and that bar. Draw and Cancel stay in the title bar.
- The rows stay readable in the narrower column: sentences and margins may take two lines, are never cut and never lie under the control at the right.
- Holding the pen on the picture does not scroll the list.

## Templates held sideways
The review of all pages showed one row of four pictures there and about half the page empty: 30 templates took 8 screens. In a window wider than high a row now takes as many tiles as it needs for two whole rows above "Previous" and "Next": 5 on a Manta and an A5 X, 6 on a Nomad. Upright keeps 4. A turn keeps the ticked templates and shows the screen that holds the first template that was in sight.

## Design
- **Upright stays as it is.** A window higher than wide keeps its layout, and scrolls only when narrower than 1024 units.
- **The right column is never covered or squeezed** in a window wider than high. When the page does not fit, it scrolls.
- **How high the picture is.** On a Manta and an A5 X it is the height under the band less the four rows. On a Nomad it is the height under the band less the bar "▼ More below".
- **A long message in the band** takes room from the picture on a Manta and an A5 X. On a Nomad the page scrolls, and no row covers another.
- **A wide note page** fills the width of its column in an upright window. It is then lower than an upright page: about 615 × 461 units on a Manta and 341 × 256 on a Nomad. The rows still start under the higher of the two columns.
- **Every picture that takes touches keeps the list still**, as on a Nomad today (`holdsTouch`, `TapLayer`). There must be room beside the picture or over the rows to scroll with a finger.
- **New Template:** the name, the ticks and the picture go in one list with "▼ More below" in a window where they do not fit. The picture keeps a height at which it can be judged.
- **Turning the tablet** lays the open page out again. The open page, the choices, a typed name, the selection and the plan stay. If a pen is down or a line is held while it turns, nothing is planned from the old places.
- **The keyboard.** The room for the keyboard (`src/KeyboardRoom.tsx`) is there on every page with a field that can lie under it: the gaps, the margins, the name of a new layer, New Template and Rename. The keyboard covers more of a low window.
- Files shared with other repos are not edited here; the list is in the plan, `docs/features/sideways-and-landscape/plan/PLAN.md`.

## Definition of Done
- [x] The open choice is answered and written down above.
- [x] Failing tests first: with the code of 1.0.0, at 1365 × 1024 with a wide page, the measured rows lie over the number rows of the right column, as on the screenshot. If the tests' own layout measure does not show that, it is mended first.
- [x] Every page above is measured at 1365 × 1024, 1325 × 994 and 998 × 749: every row can be reached, "▼ More below" shows while a row is hidden and goes at the end, nothing passes the right edge or lies over something else, and every tap target is at least 46 units high.
- [x] That holds for the working page with an upright and with a wide note page, with a warning of several lines in the band, and with four different margins.
- [x] In every sideways window, before any scrolling, part of a row or the bar "▼ More below" shows under the picture.
- [x] A tap, a new line and a dragged grip land in the right place on a wide page, also after scrolling.
- [x] An open drop-down lies inside the window, opened from the first and from the last row that has one, and its last choice can be reached.
- [x] Turning the window while each page is open keeps that page, the choices and the plan. A test turns it both ways.
- [~] With a reported keyboard, each field named above can be scrolled into sight. Proved for every field on the pages behind the working page. Not for the two typed gap numbers of the working page on a Manta and an A5 X: nothing scrolls there, and they end 654 units from the top, so a keyboard higher than 370 units (Manta) would cover the lower one. (2027-01-01: met another way, see "Amendments".)
- [x] At 1024 × 1365, 994 × 1325 and 749 × 998 with an upright page, every measured place and size is what it was. The existing tests for them pass unchanged.
- [x] A wide page shows whole in the three upright windows.
- [x] `npm test`, tsc and eslint pass, and the time limits for tests hold. (2027-01-01: `npx tsc --noEmit` clean and `npx eslint` without errors outside `tools/` (the unused names in `__tests__/templateRun.test.ts` and `testing/outlineCompare.ts` are gone; no test was removed); `npm test` 4833 passed, 0 failed, in 195 suites. The time limit part moved to [[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]]: 76 s against a limit of 60 s, on a busy Mac.)
- [x] The owner sees the pages on the Manta, held sideways ([[TST-0014-Sideways-And-Landscape-Notes-On-Device]]). (2027-01-01, 1.0.11, step 18, held sideways: passed, the places on every page are right.)

## Steps
- [x] Add the sideways windows to the measured tests in `__tests__/screen.test.tsx` (the group for a smaller Supernote and the test of every page).
- [x] Build the chosen layout, the rule for scrolling and the height of the picture in `App.tsx` and `src/MainLayout.tsx`.
- [x] Mend what the measured tests find on the other pages.
- [x] Test turning, the keyboard and the drop-downs.
- [x] Take the new "▼ More below" bar: bold, in the middle of its bar, under a thicker line. Decided 2026-12-30: this bar is better than the old one, and every plugin takes it. `src/ListWindow.tsx` is copied from Tone Fill (commit c79df0f). The working page, Page set-up, Help and the sideways lists of New Template and Rename use it. The lists of Layer, Panel layers, Layouts and Clear take the same list since TASK-0187.

## Notes
- The windows of the A5 X and the Nomad are worked out, not seen. So is the turned window of the Manta: its screen was 2560 × 1920 pixels sideways, which gives 1365 × 1024 units.
- The tests on the Mac guess the width of letters, and they cannot show that Android keeps the list still while the pen is on the picture.
- A layout's small picture is drawn for an upright page (`PREVIEW_SIZE` in `src/layouts.ts`). On a wide page the panels come out wider than it shows. Look at it, and turn the small picture for a wide page if that is a small change.

## Outcome (2026-12-30)

Every page, the working page too, works held sideways, in the tests and in pictures drawn on the Mac. When this was built nothing had been tried on a tablet; since then every page was seen held sideways on a Manta (1.0.11).

- **The working page** has the four rows under the picture and an upright line between the columns. A landscape note's picture is 803 × 602 units on a Manta, 763 × 572 on an A5 X and 582 × 437 on a Nomad. An upright note's picture is 452 × 602, 429 × 572 and 414 × 552. Nothing scrolls on a Manta or an A5 X. A Nomad scrolls with "▼ More below".
- **The bar "▼ More below"** is the new one on every list: the working page takes its list from `src/ListWindow.tsx` (TASK-0187), and `src/PanelPicker.tsx` was copied from Drawing Guides (commit cab46b9) on 2026-12-30.
- **New Template** puts the name, the ticks and the picture in one list in a window wider than high. The picture is at least 300 units high.
- **Templates** shows two whole rows of tiles: 10 on a Manta and an A5 X, 12 on a Nomad.
- **Rename** stands high in a list with room for the keyboard. The Layer page and Page set-up get that room too.
- **Layouts** are drawn on a turned small page for a landscape note.
- **A pen or a grip that is down while the tablet turns** plans nothing. Before, a line was planned from the old places.
- The three upright windows were written down before the change, in `__tests__/uprightPlaces/`, and every page still stands there to the unit.

Open: the check on the Manta. The typed gap numbers against the real keyboard (see the box above). A tap, a line and a grip on a wide page, also after scrolling, and every drop-down of every page are tested since TASK-0186; turning was also tested for the A5 X and Nomad windows. None of these tests found a fault. The tests cannot scroll a real list, so a scrolled page is a finger that is higher on the screen than the same place of the picture was. A drop-down that is open while the tablet turns closes, since `src/DropDown.tsx` was copied from Drawing Guides (commit cab46b9); tested for the list of Width in the six windows (TASK-0187). `npm test` took 84 s on a Mac with a load of about 50 on 12 cores, over the 60 s limit.

## Next Actions

Version 1.0.1 was installed on 2026-12-30 at 13:14 and walked by the owner (TST-0014, "Evidence"). It did not pass. The repairs are TASK-0189 to TASK-0192.

- **Next, by the agent:** TASK-0189 and TASK-0190, then TASK-0191, then TASK-0192 with the checks the owner chooses. Then a card for the next install, and the walk again.
- **Next, by the owner, on the Manta:** the walk of TST-0014. It includes typing in the lower Gap field held sideways, since only the real keyboard shows whether it covers that field.
- **Set aside:** a new sideways layout for the other plugins. Decided 2026-12-30: their screens stay as they are unless a change is really needed. Each of them gets a feature of its own that looks at this for a later release.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Is the working page for a tablet held sideways built like the second drawing, with the picture about 9 % larger and the dividing line over the full height?
> Decided: yes.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Is 1.0.1 installed on the Manta? It has the pages held sideways, Draw on landscape notes, the full size when tablet and note are held differently, lists that keep their place, and the new drop-down list. The tests on the Mac passed (4813; one file of 8 tests crashed with the test program and passes alone), and two independent reviews found no risk to the drawing. It was not tried on a tablet.
> Decided: install 1.0.1.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Is 1.0.2 installed on the Manta? It makes stickers larger beforehand when tablet and note are held differently. Test 41 showed the right size for lines; pen strokes were not tried. Held like that, a page with a heading, link, picture, text box or partly erased stroke will probably keep the old page beside the new one.
> Decided: not yet. First the plugin has to handle partly erased strokes, headings, links, text boxes and pictures too.

## Amendments

- **2027-01-01, the keyboard.** The working page on a Manta and an A5 X still does not scroll. Instead [[TASK-0190-The-Number-You-Type-Stays-Above-The-Keyboard-Sideways]] draws the whole screen higher until the typed field is above the keyboard (`__tests__/keyboardLift.test.tsx`). So the field comes into sight, but not by scrolling.
- **2027-01-01, the time limit.** Bringing `npm test` under 60 s is put off until after the release, which the owner knows of. It is in [[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]].
