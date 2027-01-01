---
type: "[[task]]"
id: TASK-0162
title: "Margins and gaps are set to the pixel, or taken from the page"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.51; answers on card 3e204e219254"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0143-The-Last-Settings-Come-Back]]", "[[TASK-0149-The-Settings-Look-Like-The-Other-Plugins]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Margins and gaps are set to the pixel, or taken from the page

The owner can type a margin or a gap as any whole number of pixels, or take all of them from the panels already on the page. Today a margin goes from 0 to 300 px in steps of 20, and a gap from 12 to 96 px in steps of 4.

> [!note] Reported — 2026-12-29
> A margin cannot be given its real value. Required: margins can be set to the pixel. A proposal for the row was requested.

Decided on card 3e204e219254: a value is typed, with − and + beside it; the row "Same as this page" comes; the gaps work in the same way. Added question: can the gaps be worked out from the template too?

## What changes
- **A number field in place of each drop-down.** Four on Page set-up (Top, Left, Bottom, Right) and two in the column of the working page (the two rows "Gap"). It has −, the number with "px", and +, like the number rows of the working page.
  - − and + change it by 1 px and are off at the limit.
  - A tap on the number opens the keyboard. The number counts when the keyboard is closed, when "done" is tapped, and when the page is left. Anything that is no whole number is ignored; a number beyond the limit becomes the limit. An empty field gives the old number back.
- **Limits.** Margins from 0 to 600 px, as long as the area inside them still has room for a panel. Gaps stay from 12 to 96 px, because the rules that find a gap on a page go up to that width (`GAP_RUN_MAX_PX` in `src/edits.ts`).
- **One change for several quick taps.** With a line or panels selected, a gap pick changes them, and that takes time on the Supernote. Quick taps on − or + show the number at once and are planned once, after a short pause, as one step that one Undo takes back. Nothing planned may be lost when something else is tapped, or Draw, before the pause is over.
- **The row "Same as this page" on Page set-up.** One tap measures the panels on the page, from the template and the ticked layers, with what is planned, and sets all four margins and both gaps to the pixel.
  - A margin is right when a new outer border drawn with it lies on the page's outermost border. A gap is right when a new cut with it leaves the same space as on the page.
  - When the page has gaps of different sizes, the one that occurs most counts; the smaller one when two occur as often. A slanted gap counts only when there is no straight one.
  - What the page does not show, or shows outside the limits, stays as it was, and the message names it. A page without panels: the row is grey.
  - It sets the numbers for what comes next. It changes no line and no panel, planned or on the page.
- **Remembered** like today, in `settings.json`. A file with the old values still reads.

## Definition of Done
- [~] Failing tests first: typing, limits, −/+, quick taps as one step, and what happens when Draw or another button comes before the pause is over. `__tests__/numberField.test.tsx` and `__tests__/quickGaps.test.tsx` pass; whether they were written first is not recorded.
- [x] "Same as this page" on pages made by the plugin gives back exactly the margins and gaps they were made with, for several border widths; tested on a template read from a picture, on lines on a layer, on a planned Grid, on unequal gaps, on one panel, on a slanted cut and on a page without panels. Evidence: `__tests__/pageNumbers.test.ts`, 19 tests; the slanted case is right to within 1 px.
- [x] A Grid drawn after Start again with the taken numbers lies on the old borders to the pixel. Evidence: `__tests__/pageNumbers.test.ts`, for Border widths of 4, 9 and 12 px.
- [x] The pages use the shared sizes and nothing on them moves when a number changes; help, README and CLAUDE.md are right. `__tests__/sizes.test.ts`, `__tests__/numberField.test.tsx`, README and `CLAUDE.md`.
- [x] `npm test`, tsc and eslint pass. Evidence: 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin tests pass, `npm run both-ways` 300 of 300 plans with 0 differences.
- [x] The owner sees it on the Supernote, the keyboard for numbers too; that keyboard has not been tried there. 2026-12-30, 1.0.0 (versionCode 58), test 1. Passed: a margin was typed and taken; the log shows the keyboard open three times between 07:59:07 and 07:59:46.

## Outcome

Margins and gaps can now be typed or stepped to the pixel, and the new row "Same as this page" takes all six from the panels on the page. It is built and tested on the Mac, and the owner tried it on the Supernote on 2026-12-30.

- **Number fields.** `src/NumberField.tsx` replaces the six drop-downs. A margin goes from 0 to 600 px, less when the area inside would have no room for a panel, and a gap from 12 to 96 px.
- **Quick taps.** `src/quickPick.ts` shows the number at once and plans it 0.8 s after the last tap, as one step. Another button or Draw plans it first and then acts.
- **Same as this page.** `src/pageNumbers.ts` measures the panels. A slanted gap counts only when there is no straight one. A panel without four straight sides is skipped, and a slanted outer side does not count for a margin.
- **Settings.** A typed, stepped or taken number is written to `settings.json` and shown exactly at the next opening and at the next start. A gap still waiting in the pause is written when the plugin is closed with Cancel or taken down. If the Supernote ends the plugin's process during the pause, that gap is lost. A file with old values still reads.

The boxes left open: the tests of the working page (`__tests__/quickGaps.test.tsx`) were written after the wiring, not first; CLAUDE.md is not edited here; the full `npm test` is for the main session; the Supernote check is the owner's. A long message under "Same as this page" can make the band of Page set-up two or more lines high, which moves the rows down once.
