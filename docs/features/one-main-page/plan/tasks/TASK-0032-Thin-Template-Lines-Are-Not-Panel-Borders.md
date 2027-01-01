---
type: "[[task]]"
id: TASK-0032
title: "Ruled, dotted and grid templates count as an empty page: template lines thinner than 4 px or shorter than 48 px are no longer panel borders"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Cockpit, 2026-12-20, answer on ISS-0003 (recorded in comic-panels TASK-0021, \"Decision record\")", "Chat, 2026-12-20, answering two open questions"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]", "[[TASK-0031-Border-Width-Offers-Same-As-The-Template]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0008-Read-The-Template-In-Native-Code]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Ruled, dotted and grid templates count as an empty page: template lines thinner than 4 px or shorter than 48 px are no longer panel borders

After this task, a page whose template is ruled, dotted or a grid counts as a page with no panels. The main page shows the dashed rectangle at the margins, and a tap inside it selects the page inside the margins, so a comic can be started there. A panel template with borders 4 px or thicker keeps its panels. The same rule goes into Composition Guides and Perspective Guides, because the three plugins find panels with the same shared code. This task builds rule R1 of [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]], as designed there ("The designed rule (R1)"); it does not redesign it.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-20 (user:owner)
> 1. Which template lines count as panel borders, so that a ruled, dotted or grid page counts as empty (ISS-0003)? Decided: rule R1. Template ink counts from 4 px thick and 48 px long. Panel templates with thinner borders lose their panels, and three plugins change together.
> 2. Is a panel template with borders under 4 px in use, or one made from 3 px panels with Layer Tools? Decided: no, so R1 does no harm here.

An earlier answer, of the same day, sets the limit the rule must keep: it must work the same in the other plugins, and it must not depend on `userData` (the hidden tag text each element carries; the Supernote hands each plugin only its own).

## The rule
- **Template ink.** A dark pixel of the template picture (the pixels `isInkPixel` in `src/pixels.ts` already finds) counts as a wall only when the dark run through it is at least 4 px across in one direction and at least 48 px long in the other. One pass gives each dark pixel the length of its level run (along its row), and one pass the length of its upright run (along its column). The pixel stays when the shorter run is at least 4 px and the longer at least 48 px. The 4 px cells (`CELL`) are then built from the pixels that stay, as today.
- **Two named constants.** The 4 and the 48 are two exported constants in the shared `src/pixels.ts`, for example `TEMPLATE_WALL_MIN_THICKNESS_PX = 4` and `TEMPLATE_WALL_MIN_LENGTH_PX = 48`. Each repo's `InkCells.kt` holds the same two numbers under the same names, with a comment naming `src/pixels.ts`. The owner has sent no screenshots of his ruled, dotted and grid pages yet, so the tablet step below checks the two numbers on his real pages. Changing them must be a change of two numbers in each of the three repos.
- **Lines on ticked layers do not change.** A dark straight line on a ticked layer is a wall at any width. A white stroke clears walls. A freehand stroke is never a wall. So this plugin's 3 px lines (Border width 0.2) and a user's Smart Straight Line stay walls. The test applies to the template picture only.
- **This plugin's own pixels for borders stay unfiltered.** The template's pixels read one per cell (cell 1) for `trueBorder` and the border measure (`src/inkPixels.ts`, the native call `inkMapFromPng(path, 1)` in `src/supernote.ts`) keep every dark pixel. Only the map of walls, at `CELL`, is filtered.

## Where the rule lives
- **Shared, byte-identical in three repos:** `src/pixels.ts`. The pure filter and the two constants go here, and the JavaScript fallback reader uses it (`inkMapFromRaw`, `inkMapRows`). `src/panels.ts` changes only if the filter cannot be reached without it.
- **Per repo, the same change by hand:** `android/app/src/main/java/com/comicpanels/InkCells.kt`, called from `TemplateDecoderModule.kt`. The three `InkCells.kt` differ today only in the package line and the task number in one comment. Keep it that way.
- **Comic Panels only:** `src/supernote.ts`, where the fallback reads at cell 1 and pools to `CELL` (`poolCells`). The filter goes between the read and the pooling, and the unfiltered cell-1 map is kept for `trueBorder`.
- **Where to look first.** Both readers work in bands of 64 rows today: `TemplateDecoderModule.decode` calls `InkCells.packRows` per band, and `inkMapRows` yields every 64 rows for the progress bar. An upright run of 48 px crosses bands. So the filter needs the whole picture's dark pixels, at one bit per pixel (about 600 KB for 1920 x 2560), or a run count per column carried from band to band. The same native method serves the cell-1 call and the `CELL` call, so the Kotlin side must filter the second and not the first.

## Definition of Done
- [x] **Unit tests first.** The tests below are written and fail before the rule is built. Each uses a synthetic template picture built in the test (RGBA pixels, page 1404 x 1872 or 1920 x 2560). Each asks two things: which cells are walls, and what a tap in the middle finds (`findPanel` and `emptyPagePanel`). Run with `npx jest`; the file name is the implementer's choice.
  - [x] A panel template with borders 8 px and 9 px thick: the same panels are found as today, and the walls' cells under the borders are unchanged.
  - [x] A ruled page (lines 1 px and 2 px, black and dark grey, every 32 to 40 px): no walls; the page counts as empty; the dashed rectangle of [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] shows (`emptyPageArea` is not null); a tap inside the margins selects the page inside the margins.
  - [x] A dotted page (dots 2 px and 6 px across): no walls; the same three answers as the ruled page.
  - [x] A grid page (lines 1 px): no walls; the same three answers. A tap outside the margins selects nothing.
  - [x] A ruled page with 4 px rulings: the rulings stay walls, so a tap finds the strip between two rulings, as today.
  - [x] Grey, smoothed edges at the threshold: a border 4 px dark with grey edge pixels stays a wall; a line 3 px dark with grey edges is dropped; a dark run 47 px long is dropped and 48 px stays. Grey here means pixels lighter than the ink threshold of `isInkPixel`.
  - [x] This plugin's 3 px lines on a ticked layer, over a ruled template: they stay walls, so the panels they close are found.
  - [x] A blank page: no walls and an empty page, as today.
  - [x] The cell-1 pixels used by `trueBorder` still hold a thin ruling, and a split of a template panel with 8 px and 9 px borders plans the same lines and marks as before (`__tests__/whiteMarks.test.ts` still passes unchanged).
- [x] **Kotlin and JavaScript agree.** `android/app/src/test/java/com/comicpanels/InkCellsTest.kt` gets the same cases for the filter (at least the 47 and 48 px runs, the 3 and 4 px widths, a dot and a 9 px border), and the shared fixture `android/app/src/test/resources/ink-fixture.txt` gets a picture with thin and thick ink, so a JavaScript test fails if the two readers give different walls. `cd android && ./gradlew :app:testDebugUnitTest` passes.
- [x] **Clear on a ruled page.** A screen or plan test: on a ruled page, a tap selects the page inside the margins, and Clear drawing on it counts the user's own drawing inside the margins and nothing else. The count the main page shows is the count Draw checks again. The rulings are never counted, because they are template pixels and not elements. Clear never removes this plugin's lines or white marks, white strokes, pictures, text, headings or links (CLAUDE.md, "Clear removes the user's own drawing").
- [x] **Timing in the log.** The template read writes how long the filter took, on its own line, for the native reader and for the JavaScript fallback, with the prefix `CPTIME` (for example `CPTIME template walls: native 1404x1872, 38 ms`). A unit test checks the text of both lines.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass. `cmp` finds the six shared files identical with supernote-composition-guides, and `src/pixels.ts` and `src/panels.ts` identical with supernote-perspective-guides. 2026-12-30: `npm test` 4110 of 4110, `tsc` clean, eslint no errors (5 warnings); the shared files are identical with supernote-perspective-guides. The composition guides repository has since merged into it.
- [x] The notes say the new rule: [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] ("An empty page" and open question 2), [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] ("When it shows"), and the README if it describes which lines count. supernote-plugins-common REF-0012 ("Walls") gets the template rule too, since all three plugins follow it. Checked 2026-12-30: FEAT-0004 ("An empty page" and question 2), TASK-0027 and supernote-plugins-common REF-0012 "Walls" say the rule.
- [~] The sibling tasks are done: supernote-composition-guides TASK-0031 and supernote-perspective-guides TASK-0118 (the shared file copied, `InkCells.kt` changed the same way, their tests pass). supernote-composition-guides merged into supernote-perspective-guides on 2026-12-22; TASK-0118 there is `done`.
- [~] **On the tablet, with the owner.** After `npm run install:device` (tell the owner the new version), on a copy of a note, on each of his own ruled, dotted and grid pages: the main page shows the dashed rectangle, and a tap inside it selects the page inside the margins. On the Sketchbook panel template (borders 8 to 9 px) the panels are found as before. The `CPTIME` lines give the time of the template read; a first read stays about a second with the native reader. If a page shows a ruling as a wall, or a panel border is lost, read its line widths from a screenshot and change the two constants; record the numbers here. Moved to TST-0010 step 97: the tests on the computer pass (`__tests__/templateWalls.test.ts`); nobody has seen this on the Supernote yet.

## Notes
- **Accepted:** a panel template with borders under 4 px loses its panels, and Layer Tools' "Create template" from 3 px panels (Border width 0.2) gives a template with no panels. Neither is in use ([[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]], "Risks found", points 1 and 2).
- **What else changes for a user:** text on a panel template drops out when its strokes are shorter than 48 px. A grid with heavier lines every few squares keeps those lines if they are 4 px or thicker, so the heavy squares become panels. On a ruled page Clear drawing offers the page inside the margins where it offered one strip, so its count is larger.
- **The other two repos:** supernote-composition-guides TASK-0031 under its FEAT-0002 ("Pick a panel on the page"), and supernote-perspective-guides TASK-0118 under its FEAT-0009 ("Panel edges from several layers"). Their test commands are `npm test` and `cd android && ./gradlew :app:testDebugUnitTest`. Perspective Guides also pins a hash of `src/pixels.ts` in `__tests__/shared-files.test.ts`, which the copy must update. Its `npm run build:plugin` raises the version; no build or install is part of planning.
- **Phase:** FEAT-0004 has no phase, and no future-phase work is needed.
- **Risk scan:** one trigger applies, a longer first read of the template (two passes over the picture; about a second more in the JavaScript fallback, a small amount in Kotlin; once per template, then cached). The timing lines above measure it. The other hazard is that the two numbers do not fit the owner's real templates: [[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]. No new package, path, setting or environment variable.
- **Impact:** no `REQ-*` or `ADR-*` exists. FEAT-0004's acceptance line "On an empty page, one tap selects the page inside the margin" now also holds on a ruled, dotted or grid page; it is widened, not contradicted.

## Outcome
What changed for the person using the plugin: on a page whose template is ruled, dotted or a grid, the main page now shows the dashed rectangle at the margins, and a tap inside it selects the page inside the margins, so a comic can be started there. Template borders 4 px or thicker are still panel borders, and lines on ticked layers count at any width. Clear drawing on such a page now offers the page inside the margins, where it offered one strip.

How it is built:
- `src/pixels.ts` (shared) has the two limits, `TEMPLATE_WALL_MIN_THICKNESS_PX = 4` and `TEMPLATE_WALL_MIN_LENGTH_PX = 48`, and `templateWallPixels` and `templateWalls`. They take the template's ink one cell per pixel and give the walls in 4 px cells. `inkMapRows` and `inkMapFromRaw` are unchanged and still give every ink pixel.
- `InkCells.kt` has the same two constants and the same filter (`inkRows`, `wallPixels`, `packWalls`). `TemplateDecoderModule.kt` filters only when the cell is above 1: the cell-1 call that `trueBorder` reads stays unfiltered. For the walls it first keeps the whole picture's ink, one byte per pixel, because an upright run of 48 px crosses the 64-row bands. It answers `wallMs`, the filter's time.
- `src/supernote.ts`: the JavaScript fallback reads at cell 1, keeps those pixels whole for `trueBorder`, and builds the walls with `templateWalls`. A native answer without `wallMs` (a module built before this task) is refused, and the JavaScript read runs instead. Both readers log `CPTIME template walls: native 1404x1872, 38 ms` or `... JavaScript ...` (`templateWallsLine` in `src/plan.ts`).

Reading chosen: "The pixel stays when the shorter run is at least 4 px and the longer at least 48 px", taken word for word, keeps one pixel where two 1 px grid lines cross, because both runs through that pixel are long. That leaves a wall cell at every crossing, and the grid page would not count as empty, which this note's grid test and ISS-0003 ("Thin grid lines drop out") require. So the thickness is counted among the pixels of long runs only. A pixel stays when its level run is at least 48 px and the pixels above and below it with level runs that long make a run at least 4 px high, or the same with rows and columns swapped. For a straight bar this gives the same answer as the literal rule.

Evidence:
- `npx jest __tests__/templateWalls.test.ts`: 18 passed. With the two limits set to 1 (no filter), 11 of the 18 fail and the 7 that describe unchanged pages pass, so the tests fail without the rule.
- `npm test`: 25 suites, 553 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` print nothing.
- `cd android && ./gradlew :app:testDebugUnitTest`: BUILD SUCCESSFUL, `InkCellsTest` 15 tests, 0 failures. The shared `ink-fixture.txt` now has a fourth line, the walls, which both readers must give.
- In Node on a computer, `templateWalls` takes about 30 ms for a 1920 x 2560 ruled or grid page. The tablet's JavaScript engine has no JIT, so the fallback will be slower there; the `CPTIME template walls` line measures it.

Not done here:
- `src/pixels.ts` now differs from supernote-perspective-guides, whose TASK-0118 was held back (a release in flight there). `src/panels.ts` is unchanged and still identical.
- supernote-plugins-common REF-0012 ("Walls") does not have the template rule yet: that repo was outside this session.
- The tablet step.

A side effect to know: a slanted template border drops out when it is more than about 10 degrees off upright or level (for an 8 px border), because its runs along the rows and the columns are both shorter than 48 px. Whether any of the owner's templates has such borders is not known; the tablet step would show it.

## Handoff
The current handoff is in [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], which is now the focus task. This task keeps its own record of what it set aside and of the decisions.

**Approaches set aside by this task.**
- The literal wording of rule R1, "the shorter run at least 4 px and the longer at least 48 px" for every dark pixel. It keeps a pixel where two 1 px grid lines cross, so a grid page would not count as empty. The thickness is counted among pixels of long runs only (see Outcome).
- Filtering the cell-1 pixels as well. `trueBorder` and the border measure need the thin lines, so only the map of walls is filtered.
- Reading the template in bands of 64 rows for the filter. An upright run of 48 px crosses a band, so the native reader keeps the whole picture's ink first.
- Reusing the shared `PanelPicker` for the main page (TASK-0035). The main page takes only `TitleBar`, `ListWindow`, `SettingRow` and `Tick` from it, because the file is shared and must stay byte-identical.
- The square-end model of white marks (TASK-0021). The Supernote draws round ends, so marks are placed pixel by pixel.

**Decisions recorded elsewhere.** The R1 decision and the two answers it came with are at the top of this note and in the Decision record of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]. The requests after 0.0.12 (the page edge on every page, colour squares, settings beside the picture, Manual cuts) are in [[FEAT-0004-One-Main-Page-With-Split-And-Merge]]. The decisions on the ten items of the comparison with Clip Studio Paint are in [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]].

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
