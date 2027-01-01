---
type: "[[task]]"
id: TASK-0217
title: "The old planner goes and npm test fits its time limit"
status: doing
phase: "[[PHASE-0002]]"
owner: agent:claude
created: 2027-01-01
updated: 2027-01-01
source: ["TASK-0184, TASK-0198 and TASK-0199, parts put off until after the release"]
parent: "[[ISS-0011-Unused-Planner-Code-Stays-And-Npm-Test-Takes-Longer-Than-Its-Limit]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]", "[[TASK-0198-Layer-Lays-All-Its-Lines-Anew-At-Every-Draw]]", "[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The old planner goes and npm test fits its time limit

The code nothing uses any more is taken out, and `npm test` takes at most 60 s. Both were put off on 2027-01-01 until after the release, which the owner knows of. The parent is an issue and not FEAT-0017, since a feature cannot close with a task in `backlog`.

## Definition of Done
- [ ] The code that planned white marks and pieces is gone where nothing uses it (TASK-0199, step 6), with its tests; what the app still takes from those files stays.
- [ ] The code that patched lines with "Layer" is gone where nothing uses it (TASK-0198: `layerLines`, `whiteAfresh`, the laying in `coverWork`, the whole-layer relay in `drawPlan`).
- [ ] The unused code of "Add an empty page" is gone (TASK-0209, "Left unused, for the clean-up").
- [ ] `npm test` takes at most 60 s on a Mac that is not busy, and no check was taken away to win time. Measured on 2027-01-01: 82 s.

## Progress on 2027-01-01 (first part only, no box is met)

Twenty-one test files changed so that their checks of code the app still runs need the old planner less or not at all (some still import parts of it), and no source file has been removed yet. Commit 894764c. Where they needed input, it now comes from values recorded in `testing/fixed/` or from the planner the app uses (`testing/livingLines.ts`). `__tests__/outlineFixed.test.ts` checks the living planner against results recorded from today's code, not against a second planner. It holds 272 cases, not the 900 of the plan, because 862 cases took about 36 s.

`npm run both-ways` ran once before any deletion: 300 of 300 plans, 9588 comparisons, no difference, 171 s, load 4.6 at the start and 34 at the end. `npm test` after the commit's changes: 199 suites, 4899 tests, all passing, 98 s, load 12.6 to 52.2, 12 cores. Before: 198 suites, 4898 tests, 130 s, load 4.9 to 48.5.

Where a test now asks the living planner, some expected values changed, and some checks of the old planner went. The living planner differs from the old one as follows, and none of it was changed here.

- A line's ends, a gap's middle and a snapped place often lie 1 px (once 1.5 px) from the old planner's, for example 525 for the middle of a gap between borders on 500 and 548.
- A side dragged back from the page edge snaps to the margin, but not to its old place, although CLAUDE.md says it does (`snapShows.test.tsx`).
- An outer border has no pull of 12 px back to the place it started from (`snapPlaces.test.tsx`).
- An end grip takes the angle of a slanted border that is a panel's side; the test used a loose line, which gave no angle.
- A release that leaves a line where it is reports no snap, while the grey line shows one.
- Gone from `snapPlaces.test.tsx`: a template border moved once on the slanted template page still has places to snap to (the living planner refused the move the test made).
- Gone from `lineAtPen.test.ts`: the line while panels are not yet known, and `samePenLine`, both unused by the app.
- Gone from `layerOnTop.test.ts` and `whitePanels.test.ts`: the blocks about `oldBordersInSight` and the old `whitePanels`, which the app does not use, and one assertion on `everyOwnLine`.

Still to do:

1. Move or replace the remaining tests that need the old planner: `sides`, `regionRuns`, `openSpaces`, `shapes`, `spots`, `spotDrawings`, `shapeKept`, `template`, `outlineClear`, `edits`, `plan`, `layouts`, and what `templateWalls`, `colour`, `draw`, `drawPlan`, `pageNumbersOutline` and `spotCarry` still import; then the helpers in `testing/`. The `make` thunks in the `fixed()` calls go at the end.
2. Before tests are deleted, cover 53 statements of living code that only the old planner's own test files run, mostly in `coverLines.ts` (33, which look like the laying that goes anyway). The files of item 1 are the only cover for another 414, mostly in `spots.ts`, `edits.ts`, `shapes.ts` and `openSpaces.ts`.
3. Delete the old tests, `both-ways`, the two old speed files and the old source; then `coverWork`'s laying, the "add a page" code and the small dead exports; then CLAUDE.md, TASK-0198's Outcome, `package.json`, README and TST-0001.
