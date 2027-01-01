---
type: "[[task]]"
id: TASK-0164
title: "Page set-up shows the values of this page and of new pages side by side"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0163-The-Settings-Are-Kept-With-The-Page-And-The-Note]]"]
blocks: []
related: ["[[TASK-0162-Margins-And-Gaps-Are-Set-To-The-Pixel]]", "[[TASK-0143-The-Last-Settings-Come-Back]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Page set-up shows the values of this page and of new pages side by side

Page set-up gets one table with two columns, "This page" and "New pages". So the user sees which margins, gaps and border the open page has, and with which ones the next empty page starts, and can type both.

> [!note] Required — 2026-12-29, card be779fdcdb43
> The values kept for new pages and the values of the open page are shown apart from each other. How is to be reviewed and proposed.

> [!note] Decided — 2026-12-29, card 061a4a634491
> 1. One table with two columns. Every value for new pages can be set by hand.
> 2. The value set last counts: a change made while working on a page is also the value for new pages.

## What changes
The table takes the place of the row Margins and of the row "Use for new pages" on Page set-up. Panel layers and the row that opens the Template page stay under it.

| Row | This page | New pages |
| --- | --- | --- |
| Top margin, Left margin, Bottom margin, Right margin | number field with − and + | number field with − and + |
| Gap, side by side and stacked, each with its small picture | number, only shown | number field with − and + |
| Border width | shown | drop-down |
| Border colour | shown | the three squares |
| Draw panels in | shown | "Layer" or "Template" |
| Last line | | button "Use for new pages" |

- **"This page"** shows what the working page uses: the numbers measured from the panels, or what the user changed since. Its margins are set here, because no other place has them. The other values are set on the working page, so here they are only shown.
- **"New pages"** shows the values last set (`settings.json`). A change there is kept at once. It changes nothing on a page that has panels or a plan: not the working page's values, no line, no selection, no Undo step.
- **On an empty page with nothing planned** both columns are the same, since that page is a new page. A change in either column changes both.
- **A value changed for this page,** on the working page or in the left column, is also the value for new pages, and the right column shows it. Values that were only measured are not taken over.
- **The button "Use for new pages"** copies the left column to the right. It is grey when both columns are the same. The band says what was taken, and names a value the page could not show; that one stays as it was at the right.
- The working page looks as before.
- The limits of the numbers are those of TASK-0162. A margin at the right is limited by the size of the open page.
- The sizes come from `src/Look.tsx`. Look at it at the sizes of the A5 X2, the A6 X2 (Nomad) and the A5 X: nothing may be cut off, and a number field stays in sight above the keyboard.

## What the review found, 2026-12-29
An independent review reproduced these faults in what TASK-0162 to TASK-0164 built. They are fixed here, before 0.0.52. Draw was compared with 0.0.51 and is unchanged.

1. **A margin came from the second row.** With the top row running to the page edge, slanted at the top or an L, "Top margin" became 440 px. Rule: when a panel lies further out and has no straight border there, that margin is not on the page.
2. **The page was measured only once.** Panels on a layer that is ticked later, or a press before the measuring ended and then Undo, left the wrong numbers, and "Use for new pages" kept them. Rule: measure again when the ticks change and when the plan is empty again. A value the user set for this page stays. "Use for new pages" measures the panels as the picture shows them at the tap, planned changes included, and shows the result in both columns. It is on when the columns differ or something is planned.
3. **A settings file read late turned "Layer" into "Template".** Rule: what the page itself gave stays; a pick of the user goes before both. "Layer" or "Template" never changes by itself once the user has planned, selected or tapped something.
4. **The columns differed on an empty page with nothing planned,** after an Undo and for "Layer" or "Template" during the opening. Rule: they are the same there, always.
5. **A selection got lost when the numbers arrived.** Rule: numbers that arrive drop no selection and move no shaded area; they wait until that is so.
6. **A width outside the list could not go to new pages.** Rule: "This page" shows the measured width, such as "8 px" or "10 px", and new lines on this page keep taking it. "Use for new pages" takes the width of the list that is nearest, the thinner one when two are equally near, and the band names it. "Same as template" that the user picked is copied as it is.
7. **A number field that was only tapped counted as typed.** Rule: it counts only when its text was changed.
8. **A gap changed by itself between two presses.** Rule: nothing measured is taken while something is planned.

Tests for each, failing first.

## Definition of Done
- [x] The eight findings are fixed, each with a test that failed before. Evidence: `__tests__/pageValuesFromTheApp.test.tsx` (9 tests, findings 2 to 6 and 8), the finding 1 block in `__tests__/pageNumbers.test.ts` (4 tests) and one test for finding 7 in `__tests__/numberField.test.tsx`. In the first run 13 of them failed, some of those only on a mistake in the test itself, so the fixes for 4, 5, 8 and the button were also switched off one by one, and their tests failed again.
- [x] Failing tests first: both columns after opening a page with panels, and an empty page; a change at the right leaves a page with a plan as it is; a change at the left or on the working page shows at the right; the button; the next empty page starts with the right column, also after a restart; the grey button; a value the page cannot show. Evidence: `__tests__/pageSetUpTable.test.tsx`, 12 tests, written and seen failing before the table was built (the test of the band sentence was added after its change).
- [x] The help page and the README explain the two columns. Evidence: the step in "Start a Page" (`src/helpTopics.ts`) and README "Page set-up".
- [x] `npm test`, tsc and eslint pass. Evidence: 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin tests pass, `npm run both-ways` 300 of 300 plans with 0 differences.
- [x] The owner sees it on the Supernote. 2026-12-29 18:01, on 0.0.52, step 5: a change under "This page" changed "New pages" at once too. TASK-0166 takes that away.

## Outcome

Page set-up now shows one table with the columns "This page" and "New pages", and every value can be typed or picked under "New pages". It is built and tested on the Mac, not tried on a Supernote.

- **The table** is in `src/PageTable.tsx`. It takes the place of the rows Margins and "Use for new pages". Panel layers and the Template row stay under it, and the page scrolls with "More below" when it does not fit.
- **Only what was changed is used last.** A typed margin or gap writes that one number. The other numbers, which were measured from the page, are not taken over. `src/settings.ts` can now set one margin or one gap alone.
- **"Use for new pages"** copies the left column. A value counts when the page shows it or the user set it for this page. It measures the panels as the picture shows them at the tap. The band says "New pages now start with this page's values." and names what stayed.
- **A value the page cannot show** now comes from what is set last at the moment of measuring, so a value typed at the right while an empty page is still being measured is that page's value too.
- **The band on a page whose own lines have a width outside the list** (such as 8 px) now says "New lines are 8 px, as wide as borders the plugin drew on this page." The old sentence stays for the other cases.

Readings chosen: the button is grey when the two columns are the same and nothing is planned, also when the only differences are values the page cannot show; "Layer" or "Template" counts as shown by the page when this plugin's border lines lie on it; the colour counts when this plugin's border lines are there.

### After the review of 2026-12-29

The values under "This page" are now those of the page: the eight faults the review found are fixed. Draw did not change.

- **One rule says which value counts** (`columnValues` in `src/pageNumbers.ts`): set by hand for this page, else what the page shows, else the value set last. On an empty page with nothing planned every value is the one set last.
- **When the page is measured.** At the opening, after other ticks and when nothing is planned any more, in idle time, once for each plan. While something is planned nothing is taken.
- **Margins.** A side's margin is left out when a panel lies further out and has no straight border there.
- **Numbers that arrive** do not move an area the user selected; they wait until it is not selected. The area a new page selects by itself moves with the margins and stays selected.
- **"Layer" or "Template"** does not change by itself after the first tap, except to a value the user picked for new pages.
- **A width outside the list** is shown in pixels, such as "8 px". "Use for new pages" takes the nearest width of the list, the thinner of two, and the band names it.
- **A number field** counts only when its text was changed.

Readings chosen: when something is planned, the margins that "Use for new pages" measured are shown under "This page" but the plan keeps the margins it was made with, since a plan is worked out again from them; the next planned change shows the old ones again. A tap made before the page's lines are read also keeps "Layer" or "Template" as it was.

Measuring cost: taking the numbers from panels already measured takes 1 to 2 ms on the Mac with node's JIT off, on the stand-in page of `testing/borderedPage.ts`, so about 15 to 30 ms on the tablet. It runs in the step that follows the measuring of the panels, not in a tap.

Checked on 2026-12-29: 43 test files with 1039 tests pass (the screen, settings, help, held line, snap, front page, size and page number tests; not the whole of `npm test` and not `both-ways`), `tsc` passes, `eslint` reports no error and the docs validator passes. The keyboard and the layout have not been seen on a Supernote.

**After a second look by the reviewer** (2026-12-29, 16:45) four more things were put right, each with a test that fails without it:
- A pick of "Template" for new pages could turn "Layer" into "Template" on a page with panels, after an Undo. Such a pick now counts only for an empty page with nothing planned.
- Numbers that waited for a selected empty place came through at the next tap and dropped it. They now wait until that place is not selected.
- With the borders of the top row taken off, the top margin came from the second row. A panel without a border now counts as lying there.
- After "Use for new pages" with something planned, typing one margin made the other three jump back. The measured margins are now the page's own, unless the plan holds a layout or lines in the area inside the margins, which would move with them; then they are only shown, and the first margin typed takes all four.

Left as it is: when the settings file is read only after a tap on an empty page, "This page" keeps its "Layer" or "Template", so the two columns can differ there. Changing by itself after a tap would be worse. While an empty place selected during the opening stays selected, the numbers wait without a word.

**Test time, 2026-12-29.** The tests in `__tests__/` and `testing/` do less work and sleep for no pause, and `screen.test.tsx` runs in four parts, with no expectation dropped; the processor time of the test files fell by about a sixth, but the last changes have no `npm test` time, since jest of another repo was loading the Mac, so the limits of 60 s and 20 s are still to be confirmed on a quiet Mac.
