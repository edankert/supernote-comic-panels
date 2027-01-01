---
type: "[[task]]"
id: TASK-0079
title: "A test compares the old and the new planning"
status: done
phase:
owner: agent:claude
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "M"
due: ""
depends: ["[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]"]
blocks: ["[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]"]
related: ["[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A test compares the old and the new planning

After this task a test can work out the same plan twice, the old way on cells and the new way on outlines, and it fails when the two differ. Nothing changes for the user. This is step S0 of the plan.

## What is built
- **A setting in the plan's page.** `PlanPage.planOn` in `src/requests.ts` is `'cells'` (the old way, also when the field is missing) or `'outlines'` (the new way). `onOutlines(page, work)` says whether one kind of work runs on outlines. It is true only when the page says `'outlines'` and the work is on the list `ON_OUTLINES`. The work is `'taps'` (the panel and border under a tap, the selection, the slant check) or a kind of request. The list is empty, so both settings run the same code. Each later step adds its own entry to the list and branches on `onOutlines`.
- **Two small changes so the two ways never share an answer.** `withPage` treats a page with another `planOn` as a new page. The remembered answer of `panelsAt` also checks `planOn`, because both ways see the same walls while nothing is planned. `panelsAt` is now exported, so the test can ask for the panel under a tap.
- **Every existing case, both ways.** `__tests__/planBothWays.test.ts` runs all 106 cases of `__tests__/requests.test.ts` again. It wraps `src/requests.ts` (`testing/bothWays.ts`): every call about a plan is recorded, and after each case it is replayed on a copy of the plan whose page says `'outlines'`. The copy has fresh step objects, so no remembered answer passes from one way to the other. The replay runs after the case, so a case that counts calls of `src/edits.ts` still counts only its own.
- **Random plans, both ways.** `testing/randomPlans.ts` makes a page and a list of presses from a seed. The page has this plugin's lines, a template, or nothing; 1 to 3 rows of 1 or 2 panels; gaps of 0, 16 or 48 px; at most one slanted cut; and sometimes a loose straight line of the user. The presses are 3 to 12 of every kind (a line, Grid, Layout, Merge, Remove, a setting, a clear, Start again, and a held line moved, slanted, removed or nudged), then a move and a removal of an earlier request, then Undo. Both ways run the presses in step, each on its own page built from the same seed.
- **What is compared,** after every press: the answer of the press (the plan's steps with their border lines, white marks, lines taken away and clears; the sentence or refusal; the held line), the selection after it, `selectionAfter`, the selected panels, `waysOffered`, `waysShown`, `settingsShown` with and without a held line, `heldLines`, `heldLine` and `whyNoSlant` for every held line, and `planWalls`. On a grid of taps it compares the panel under the tap (`panelsAt`) and the line under the tap with its sentence (`heldLineAt`, `whyNoLineAt`).
- **How exact:** numbers may differ by at most 0.000001. Cells of a panel and of the walls must be equal byte for byte.
- **A list of allowed differences.** `ALLOWED_DIFFERENCES` in `testing/randomPlans.ts` names the seed, the start of the difference and the rounding accident behind it. It is empty.
- **A failure report** names the seed, the page, the press after which the answers first differ, the path of the first difference with both values (such as `answer.probe.taps.(240,80).line: {…} against null`), and the shortest list of presses that still differs. The shortening drops one press at a time while the difference stays.
- **A larger run.** `npm run both-ways` runs `__tests__/both-ways/manyPlans.both.ts`: 300 seeds unless `BOTH_WAYS_SEEDS` says otherwise, each cells against outlines and cells against cells. It prints what the plans reached. `npm test` leaves that folder out (`jest.config.js`).

## How dense the taps are
The design asked for taps every 40 px over the page. On cells the line under a tap costs 4 to 7 ms per tap on the Mac, and up to 40 ms on a template page. Every 40 px after every press made one requests case take minutes, and the first full run was stopped after 10 minutes. So the test asks less where it adds little:
- **Random plans:** the panel under a tap every 40 px after every press; the line under a tap every 80 px after the last four presses.
- **The requests cases:** after each press only the cheap questions (no taps). On the last plan of each case, the panel under a tap every 80 px, the line under a tap every 160 px, and the questions about each held line.

## Files
- `src/requests.ts`: about 25 lines (the setting, `onOutlines`, the two checks above, the export of `panelsAt`).
- `testing/bothWays.ts` (354 lines): the comparison, the wrapper and the questions asked of a plan.
- `testing/randomPlans.ts` (about 500 lines): random pages and presses, the lock-step run, the shortening and the report.
- `__tests__/planBothWays.test.ts` (21 lines), `__tests__/randomPlans.test.ts` (85 lines), `__tests__/both-ways/manyPlans.both.ts` (33 lines).
- `jest.config.js` (`__tests__/both-ways/` left out of `npm test`) and `package.json` (the script `both-ways`).

## Hard cases
- **Two equal ways prove nothing.** In this task both settings run the same code, so the test passes whatever it checks. It must be shown to fail.
- **The random plans must reach the awkward pages.** They need slanted sides, borders with no gap, L shapes from a merge, thin gaps and loose straight lines, or later steps are not tested.

## Definition of Done
- [x] The comparison test runs every case of `__tests__/requests.test.ts` and the random plans with both settings, and passes with an empty list of differences. Evidence: `npx jest __tests__/planBothWays.test.ts`, 106 passed in 66 s; `__tests__/randomPlans.test.ts`, seeds 1 to 6 passed; `npm run both-ways` on 2026-12-23, 300 seeds, no difference between cells and outlines and none between cells and cells; `ALLOWED_DIFFERENCES` is empty.
- [x] The test fails when one way is broken on purpose: once in a line's place, once in a sentence and once in the border under a tap. The three trials are described in this note. Evidence: "Trials", below; they stay in `__tests__/randomPlans.test.ts` and pass.
- [x] A failure prints the seed and the first difference, and running that seed again gives the same failure. Evidence: trial 1 runs the broken seed twice and asserts the two reports are equal.
- [x] `__tests__/edits.test.ts` and `__tests__/requests.test.ts` assert what they did before. Evidence: neither file was edited; `npm test` passes them.
- [x] The time the new test adds to `npm test` is in this note. Evidence: "Time", below.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. Evidence: on 2026-12-23, `npm test` 44 suites and 1314 tests passed (42 and 1199 before); `tsc` gave no output; `npx eslint src __tests__ testing App.tsx index.js` gave no output.
- [x] `cmp` finds both sets of shared files unchanged: the six shared with supernote-composition-guides and the five shared with supernote-plugins-common (listed in the plan, "Checks at the end of every step"). Evidence: `cmp` on 2026-12-23 printed nothing for all eleven files.

## Steps
- [x] Add the setting and pass it through where a plan is worked out. `PlanPage.planOn` travels with the page, so every function that gets a plan sees it.
- [x] Write the comparison over the existing cases.
- [x] Write the random plans.
- [x] Break one way on purpose, three times, and see the test fail.

## Trials
Each trial breaks a rule of `src/edits.ts` only for the page of the outlines way, on a page of two of this plugin's panels side by side, and checks the report.
1. **A line's place.** `planPageLine` moves every line it plans 4 px right. The report names `changes[0].lines[0].a.x` after the press of the line, and the shortening leaves that one press. A second run of the same seed gives the same report.
2. **A sentence.** `planPageLine` adds " (outlines)" to the sentence of a refused line. The report names `answer.attempt.message`.
3. **The border under a tap.** `borderUnder` finds nothing. The report names `answer.probe.taps.(x,y).line` with a line against `null`.

A fourth trial was run by hand on the requests cases: `heldLineAt` in `src/requests.ts` returned `null` on outlines. Two cases run with `-t` failed with "call 2 of 5, addLine, the last plan made: probe.taps.(240,80).line: {…} against null". The file was then put back, and it is byte-identical to before.

## Time
- `npm test` takes the same wall time: 122 s with the new suites, 123 s without them, on the Mac with Jest's parallel workers.
- Alone, `__tests__/planBothWays.test.ts` takes 66 s and `__tests__/randomPlans.test.ts` about 40 s (seeds 1 to 6 take 0.7 to 12 s each). Both run beside the longer suites.
- `npm run both-ways` with 300 seeds took 2,673 s (45 minutes), each seed run cells against outlines and cells against cells. `BOTH_WAYS_SEEDS=60` takes about 9 minutes.

## Outcome
The comparison is in place, and the two ways agree everywhere it looks. Nothing changes for the user.
- **The existing cases:** all 106 cases of `__tests__/requests.test.ts` agree both ways.
- **Random plans:** seeds 1 to 6 in `npm test` and seeds 1000 to 1299 in `npm run both-ways` agree. The same 300 seeds run twice on cells also agree, so the comparison itself finds no difference where there is none.
- **What the 300 plans reached:** 100 pages with this plugin's lines, 100 with a template and 100 blank, 121 of them with a loose straight line of the user; 777 plans with a panel with a slanted side, 162 with an L or another shape, 263 with a slanted planned line, and 2,523 with a border with no gap under a held line. Every kind of press gave a new plan at least 29 times (Layout) and was refused at least 30 times (a clear).
- **The three trials** made the comparison fail with the expected report.
- **The design's names** `engine`, `'pixels'` and `'shapes'` became `planOn`, `'cells'` and `'outlines'` in the feature note, the plan and TASK-0084.
- **The plan was corrected** in four places: the size of S0; two more rules that build the whole grid (`planMoveBorder`, `clearPanels`); the functions behind the border under a tap; and the answers remembered by the walls object. It also records the times measured on cells.
- **For S1:** see "What S0 leaves for this step" in [[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]].

## Notes
- Start when the code of [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]] is finished. Its open boxes that wait for the owner do not hold this task up.
- No install: nothing changes on the tablet.
- `__tests__/edits.test.ts` keeps testing the rules on pixels, because a fall-back still uses them.
- The design called the setting `PlanPage.engine` with `'pixels'` and `'shapes'`. Plain names are required, so it is `PlanPage.planOn` with `'cells'` and `'outlines'`.
