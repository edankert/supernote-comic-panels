---
type: "[[task]]"
id: TASK-0011
title: "A split or merge takes this plugin's old lines away with the lasso, so undo can bring them back"
status: done
phase:
owner: unassigned
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, on notes for the same fault in Comic Panels and Figure Guides, without repairing it yet", "Chat, 2026-12-20, after walking build 0.0.9 on the tablet: panel lines stick out of the panels they split, a Draw cannot be undone, and layers need a better widget"]
parent: "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"
effort: "M"
due: ""
depends: ["[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]"]
blocks: ["[[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]"]
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A split or merge takes this plugin's old lines away with the lasso, so undo can bring them back

After this task, a Draw that takes this plugin's old border lines away removes them with the lasso before the new lines go in as a sticker. The first undo then takes the new lines away and the second brings the old ones back. Today `takeOldLines` in `src/supernote.ts` deletes them with `deleteElements` and `reloadFile`, which cannot be undone and greys out undo.

Re-scoped on 2026-12-20. "Old panels: Replace" no longer exists. The lines to take away are the `removes` of a planned split or merge ([[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]), which `drawPlan` already finds on the page by tag and ends.

## How the old lines go
1. Write the sticker file first ([[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]], steps 1 to 3), so most refusals happen before anything is removed.
2. Open the Layer row's layer, since `lassoElements` takes only items of the open layer (supernote-plugins-common REF-0004, "The lasso"). If the old lines lie on another layer than the new ones, take today's route.
3. Read the page once and find the old lines as `drawPlan` does today: every `removes` entry of the plan, by tag and ends. When one has moved, stop with `moved` before anything changes, as today.
4. `lassoElements` with the rectangle round those lines, a little wider than the pen and kept inside the page. Read what it holds with `getLassoElements`.
5. Delete with `deleteLassoElements` only when the lasso holds exactly those lines and nothing else. Compare by tag and count, and by `numInPage` if `getLassoElements` gives it. Otherwise close the lasso with `setLassoBoxState(2)`, delete nothing, and take today's route for the whole Draw.
6. Then place the sticker as in TASK-0010. Reference: `lassoAway` in supernote-composition-guides `src/supernote.ts`.

## Definition of Done
- [x] A Draw with `removes` and no planned clears goes by the steps above, with today's route as the fallback. The report and the page's sentence of TASK-0010 cover it.
- [x] Nothing is deleted by the lasso unless it holds exactly the lines the plan takes away. A stand-in test puts a stroke of the user's on the "Panels" layer inside the rectangle, and the stroke stays.
- [x] A stand-in test with two of this plugin's panels side by side at the narrowest gap and the widest border: splitting one leaves the neighbour's lines out of the lasso, and the neighbour stays whole. A second test draws a user's stroke on the same layer across the old border: the Draw takes today's route and the stroke stays.
- [x] Stand-in tests: after a split of an own panel, the first undo removes the new lines and the second brings the old ones back; the same for a merge into an L shape; an earlier stroke of the user's stays undoable.
- [x] The rule in `CLAUDE.md` still holds and is still true as written: Draw deletes an old line only when it carries this plugin's tag and lies where the plan saw it, and only once the new lines are on the page. On the sticker way, "found on the page" means the sticker is placed; if the wording has to change, it changes in the same commit. Checked 2026-12-30 against the project notes in `CLAUDE.md`.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own code pass.

## Notes
- If `getLassoElements` does not hand over `userData`, the check cannot tell this plugin's lines from others, and every such Draw takes today's route. The tablet run answers this.
- A merge can take lines away along several borders. One lasso round all of them keeps it one undo step; if that rectangle catches anything else, the Draw takes today's route rather than lassoing border by border.

## Outcome
Built on 2026-12-20, with [[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]; not yet run on a tablet.

- On the sticker way, `drawPlan` lassoes the rectangle round the old lines (`oldLinesLasso` in `src/plan.ts`) after the sticker file is written and the chosen layer is open, and before the sticker goes in. It deletes by the lasso only when `lassoVerdict` finds that the lasso holds exactly the old lines: each one by tag and ends, on the chosen layer, with the same `numInPage` when given. When the lasso holds more, the Draw says `strokes`; when anything else differs, `refused`. Either way the lasso is closed and the old lines go by the file way, as before.
- The lasso's sides: a side that an old line lies along reaches past it by half the widest pen plus 2 px, at most 11 px. A side that old lines only end on is pulled in by the same amount, so the lines a merge keeps stay out of the lasso. 11 px is the narrowest gap (24 px), less half the widest border (12 px), less 1.
- When the old lines are on another layer than the chosen one, the Draw takes the file way and says `layers`.
- When the lasso took the old lines and then the Supernote takes no new lines, the page says the old lines were already taken away and to tap undo to bring them back.
- Not done: the `CLAUDE.md` box. Its sentence "only after the new lines are found on the page (insert, reload, read back, then delete by the numbers of that read)" is no longer true of the sticker way, which deletes by the lasso before the sticker goes in, as this note's steps ask. The implementer may not edit `CLAUDE.md`; the new wording is in its report for the closer or the owner.

## Device check moved
On 2026-12-30 the link to TST-0005 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
