---
type: "[[task]]"
id: TASK-0216
title: "A page with nine panels opens quickly"
status: done
phase:
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["the tablet's log of 2027-01-01 10:00, version 1.0.10"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A page with nine panels opens quickly

The owner's page with nine panels could be used only 10.5 s after the plugin was opened, and 9.0 s at the next opening. Finding the panels took 6.2 and 5.5 s of that ("page read: 9 panels, 6160 ms"). The same wait was seen on 2026-12-31 after a Draw with "Template".

## Cause
The reading of the panels (`readOutlines`) is slow when sides are slanted. All nine panels on the owner's page have a slanted side. A copy of that page gives the nine panels in 319 ms with `node --jitless`, and the tablet took 5481 and 6160 ms, so the tablet is 17 to 19 times as slow here.

The first measurements were on made-up pages and missed one cost. On the owner's page, 55 ms of the 319 go into decoding the background's pixels from the text the Android module gives (`base64Bytes` in `src/inkPixels.ts`). The slanted sides run down and across the whole page, so every block of that text gets decoded, mostly white paper.

## What changes
1. `largest` in `src/spots.ts` reads each obstacle once as the rectangle gets wider, and stops when it is too low. The search is now the function `largestFree`, so that a test can call it.
2. `slantedInk` in `src/measureSides.ts` asks for the ink only when its step reaches another pixel.
3. `base64Bytes` in `src/inkPixels.ts` passes over 16 letters "A" at once, which stand for 12 bytes of white.

`measureSlant` in `src/edits.ts` stays as it was: changing it could not bring the page under the 2 s asked for (see "Outcome").

Nothing that is found or planned changes, and no check goes away.

## Definition of Done
- [x] Measured on a copy of the owner's page, before and after, with `node --jitless`. The copy stays outside the repository. Evidence: the table under "Outcome"; the copy and the scripts are in the session's scratchpad.
- [x] The panels, spots, sides and widths read are the same as before, on that page and on the pages of the tests. A test compares `largest` with the old way of working it out on many random pages. Evidence: the whole answer of `readOutlines` is the same text before and after on 62 pages (the owner's page with 7 margin and gap settings and without its kept shape, the template pages, turned, slanted, L-shaped and layout pages: 404 panels, 10 of them empty places), and all 4915200 pixels of the owner's page decode the same. `__tests__/largestFree.test.ts` compares on 4000 random pages; `__tests__/inkPixels.test.ts` compares the decoding on 500 random texts.
- [x] `npm test`, tsc and eslint pass; `npm run both-ways` once at the end. Evidence: `npm test` 193 files and 4806 tests passed; tsc passed; eslint on the five changed files shows no error and one warning on a line this task did not change; `both-ways` compared 300 of 300 plans (9588 comparisons) with 0 differences.
- [x] Draw with "Template" saves every panel in the background picture: its corners, and of each side the state, the width and the colour. Reading the text back gives the same panels. Evidence: `src/savedPanels.ts` writes them into a second text block of the PNG; `__tests__/savedPanelsPages.test.ts` paints pages as Draw does and compares the panels from the text with those a reading of the picture finds (same count, order, states, widths and colours, corners within 1 px). On the real page copy at hand (8 slanted panels) the two are identical, corners included. Nothing is saved when a panel could not be given back exactly (listed under "What the picture keeps").
- [x] An opening takes the panels from that text, measures nothing, and can be used without waiting for the background to be read pixel by pixel. Evidence: screen test "are the page before the template is read, and Draw waits for it".
- [x] The text is trusted only when it belongs to the page's own background of now, its version and the page size fit, the Background Layer is shown and ticked, and no ticked layer has a border line of this plugin or a straight line of the user's that could split a panel. In every other case the page is read as before. Each case has a test. Evidence: screen tests in "the panels kept in the background picture": no text, damaged, unknown version, other page size, Background Layer hidden, Background Layer not ticked, a line of this plugin, a straight line of the user's. Another background carries no text, which is the "no text" case.
- [x] Ticking, unticking, Undo, and a page drawn by an older version give the same panels as before. Evidence: screen test "give the same panels as a reading, which a tick and Undo leave as they were"; a page drawn by an older version has no text and is read as before.
- [x] A page drawn with "Layer" opens as quickly where its own lines tell the panels exactly, or the note says with measured times why not. Evidence: not done, with the measured time under "Pages drawn with Layer".
- [x] `npm test`, tsc, eslint and gradle pass; `npm run both-ways` once at the end. Evidence: `npm test` 194 files and 4832 tests passed; tsc passed; `gradlew :app:testDebugUnitTest` passed; eslint shows the same 31 errors and 38 warnings before and after this change, none new; `both-ways` compared 300 of 300 plans (9588 comparisons) with 0 differences; `npm run build:plugin` builds, version still 1.0.12 (72).
- [x] On the Manta: the owner's page with nine panels is drawn once with "Template" and then opens in about 3 s ("usable after" in the log), with the same panels. Evidence: tablet log 2027-01-01 with 1.0.13: after the Draw at 11:11:06 the opening at 11:11:16 says "panels from the background picture, 9 panels, 171 ms" and "usable after 1689 ms"; Draw can be used after about 4.3 s, when the template is read. The same page took 9469 ms at 11:10:43, before that Draw. A screenshot at 11:11 shows the nine panels in place.

## Decision to make
The 2 s were my aim, not a required number. The change goes into 1.0.12, and whether more speed is needed before the release is still to be decided.

## Two ways to make it faster still
Decided 2027-01-01: 1.0.12 is installed, and the opening gets faster still before the release. Questions that came with it: why is the opening slow now, how does it get faster, and is it also slow when the panels are saved separately in the note?

**A. Save the panels in the background picture that Draw makes (proposed).** The PNG file can hold a hidden text. Since TASK-0211 it already holds the panels without a border, and that text was read back on the Manta on 2027-01-01. It would then hold every panel: its corners, and the width and colour of each side. The opening takes the panels from there and measures nothing. The objection of 2026-12-29 to a stored copy was that it can come to hold wrong information. Here the text is part of the picture itself, so another background takes the old text away with it. Straight lines on a layer can split a panel, so a page with such a line is read as it is now. With "Layer" the border lines are on the page with their exact places, so the panels can be worked out from those. A page this plugin has not drawn is read as now until the first Draw.

**B. Move the reading into the Android part of the plugin.** That helps every page, also those this plugin did not draw. The rules for finding panels must then be written a second time in Kotlin and kept the same as the ones in JavaScript.

**Decided 2027-01-01: way A, the panels are saved in the background picture.** B is not built.

## Result on the Manta (2027-01-01, 11:12)
The owner's page with nine panels can be used 1.7 s after the plugin is opened. Before its first Draw with 1.0.13 it took 9.5 s. Draw and "Templates" can be used after about 4.3 s.

A page that carries no saved panels is as slow as before: 4.0 s of measuring with 1.0.13, 5.5 to 6.2 s with 1.0.11.

## Outcome
Finding the nine panels on the owner's page is about a third quicker, and this is not enough for the 2 s asked for. Nothing here was tried on the Manta.

| The owner's page, `node --jitless`, middle of 10 readings | page read | tablet, worked out at 17 to 19 times |
|---|---|---|
| before | 319 ms | 5.5 to 6.2 s, as logged |
| with change 1 (empty places) | 248 ms | 4.2 to 4.7 s |
| with changes 1 and 2 (slanted sides) | 236 ms | 4.0 to 4.5 s |
| with changes 1, 2 and 3 (decoding) | 200 ms | 3.4 to 3.8 s |

The plugin was usable 10.5 and 9.0 s after opening. With 2.1 to 2.4 s less reading that would be about 7 to 8 s. The result asked for was about 3 s.

What remains of the 200 ms, by the profiler (the parts overlap a little):

- Measuring the sides of the nine panels takes about 105 ms. About 50 ms of it is finding the slanted borders pixel by pixel (`measureSlant`).
- Finding the closed spaces of the panels takes about 55 ms. Most of it is in `src/panels.ts` and `src/pixels.ts`, which are shared with Drawing Guides and are changed there first.
- Looking for empty places takes about 40 ms.

Under 130 ms was not reachable with these changes: even with no time at all spent in `measureSlant` the reading would stay near 150 ms. Getting to 2 s needs a different step, such as moving the reading into the Android module or letting the page be used before the panels are read. Neither was tried or measured.

A run of `npm test` took 76 s, over its 60 s limit, while the Mac's load rose from 2.9 to 23. The slow files are not ones this task changed.

## Outcome of way A (2027-01-01)
A page drawn with "Template" by this version should be usable about 3 s after opening. This is worked out from the Mac and the tablet's earlier log, not seen on the Manta.

**How the 3 s is worked out.** The slow opening's log had the page picture shown after 2.4 s and the background text read after 2.6 s. Making the page from the text takes about 12 ms on the Mac with `node --jitless`, so about 0.2 s on the tablet (17 to 19 times). The template picture (1.6 s) and the reading of the panels (5.5 to 6.2 s) no longer come before the page is usable.

**What the picture keeps.** A second text block, "ComicPanels panels", version `p1`: the page size, every panel's corners (not rounded), each side's width and colour, and a check sum. It was 824 bytes for 8 panels. The block of the panels without a border is still written and stays first, so older versions read it as before. Nothing is kept, and the page is read as before, when: a border is not straight; a line is the side of no panel; a panel has neither four sides nor only level and upright ones; a panel is smaller than 48 px; a border is thinner than 4 px, or slanted and shorter than 150 px; a side has no border; or a border is within 8 px of the page edge. The last one was measured: with a margin of 0 or 4 px a reading counts the open page between the panels as one more panel.

**When the opening does not trust the text.** The text is missing, damaged, of another version or for another page size; the Background Layer is hidden or not ticked; a ticked layer holds a line of this plugin, or a line or white stroke that adds a wall; a straight line of the user's has not been told a border or not, which takes the template; or there is room between the panels where a reading could find an empty place. The log line `CPTIME open: panels read from the page, because ...` says which.

**What waits until just after the page is usable.** The template picture. Until it is there (about 1.5 s on the Manta), Draw and the row "Templates" are grey, and the band's warning about an old border can appear late. Draw waits because it needs the walls, and the Keep or Replace question needs the ink.

**Pages drawn with "Layer".** They are read as before. Building the panels from the plugin's lines alone means finding the spaces between them, joining lines into sides and finding empty places, which is a second reading with its own rules. A page with 8 panels drawn with this plugin's lines takes about 130 ms to read on the Mac with `node --jitless`, about 2.4 s on the tablet. Such a page does not wait for the template, since only the panel layer is ticked.

**Added 2027-01-01, after the review of FEAT-0017:** a tick under "Panel layers" asks the same question as an opening and keeps the saved panels when there is no objection, instead of reading the page again. A reading took two borders with a narrow gap for one wide border. Evidence: `screen.test.tsx`, `savedPanelsPages.test.tsx`.

**Device calls of Draw.** The same, with a longer PNG. When a page has no panel without a border, the picture is now read and written once more than before (three calls), as it already was for a page that has one. `__tests__/drawCalls.json` and `templateCalls.json` did not change.

**Also changed.** `__tests__/tapLog.test.tsx` failed about once in six runs before this change, because a tap could come before the page was read; it now waits for that.

**The owner's page with nine panels takes the fast way.** One of its panels has no border. Such a panel is kept with its shape in the other text block, so it does not count as a panel with a missing side.

**Asked on 2027-01-01:** install 1.0.13, which also corrects two old sentences on the help page (a panel without a border keeps its shape; no dialog speaks of lines that are off).

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> May version 1.0.12 go on the Supernote? The page with nine slanted panels should then open in about 7 to 8 seconds instead of 9 to 10.5. Everything else stays the same.
> Decided: option 2. Install 1.0.12, and make the opening faster still before the release. Questions that came with it: why is it slow now, how does it get faster, and is it also slow when the panels are saved separately in the note?

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> May version 1.0.13 go on the Supernote? A page drawn with "Template" in this version should then be usable about 3 seconds after the plugin is opened. "Draw" and "Templates" stay grey for about 1.5 seconds longer.
> Decided: install 1.0.13.
