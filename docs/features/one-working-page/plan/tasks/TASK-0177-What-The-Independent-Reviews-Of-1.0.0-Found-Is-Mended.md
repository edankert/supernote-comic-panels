---
type: "[[task]]"
id: TASK-0177
title: "What the independent reviews of 1.0.0 found is mended"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Six independent reviews of commit 6354d0d, 2026-12-30"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0173-A-Border-Moves-With-Several-Panels-On-One-Side]]", "[[TASK-0143-The-Last-Settings-Come-Back]]", "[[TASK-0175-Clear-Drawing-Says-When-It-Leaves-Partly-Erased-Strokes]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# What the independent reviews of 1.0.0 found is mended

## What was found
Six reviewers looked at the plugin before release 1.0.0. None found a way to lose the user's drawing, or to remove a page without proof. These faults are to be mended before the release:

1. **A moved border can push one panel over another.** One wide panel lies above three, and the middle one of the three starts lower. Dragging the wide panel's lower border down by 140 px plans the move with no refusal, and the panel then lies over the middle one. `borderRun` skips a facing panel more than 12 px off the line, and `planMoveRun` checks only the smallest size and the page edge. The move of an ordinary outer border is refused there with "it would run into another panel".
2. **The values for new pages can be lost.** When the settings file cannot be read once, and the user then taps Snap or changes a value, the plugin writes the defaults over everything saved (`changed` in `src/settings.ts`).
3. **Draw can delete a selection it could not read.** When `resizeLassoRect` is refused, `placeSticker` in `src/supernote.ts` deletes what the lasso holds without looking at it.
4. **A line with no number is deleted by its place in the list** (`takeOldLines`). The two orders can differ, so another item could go.
5. **A Draw that only deletes skips the check that the page is still open** (`turnedAway` before the file way deletes).
6. **"Clear drawing" does not count partly erased strokes on a layer that holds nothing else** while other layers are listed.
7. **Five checks have no test:** the refusal to slant beside a slanted side (`slantedBeside`), the refusal of a slant that runs into another panel (`runsInto` in `planSlantRun`), reading the panels beside a change again (`nearPanelAfter` in `src/cutOutlines.ts`), the two throws for a space closed off on the cells (`stateFinder`, `selectedAt`), and a test in `__tests__/templateRun.test.ts` that skips items that were never sent.

8. **Three criteria of FEAT-0009 have no test** (asked for while the task was under way): "the note changes only at Draw", "the picture and the rows do not jump when the tool changes", and "a page with scribbles and one stray line opens with the area inside the margins selected, and Vertical line and one tap make two panels".

## Done when
- [x] Points 1 to 6 each have a test that fails first, and are mended. Each new test was run without its mend and failed. The tests are in `__tests__/runBorder.test.ts` (1), `__tests__/settings.test.ts` (2), `__tests__/draw.test.ts` (3 to 5, six tests) and `__tests__/screen.test.tsx` (6).
- [x] For point 1: every shape, level and upright, for lines of the plugin, of the user and of a template, on cells and on outlines. A move that is refused changes nothing and says why. Moves that were right before are planned as before. `runBorder.test.ts`, "a run does not move over a panel that stays".
- [x] For point 2: what is saved stays when a read fails, and the user's pick is still used in this opening. A file that is not there or holds bad text still gives the defaults. `settings.test.ts`.
- [x] For points 3 to 5: when it cannot be proven what would go, nothing is deleted, and the user is told as at other stops of Draw. `draw.test.ts`, "nothing is deleted that cannot be proven to be what Draw meant".
- [x] Each check of point 7 has a test that fails when the check is taken away. Seen by taking each away: `slantedBeside` and `runsInto` (`runSlant.test.ts`), `nearPanelAfter` (seed 10 in the random plans), the two throws in `stateFinder` and the two in `selectedAt` (`closedAgain.test.ts`), and the items never sent (`templateRun.test.ts`). One throw alone of a pair cannot be caught: a space that the first one catches is caught by the second too.
- [x] Point 8, three tests: the note changes only at Draw (`__tests__/noteOnlyAtDraw.test.tsx`, which failed with a write put into a tap), the picture and the rows keep their place when the tool changes (`screen.test.tsx`, three window sizes), and the page with scribbles and one stray line (`screen.test.tsx`).
- [x] `npm test`, `npm run both-ways` once, `npx tsc --noEmit` and eslint pass. 4188 tests in 162 suites in 59 s; both-ways 300 plans in 165 s with no difference; tsc is clean; eslint has no error outside `tools/cockpit` and 5 warnings.

## Outcome

A border that would lie over another panel is now refused with "The border cannot go there: it would run into another panel."

Saved values are no longer written over with the defaults when the settings file cannot be read.

Draw deletes nothing when it cannot prove what would go, and Clear drawing counts every partly erased stroke it leaves.

The tests of point 8 found two faults, and both are mended. After a line cut a page that held a stray line of the user's, Select all left out the panel with that line in it. The band now stays two lines high when a line button is on, so the picture no longer moves down on a Nomad: its sentence is shorter, and under a warning it says only what the line will cut.

The test of "the note changes only at Draw" allows two saves of the note: the one at the opening, and one more when "Clear drawing" reads the page. A save writes what the user already sees and changes no page.

The test of the places cannot measure how wide the Supernote's letters really are, or how it wraps a sentence: it counts each letter as 0.55 of the font size. A warning longer than one line still makes the band higher while a line button is on. Nothing here was tried on a Supernote.

All checks passed again on main after the merge, on 2026-12-30: `npm test` 4188 of 4188 in 162 suites, `tsc` clean, eslint with no error and 5 warnings, and the shared files identical (`cmp`).
