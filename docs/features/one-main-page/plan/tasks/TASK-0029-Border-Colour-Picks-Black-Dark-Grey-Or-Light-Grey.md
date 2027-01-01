---
type: "[[task]]"
id: TASK-0029
title: "Border colour picks black, dark grey or light grey"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after 0.0.11 was installed, about version 0.0.10"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]", "[[TASK-0015-Border-Width-Picks-From-A-Drop-Down]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Border colour picks black, dark grey or light grey

After this task, the main page has a Border colour row, a drop-down with Black, Dark grey and Light grey. The black lines of every split and merge planned after that are drawn in the chosen colour.

> [!note] Reported — 2026-12-20, after 0.0.11 was installed, about version 0.0.10
> Five points:
> - The upright lines of a merge lie about a pixel beside the borders they should meet.
> - A page without panels shows nothing. Required: the outline of the page, and a dashed line round the area inside the margins, which can then be selected.
> - Required: the margins are set on the main page.
> - Required: a choice of border colour.
> - Required: more and finer sizes for the gap between panels, and perhaps one size for horizontal and another for vertical gaps.

This task answers the fourth point.

## Today
- Every new border is black. `BORDER_PEN_COLOR` is 0 in `src/plan.ts`, and `blackLine` in `src/edits.ts` gives every planned black line that colour. White marks use 254 (`WHITE_PEN`).
- `PEN_COLOR` in `src/supernote.ts` already lists the four colours the Supernote takes: black 0, dark grey 157, light grey 201, white 254. The plugin docs (Geometry type, `penColor`) give the same four codes.
- The Border width row says "Borders are black." (`ROW_DESCRIPTIONS.width`).
- The picture shows planned black lines in `#000000` (`src/PlannedLines.tsx`).

## What changes
Assumptions the main session took; the owner can overrule them:
- A Border colour row on the main page, under Border width: the shared `DropDown`, used unchanged, with Black (0), Dark grey (157) and Light grey (201). White is left out, because white marks are white and the plugin tells its white marks from its borders by colour. It starts on Black each time the plugin opens and is kept while it runs, like Border width.
- The colour is fixed when a split or merge is planned, as the width is. Changing it does not recolour lines already planned or on the note.
- A split redraws a side this plugin drew in the chosen colour, as it does with the chosen width. A merge joins its new lines with this plugin's lines in a row, and the joined line keeps the colour of the old line it replaces, as it keeps that line's width (`joinPieces`). So this plugin's lines on the page need their colour read (`geometry.penColor`) into `OwnLine`.
- The picture shows planned lines in their colour: `#9d9d9d` for dark grey and `#c9c9c9` for light grey.
- The Border width row's description stops saying borders are black.

## Things checked that do not change
- A line of this plugin is a wall for the panel finder whatever its colour: the shared `wallKind` in `src/panels.ts` treats any tagged `cp` straight line as a wall unless it is white. So no shared file changes.
- Draw finds its own lines by tag and ends, and `findOwnLine` refuses only white ones, so grey lines are found.
- Clear never removes this plugin's lines; it goes by the tag, not the colour.

## Definition of Done
- [x] Unit tests: a split and a merge planned with dark grey give black lines with pen colour 157, white marks stay 254; a merge joined with an old black line keeps 0; the drop-down's choices are exactly Black, Dark grey and Light grey; the Border width description fits `ROW_DESCRIPTION_MAX`.
- [x] Screen tests against the stand-in Supernote: the row shows under Border width; choosing Light grey and splitting shows the planned lines in `#c9c9c9`; Draw passes 201 to the device.
- [~] Tablet check: the owner splits a panel in dark grey and another in light grey; after Draw both show in that grey on the note; opening the plugin again finds the grey panels and can split and merge them. Moved to TST-0010 step 94: the tests on the computer pass (`__tests__/colour.test.ts`); nobody has seen this on the Supernote yet.
- [x] The README and [[TST-0006-One-Main-Page-On-Device]] name the row.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Light grey is faint on the e-ink screen. Whether the template reader or the picture of the page still shows it clearly is only known on the tablet.
- Risk scan: no new package, path or environment variable. Light and dark grey lines are a new device behaviour this plugin relies on; they belong under [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] until the tablet check passes.

## Outcome
The main page has a Border colour row under Border width. It uses the shared drop-down and offers Black, Dark grey and Light grey (pen colours 0, 157 and 201). It starts on Black and is kept while the plugin runs, like Border width. The colour is fixed when a split or merge is planned (`LineOptions.penColor` in `src/edits.ts`). Split and Cut where I tap draw every new line, including a redrawn side this plugin drew, in that colour. White marks stay 254. A merge's closing lines take the chosen colour. A line that `joinPieces` joins with this plugin's old lines takes the colour of the longest old line, or else of the part of a taken line drawn again. This plugin's lines on the page carry their colour into `OwnLine.penColor`, read from `geometry.penColor` in `ownStraightLines` (`src/plan.ts`). The picture and the Split page's preview show planned lines in `#000000`, `#9d9d9d` or `#c9c9c9` (`PEN_COLOUR_ON_SCREEN`). The Border width description no longer says borders are black.

Evidence, 2026-12-20:
- `npm test`: "Test Suites: 23 passed, 23 total / Tests: 482 passed, 482 total".
- `__tests__/colour.test.ts` (6 tests): the choices are exactly Black, Dark grey and Light grey, and their values equal `PEN_COLOR` in `src/supernote.ts`. The width and colour descriptions fit `ROW_DESCRIPTION_MAX`. A Grid split, a Cut where I tap split and a template merge planned in dark grey give black lines of 157 and white marks of 254.
- `__tests__/draw.test.ts`, "the Border colour of new lines" (4 tests): a split in light grey lands on the stand-in note with pen colour 201. A dark grey panel is found, and a split takes its 4 lines away. A merge of dark grey panels planned in black draws 157, and a merge of black panels planned in dark grey keeps 0.
- `__tests__/screen.test.tsx`: the row lies between Border width and Gaps. Its list is Black, Dark grey and Light grey. After Light grey and a split, the planned lines are `#c9c9c9` in the Split page's preview and on the main page's picture, and Draw passes lines of pen colour 201.
- `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. `cmp` exits 0 for the six shared files.
- README: the "Border colour" bullet. [[TST-0006-One-Main-Page-On-Device]]: expect 1, and step and expect 11b.

Changed by [[TASK-0034-Border-Colour-Shows-Grey-Squares]] (2026-12-20): the drop-down is gone. The row shows three squares, each filled with its own grey (`#000000`, `#9d9d9d`, `#c9c9c9`, from `BORDER_COLOURS` in `src/plan.ts`), and a black frame marks the picked one (`src/ColourSquares.tsx`). Everything else above still holds; `BORDER_COLOUR_CHOICES` went with the drop-down.

The tablet check is not done. The note's line for [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] is not written; it is left to close-out.

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
