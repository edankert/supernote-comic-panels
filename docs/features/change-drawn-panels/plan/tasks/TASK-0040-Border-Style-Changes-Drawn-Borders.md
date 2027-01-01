---
type: "[[task]]"
id: TASK-0040
title: "Border style changes the width or colour of borders already drawn"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "S"
due: ""
depends: ["[[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]]"]
blocks: []
related: ["[[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]", "[[TASK-0034-Border-Colour-Shows-Grey-Squares]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
superseded_by: "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]"
---

# Border style changes the width or colour of borders already drawn

Superseded by [[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]] ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]). Kept: `planStyle`. Its rows on the Edit page go; the Border width and Border colour rows beside the picture show the selected panels' values and change them.

After this task, the borders of panels already on the page can get a new width or colour. Today a border keeps the width and colour it was planned with, and choosing a width is a guess until the page has drawing on it. This is item 9 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] (accepted 2026-12-20, see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]). Decided 2026-12-20: a template border is restyled by covering it in white and drawing the new border.

## Where it lives on screen
Edit page, Change: **Border style**. Two rows:
- **Border width**: the pen sizes 0.2 to 2.0 of the main page's Border width row (`BORDER_WIDTHS`), starting on the main page's value. "Same as template" is not offered here.
- **Border colour**: the three grey squares of the main page (`src/ColourSquares.tsx`), starting on the main page's value.

The preview shows the selected panels with the new borders as they change.

## What it plans
For each side of each selected panel:
- **This plugin's line**: taken away and drawn again with the new width and colour. When the line runs on past the panel, only the stretch along this panel changes: `takeStretch` from [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]] plans the rest again in its old style.
- **A template border or the user's line**: a white mark over the whole border along the side (`coverStretch`), then a black line of the new width and colour on the border's middle, from the outer edge of one adjoining side to the outer edge of the other, so the corners stay closed.
- The new lines of one panel meet at its corners with flat ends, as Split's lines do today.

## What it refuses
- No panel selected: "Select a panel on the main page first."
- A side whose border is also the border of the panel next to it, with no gap: it is restyled for both panels, and the message line says "One side is shared with the panel next to it, so it changes for both."
- A panel with more than four sides whose borders are not all this plugin's lines: "This panel does not have four straight sides, so only the lines Comic Panels drew can change." Its own lines still change.
- A width and colour equal to every side's present ones: nothing is planned, and the message line says "The borders already have this width and colour."

## Assumptions the owner can overrule
- The change applies to all four sides of each selected panel. Choosing one side is not offered.
- On a template border, the new black line lies on the old border's middle, as `continuation` places a line today. A new width narrower than the old border is fine: the white mark goes in first and covers the old border fully.
- The four greys of the Supernote's pen are the only colours (black, dark grey, light grey; white is for marks).

## Definition of Done
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0040"): four own sides of 0.5 restyled to 1.0 take away four lines and plan four of the new width; a joined outer line along three panels keeps its ends in the old style; a template panel gets four white marks and four black lines of the new width and colour; a shared side with no gap is restyled once, with its sentence; nothing is planned when nothing changes.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`: a template border 9 px wide restyled to a 4 px dark grey line shows no black template pixel beside the new line, and the four corners are closed (no page pixel white between two new lines at a corner).
- [x] Screen tests against the stand-in Supernote: Border style shows the two rows starting on the main page's values; changing them redraws the preview; ‹ plans the change; Draw receives the lines with the new pen width and colour.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner: restyle one panel this plugin drew and one template panel to Dark grey at 1.0, then Draw. Both look alike on the note, with no trace of the old border.

## Notes
- Files: `src/EditPage.tsx`, `src/edits.ts`, `src/plan.ts`, tests.
- Supernote Layer Tools has a tool that restyles drawing already on a page by deleting and inserting it (its FEAT-0002, not run on a Supernote). Its code is the owner's; the rules on whose code may be used are in [[FEAT-0001-Comic-Panels-First-Version]], "What exists already".
- Risk scan: no trigger applies.

## Outcome
Built on 2026-12-20; not yet seen on the tablet. Border style on the Edit page shows a Border width row and a Border colour row, starting on the main page's values. It gives the four sides of each selected panel the chosen width and colour. This plugin's lines are taken away and drawn again; when a line runs on past the panel, the rest keeps its old style. A border of the template or of the user's drawing is covered with white and a new line is drawn on its middle. The new lines reach each other's outer edge, so the corners stay closed. A side shared with the panel next to it is restyled once, with its sentence. When every side already has the chosen style, nothing is planned and the page says so.

Code: `planStyle` in `src/edits.ts`, the rows in `src/EditPage.tsx`, the sentences in `src/plan.ts`.

Evidence, from `npx jest -t "TASK-003[89]|TASK-0040" --verbose` and the full run:
- edits.test, describe "TASK-0040": "four sides of this plugin at 0.5 restyled to 1.0 take the four lines away and plan four of the new width and colour", "a line of this plugin along three panels keeps its two ends in the old style", "a panel of the user's lines gets four white marks and four black lines of the new width and colour", "a side shared with the panel next to it, with no gap, gets one new line, with its sentence", "nothing is planned when every side already has this width and colour", all passing.
- whiteMarks.test: "no black pixel of the old border is left, and the four corners are closed", for a 9 px template border restyled to a 4 px dark grey line, passing.
- screen.test: "Border style shows its two rows on the main page's values; a change redraws the preview; ‹ plans it, and Draw gets the new width and colour", passing. Its log line reads "CPTIME edit preview: border style 1152 units, colour 157, 1 panel, 4 black lines, 0 white marks, 4 taken away".
- `npm test`: 26 suites, 637 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. The six `cmp` checks find the shared files the same.

Readings chosen: a template side always counts as different from the chosen style, since its width is measured and not a pen size. When any side differs, all four sides are drawn again, so the panel's corners join. On a panel with slanted sides, this plugin's sides are drawn again from end to end. A panel that does not have four straight sides has only this plugin's lines along it restyled, with its sentence. The tablet check is still open.
