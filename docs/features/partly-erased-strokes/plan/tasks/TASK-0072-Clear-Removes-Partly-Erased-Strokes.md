---
type: "[[task]]"
id: TASK-0072
title: "Clear drawing removes partly erased strokes and says how many it left"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-22
updated: 2027-01-01
source: ["Chat, 2026-12-22, on the plan of FEAT-0010", "Cockpit card e33864f68f26, 2026-12-22, about the order of the work and the round end of a rebuilt stroke", "Cockpit card 26beb63db64c, 2026-12-22, about pen strokes of other plugins and the choice \"Cut\""]
parent:
origin: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "M"
due: ""
depends: ["[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]"]
blocks: ["[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]","[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]"]
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]"]
---

# Clear drawing removes partly erased strokes and says how many it left

After this task, "Clear drawing" removes partly erased strokes as it removes other strokes, and the page says how many it left. Today it finds no points, counts such a stroke as unreadable and skips it without a message (`src/clear.ts:234`). Decided 2026-12-22: this changes together with the rebuilding, not before it.

## The rules
- **Wholly inside the panel:** the piece is removed. A delete needs no points. The outline says where the stroke lies.
- **Across the border:** the piece follows the "Across the border" row, like any other stroke. Keep leaves it. "Remove too" removes it whole.
- **Left and counted:** a stroke with neither points nor an outline. The Clear page and the line after Draw say how many.
- **The count Draw checks changes with it.** The number the page shows, the number Draw counts again (`recountClears`) and the numbers it deletes all include the pieces.
- Clear still never removes this plugin's lines or white marks, white strokes, pictures, text, headings or links.

## Cutting at the border is its own task
Decided 2026-12-22: "Across the border" gets a third choice, "Cut". A rebuilt stroke may have a round end at the border. [[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]] builds it after this task, for whole and partly erased strokes alike. Nothing is cut or rebuilt here.

## Pen strokes another plugin made are removed
Clear removes a pen stroke another plugin made as it removes the user's own. This is decided.

> [!note] Decided — 2026-12-22 (cockpit card 26beb63db64c)
> Clear does not keep pen strokes of other plugins. They go like the user's own.

- **No tag is looked up.** The library hands a plugin only its own tags (supernote-plugins-common REF-0003), so such a stroke looks like the user's drawing already. Clear does not search the note file for a tag either.
- **Guides and tone made of pen strokes go too,** when they lie in the panel on a layer that is ticked on the Clear page. To keep them, the user leaves their layer unticked.
- **Ruled lines and shapes on a ticked Panel layer stay,** whoever drew them. That rule does not change.

## Definition of Done
- [ ] Tests in `__tests__/clear.test.ts`: a piece inside, across the border under Keep and under "Remove too", and outside; a white piece and a piece of a heading are kept; a stroke with no points and no outline is left and counted.
- [ ] Tests in `__tests__/drawPlan.test.ts`: Draw changes nothing when a piece was added or removed since the page showed its number.
- [ ] A test that a pen stroke another plugin made is removed like the user's own, whole or partly erased, also when it carries a tag that is not this plugin's.
- [ ] Screen test: the Clear page and the report after Draw name the number left, and say nothing when it is 0.
- [ ] README, "Clear drawing", says what happens to partly erased strokes. A change note is written.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged.

## Notes
- Files: `src/clear.ts`, `src/supernote.ts` (`readPageItems` reads `contoursSrc` when a stroke has no points), `src/ClearPage.tsx`, `src/plan.ts`, `App.tsx`, `README.md`, tests.
- Two files already hold a test for a partly erased stroke (`isPartlyErased` in `src/template.ts` and `src/cleanup.ts`). Use one rule, not a third.
- Whether the pieces of a tagged stroke keep the tag is not known.
