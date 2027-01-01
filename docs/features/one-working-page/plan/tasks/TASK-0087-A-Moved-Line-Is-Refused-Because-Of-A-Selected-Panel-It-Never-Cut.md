---
type: "[[task]]"
id: TASK-0087
title: "A moved line is refused because of a selected panel it never cut"
status: done
phase:
owner: unassigned
created: 2026-12-23
updated: 2026-12-30
source: ["Chat, 2026-12-23, version 0.0.17 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]", "[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A moved line is refused because of a selected panel it never cut

After this task, a planned line that is moved keeps cutting the panels it cut when it was added, and only those. A selected panel that the line did not cut can no longer stop the move.

> [!note] Reported — 2026-12-23, version 0.0.17 on the Supernote
> The rule for moving a line is wrong: moving the cut shown on the screen further down gives the error message in the message line.

## What the screen shows
- The page has two columns. One slanted cut runs across both columns from lower left to upper right. The left column is a tall panel whose foot is slanted, with a four-sided panel under the slant. The right column has a panel on top, with a hand-drawn circle, and a panel under the slant whose top side is slanted. Two level strips lie at the foot.
- Every panel but the one with the circle is selected (grey).
- A planned level line with its three grips lies across the left column only, at page height 958 px. Snap is on.
- The message line says: "6 panels selected. The line cannot go there: a horizontal line must run from the left to the right of every selected panel it crosses."

The tablet's log shows the steps: the owner unselected the panel with the circle, chose Horizontal line and tapped at 743,958 in the left column ("line added", request 4 of the plan). He then moved the line down by its middle grip several times. Every move was refused, also after he unselected and reselected two panels.

## Cause
The request of a line keeps every panel that was selected when the line was added, also the ones it did not cut. A move works the request out again on all of them (`moveLine` and `changeRequest` in `src/requests.ts`, then `planPageLine` in `src/edits.ts`). Moved down past about height 1050, the level line also crosses the selected panel under the slant in the right column, in its slanted corner. There it cannot run from the left side to the right side, and `planPageLine` refused the whole line when one crossed panel could not be cut. So the move was refused, although nothing was wrong with the cut in the left column.

The same rule refused a new line added at that height with those panels selected. The second possible cause, the slanted foot of the left column itself, only comes in much further down, from about height 1580.

`__tests__/movedLine.test.ts` proves it on `testing/templatePage.ts` 'slanted', the owner's page rebuilt as a template of six panels, with the five panels other than the one with the circle selected. (the owner's screen counted six selected on his own plan, whose panels are planned lines; the rule is the same.) On cells and on outlines alike, the code before the fix answered:

| Line at | Before | Now | Right? |
| --- | --- | --- | --- |
| added at 958 | cuts the left column | the same | yes |
| moved down 50 px (1008) | moves | moves, cuts only the left column | yes |
| moved down 150 px (1108) | refused: "every selected panel it crosses" | moves, cuts only the left column | now |
| moved down 300 px (1258) | refused, same sentence | moves, cuts only the left column | now |
| moved down 700 px (1658), into the slanted foot | refused, same sentence | refused: "a horizontal line must run from the left to the right of each panel it cuts" | now, with a true sentence |
| added at 1108 | refused, same sentence | cuts the left column, leaves the panel under the slant | now |

## Reading of the report and assumptions the owner can overrule
> [!note] Assumptions the owner can overrule
> - A planned line that is moved keeps cutting the panels it cut, and only those. Panels that were selected when it was added but that it did not cut play no part in the move. It does not start cutting further panels because it now reaches them.
> - A moved line is refused only when it can no longer cut one of the panels it cut. The sentence then speaks of the panel the line cuts, not of "every selected panel".
> - When a line is added with several panels selected, and it can cut some of the selected panels it crosses but not others, it cuts those it can and the message line says how many it left and why. It is refused only when it can cut none.

## What must not change
- What is planned for a line once its panels are known, and Draw.
- The comparison of planning on cells and on outlines stays green, with its list of allowed differences empty.
- The six files shared with supernote-composition-guides and the five shared with supernote-plugins-common.

## Definition of Done
- [x] A test builds the owner's page, selects every panel but the one with the circle, adds the level line at 958 in the left column and moves it down by 50, 150 and 300 px and into the slanted foot. It records what each height gave before the fix and what it gives now (the table under "Cause").
- [x] The fix in `src/requests.ts` and `src/edits.ts`, on cells and on outlines.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, both `cmp` sets and `bash tools/scripts/validate-docs.sh` pass.
- [x] README, step 23 of [[TST-0010-One-Working-Page-On-Device]] and a change note: [[CHG-20261223-A-Moved-Line-Keeps-Cutting-Only-Its-Own-Panels]].
- [~] Installed with the next build, and the owner has tried it on the Supernote (step 23 of TST-0010). Installed: version 0.0.18 on 2026-12-23 at 10:16, then 0.0.19 at 11:42. Not tried yet. Moved to TST-0010 step 23: the tests on the computer pass (`__tests__/movedLine.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
A planned line that is moved now keeps cutting the panels it cut, and only those. A new line across several selected panels cuts those it can and leaves the others, and the message line says how many it left and why.

- **The move.** `moveLine` (`src/requests.ts`) gives the moved line request `cuts`: the panels it cut, by their place among its panels. The planner then sees only those panels (`linePanels`), on cells and on outlines. The request keeps all its panels, so the names of the pieces the later requests use stay the same. After the move, `movedLineAnswer` refuses it when it no longer cuts one of those panels, with that panel's reason. The sentences for a new line are swapped for ones that speak of "each panel it cuts" (`MOVED_WORDS`). A line of a Grid or a Layout that is moved gets the same sentences.
- **Snap during a move** looks only at the panels the line cuts (`snapTargetsOf`).
- **A line moved off one of its panels** is now refused: "The line cannot go there: it would no longer cross every panel it cuts." Before, it silently cut fewer panels.
- **Adding.** `planPageLine` (`src/edits.ts`) leaves a crossed panel it cannot cut out of the split and names it in `refused`, with a sentence that says what the line needs: "A horizontal line cuts a panel only where it runs from its left side to its right side." The working page already shows `splitRefusedLine` for such an answer, as for a Grid: "Split 1 panel; 1 panel was left as it was. …". The panel left out stays selected afterwards. A line that can cut none of the panels it crosses is refused with the old sentence, as before. This was a contained change of one loop, so no recommendation is left open.
- **Tests.** `__tests__/movedLine.test.ts` (17 tests) checks each height on cells and on outlines, the case where a moved line newly reaches a selected panel it could cut (it does not cut it), and a line moved off one of its two panels (refused). Two cases in `__tests__/edits.test.ts` that expected the old adding rule now expect the new one. `__tests__/both-ways/movedLine.both.ts` runs those cases through the comparison of cells and outlines with `npm run both-ways`; it takes about a minute and a half, so it is not part of `npm test`.
- **Checks:** 1408 tests in 50 suites pass, with the comparison of cells and outlines in them green and its list of allowed differences empty; `tsc` and `eslint` clean; both sets of shared files identical. `npm run both-ways` passed this task's 17 cases, and 299 of the 300 random seeds. Seed 1063 differs: after a Border colour pick on three selected panels, Remove on a held border gives a merge on cells and a remove on outlines. No line is added or moved in that case, so it does not come from this task; it is left to the task working out merge, remove and style on outlines (TASK-0083) or TASK-0085.
- **CLAUDE.md** still states the old rules. The sentence "it cuts every selected panel it crosses, or the panel under the tap when none is selected" should say that it cuts every selected panel it crosses and can cut, and leaves the others as they were with the reason. The sentence "Moving a planned line changes the request that made it, and everything planned after it is worked out again" should add that the moved line keeps cutting the panels it cut, and only those.
