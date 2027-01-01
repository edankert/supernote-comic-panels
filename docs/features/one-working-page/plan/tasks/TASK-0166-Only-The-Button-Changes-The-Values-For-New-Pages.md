---
type: "[[task]]"
id: TASK-0166
title: "Only the button changes the values for new pages"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.52, see REF-0010"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0010-Owners-Remarks-On-0.0.52]]", "[[TASK-0164-Page-Set-Up-Shows-This-Page-And-New-Pages]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Only the button changes the values for new pages

A value changed for this page stays on this page. Only the button "Use for new pages", or a change in the column "New pages" itself, changes what a new page starts with.

> [!note] Reported — 2026-12-29
> - A change under "This page" changes "New pages" at once. Required: values go over only with the button "Use for new pages".
> - Required: a better place for that button, in the column "This page" or between the two columns, where there is room. A proposal was requested.
> - The Border colours show three black squares, and the squares change at a tap.
> - Required: the choice "Update this page" or "Add an empty page" stands on Page set-up itself, and the separate page for the template goes.

> [!note] Decided — 2026-12-29, 18:06
> 1. The button goes between the columns.
> 2. The choices on the front page follow the same rule: only the button changes the values for new pages.

This replaces the second answer on card 061a4a634491, by which the value set last counted.

## What changes
- **Margins of this page** do not change "New pages" any more.
- **Width, colour, gaps and Layer or Template chosen on the front page** follow the same rule: they stay on this page. A page where nothing was drawn starts with "New pages" again at the next opening, also for Layer or Template.
- **The button stands between the columns,** at the top, between the headings "This page" and "New pages", with an arrow: "Use for new pages →". It copies the whole left column.
- **The row Page** ("Update this page" or "Add an empty page") stands on Page set-up itself while "Template" is chosen, with its drop-down, and the sentences of the Template page under it. The Template page goes.
- **The colours.** The plugin draws them right: in the screenshot of Page set-up of 18:07 the squares are black, #9d9d9d and #c9c9c9. So the Supernote's screen shows the greys as black; most likely it refreshes a whole new page with black and white only (assumed: the log does not name the way it refreshed). A tap draws the squares again on their own, and then they change. Decided 2026-12-29: a redraw brings the colours back, so this is taken as a matter of the hardware. So nothing changes in the plugin.
- Snap has no column and stays remembered as it is.

## Rules that stay
- A pick made on an empty page under "New pages" still counts for that empty page, unless the user set that value for this page by hand.
- Which value "This page" shows is said in one place, `columnValues` in `src/pageNumbers.ts`: by hand, else what the page shows, else "New pages".
- Known limit: a value the page cannot show, such as the colour of borders in a template, shows the value of "New pages" when the page is opened again.

## Definition of Done
- [x] Failing tests first: a margin typed for this page leaves `settings.json` and "New pages" alone; the button copies it; the same for width, colour, both gaps and Layer or Template. (`__tests__/onlyTheButton.test.tsx`, 11 tests; the first 10 all failed before the change.)
- [x] The row Page works on Page set-up, a refused "Update this page" says why there, and the Template page is gone from the code, help, README and CLAUDE.md. (Done in code, help and README, and tested; CLAUDE.md is updated.)
- [x] The cause of the three black squares is known and fixed, or named as something the Supernote does. (2026-12-29: the screenshot of 18:07 shows the right greys; they came after a redraw, so it is taken as a matter of the hardware)
- [x] Faults the review of 2026-12-29 found, each with a failing test first:
  - [x] A change under "New pages" later changes "This page" on a page with panels, for a value the page does not show (after a plan and Undo). On such a page the left column keeps the value it opened with. Fixed: On a page that is not new such a value now comes from the values for new pages as they were at the opening. Test in `__tests__/onlyTheButton.test.tsx`, failed before.
  - [x] "Use for new pages" misses a margin that was typed and not yet confirmed while something is planned. Fixed: The button takes the waiting margin first. Test in `__tests__/onlyTheButton.test.tsx`, failed before.
  - [x] After an early tap on the picture the button copies "Layer" while the column says "Template". It copies what the column shows. Fixed: The button copies the column's "Layer" or "Template". Test in `__tests__/onlyTheButton.test.tsx`, failed before.
  - [x] After Start again the button turns a shown "8 px" into "Same as template". It keeps the shown width, and "New pages" gets the nearest one of the list. Fixed: A width the planned page no longer shows stays, and "New pages" gets the nearest one. Test in `__tests__/onlyTheButton.test.tsx`, failed before.
  - [x] With a hidden Background Layer the row Page says "No change" without the reason. (Older than this task.) Fixed: The row shows the sentence of `HIDDEN_TEMPLATE_REFUSAL`. Test in `__tests__/onlyTheButton.test.tsx`, failed before.
- [x] `npm test`, tsc and eslint pass. (2026-12-29, 18:55: 3903 of 3903 in 149 files, 68 s at a load of 12 to 29; tsc clean, eslint 0 errors)
- [x] The owner sees it on the Supernote. 2026-12-30, 1.0.0 (versionCode 58), test 1. Passed: a typed margin was taken.

## Outcome

A value changed for this page now stays on this page. Only "Use for new pages", or a change under "New pages", changes what a new page starts with. The button stands between the two column headings on Page set-up, the row "Page" stands on Page set-up while "Template" is chosen, and the Template page is deleted (`src/TemplatePage.tsx`).

How the note was read where it allowed two readings:

- "It copies the whole left column" is taken literally. A value the page does not show is copied too, and the band says "copied as shown". This replaces the rule of TASK-0164 that such values stay. So a pick made under "New pages", on a page whose own value differs, is overwritten by the button.
- A pick under "New pages" on an empty page does not count as set by hand for that page.
- A value set by hand for this page stays on this page also after an Undo back to an empty plan.
- A value typed for this page, or a gap still waiting, when the plugin closes is dropped and not kept as a setting.
- The arrow is only in the words on the button. A screen reader and the help page name it "Use for new pages".

Tests that expected the old rule, and were changed to the new one:

- `settingsFromTheApp`: a pick on the working page is not written down; only the tap on Snap writes.
- `pageSettingsFromTheApp`: a pick made before the page is measured wins, and nothing is written.
- `pageValuesFromTheApp`: a colour set by hand stays on this page when "New pages" changes.
- `pageSetUpTable`: a margin typed at the left stays at the left; a gap and a colour picked on the working page do not show at the right; a value the page cannot show is copied as shown, and named.
- `quickGaps`: gaps and margins of this page are not written; the next empty page starts with the values for new pages; the last test now checks a margin for new pages typed with the keyboard open.
- `screen.test`: the Template page steps use the row on Page set-up; after a reopening, a margin, a colour and a Border width picked for a page are back at the value for new pages; its helper writes "Layer" down as the value for new pages, since a pick on the working page is no longer kept; one test that waited for a picture is now driven frame by frame, because it failed now and then.
- `template.test`: the summary line of the Template page is gone. `frontPage.test`: the new property of Page set-up. `help.test`: the Template page steps, and the arrow on the button.

Not covered: nothing was seen on a Supernote. `npm test` as a whole is run once by the main session.

The five faults of the review are fixed. What Draw sends to the Supernote did not change.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Is Comic Panels open on Page set-up, with USB connected, for a screenshot of the colour squares?
> Decided: it is open, so the screenshot can be taken.
