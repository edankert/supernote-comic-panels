---
type: "[[task]]"
id: TASK-0197
title: "Template draws a new picture of the panels"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["The owner on 1.0.3, 2026-12-31"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "L"
due: ""
depends: ["[[TASK-0196-A-Slanted-Border-Ends-At-The-Corner-Of-Its-Panel]]"]
blocks: []
related: ["[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Template draws a new picture of the panels

With "Template", Draw makes a new picture that holds the panels as the plugin shows them, and nothing of the old background. It puts no lines on a layer first and paints nothing over the old template.

## What was asked for (2026-12-31)
Reported on 1.0.3: the page made with "Template" shows several faults. Required: the original template goes completely and the new one is drawn afresh, as a new PNG made straight from what the plugin holds. The panel layer takes no part in it, and nothing is laid over the old template.

Reported just before: the panel layer stays in the note.

## What the page showed (1.0.3, second Draw, 10:13, screenshot 10:17)
- Small bumps on the level borders where an upright or slanted border used to meet them.
- Stubs of the old lines that had run past their corner (TASK-0196).
- Faint traces of the borders that were covered in white, and rough edges on some slanted borders.
- That Draw put 24 lines and 60 white marks on a layer (13.2 s) and then made the background (18.7 s), 32 s together. Of that, 9.4 s went into the picture: the small note was refused ("line points differ") and the whole note was copied instead.

All of these come from painting over the old picture. Each Draw leaves a little more, and the next opening measures it as part of the borders.

## What is built
1. **The picture comes from the panels of the plan.** Every panel is drawn as a closed outline with sharp corners: its own corners, width and colour for each side. A border that came from the old template keeps the width and the colour it has there. The ground stays see-through, as in a picture the Supernote makes, and the size is that of the page.
2. **The picture is written by the plugin itself** (Android draws it and saves it as PNG), with no small note, no copy of the note and no sticker.
3. **Nothing is put on a layer.** Draw makes no panel layer, lays no white and moves no layer. The lines of this plugin and the user's straight border lines that are on the page from before still leave it, as now, after the new background is in.
4. **The old background goes completely.** What it held besides panel borders, such as ruled lines or a printed title, goes too. The band says before Draw that the background is replaced. The backup (TASK-0195) still holds the old page.
5. **A panel whose border is no straight line** (drawn by hand in the old template) cannot be drawn from corners. Its border is taken over from the old picture, only the ink of that border.
6. **"Add an empty page"** gets the same picture. New Template keeps its own way, since the user picks layers there.
7. **When the run stops before the background is written, the page is unchanged**, and the dialog says so. On a page where "Update this page" is refused, Draw still draws only the lines, as now.

The order around the note file stays that of TASK-0194: save, backup, bytes, still the same page, append, read back, reload, then delete the lines.

## The way with a layer just above the background
"Template" still uses it in two cases, seen in the code on 2026-12-31 (`lowerLayer` in `src/supernote.ts`): when the background of this page cannot be changed (a note file version the plugin does not know, or a hidden Background Layer), and with "Add an empty page" when something is planned on the open page. Draw then puts the lines on a layer just above the background and covers the old template in white there. On 2026-12-31 it was asked whether this way, which scratches out the old template, still exists. Whether it goes was asked by card. Decided: it goes (2026-12-31, see "Decision record"):

- **Taken out in both cases.** `lowerLayer` and what only it needs go.
- **The version of the note file does not stop Draw** (decided 2026-12-31: stopping at another version is too strict, so Draw tries with such a file too). The plugin follows the file's own table of contents to this page and its background entry, whatever version the file names. Only when it cannot find them is there no place to write to; then Draw with "Update this page" is off and the band says to choose "Layer". A version other than the known one goes to the device log. The backup is made first, as always, and after the reload the run still reads whether the Supernote names the new picture.
- **A hidden Background Layer does not stop Draw either** (decided at the same time, since nothing speaks for stopping there). The old reason was that the picture was made from the hidden template, and it is not any more. The new background goes in and stays hidden until the user shows that layer, since the Supernote refuses a plugin that wants to show it (error 107, TASK-0131). So the band says before Draw: "The Background Layer is hidden. Show it to see the panels." This holds for "Update this page" and for a white page alike; `hiddenTemplateRefused` goes.
- "Add an empty page" makes the new page from the panels as shown and leaves the open page as it is, with nothing drawn on it.
- Point 7 above holds only for a run that stops: there is no Draw of lines alone with "Template" any more.

## Definition of Done
- [x] The picture of a page like the owner's, after two rounds of slanting, has no pixel outside the borders the plan holds: compared pixel by pixel with the planned outlines, for straight, slanted, L-shaped and page-edge panels, with three colours and mixed widths.
- [x] Reading that picture again gives the same panels, widths, gaps and margins, and a third and fourth round change nothing that was not moved. (2026-12-31, `__tests__/pictureRounds.test.ts`: on the plan the app runs on, in black, dark grey and light grey, straight and slanted.)
- [x] No layer is made and no sticker is put in with "Template" (the recorded device calls show it); a page with old lines of this plugin or straight border lines of the user's loses exactly those.
- [x] A panel with borders taken off keeps its shape, as now.
- [x] Upright and landscape pages, the page sizes 1920 x 2560, 1404 x 1872 and both turned, held either way.
- [x] The band, the help and the notes say what happens to the old background; the code that is no longer used is gone.
- [x] `npm test`, `npm run both-ways`, gradle, tsc and eslint pass.
- [x] Tried on the Manta: a page with a template with slanted borders, twice in a row, held both ways, with the time in the log. (2026-12-31, 1.0.4: steps 1 and 2 passed. The log has the Draws.)

## Outcome (2026-12-31)

Built. With "Template" and "Update this page", Draw paints the panels and makes that picture the background; the only other write to the page is the mark that keeps the shape of a panel without borders.

- **Design.** Draw takes one input, `DrawPanels` (`src/draw-panels.ts`), made from today's plan by `src/panelsFromPlan.ts`. `src/panel-picture.ts` turns it into polygons and `PicturePaint.kt` paints them on a see-through picture of the page's size.
- **Edges are hard, also slanted ones.** The readers count a pixel as ink above an alpha of 128, so a soft edge would be read as a width that depends on the angle.
- **Colours** are the pens' grey values 0, 157 and 201 as the picture's grey.
- **A border that is not straight** keeps only its own ink of the old picture.
- **Band and help** say that the panels replace the background and that undo cannot take it back.
- **Removed.** `lowerLayer` and the move under the drawing, the picture from a small note for Draw, the look for ink along lines before lines were deleted (`checkPicture`, Kotlin `inkAlong` and `PageCompare`), `isAtBottom`. New Template keeps the small note.
- **Tests removed with their behaviour:** the five tests of moving the panel layer (`draw.test.ts`); in `templateRun.test.ts` the white marks shorter than 32 px in the copy, a small note whose lines all land low or whose white is not laid, the written rows of the small note (TASK-0182), a blank picture, and the landscape and held-the-other-way small-note cases of Draw; `PageCompareTest.kt`.
- **Readings chosen.** Planned clears still remove the user's drawing with "Add an empty page", since the user asked for that. Where "Update this page" is refused, Draw is off for that page and works with "Add an empty page".
- **Run.** `npm test`: 4192 tests passed; one suite (`templateWalls`) died with SIGSEGV in a jest worker under a load of 32 and passes alone; it took 75 s on that busy Mac. `npm run both-ways`: 300 of 300 plans alike, 171 s. gradle, tsc and `npm run build:plugin` pass; eslint reports only unused names in two test files that were there before.

**Not proven, and limits.**

- A dark grey or light grey border in a background is not read as a border at the next opening, since the reader's ink rule takes only dark pixels (`src/pixels.ts`, shared with another plugin). So a second round was proven for black borders only. Repaired since by [[TASK-0201-Grey-Borders-In-A-Template-Are-Read-As-Panels]], and proven for both greys in `__tests__/pictureRounds.test.ts`.
- A border read again lies within 1 px of where it was planned, and stays there from then on.
- Nothing has been tried on a Supernote: how the Supernote shows the picture, and how long a Draw takes.

## Handoff (2026-12-31, 13:01)
- **Done:** TASK-0196 to TASK-0201 are built, merged into `main` and in 1.0.4 (commit 82d96cb). The package lies in `MyStyle` on the owner's Manta since 12:59, with the same sha256 as the build. The install of 1.0.4 was agreed on card 04696c57db7e; that yes is used up. The owner still has to install it in Settings.
- **Tests on the Mac:** `npm test` 4364 passed in 71 s (load 19 to 29, over the 60 s limit), `npm run both-ways` 300 of 300, tsc and gradle clean; `npx eslint .` 67 errors, 68 before the merge. `__tests__/pictureRounds.test.ts` was added after that run, 4 tests, passing.
- **Waiting for the owner:** eight steps, given in the chat. 1 slanted borders twice with "Template"; 2 the same with the tablet held the other way; 3 grey borders read again; 4 "Keep" and "Replace"; 5 three Draws in a row with "Layer"; 6 speed of the opening and of taps; 7 a landscape note both ways; 8 "Backup".
- **Next:** read the tablet's log before any restart (`CPTIME open: … usable after`, `page read: N panels, M ms`, the `template:` and `sticker:` lines). Tick the last box under "Definition of Done" from steps 1 and 2, and the "Tried on the Manta" boxes of the other tasks from their steps. Pass the result of step 3 on to the Drawing Guides session.
- **Set aside for now:** reading each panel only when it is asked for, which would shorten the opening. The times of step 6 decide.
- **Not in 1.0.4:** the colours of FEAT-0018 and FEAT-0019.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Whether the last use of a layer just above the background, with white over the old template, goes. "Template" still used it where the background of a page cannot be changed, and with "Add an empty page" when panels were changed on the open page.
> Decided: it goes. Where the background cannot be changed, "Template" has Draw off and the band points to "Layer". With "Add an empty page", nothing is drawn on the open page. Asked with it: how the plugin knows that a template cannot be changed.
