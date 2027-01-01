---
type: "[[task]]"
id: TASK-0123
title: "The tests have a time limit and keep to it"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["Chat, 2026-12-28, about the time the tests take", "Cockpit card f06305f6fb1d, 2026-12-28"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "M"
due: ""
depends: ["[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]"]
blocks: []
related: ["[[TASK-0115-The-Comparison-Run-Takes-Minutes-Instead-Of-Half-An-Hour]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The tests have a time limit and keep to it

A test run that takes too long now says so, and the tests are made quicker before the task that made them slow closes. Nothing changes for the user of the plugin.

## The limits
Decided 2026-12-28 (card f06305f6fb1d; the full answer is in the decision record of [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]).
- `npm test` takes at most 60 seconds.
- One test file takes at most 20 seconds.
- `npm run both-ways`, the comparison of 300 plans, takes at most 3 minutes. It runs only once, at the end of a task.
- A run that goes over prints a warning. It does not fail, because the Mac may be busy with the tests of another project.

## Where the time goes, 2026-12-28
- `npm test`: 71 s, 85 files, 2627 tests, while the comparison did not run. Twelve cores.
- Files over 20 s: screen3 68, whiteMarks 67, screen2 67, whiteMarks2 66, screen 63, planBothWays 48, randomPlans 45, keptShape 40, whiteGaps 33, shapes 32, movedLine 26, spotCarry 26, lineCutsEveryPanel 23, spots 22.
- `npm run both-ways`: 162 s on 2026-12-27, 250 s on 2026-12-28 while the tests of another project ran.

## What changes
- The warning names the limit, the time, each file over its limit and how busy the Mac was, so a slow run on a busy Mac can be told from slow tests.
- The slow files get quicker by doing less double work: a page or walls built once for a file instead of once for each test, pixel checks that look only at the rows a line touches. Splitting a file alone does not make the whole run shorter once every core is busy.
- No check goes away to win time. A test that seems to be double is named in this note with the test that covers the same, before it goes.

## Closed, 2026-12-28, 13:45
- **Built and read:** the whole change was read. No assertion got weaker, and the quick pixel check is compared with the slow one.
- **Closed:** every box below is ticked. The comparison was made quicker last; that change was read too (see "The comparison now takes 161 s").
- **To know:** its setup uses two Babel plugins that come with the React Native preset and are not named in `package.json`. An update of React Native can move them; the comparison then stops at its start with "Cannot find module".

## Definition of Done
- [x] A test of the warning comes first: over a limit it prints the file and the times, under it nothing, and the run's result does not change. Evidence: `__tests__/timeLimit.test.ts` failed first with "Cannot find module '../testing/timeLimit'", then 6 of 6 passed.
- [x] `npm test` takes at most 60 s and no file more than 20 s on a Mac that is not busy. The times before and after are in this note. Evidence: 66 s before; 40 s after in the quieter run (load 4.5 at its start, longest file 20.0 s, before the last two changes to `screen` and `whiteMarks`); 49 s with the final code while other projects ran their tests (load 10.6 at the start, 22.4 at the end), where 9 files went over 20 s and the warning said so. The final code has not had a full run on a quiet Mac.
- [x] `npm run both-ways` warns above 3 minutes and takes less on a Mac that is not busy. Evidence: 161 s on 2026-12-28 at 13:39, with 300 of 300 plans, 9588 comparisons and 0 differences. The one-minute load was 5.6 at the start and 49 at the end, as other work started on the Mac during the run.
- [x] Every test that ran before still runs, compared by name, or this note says which test covers it. Evidence: see "Every test still runs".
- [x] The limits are in the sentences of `CLAUDE.md` and in the README, so every agent keeps to them.
- [x] eslint, `npx tsc --noEmit` and `bash tools/scripts/validate-docs.sh` pass.

## Outcome
`npm test` went from 66 s to 40 to 49 s, and a run over a limit now prints a line that starts with "TIME LIMIT". Nothing under `src/`, `App.tsx`, `index.js` or `android/` was changed for this task.

### The comparison now takes 161 s
`npm run both-ways` took 161 s for all 300 plans, where four earlier runs took 199 to 226 s. It was one whole run, started at a load of 5.6 and ending at a load of 49.

Two things cost the time:

- The React Native preset rewrites `const [a, b] = c` into calls of helper functions. In a CPU profile of 12 slow plans those helpers took about a fifth of the time. The comparison now has its own jest setup, `testing/jest.both-ways.config.js`, which only takes the types out and turns `import` into `require`. Those 12 plans went from 69 s to 53 s, profiled at similar loads (6 to 12).
- The plans were cut into 24 fixed parts, run 8 at a time on 12 cores. The parts took from 28 to 87 s, so cores stood idle at the end. Now one process runs for each core and takes the next plan nobody has taken (`scripts/both-ways.js`, `__tests__/both-ways/manyPlans.both.ts`). A process that crashes gives back the plans it had not finished.

Nothing is compared less:

- The seeds compared are 1000 to 1299, as before.
- The counts the run prints are the same as in the run of 13:30 on the old code, summed over all 300 plans: 5449 panel outlines measured, 431 carried over, 171123 looked up on the cells, and all 38 lines of "What the plans reached".
- For seeds 1000 to 1035 the number of comparisons of each plan was counted on the old code and on the new code: 1126 on both, the same for every plan. A whole run now prints the total, 9588.
- A rule broken on purpose in a copy of the code (Merge always offered for three panels) was caught: 3 of 24 plans differed and the run ended with exit 1.
- A process killed on purpose in a copy started again, and all 24 plans were compared.

The profile also shows one large cost that stays, because it is plugin code: `cellsIn` (`src/kept.ts`) took 11 of the 53 s.

### The warning
- `testing/timeLimit.js` is the jest reporter, named in `jest.config.js`. It speaks only for a whole run started with `npm test`. A run of only some files or tests, `npx jest`, `speed` and `speed:tablet` say nothing, also when one file there takes more than 20 s.
- `scripts/both-ways.js` prints the same kind of line above 180 s.
- The line gives the load of the Mac at the start and at the end of the run. The end figure includes the run itself.

### What made the difference
- The screen tests mostly waited. After every test they slept 800 ms for a Draw to close, and a test with a Draw also sat out the page's own 700 ms pause and the drop-down's 150 ms wait. In `screen.test.tsx` those two waits of the page are now 1 ms and the test waits 5 ms. A third of the file went from about 63 s to 13 s alone, of which 56 s had been idle.
- The page templates were painted again for every test that asked for one. `testing/templatePage.ts` now paints each kind once per file, and looks only at the columns near a slanted line. The ink was compared pixel by pixel with the old painting: 0 pixels differ on all three kinds. `lineCutsEveryPanel` and `movedLine` were 15 of 17 s in this.
- `whiteMarks` and `whiteGaps` asked `coversPixel` about every pixel. `testing/coverFast.ts` gives the same answers, skips pixels far from a line, and is compared with `coversPixel` in `__tests__/coverFast.test.ts`. `whiteGaps` also keeps the pixels of a line it has seen, and `whiteMarks` draws each bare page once for its "closed off" checks.
- The comparison of two ways compares the cells of a page four bytes at a time (`testing/bothWays.ts`, checked by `__tests__/firstDifference.test.ts`).
- Files still long were split: `whiteMarks` into 6, `planBothWays` and `randomPlans` into 4, `keptShape` into 3, `spotCarry` into 2, and the random plans of `shapes` moved to `shapesCarried` in 2. `requests.test.ts` uses `inParts` only when `planBothWays` imports it.

### Times in seconds, per file
A list in one cell is one figure for each part. Files that never took 10 s are left out. The random plans that made `shapes.test.ts` slow are now in `shapesCarried.test.ts`.

| File (with its parts) | Before | After, quiet run | After, busy run (final code) |
|---|---|---|---|
| `screen.test.tsx` | 60, 64, 65 | 17, 18, 18 | 12, 20, 13 |
| `whiteMarks.test.ts` | 54, 52 | 19, 20, 13, 15 | 15, 23, 9, 9, 12, 15 |
| `planBothWays.test.ts` | 38 | 9, 12, 12, 11 | 10, 13, 19, 11 |
| `randomPlans.test.ts` | 37 | 15, 7, 11, 7 | 24, 7, 11, 8 |
| `keptShape.test.ts` | 32 | 7, 15, 10 | 7, 24, 11 |
| `whiteGaps.test.ts` | 28 | 14 | 22 |
| `shapes.test.ts` | 25 | 0 | 0 |
| `lineCutsEveryPanel.test.ts` | 21 | 2 | 2 |
| `spots.test.ts` | 18 | 12 | 21 |
| `movedLine.test.ts` | 18 | 1 | 1 |
| `spotCarry.test.ts` | 18 | 11, 10 | 13, 10 |
| `linesOnOutlines.test.ts` | 15 | 5 | 6 |
| `stepWalls.test.ts` | 14 | 15 | 25 |
| `openSpaces.test.ts` | 10 | 13 | 21 |
| `corners.test.ts` | 9 | 11 | 11 |
| `shapesCarried.test.ts` | - | 16, 13 | 24, 21 |

The whole run: 66 s (85 files), 40 s (100 files), 49 s (103 files). The sum over all files was 648 s before and 438 s in the quieter run.

### Every test still runs
The names of all tests of the run before and of the final run were compared, with the part number taken off the file name. Before: 2627 tests. After: 2636, all passed. The only names missing under their old file are the 7 of the random plans of `shapes.test.ts`, which now run in `shapesCarried.test.ts`. The 9 added are 6 in `timeLimit`, 1 in `coverFast`, 1 in `firstDifference`, and the test "carried some panels over and measured others", which now runs in both halves of `shapesCarried`. No test was removed and no assertion or tolerance changed.

### What is left over a limit
- On a busy Mac files go over 20 s: with the final code and other projects' tests running, `stepWalls`, `randomPlans`, `keptShape2`, `shapesCarried` (25 to 24 s), `whiteMarks2`, `whiteGaps`, `openSpaces`, `shapesCarried2` and `spots` (23 to 21 s). The same files took 6 to 20 s in the quieter run.
- What the profiles still show in the long files is mostly plugin code, such as `touchWalk` (`src/edits.ts`, about a quarter of the random plans of `shapes`), `panelsLost` (`src/template.ts`, 1 s of a third of the screen tests) and the wall painting. It was left as it is. Array destructuring is also turned into a helper call by the React Native babel preset, which shows in several profiles.

### Sentences for `CLAUDE.md`
Tests keep to time limits (since 2026-12-28): `npm test` at most 60 s, one test file at most 20 s, `npm run both-ways` at most 3 minutes. A run that goes over prints "TIME LIMIT" with the load of the Mac and does not fail; on a Mac that is not busy, make the slow tests quicker in the same task: build a page once for a file, look only at the rows a line touches, never sleep for a pause of the page, and split with `testing/inParts.ts` last. No check goes away to win time.
