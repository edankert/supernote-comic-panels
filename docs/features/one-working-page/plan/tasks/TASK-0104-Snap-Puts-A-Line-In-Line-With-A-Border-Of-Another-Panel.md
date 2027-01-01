---
type: "[[task]]"
id: TASK-0104
title: "Snap puts a line in line with a border of another panel"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten on version 0.0.35, read 2026-12-27, comment 12", "Chat, 2026-12-27, after the review of the comments was read"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]", "[[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]]", "[[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Snap puts a line in line with a border of another panel

After this task, a line that the owner adds or moves near the height or the side of another panel's border goes exactly in line with it while Snap is on. Today Snap knows the middle of the gap beside another panel, but not a single border.

> [!note] Reported — handwritten on version 0.0.35, read on 2026-12-27
> - Comment 12: a line should snap to the lines beside it.

> [!note] Decided — 2026-12-27, after the review of the comments was read
> The review is approved. Changes to what the plugin does and how it is used come first in this project. Template saving, and a new layer for the drawing, are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35 (`lineSnapTargets` and its neighbours in `src/edits.ts`, from lines 2212, 2464, 4068 and 6971). A new line snaps within 24 px to the middle and the thirds of each panel it crosses, and to the middle of a gap beside a panel. A moved planned line also gets the other gaps of the page. A moved border on the page gets the middle and thirds of its two panels together, and gap middles.

## What changes
- A new line, a moved planned line and a moved border on the page also snap to a border of another panel. Either border of a gap counts, and so does an outer border.
- The distance is the same 24 px, and the nearest target wins.
- The band says what the line snapped to, as it does for the middle.
- With Snap off nothing changes.

## Definition of Done
- [~] Failing unit tests come first: a level and an upright line, new and moved, within 24 px of a border of another panel land in line with it; at 25 px they do not. Partly true: the 8 new tests in `__tests__/edits.test.ts` were run before the code and all 8 failed. The new tests in `lineAtPen.test.ts`, `requests.test.ts`, `whiteMarks.test.ts`, `plan.test.ts` and `helpTopics.test.ts` were written before the code too, but I did not run them before it, so I have not seen them fail.
- [x] Unit tests: with the middle of the panel and a border both in reach, the nearest one wins. With two at the same distance the answer is always the same one, and this note names it (see Outcome: the middle, then a third, then a gap, then a border, and between two borders the lower place).
- [x] Unit tests: a border of this plugin, of the template and of the user's own drawing each count. The borders of the panel being cut do not count.
- [x] The grey line that follows the pen shows the snapped place for a new line, as it does for the middle.
- [x] A line that would be refused at the snapped place goes where the pen was, as today. The grey line still shows the snapped place in that case, as it does today for the middle (it does not plan, so it cannot know the refusal).
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines: 300 seeds in 1576 s, 0 with a difference, 18 tests passed. The seeds add lines and move planned lines with Snap on and off, so the new places were in play. It started at 10:32:07 on 2026-12-27, after the last source edit (10:32:02).
- [x] `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note, and no press got slower. See Outcome.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. The sentence on Snap in "Add a Line" names borders of other panels.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: on a page with two columns and one level gap in the left one, add a level line in the right column a little beside the upper border of that gap, then beside its lower border.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [~] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass. Partly true: tsc, eslint, the `cmp` comparisons and validate-docs pass. `npm test` gave 66 suites with 1972 passed and 2 failed; both failures are in `__tests__/screen.test.tsx`, under "Page set-up (TASK-0065)", and come from TASK-0112 (they expect the sentence "Update this page is not offered: this page has a heading…", which the page no longer shows). They are not in code or tests of this task.

## Assumptions the owner can overrule
The review was approved. Everything more detailed than the decisions above is the main session's or the planner's reading.
1. "In line" means that a border of the new gap lies on the same line as the border of the other panel. So the two borders look like one line that goes on across the page. The other reading, the middle of the new gap on that border, would leave them half a gap apart.
2. Only straight level and upright borders are targets. A slanted border is none, and a slanted line that is moved snaps as today.
3. A border counts wherever it is on the page, not only beside the panel that is cut.
4. The end grips keep snapping to round angles only.

## Notes
- More targets lie close together now, on a page with many panels. The owner turns Snap off for a free place; watch in the walk whether he has to do that often.
- The pen preview asks for the targets while the pen moves, so they must come from the kept outlines.
- Files: `src/edits.ts`, `src/requests.ts`, `src/lineAtPen.ts`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
Done on 2026-12-27 in version 0.0.35 (not installed on a Supernote; the status stays `doing` until the owner has walked step 30 of TST-0010).

- **What changed.** `neighbourPlaces` in `src/edits.ts` (the scan `gapMiddles` made) now also returns the middle of every level or upright border of another panel, as one of a gap or alone. `snapTargets` takes the gap width of the new line and adds two places for each border: half the gap before it and half after it, so a border of the new gap lies on that border. The new kind is `'border'` (band: "The line is in line with a border of another panel."). `lineSnapTargets` passes the gap, so a new line, the grey line at the pen, a moved planned line and its grey line all get the places; for a moved planned line the borders of lines planned later count too, but the held line's own two borders do not. `snapMove` (a border moved on the page) passes the width of the gap it moves. No call into the device and nothing in Draw changed. `src/plan.ts` has the new band words, `src/helpTopics.ts` the Add a Line step (20 words), the README and TST-0010 (step 30) say it.
- **Which one wins at the same distance.** The list order decides, because `snapLine` takes the first of the nearest: the middle, then one third, two thirds, a gap, then the borders from the lower place to the higher. A place within 1 px of an earlier one is that earlier one.
- **A border counts** only on lines of cells at least twice as long as it is thick and at least 24 px long, so the edge of a narrow panel is not taken for a border. The cut panel's own borders lie on the lines the scan leaves out.
- **Readings I chose.** (1) The 24 px reach is measured from the pen's line to the place where the new gap's middle goes, as for every other place; that is the same as the distance from a border of the new gap to the other panel's border. (2) A panel with a slanted side that is cut gets no border places (its middle and thirds work as before). (3) A border on the page that is moved with a gap of 0 (one shared border) gets the border places for a gap of 0, which is the border itself. (4) The template's and the user's own borders are measured on cells (4 px) unless the template's ink allows a measure to the pixel; the test on a template with ink checks the pixel columns.
- **Tests.** `npm test`: 66 suites, 1974 tests, 1972 passed, 2 failed (TASK-0112, named above). `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` clean. `bash tools/scripts/validate-docs.sh` OK. `cmp` of every shared file: same.
- **speed:tablet**, three runs before and three after, the median of "shown" in ms (tablet is about 15 times as long). Before and after, rows that hold a line press: ruled template, first line 8.0 and 7.5, second line 7.8 and 7.7, third line 7.0 and 7.2, move the oldest line 12.1 and 11.3; the owner's page with a slanted cut, first line 22.6 and 22.2, move the oldest line 25.8 and 25.1; the owner's page, second line 3.2 and 3.0, third line 3.6 and 3.5, move the oldest line 7.9 and 7.7, move a level border on the page 32.8 and 30.9; seven cuts on a new page, upright line 8.2 and 7.7, a line after a slanted line 31.0 and 28.8. Across the 133 rows no row is slower by both 15 percent and 1 ms. One row looks slower: "first line in a panel" on the owner's page, 3.6 before and 4.3 after (the runs were 4.4, 3.6, 3.5 and 4.4, 4.3, 3.6), so the ranges overlap and I read it as noise. The full outputs are in the scratchpad of the session.
- **Sentences of `CLAUDE.md` that have to change** (in the paragraph that starts "A Supernote plugin"): "While Snap is on, a line snaps to the middle or a third of the panel or in line with the gap of a panel beside it; snapping changes only where the line lies, not what is planned for it." becomes "... or in line with the gap of a panel beside it, or in line with a border of another panel so that a border of the new gap lies on it; ...". No other sentence needs to change.
- **For the next tasks.** (a) Places multiply on a page with many panels: the grey line may jump between several places close together; the owner turns Snap off for a free place, and step 30 asks him whether he had to. (b) The grey line does not know a refusal, so it can show a border place at which the lift refuses and goes where the pen was. (c) A thin vertical stroke of the user's own drawing inside another panel counts as a border, the way it already counts for a gap.
