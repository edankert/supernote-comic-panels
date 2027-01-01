---
type: "[[task]]"
id: TASK-0163
title: "The settings are kept with the page and the note"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0162-Margins-And-Gaps-Are-Set-To-The-Pixel]]"]
blocks: []
related: ["[[TASK-0143-The-Last-Settings-Come-Back]]", "[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The settings are kept with the page and the note

A page opens with the margins, gaps and border of the panels that are on it, measured from the page itself. Everything the page cannot show uses the values last set, as today.

> [!note] Required — 2026-12-29
> The settings are kept for each note too. To look into: keeping them in the text of the panel layer, or in the template picture, because a PNG can hold a description or other text.

> [!note] Decided — 2026-12-29, 15:55, after this was built with storage in the mark and in the picture
> Nothing is stored apart when the panels on the page can give it. A second copy could come to hold wrong values.

> [!note] Question — 2026-12-29, 15:56
> Can the border widths be read from the panels too?

> [!note] Decided — 2026-12-29, 15:57
> On an empty page the margins, the gaps, the width and the other settings start with the values set last. Nothing is stored for such a page.

## What was found, 2026-12-29
Text can go into the template picture, and it stays in the note. Checked in a copy of a note of the owner's (62 MB, 23 pages, 11 template pictures) and in the device log.

- **The Supernote keeps the picture file as it is, byte for byte.** The MD5 of each picture inside the note is the one the page names (`PAGESTYLEMD5`). `blank_template_a5x2.png` in `MyStyle` has the same MD5 as its copy in the note. Three pictures this plugin made have in the log the MD5 they have in the note.
- **Extra blocks in the file stay too.** Two templates not made by this plugin still hold their blocks `sRGB`, `gAMA` and `pHYs`. A PNG text block (`tEXt`) is an extra block of the same kind. A `tEXt` block itself has not been on a Supernote yet.
- **It can be found quickly.** The list at the end of the note file names each picture and its place: `<STYLE_ + PAGESTYLE + PAGESTYLEMD5 + :place>`. The text can stand at the end of the picture, so a few short reads are enough.
- **The note has a number of its own**, `FILE_ID`, in the head of the file. It should stay the same when the note is renamed; not tried.
- **The mark on the panel layer** (`src/shapeMark.ts`) can hold up to 2000 characters. Six numbers, a width and a colour need less than 100.

The last three points are not used: decided against a copy of the settings in the picture or in the mark.

## What changes
**The page is the source.** (The row "Same as this page" in this note is now called "Use for new pages".) At an opening, a page with panels gives its own numbers, measured as "Same as this page" does (`src/pageNumbers.ts`): the four margins, the two gaps, and the border width: the one most sides have. When that is a width of the list, the row shows it. When it is not, as with a template border of 10 px, the row goes to "Same as template", so a new line gets exactly the width of the border of its panel. "Same as this page" sets the border width too. The colour comes from this plugin's own border lines when there are any. "Layer" is chosen when this plugin's border lines lie on a layer of the page.

**What the page cannot show uses the values last set** (`settings.json`, as today, one set for all notes): everything on a page without panels, the gap of a page with one panel, the colour of borders in a template, and "Layer" or "Template" on a page with no lines of this plugin. A value is set by a pick, by typing, or by "Same as this page". Measuring at an opening sets nothing.

**What goes:** the settings in the mark on the panel layer (`s3`, `s4`), the text block in the template picture, and the memory per note (`notes.json`, `FILE_ID`), with all their code, device calls and tests. Draw is then as it was before this task.

- There is no choice on the screen between the page's values and the values last set (asked on 2026-12-29 whether one is needed; answered: no). The row "Same as this page" makes the page's values the ones last set, and is renamed to "Use for new pages" (the owner, card be779fdcdb43). The same answer required a separate way to show the saved values beside those of the page, with a proposal. Decided: one table on Page set-up with the columns "This page" and "New pages" (card 061a4a634491); that is [[TASK-0164-Page-Set-Up-Shows-This-Page-And-New-Pages]].
- A pick made before the page is measured wins, as today.
- Opening a page changes nothing: not the note, and not what is remembered.
- The measuring runs after the page can be used and does not hold up a tap. It never drops the selection, plans nothing and adds no Undo step.

## Definition of Done
- [x] Nothing of the storage in the mark, in the picture or per note is left: `src/shapeMark.ts`, `src/template-run.ts`, Draw in `src/supernote.ts` and the Kotlin files are as before this task. Checked with `rg` over `App.tsx`, `src/`, `android/app/src`, `testing/`, `__tests__/`, `README.md` and `docs/risks/` for `s3`, `s4`, `tEXt`, `PngText`, `pictureText`, `moveFile`, `addPngText`, `notes.json`, `readNotesText`, `readNoteSettings`, `readPageNote`, `noteStore`, `rememberForNote`, `page-settings` and `FILE_ID`: the only hits are older and unrelated (the sticker header in `src/sticker-file.ts`, a test name in `shapeMark.test.ts`, RISK-0015 on a future `s3`).
- [x] Failing tests first: a page with panels gives its numbers, also after a border was moved and drawn; a page without panels gives the values last set, also right after a page with other numbers was opened; a pick made early; one panel; panels in the template only; a page whose numbers lie outside the limits. `__tests__/pageSettingsFromTheApp.test.tsx` (5 tests; 3 of them failed with the measuring switched off) and the TASK-0163 block in `__tests__/pageNumbers.test.ts`. The border moved and drawn is not a case of its own: the numbers come from the lines on the page, whatever wrote them.
- [x] The opening does not get noticeably slower, counted in reads and measured with `npm run speed:tablet` or a probe. No extra read of the device. A temporary probe with `node --jitless` on template pages and own-line pages, removed afterwards: taking the numbers from already measured panels costs 1 ms or less on the Mac, so about 15 ms on the tablet. Measuring the panels in idle time was already done before this task.
- [x] The log says after an opening where each setting came from. Two lines that start `settings:`, one for "Layer" or "Template" and one for margins, gaps, width and colour.
- [x] Help, README, CLAUDE.md and RISK-0015 are right; the finding about the picture file goes into the shared notes in supernote-plugins-common. It is in REF-0011 there, under "The note keeps the picture's file unchanged".
- [x] `npm test`, tsc, eslint and the Kotlin tests pass. Evidence: 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin tests pass, `npm run both-ways` 300 of 300 plans with 0 differences.
- [~] The owner sees it on the Supernote: two pages with different margins, a page whose border was moved, and an empty page. Not proven: only the empty page was reported. Accepted as a known limit by the owner on 2026-12-30, card 1316dc26fe8d.

## Outcome
A page with panels now opens with its own margins, gaps and border width, and every other page opens with the values set last. Nothing about settings is stored in the note or in the picture, and Draw is as it was before this task. Nothing has been tried on a Supernote.

- The row "Same as this page" is called "Use for new pages" (the owner, card be779fdcdb43). It does what it did and now also takes the border width.
- The colour is taken only from this plugin's own border lines. The shade of a template border is not read, so a template page keeps the colour set last.
- "Layer" is chosen when this plugin's border lines lie on a layer of the page. Otherwise the choice set last stays.
- Margins are not taken when something is already planned before the measuring ends, because the plan would be worked out again with them.
- A border width that is not in the list gives "Same as template". On a page whose borders are this plugin's lines of such a width, a split takes their width and the band says "No template border found here: new lines are N px".
- A border measured only on the 4 px cells does not count for the width.
- The older tests of the working page (`screen`, `help`, `hiddenTemplate`, `tapLog`) open their stand-in pages with the values set last (`testing/asLastSet.ts`). The new behaviour is tested in the two files above.

Checked on 2026-12-29: 65 test files with 2062 tests pass (the screen tests, the Draw, template, sticker and settings files; not the whole of `npm test`, and not `both-ways`), `tsc` passes, `eslint` reports no error, the Kotlin tests pass (48) and the docs validator passes.

Open: the whole of `npm test`, and the owner's check on the Supernote.

## Closed with a known limit, 2026-12-30
The list was shown first, and card 1316dc26fe8d was answered on 2026-12-30. Decided: the features are closed, 1.0.0 is released with the open points as known limits, and it goes public on GitHub (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there.
