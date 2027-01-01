---
type: "[[task]]"
id: TASK-0024
title: "Four page margins: top, left, bottom, right"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, on the margins and the Split page"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]", "[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
superseded_by: "[[TASK-0162-Margins-And-Gaps-Are-Set-To-The-Pixel]]"
---

# Four page margins: top, left, bottom, right

After this task, the Split page of the empty page sets four margins, one for each edge of the page, instead of one margin for all four. Each margin is picked from a drop-down.

> [!note] Reported — 2026-12-20
> Cutting at a tapped place is not precise enough. Each side of the page needs its own margin setting. On the pages for split and merge, the save button at the bottom goes; another way back to the earlier state is needed, perhaps a reset button beside the buttons for the ways to split. One cut does the same as Grid and goes. A grid of 1 by 1 wrongly shows a line in the middle.

This task answers the wish for four margin settings. The rest is [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]].

## Today
- The empty page (a page with no panel, counted as one panel) is the page inside one margin. `EMPTY_PAGE_MARGIN` is 120 px, and `MARGINS` offers Narrow 60, Medium 120 and Wide 180 in `src/layouts.ts`.
- The Margin row shows on the Split page only when the empty page is selected.
- `insideMargin` and `emptyPagePanel` in `src/edits.ts` use the margin. It passes through `App.tsx` to `opts.margin` of `drawPlan` and to `clearPanels`.

## What changes
Assumptions the main session took; the owner can overrule them:
- Four rows, Top, Left, Bottom and Right, show where the Margin row shows now. Each is a drop-down (`src/DropDown.tsx`, used unchanged: it is shared byte-identical with supernote-composition-guides).
- Each offers 0 to 300 px in steps of 20. All four start at 120. They are remembered while the plugin runs, and start at 120 again when it opens next.
- The margin becomes one value with four sides, for example `{top, left, bottom, right}`, through `src/layouts.ts`, `src/edits.ts`, `App.tsx`, `drawPlan` and `clearPanels`. The names Narrow, Medium and Wide go.

## Definition of Done
- [x] The Split page of the empty page shows Top, Left, Bottom and Right, each a `DropDown` with 0 to 300 px in steps of 20, all starting at 120. On any other panel they do not show.
- [x] The empty-page panel is the page inside the four margins: unit tests in `src/edits.ts`'s tests for unequal margins, a margin of 0 and a margin of 300.
- [x] Draw and the empty-page clear use the same four margins as the preview.
- [x] The four values stay while the plugin runs, across visits to the Split page.
- [x] Screen tests against the stand-in Supernote: the four rows, a changed margin moving the outer border in the preview, and the value kept on a second visit.
- [x] The README and the empty-page step of [[TST-0006-One-Main-Page-On-Device]] describe the four margins.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds `src/DropDown.tsx` and the other shared files identical with supernote-composition-guides.

## Notes
- [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]] (starting a comic on a page with template lines) still waits for the owner's choice and is not part of this task. Its answer may change when the empty-page panel applies; the four margins apply whichever way it goes.
- [[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]] also changes `src/SplitPage.tsx`. Build it first; this task then adds its rows to the page as TASK-0023 leaves it.
- Risk scan: no trigger applies. No new package, no new path, no environment variable; the margins are screen settings kept in memory.

## Outcome
The Split page of the empty page shows a Margins row with Top and Left on one line and Bottom and Right on the next. Each is the shared `DropDown` with 0 to 300 px in steps of 20, starting at 120, named "Top margin" and so on for touch. The four values live in `App.tsx` and stay while the plugin runs. `layoutPanels`, `insideMargin`, `emptyPagePanel`, the empty-page clear and `drawPlan` all take the four margins as one `Margins` value (`src/layouts.ts`); in `src/supernote.ts` only the type of `DrawPlanOptions.margin` changed.

One reading was chosen: the four drop-downs are one row named Margins, not four rows, to keep the page within the A5 X2 screen. Only the tablet shows whether the page still fits without scrolling and where the drop-down list opens.

One edge case is known: a tap that selected the empty page near its edge may fall outside the page once a margin grows past it, and the selection then goes. The Split page then goes back to the main page. Tests: 19 suites, 413 tests passed; tsc, eslint, `validate-docs.sh` and `cmp` are clean.
