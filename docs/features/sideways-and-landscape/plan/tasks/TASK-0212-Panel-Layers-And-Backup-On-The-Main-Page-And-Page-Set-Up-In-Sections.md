---
type: "[[task]]"
id: TASK-0212
title: "Panel layers and Backup on the main page, and Page set-up in sections"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["The owner, 2026-12-31, on 1.0.6"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0208-More-Room-In-The-Settings-Column]]", "[[TASK-0195-Page-Set-Up-Puts-The-Backup-Back-As-A-New-Note]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Panel layers and Backup on the main page, and Page set-up in sections

The rows "Panel layers" and "Backup" move from Page set-up to the main page. Page set-up gets sections, a button that brings the values of new pages to this page, and a button for the defaults.

## What was asked for
Required since 2026-12-31: "Panel layers" and "Backup" go to the main page. Page set-up gets more care: a way to give the current page all settings of the new pages, probably an arrow the other way round; sections that group the options; a little more space; and probably a reset to the defaults. A proposal for the new structure was asked for. The Backup option must become simpler and easier to understand, with far fewer words.

## Design
M1 and P1 were chosen on 2026-12-31. The arrows stand as in C: at half height, in an open strip that no section line crosses. The pictures are in `docs/reference/assets`.

- **Main page, M1 (proposed)** (`2026-12-31-main-page-pairs-of-rows.png`): the short rows stand two beside each other: Draw on layer and Panel layers, Templates and Backup. "Draw panels in" and "Page set-up" keep the full width. That is four rows, as now, so the picture keeps its size upright and sideways. In a small window all six stand under each other and the page scrolls.
- **Main page, M2** (`2026-12-31-main-page-six-rows.png`): six lower rows under each other. This just fits upright. Sideways the picture gets about a fifth lower.
- **Backup:** the name of the note and the time, and the word "Restore". The long sentence goes. A tap still adds the backup as a new note and changes no note, and the band then says its name. Without a backup the row is grey and says "None yet", so nothing moves.
- **Page set-up, P1 (proposed)** (`2026-12-31-page-set-up-in-sections.png`): one table with the sections Margins, Gaps, Borders and Draw panels in. Between the two columns stand "→" and under it "←". "Reset to defaults" stands under the column "New pages" and changes only that column.
- **Page set-up, P2** (same picture): this page above, new pages under it, with words on the buttons.
- **"←"** gives this page every value of new pages. Panels that are drawn already stay as they are; the values count for what is added or changed after that (decided 2026-12-31).

### Second round (2026-12-31)

M1 and P1 were chosen. Still asked for were a picture of M1 on a Nomad, and a place for the arrows that does not tie them to the margins.

- **M1 on a Nomad** (`2026-12-31-main-page-on-a-nomad.png`): upright the short rows stand side by side too, so the page scrolls less than was said above. Sideways they stand under each other, because the column beside the settings is too narrow for two. With more than one panel layer the row shows the number, such as "3 layers", so that long names fit.
- **Arrows, A** (`2026-12-31-page-set-up-where-the-arrows-stand.png`): "→" and "←" stand in the line with the names of the columns, above every section, with a thick line under it. It fits on a Nomad without scrolling.
- **Arrows, B:** no arrows between the columns. Under the table stand the buttons "← Use new pages" and "→ Use this page".
- **Arrows, C (chosen):** the arrows stay at half height, in an open strip from top to bottom that no section line crosses.

## Acceptance
- [x] The main page has the rows of M1: "Draw panels in" and "Page set-up" over the full width, "Draw on layer" beside "Panel layers", "Templates" beside "Backup". On a Manta and an A5X the picture keeps its size, upright and sideways. Evidence: Renders for Manta and A5X, upright and sideways: four rows of the same height as the four before, none wraps into a fifth line. `screen.test.tsx` checks the order and that the short rows are half width. The picture size itself is measured by the tablet, not by a test.
- [x] On a Nomad held upright the short rows stand side by side too. Held sideways the six rows stand under each other. The page scrolls and says "▼ More below". Evidence: Nomad renders, upright and sideways. `screen.test.tsx` checks side by side upright, stacked at width 998, and the "More below" bar.
- [x] "Panel layers" opens its list from the main page and goes back to it. The row names one layer, or shows the number of layers ("3 layers"). Evidence: `onlyTheButton.test.tsx` (name and "3 layers"), `screen.test.tsx` (opens the list and goes back, the working page keeps its scroll place).
- [x] "Backup" shows the name of the note, the day and the time, and "Restore". A tap adds the backup as a new note, changes no note, and the band names the new one. Without a backup the row is grey and says "None yet". Evidence: `backup.test.ts`, `screen.test.tsx` (working page, "None yet" grey), Nomad render with a long name: the name is cut and the date stays.
- [x] Page set-up is one table with the sections Margins, Gaps, Borders and Draw panels in, with the columns "This page" and "New pages". Evidence: Renders in Manta and Nomad, both ways; `screen.test.tsx` checks the open strip and that no section line crosses it.
- [x] "→" does what it did. "←" gives this page every value of new pages: it changes no panel that is drawn or planned, and the values count for what is added or changed after that. Evidence: `onlyTheButton.test.tsx`: every value copied, no settings write, grey when both columns are the same, margins stay when planned panels lie inside them.
- [x] "Reset to defaults" sets the column "New pages" to the values the plugin starts with, and changes nothing else. Evidence: `onlyTheButton.test.tsx`.
- [x] Why the background cannot be changed stays readable on the main page, since its row on Page set-up goes. Evidence: The sentence under "Draw panels in" while "Template" is chosen; test in `onlyTheButton.test.tsx` and a Nomad render.
- [x] The help page and the README say it as it is now. Evidence: `src/helpTopics.ts` and `README.md` changed; `help.test.tsx` passes. The two pictures of these pages in `docs/images` were not taken again.
- [x] The pages pass in the six window sizes, and `npm test` passes. Evidence: `npm test`: 4509 passed, 0 failed, 190 files, 75 s at load 8 to 21 (over the 60 s limit, as before this task).
- [x] Tried on the Manta, upright and sideways. Passed, 2027-01-01 with 1.0.11: steps 13 to 17, and step 18, held sideways, where every page showed the right place.

## Outcome

The main page now has "Panel layers" and "Backup", and Page set-up is one table with four sections, the arrows "→" and "←" in an open strip, and "Reset to defaults". Nothing of this has been tried on a tablet.

Choices made while building:

- The reason why the background cannot be changed stands under "Draw panels in" in a shorter form: "Comic Panels cannot read how the note file keeps this page." The band says what to do.
- The two sentences under "Draw on layer" are shorter, so that they fit a half row: "Goes to the top." and "Stays in place: your drawing is on it."
- "←" leaves the margins of this page when planned panels lie inside them, and the band says so.
- "Reset to defaults" changes "New pages" only. The default of "Draw panels in" is "Template".
- The backup is read once the page is loaded, and its date has no year.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> The pictures to build: M1 or M2 for the main page, P1 or P2 for Page set-up. All of them have the same Backup row, with note name, time and "Restore".
> Decided: M1 and P1, so the main page has its short rows in pairs, and Page set-up is one table in sections, with two arrows and "Reset to defaults". Still to be shown: M1 on a Nomad. To be changed in P1: the arrows stand in the section of the margins, so they seem to work for the margins only. A design without that fault is needed.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> What happens to the panels that are already there when the arrow to the left is tapped on a page with panels.
> Decided: nothing happens to them. The values are used for panels that are added or changed later.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Where the two arrows of Page set-up stand.
> Decided: C, so at half height, in a strip that is open from top to bottom.

## Handoff (2026-12-31, 17:58)
- **Done:** built in eeebdcb; the main session read the diff and looked at the renders. `npm test` 4509 of 4509 in 75 s, over the 60 s goal.
- **Waits for the owner:** card cc4c02a70595, install 1.0.8 or finish testing 1.0.7 first. The version is still 1.0.7.
- **Installed:** 1.0.8 (versionCode 68) has been in MyStyle on the Manta since 2027-01-01 07:39, with the same sha256 (a48cdc08…) on the Mac and the tablet. The owner installs it there from Settings.
- **Next:** the walk on the Manta, upright and sideways: the new rows, Panel layers there and back, "Restore", "→", "←" and "Reset to defaults". The open tests of 1.0.7 go with it.
- **To tell the owner:** "←" leaves the margins when planned panels of the same opening lie inside them, since those panels would move; the band says so.
- **Later, before publishing:** `CLAUDE.md` and the pictures `2-working-page.png` and `5-page-set-up.png` in `docs/images` still show the old pages.

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> The install of 1.0.8 on the Manta. It has the new main page and Page set-up.
> Decided: install 1.0.8.
