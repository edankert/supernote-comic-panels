---
type: "[[task]]"
id: TASK-0169
title: "A slanted line can be moved after other lines were moved"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, about 19:23, in the chat, after trying 0.0.53"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0165-A-Moved-Line-Leaves-No-White-In-A-Selected-Panel]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A slanted line can be moved after other lines were moved

The owner moved three slanted cuts on a page with four panels under each other. The fourth move was refused with a sentence nobody can understand.

> [!note] Reported — 2026-12-29, about 19:23
> Moving a diagonal line was refused with the message "The line cannot go there: a panel whose border moves later would no longer be there". The message makes no sense to the user, because the cuts were put straight on a template with four panels under each other.

## What is known
- The sentence is `laterRefusedLine` in `src/plan.ts` with work `move` and problem `gone`. An earlier request of the plan is changed, the later ones are worked out again, and one of them does not find its panel any more (`src/requests.ts`).
- **Log of the tablet** (private copy, scratchpad `try53/log.txt`): 19:20:07 a border on the page slanted (request 2), 19:20:18 request 1 changed, 19:20:36 another border on the page moved (request 3), 19:20:50 and 19:21:00 request 1 changed. At 19:21:07 and 19:21:19 a move of request 1 drew nothing anew ("0 renders"), so most likely these two were refused. At 19:21:30 one was taken.
- **Reported about 19:25:** after a save, the line at 30° could be made again. So the line itself is possible on that page; only the moves planned before it stood in the way.
- What was planned in the end is in the log at 19:23:38: 12 black lines and 24 white marks. The page had four panels under each other, each cut in two by a slanted gap of 48 px, and gaps of about 37 px between the rows.

## What changes
1. **Such a move is taken.** A later move of a border in other panels does not depend on the line that moves now, so it must find its panels again. Where a later move does concern the same line or panel, the plan keeps what the user sees: the other pieces stay where they are.
2. **Where a move really cannot be done, the sentence says it in words of the page:** what the user did and what to do about it, with no word about the order of the plan ("later"). This holds for all sentences of `laterRefusedLine`.
3. **A closed gap leaves nothing behind.** On the screenshot of the same plan the short new border over an old gap lies 1 to 2 px beside the old border, and in the selected panel a white stretch of the white mark shows under it (page about (1531,692) to (1561,692), white 11 px, black 9 px). The new stretch lies exactly on the old border, as wide as it, and no white shows in the grey.

## Definition of Done
- [x] Failing tests first: the presses of the log on a page made like the owner's, with the refused move; and the white and the offset of the closed gap, in pixels.
- [x] A move is refused only when it cannot be done, and every refusal reads well to somebody who does not know the plan.
- [x] Works in the windows 1024 × 1365, 994 × 1325 and 749 × 998, and on a page of 1404 × 1872.
- [x] `npm test`, tsc, eslint and `npm run both-ways` (once, at the end) pass; help and README are right.
- [x] The owner sees on the Supernote that the lower rows can be moved and slanted after the upper ones. Passed, 2026-12-29 with 0.0.54, step 84 of TST-0010.
- [~] The owner sees that the old border is whole where a gap closed again (step 85 of TST-0010). Moved to TST-0010 step 85: the tests on the computer pass (`__tests__/closedAgain.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
**Why the move was refused.** Request 1 was one vertical line across all four panels. Later presses slanted the top row, and later rows, as requests of their own, so the line shown on the page was shorter than the line in request 1. `changedInPart` (`src/requests.ts`) compared the later requests with the shortened line, missed a row taken off an end, and still held the line as request 1. A move then also moved the hidden parts in the other rows, where the later slants found no panel. It now compares with the line as its request has it, so such a line is held row by row.

**Why the white and the offset appeared.** A cut covers the old template border with a planned white mark, 1 px wider on each side. A later slant or Merge closed the gap again with a new black stretch over the mark, placed at the measured middle of the border. It now takes the planned white marks back (`takeBack` in `src/edits.ts`) when the template or the user's drawing has ink along the whole stretch, and draws no stretch. Where there is no ink under it, the stretch is drawn as before.

**Refusals that remain** (`laterRefusedLine` in `src/plan.ts`): the start is "The line cannot go there", "The border cannot go there", "This cannot be changed" or "Merge cannot take this line off"; then "the cut you made / the merge you made / the borders you took off / the width or colour you picked / a border you moved / the drawing you are clearing would not fit any more", "with … a panel would be narrower than N px" or "a line you drew would miss a panel it cuts"; then "Move it less far, or take that back with Undo." or, where nothing is moved, "Take that back with Undo first."

**Tests.** `__tests__/earlierLine.test.ts` (a made-up page of four panels, also at 1404 × 1872) failed before the fix, all 4 cases. The sentences are checked in `__tests__/requests.test.ts`. The refusals use the band that already holds two lines, and no screen layout changed, so the three window widths are covered by the existing tests. `npm test` 3907 passed in 60.3 s (load of the Mac 5 at the start, 31 at the end), tsc clean, eslint 0 errors in the changed files, `npm run both-ways` 300 of 300 plans, 0 differences, 166 s.

## Handoff
See the end of [[TASK-0170-Page-Set-Up-Without-A-Message-At-Its-Foot-And-A-Better-Place-For-The-Button]].
