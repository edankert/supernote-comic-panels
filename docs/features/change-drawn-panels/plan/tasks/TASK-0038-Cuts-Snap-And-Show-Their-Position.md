---
type: "[[task]]"
id: TASK-0038
title: "Manual cuts snap to halves, thirds, other gaps and set angles, and show their position"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
parent: "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0041-Move-Border-With-The-Panel-Across-Following]]"]
related: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]", "[[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
superseded_by: "[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]"
---

# Manual cuts snap to halves, thirds, other gaps and set angles, and show their position

Superseded by [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]] ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]). Kept: snapping to the middle, thirds, gaps and set angles, and steps of 4 px. Changed: the place is measured from the edge of the page, and an angle is shown too. Its rows on the Split page go with that page.

After this task, a Manual cut on the Split page lands exactly where the user means it to. A cut tapped near the middle or a third of the panel, or near the gap of a panel beside it, snaps there. A dragged end snaps the slant to set angles. The selected cut's position shows as a number in pixels, with − and + to move it. This is item 7 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] (accepted 2026-12-20, see [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]). A pen tap on e-ink is less exact than a mouse, so snapping matters more here than in Clip Studio Paint.

## Today
- A tap on the preview adds a cut through that point (`tapShare`, `addCut` in `src/edits.ts`). Nothing snaps.
- Dragging a handle moves one end along the border (`moveCutEnd`, `moveCut`). An end dragged within `SNAP_STRAIGHT_PX` (8 px) of straight makes the cut straight again; no other angle snaps.
- The message line names the selected cut ("Cut 2 is selected. Remove cut takes it away.", `cutSelectedLine`). Its position is not shown.

## Where it lives on screen
On the Split page, Manual only. Two new rows under Direction:
- **Snap**: On or Off, two buttons, starting on On. Its description: "Cuts land on the middle, the thirds and the gaps of panels beside it." The choice is kept while the plugin runs.
- **Position**: for the selected cut, its place as page pixels from the panel's inner left edge (side by side) or inner top edge (one above the other) to the middle of the cut's gap, such as "412 px", with − and + on either side. Each press moves the cut 4 px. For a slanted cut the row becomes two rows, "Top end" and "Bottom end" (or "Left end" and "Right end"), one per end. With no cut selected, the row shows "–" and its buttons are off.

## What it does
- **Snap targets for a straight cut**, in page pixels along the panel: the middle, one third and two thirds of the panel, measured between the inner edges of its borders; and the middle of every gap of another panel that runs the same way and lies beyond the panel's sides, on the walls of the page with the plan (`wallsWithPlan`), so a new gap lines up with a gap already on the page.
- A tap or a released drag within `SNAP_REACH_PX` (24 page pixels, new) of a target lands on the nearest target. With Snap off, nothing snaps.
- **Snap targets for a slant**: while an end is dragged, the angle between the cut and straight snaps to 15°, 30° and 45° when within 3°. The other end stays where it is. Straight (0°) keeps today's `SNAP_STRAIGHT_PX`.
- **− and +** move the selected straight cut by 4 px, or the one end for a slanted cut. They follow the same rules as a drag: a press that would break a rule (`cutsProblem`) does nothing and the message line says why, with today's `cutProblemLine` sentences.
- A snapped cut shows its target in the message line: "Cut 2 is selected, at one third." or "Cut 2 is selected, in line with the gap beside it."
- The snapping is a pure function (`snapCut` in `src/edits.ts`), so Move border ([[TASK-0041-Move-Border-With-The-Panel-Across-Following]]) and New panel ([[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]) can use it.

## What it refuses
Nothing new. A snap never puts a cut where `cutsProblem` would refuse it: when the nearest target breaks a rule, the cut stays where it was tapped.

## Assumptions the owner can overrule
- Targets are the middle and the thirds, not quarters; Clip Studio Paint has no such targets and REF-0001 named halves and thirds.
- The reach is 24 page pixels, the same as `MIN_PANEL_PX`.
- Angles snap in steps of 15° up to 45°.
- Position is counted from the panel's inner edge, not from the page edge, because the user thinks in the panel.
- Grid and Layout do not snap; they place their cuts evenly already.

## Definition of Done
- [x] Unit tests (`__tests__/edits.test.ts`, describe "TASK-0038"): a tap 10 px from one third lands on one third; a tap 30 px from it does not snap; a tap near the gap of a panel beside it lands so the two gaps' middles are equal; with Snap off nothing snaps; a slant of 14° snaps to 15° and one of 20° does not; − and + move a straight cut by 4 px and one end of a slanted cut by 4 px; a press that would bring a cut within 24 px plus the gap of another is refused with today's sentence; a target that breaks a rule is skipped.
- [x] Pixel test in the style of `__tests__/whiteMarks.test.ts`: a panel beside one whose gap is at x 960; a cut tapped at x 950 snaps, and the new gap's black lines cover the same pixel columns as the gap beside it (by `coversPixel`).
- [x] Unit tests (`__tests__/plan.test.ts`): the Snap and Position rows' names and descriptions fit `ROW_DESCRIPTION_MAX`; the message line for a snapped cut.
- [x] Screen tests against the stand-in Supernote: Manual shows Snap and Position; a tap near the middle shows "Cut 1 is selected, in the middle." and Position shows half the panel's inner width in px; + moves the cut and the preview shows it; Snap Off leaves a tap where it was.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.
- [x] One CPTIME log line per planned change of this kind, naming what it planned (lines taken away, white marks, new lines), as `splitPreviewLogLine` does for a split.
- [x] The README, `CLAUDE.md` ("Project-specific notes", the paragraph on what Split and Merge plan; the Draw safety sentences unchanged) and [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] describe the change as built.
- [ ] Tablet check with the owner: tap near the middle of a panel with Manual; the cut lands in the middle. Tap near the line of a gap in the panel beside it; the two gaps line up on the note after Draw. Move a cut with + three times; it moves 12 px.

## Steps
1. `snapCut` and its tests.
2. The Snap and Position rows on the Split page.
3. The angle snap on a drag.
4. Notes and the log line.

## Notes
- Files: `src/edits.ts`, `src/SplitPage.tsx`, `src/plan.ts`, tests. No shared file.
- It changes Manual's code that [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]] built; that task keeps its status.
- Risk scan: no trigger applies.

## Outcome
Built on 2026-12-20; not yet seen on the tablet. On the Split page, Manual now has a Snap row (On or Off) and a Position row. While Snap is on, a tapped cut lands on the middle or a third of the panel, or in line with the gap of a panel beside it, when the tap is within 24 px of it (`SNAP_REACH_PX`); a dragged end of a slanted cut snaps to the next 15 degrees. The Position row shows where the selected cut lies, counted in px from the inner edge of the panel's border, and its − and + move the cut 4 px. A slanted cut shows one Position row per end. The message line names where the cut snapped, for example "Cut 1 is selected, in the middle.", and the device log line of the cut says "(snapped in the middle)".

Code: `snapTargets`, `snapCut`, `snapEndAngle`, `cutPosition` and `nudgeCut` in `src/edits.ts`; the two rows in `src/SplitPage.tsx`; their names, descriptions and sentences in `src/plan.ts`.

Evidence, from `npx jest -t "TASK-003[89]|TASK-0040" --verbose` and the full run:
- edits.test, describe "TASK-0038": "a tap 10 px from one third lands on one third; a tap 30 px from it does not snap", "a slant of 14 degrees snaps to 15, one of 20 does not", "− and + move a straight cut 4 px, and one end of a slanted cut 4 px", "a press that would bring a cut within 24 px plus the gap of another is refused", "a target that breaks a rule is skipped", all passing.
- whiteMarks.test: "a cut tapped at x 950 lands on x 960, and its black lines cover the same pixel columns as the borders of the gap above", passing.
- plan.test: "the Snap and Position rows have names, and descriptions that fit", "the message line names where a snapped cut lies", "the log line of a cut names where it snapped", passing.
- screen.test: "Manual shows Snap and Position; a tap near the middle snaps there, + moves the cut 4 px, and Snap Off leaves a tap where it is", passing.
- `npm test`: 26 suites, 637 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` exit 0. The six `cmp` checks find the shared files the same.

Readings chosen: the snap reach is 24 px, measured along the panel side; a target that would break a cut rule is skipped, so the cut stays where it was tapped; with Snap off the page does not call `snapCut` at all. The tablet check is still open.
