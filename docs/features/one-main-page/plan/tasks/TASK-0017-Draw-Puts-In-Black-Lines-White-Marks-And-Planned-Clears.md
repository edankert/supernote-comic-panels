---
type: "[[task]]"
id: TASK-0017
title: "Draw puts in the black lines and the white marks, and runs the planned clears"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19, on how the comic panel solution works", "Chat, 2026-12-19, answer to the proposal and its four questions (cockpit card 3c062a377c4a)"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: ["[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]"]
blocks: ["[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]","[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Draw puts in the black lines and the white marks, and runs the planned clears

Draw is the one call that changes the note. It runs the planned clears, then puts in every planned black line and white mark on the chosen layer, then the plugin closes. All of it is in `src/supernote.ts`.

## Definition of Done
- [x] Draw saves the note, then runs each planned clear with today's safety rules (`src/clear.ts`): read the page again, sort again, and delete only when the numbers to remove match what the main page showed.
- [x] When any recount differs, Draw changes nothing at all, returns a sentence for the page, and the page stays open.
- [x] After the clears, Draw puts in every planned black line and white mark with one `insertElements` on the layer in the Layer row, making the layer first when it is new. Black lines are pen colour 0, white marks pen colour 254; both carry this plugin's tag.
- [x] The new Draw deletes nothing for a split or a merge. Deleting the old routes (`drawPanels`, `splitPanelOnPage`, `readNewLines`, "Old panels: Replace") is a box of [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]], because the old screens call them until that task replaces the screens.
- [x] Every device call logs its answer and its time with the prefix `CPTIME`.
- [x] Tests against a stand-in Supernote: a Draw with a split and a merge inserts the expected lines and marks and deletes nothing; a Draw with a planned clear deletes exactly the shown items; a changed page stops the Draw before anything changes.
- [x] `CLAUDE.md`, the paragraph "The plugin changes drawing the user made", is rewritten to the new rules: Split and Merge add black lines and white marks and remove nothing; Clear is unchanged and runs only at Draw.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass.

## Steps
1. Write the stand-in tests first.
2. Change `src/supernote.ts`: one Draw for clears, lines and marks; remove Split's deletion and Replace.
3. Rewrite the paragraph in `CLAUDE.md`.

## Notes
- Clears run before the lines go in, so the recount sees the page as the main page showed it, without this plugin's new lines.
- Draw still ends with `reloadFile`, which empties the note's undo list. That stays until [[FEAT-0003-Undo-A-Drawing-With-One-Tap]].

## Outcome
Draw on the main page is a new function, `drawPlan(page, changes, opts)` in `src/supernote.ts`. It returns a `DrawPlanReport`; `closesAfterDrawPlan` and `afterDrawPlanMessage` in `src/plan.ts` say whether the plugin closes and what the page shows. The tests are in `__tests__/drawPlan.test.ts` (11 tests). `npm test` passes 327 tests in 18 suites; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. The shared files are unchanged and still match the other repo (`cmp`).

- **Order.** Draw saves the note and checks the layer in the Layer row. It then reads the page once and counts every planned clear again. When any count differs, it stops before anything changes, and the report holds the new counts (`recounts`) so the main page can show them. Only then does it build the elements, make the layer when it is new, delete, insert all lines and marks with one `insertElements`, and reload.
- **Several clears.** The items of every clear are deleted in one `deleteElements` call, with the numbers read before any delete. A delete shifts the numbers of the items after it, so a second call would remove the wrong items. A test runs two clears and checks which items are left.
- **The panel of a clear.** `opts.walls` are the walls the main page finds panels on, without planned lines. A new `clearPanels` in `src/edits.ts` finds each clear's panel at its point on those walls with the changes planned before it, so a clear planned after a split works on the smaller panel. The main page must count a clear in that same panel. A clear whose point lies in no panel any more counts as a changed page.
- **How a clear is counted.** A new `recountClears` in `src/clear.ts` uses the Clear page's rules (`sortPage`, `removalNumbers`). Each clear is counted on the whole page as read, not on the page left by the clears before it; the numbers of all clears are joined, once each.
- **Lines.** Every line keeps its own pen colour (0 or 254) and width in pen units. All lines share one new drawing id, with parts `w1`, `w2`… and `b1`, `b2`… from `plannedLines`. `makeElements` now takes an optional colour and width per line.
- **The log.** Each device call of Draw writes `CPTIME draw: <call>: <answer>, <ms> ms`, and `getElements` now writes its answer too. The `createElement` calls are logged as one line for the batch (`draw: makeElements N`), not one line each.
- **When the device refuses.** A refused delete changes nothing and the page stays open. A refused insert after the clears ran says how many items were removed and asks the user to reopen the plugin before planning more.
- **Not done here:** step 2's "remove Split's deletion and Replace" is left to [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]], as the Definition of Done says, because the old screens still call `drawPanels` and `splitPanelOnPage`. `CLAUDE.md` says so in the rewritten paragraph. Nothing has run on a Supernote.
