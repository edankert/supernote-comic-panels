---
type: "[[task]]"
id: TASK-0088
title: "A Border width pick on one panel changes panels that are not selected"
status: done
phase:
owner: agent:claude
created: 2026-12-23
updated: 2026-12-30
source: ["Chat, 2026-12-23, version 0.0.20 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A Border width pick on one panel changes panels that are not selected

After this task, a pick of Border width or Border colour with panels selected changes the sides of those panels and nothing else. Today it changes the borders of every panel that the cuts along the selected panel made.

> [!note] Reported — 2026-12-23, version 0.0.20 on the Supernote
> A new border width for one selected panel also changed many of the panels that were not selected, though not all of them.

## What the tablet did
On a new page the owner made seven cuts with the line tools: uprights at about x 765 and 1339, level lines, and one line slanted by an end grip that runs across all three columns. He selected one panel, the middle panel of the right column (tap at 1579,1679), and picked a Border width of 10 px. The tablet's log (14:50:31 to 14:54:16):

- `replay: 7 requests, from request 1, 10270 ms`
- `tap time: pick a border width, ... plan 9488 ms ..., 7 steps worked out, 6 lines worked out on the cells; parts: find 6448 ms, cells 2401 ms, settings 677 ms`

The plan he then drew (`plan: black line cp1|8k932w|b1` to `b52`, at 14:54:05) has 52 lines for 13 panels. The four sides of the top right panel and every side of the middle column above its foot are 6 px. Every side of the left column, of the rest of the right column and of the panel at the foot of the middle column is 10 px. Only the four sides of the selected panel should have been 10 px.

## Cause
A pick with panels selected changes the width kept with each request (each cut) that made a side of a selected panel (`meantBy` and `withSetting` in `src/requests.ts`). Every request draws the borders of all the panels it made, whole, in its own width. So every panel that any of those cuts made changes with it, and so does every side that one of those cuts drew again when it opened a gap in it. The width belongs to the cut, where it should belong to the side of a panel. The plan is then worked out again from the first changed request, which is why the press took 10 s on the tablet.

`__tests__/stylePick.test.ts` proves it. It rebuilds the session on a new page of 1920 by 2560 px, in the order of the log: the upright at 1339, the slanted line across both halves, the upright at 765 in the two left pieces, the level lines at 2197, 1022, 453 and 1754. It gives the same 52 lines as the tablet's plan. With the code before this task, the pick of 10 px on the selected panel changed 32 sides of 8 panels to 10 px, on cells and on outlines alike: the 32 sides the tablet drew at 10 px.

## What a pick changes now
- **Panels selected.** A pick of Border width or Border colour changes the sides of the selected panels and nothing else. It is planned as its own step (a "style" request, `planStyle` in `src/edits.ts`), so Undo takes it back alone. A side that a selected panel shares with a panel that is not selected, with no gap between them, is one line: it changes, and the message line says the neighbour shares it. With a gap each panel has its own side, and the neighbour's side stays as it was.
- **A planned line held.** The pick changes the two borders that cut made, on both sides of its gap, and nothing else that the same request drew (a "style" request with the held line, `planLineStyle` in `src/edits.ts`).
- **Nothing selected.** The pick changes every planned line, as before. Each request with new lines gets the new value and is worked out again, and so does each earlier pick (style request), so nothing planned keeps the old value.
- **Gaps** belong to the cut, so a pick of Gaps still changes the request of each planned line along the selected panels, as before.
- **What the rows show.** With panels selected, Border width and Border colour show the sides of those panels as they are planned, read from the kept outlines where the plan keeps them. With a planned line held, they show its two borders.

## How a pick finds its panels again
A pick is kept as a request with the names of its panels: a panel of the page, or "piece k of the panels that request n made" (`PanelRef` in `src/requests.ts`). When an earlier cut moves, the plan is worked out again from that cut, and the pick finds each of its panels again by that name, as every later request does. The pick then changes the sides of those panels where they now lie. When a pick can no longer find one of its panels, the rule for a later change that an earlier move would break applies: the move is refused and changes nothing. A pick on a held line finds the line again by the request that made it and its number in that request; when that line no longer shows, the move is refused the same way.

## Assumptions the owner can overrule
> [!note] Assumptions the owner can overrule
> - "Same as template" is offered only with nothing selected. With panels selected or a line held, the Border width row lists the pen sizes alone, because a pick there sets one number on those sides.
> - With panels selected or a line held, the rows show the widths and colours of those sides as they are planned. When the sides differ, the row shows that they are mixed. For example, a line whose gap borders were partly drawn again by a later line in another width shows a mixed width.
> - A pick wider than a planned gap along the selected panels, or than the gap of the held line, is refused with the sentence a Gaps pick uses ("The gap is too narrow for this Border width…"). A later Gaps pick that would make a planned gap too narrow for an earlier pick is refused the same way.
> - A second pick on the same panels, right after the first, replaces the first, as it already did for panels without planned lines. Undo still goes back one press at a time.
> - With nothing selected, a pick also changes the earlier picks on single panels, so every planned line ends with the new value.
> - A panel with planned lines and drawn borders mixed changes all its sides. Before, only its planned lines changed, and they changed everywhere their cut went.

## What must not change
- Draw's rules, and `src/supernote.ts`. A border on the page that is planned again in a new width is, as before, a line of this plugin taken away and drawn again, or white marks over a border of the template or of the user's own drawing first.
- The arithmetic of the planners in `src/edits.ts`. `planLineStyle` and `cutBorderLines` (the lines that form the two borders of a cut's gap) are new; `planStyle` is unchanged. The one change to a result type is in `src/requests.ts`: a "style" request may carry the held line (`line?: LineRef`).
- The comparison of planning on cells and on outlines stays green, with its list of allowed differences empty.

## Speed
The pick no longer changes earlier requests, so it no longer works the plan out again from the first request. It adds one step at the end. The figures are in TASK-0085, fourth round, "a Border width pick with one panel selected after seven cuts".

## Tests changed, and why
- `__tests__/selectionTools.test.ts`: with panels selected or a planned line held, a width or colour pick now adds a "style" request instead of changing the line's request, so the expected requests are `[line with its old width, style with the new one]`. The rows show "Same as template" only with nothing selected, so `template` is false there. A panel crossed by a later level line shows the width that line drew its sides in. A held upright whose borders a later level line partly drew again shows a mixed width.
- `__tests__/screen.test.tsx`, "a planned split: its gap and width change with the rows": the width pick now draws the sides of the two selected panels again, so the upright lines on the picture are more than two; a refused Gaps pick leaves them as they were.
- `__tests__/mergeRemoveStyleOnOutlines.test.ts` (run again since 'style' is on outlines again, TASK-0085, seventh round): the newest request after a pick is always "style", also on pieces of planned lines.

## Speed of a pick with a planned line held (2026-12-24)
The pick with a planned line held (`lineStyleStep` in `src/requests.ts`) kept no panels, so the main page measured every panel on new walls after it: 69 ms after a Border width pick on the owner's page (1.0 s on the tablet). It now reads the panels beside the line again, just after the press shows, as a pick on panels does: 46 ms. What it plans is unchanged. Details: TASK-0085, "Outcome, eleventh round", part 2.

## Definition of Done
- [x] A test rebuilds the session, selects the panel and picks the width, and shows which sides change, on cells and on outlines.
- [x] The fix, with both ways of planning giving the same new answer.
- [x] Tests that expected the old spread are changed, each with its reason above.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, both `cmp` sets, the full `npm run both-ways` and `bash tools/scripts/validate-docs.sh` pass.
- [x] README, a step of [[TST-0010-One-Working-Page-On-Device]] and a change note ([[CHG-20261223-A-Border-Pick-On-Selected-Panels-Changes-Only-Their-Sides]]).
- [~] Installed with the next build, and the owner has tried it on the Supernote. Moved to TST-0010 step 25: the tests on the computer pass (`__tests__/stylePick.test.ts`); nobody has seen this on the Supernote yet.

## Outcome (2026-12-23; the task stays open until the owner has tried it)
In the owner's session the Border width pick now changes the 4 sides of the selected panel and no other line, on the cells and on the outlines alike. It works out one step instead of seven. On the Mac without the JIT the press takes 81 ms and shows after 129 ms, which predicts about 1.9 s on the tablet; before, the press alone took 9.5 s there. It is not yet within 300 ms: the slanted line among the seven cuts sends every later step to the cells, and a pick with panels selected is still worked out on the cells (TASK-0085, fourth round, says what would close the rest).

Checks: `npm test` gives 1441 passed and 5 skipped. `npx tsc --noEmit` is clean and eslint gives only the warning it gave before (the skipped suite). Both `cmp` sets are the same and `validate-docs.sh` passes. The full `npm run both-ways` passed: 300 seeds in 2122 s, 0 with a difference, 18 tests passed, with `ALLOWED_DIFFERENCES` empty.

The sentence of CLAUDE.md that no longer holds, for the owner to change: "Border width, Border colour and Gaps show the values of the selected line or panels, and a pick changes them: a planned line is worked out again with the new value, and a border on the page is planned again in the new width and colour, with white marks over a border of the template or of the user's own drawing first." It should say that a width or colour pick with panels selected plans the sides of those panels again as a step of its own, and with a planned line selected only the two borders of its gap; a Gaps pick still works the planned line out again.
