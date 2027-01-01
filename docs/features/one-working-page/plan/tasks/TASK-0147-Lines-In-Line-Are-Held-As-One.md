---
type: "[[task]]"
id: TASK-0147
title: "Lines in line are held as one"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on version 0.0.46, see REF-0007"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Lines in line are held as one

After this task, a tap on a cut holds every piece that lies in line with it, over all rows or columns, and the grips move and slant them together. Today a drawn cut over two rows is held one row at a time.

> [!note] Reported — 2026-12-28
> A line cut over several panels becomes separate lines later, and there is no way to move them together or to select the whole cut. The same goes for straight cuts. Required: lines that line up can be selected together, whether they were cut at once or one after another.

## What changes
- **What belongs together:** only where the lines lie counts. It does not matter whether they were cut in one go or one by one, in which Draw, or whether they are planned or on the page. It holds for upright, level and slanted lines.
- **In line** means: the same lean within 1 degree, and the middle of each gap within 8 px of one straight line. Today that is 4 px, and upright and level lines only; the pieces of the owner's slanted cut lie 5.9 px apart. Each row keeps its own gap width.
- **Held as one:** all pieces show as held, from the first to the last, with one middle grip and one grip at each outer end. A tap in the space between two rows holds the line too.
- **The middle grip, X, Y, − and +** move every piece by the same amount.
- **An end grip and the numbers of the ends and the angle** turn the whole line between its two outer ends, and each row gets its part.
- **Only one row:** select the panels of that row first. Then only its piece is held (decided on card 6ede4dcef0d0: the pieces move and slant as one).
- **When one piece cannot follow,** nothing moves and the band says why. One Undo takes the whole move back.
- **A thin strip that is no panel** is left out when borders are taken along. On the owner's page such a strip gave the message "Select a panel on the main page first." after 6.3 s.

## Definition of Done
- [~] Failing tests first, for upright, level and slanted: cut in one go, cut one by one, one planned and one on the page, after a page read again; the tap in each row and between the rows; middle grip, end grips and the numbers; different gap widths; a piece that cannot follow; panels of one row selected; one Undo; the strip. Tests for these cases exist and pass; some of the slanted ones were written after the code.
- [~] A move of a line over two rows is worked out about as fast as today: `npm run speed:tablet` figures before and after are in this note. Measured by a probe with the JIT off (211 ms, 121 ms before), not by `npm run speed:tablet`.
- [x] README, the help page and a change note are right where a rule or a word on the screen changed, and `npm test`, tsc and eslint pass. (2026-12-29: `npm test` 3350 of 3350 in 51 s, tsc clean, eslint 0 errors; `npm run both-ways` 300 plans, 0 differences, 146 s; CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built.)
- [x] The owner moves and slants a line over two rows on the Supernote. Passed 2026-12-29, 20:37: the lower rows move and slant.

## Handoff of the session, 2026-12-29, 09:39

- **Done:** The owner installed 0.0.47 and wrote ten remarks. Each has its cause and a proposed solution in [[REF-0008-Owners-Remarks-On-0.0.47]]. No code has changed since 0.0.47.
- **About this task, reported:** holding cuts together works, but right after a move only the piece of one panel shows as held for about a second. With panels selected, a tap on a cut beside other panels no longer holds the whole line. The report does not say whether slanting was tried, so that box stays open.
- **Waiting for the owner:** card 8d161235e674 asks how "Template" copies the drawing when the Supernote refuses the sticker, and what happens to the row "Draw on layer". The owner can also test the cause with 0.0.47: lasso anything, tap "Panel" in the lasso menu, close, open again and Draw with "Template".
- **Cause proven at 09:45:** after a tap on "Panel" in the lasso menu the Supernote saved every sticker. "Template" then made a complete copy as page 9, but kept page 8, because the picture check missed 2 pixels of the old template's grey border edge. Cause and solution are in REF-0008; the rule is in `PageCompare.kt` and `lookDiffers` (`src/template-run.ts`). Both this rule and the way of copying go into 0.0.48.
- **Next, after the answers:** tasks from TASK-0151 on for the solutions in REF-0008, then build, test and review as 0.0.48. The install needs a new yes. The two faults of this task: in `moveLine` (`App.tsx`), call `wholeLine` on the new plan before it is shown; in `findAlong` (`src/requests.ts`), hold the whole line when the tapped piece lies beside no selected panel. Probe tests that show both: `try47/lines` in the session's scratchpad.
- **Also to do:** put the cause of error 904 in REF-0011, REF-0016 and REF-0019 of supernote-plugins-common and in TASK-0114, and tell the sessions of the other plugins.
- **Set aside:** carrying the held pieces over to the new plan instead of finding them again, because a piece that only now lines up would be missed.
- **Boxes left open on purpose:** some slanted tests were written after the code, and the times come from a probe with the JIT off, not from `npm run speed:tablet` (release of a slanted line over two rows 211 ms, one piece on the old source 121 ms). On the Supernote, a move of a slanted line over three rows took 670 to 685 ms on 2026-12-29.
- **Known limit:** a piece just outside the 8 px can join the held line after a press on − or +.

## Outcome

A tap on any piece of a cut, or in the space between two rows, now holds every piece in line, straight or slanted. The middle grip, X, Y, − and +, the end grips, Merge and a Border width, Border colour or Gaps pick change all of them as one step with one Undo. The column shows "Mixed" when the pieces differ.

**Why straight cuts did not work (reproduced):**
1. A tap held one piece and only that piece showed as held; the other pieces were looked up only when a middle drag began.
2. After a Draw and a new opening, a tap in the space between rows held nothing.
3. The end grips, and − and + of the ends and the angle, changed only the tapped piece.
4. Pieces cut one by one 6 px apart were not taken along at all (the limit was 4 px).

**Rules as built:**
- With panels selected, only the pieces beside selected panels are held. A tap on a piece beside none of them holds that piece alone. A tap on a line does not clear the panel selection, as before.
- A panel between two pieces that is not cut there ends the line. With three rows and the middle one cut elsewhere or not cut, each outer piece is held alone.
- A planned cut made in one go is one line, so it moves whole also with one row selected.
- A pick is refused whole, with a sentence, when one piece cannot take it. A planned line's pick touches only the borders of its own gaps.
- In a tap between rows where two lines cross, the nearer one is held.
- Every piece of a line finds the same pieces. Lines in line are joined from piece to piece, then grouped from the top or the left so that each group lies within 8 px of one straight line and leans within 1 degree of it.
- − and + on the place move the line from its own middle, 4 px a press. A pick keeps, for each piece, the width or colour that was not picked.
- With Snap on, a middle grip that snaps to a corner moves each piece by the same amount, as the picture shows it.

**Left as it is:** the pieces held are worked out again after each move. A piece just outside the 8 px can therefore join after a − or + that brings it close, and then moves with the line from that press on.

**Fixed after an independent review:** a second pick took the first one away; − and + moved a slanted line of pieces a few px apart by a wrong amount; which pieces were held depended on the piece tapped; a border moved before could show twice in a held line; a corner snap moved the pieces up to 3 px off the shown line.

**Tests:** `__tests__/heldAsOne.test.tsx` (upright and level), `__tests__/heldPicks.test.tsx` (picks, row selected, three rows, the frame before the panels are measured), the slanted blocks of `__tests__/slantSnaps.test.tsx`, `__tests__/heldRows.test.tsx` with its parts 2 and 3 (pieces a few px off, two picks in turn, mixed planned and drawn pieces with Snap, a row without borders, the page edge), `__tests__/movedTogether.test.tsx` (old expectations changed to the row-selected rule) and one test in `__tests__/screen.test.tsx`. Box 1 stays open because the slanted tests were partly written after the code and passed on their first run.

**Speed:** old source against new source, node's JIT off, user CPU time, medians of 7, load of the Mac 25 to 40. The tablet takes about 15 times as long. This is a probe of the same kind as `npm run speed:tablet`, not that command.

| On the page with two rows | Old | New |
|---|---|---|
| Slanted: tap when the panels are measured (ms) | 3.5 line under the tap, 0.4 held | 3.6 line under the tap, 7 held, 3 settings |
| Slanted: tap before they are measured, up to the grips of the tapped piece (ms) | 41 | about 41 |
| Slanted: finding the other pieces then, one frame later (ms) | none | about 44 |
| Slanted: release, two pieces (ms) | 140 | 242 (one piece: 131) |
| Upright: tap (ms) | 9 | 9, and 13 one frame later |
| Upright: release (ms) | 33 | 32 (one piece: 27) |

The "new" tap before measuring is the sum of its measured parts. Measured again after the review's fixes (load of the Mac about 4): the same taps, and a slanted release of 211 ms against 121 ms on the old source.

**The owner's page, replayed (data kept out of the repo):** a tap in either row holds both pieces of the slanted cut, and both pieces of the upright cut at x 1566. Moving 30 px each way and both end grips work for both cuts, and the lines are the same as when worked out on the cells.

**Fixed after `npm run both-ways` (seed 1108):** on a page with a template, a border moved after a later line was refused on kept outlines and allowed on the cells. A panel in open space can take its name from a Border off, and the outlines keep no piece for open space; they now ask the cells. The old source gave the same difference for the same presses. Test: `__tests__/borderOffPiece.test.ts`.

**Slow taps between rows, fixed:** a tap in no panel looked for a piece of a line above, below, left and right by measuring the panels there, up to 12 times. It now measures only where a border lies beside the tap on both sides, and answers the same for 56869 taps on random plans. This is what had made `shapesCarried`, `shapesCarried2`, `randomPlans` and `keptShape2` about twice as slow as with the old source. Run one after another they now take 10 to 13 s each.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> 2 questions
> Decided:
> 1. After a restart, the Supernote copies no drawing through a sticker before a plugin button in the lasso menu was tapped. How does "Template" copy it then? Decided: none of the proposed ways. First find out whether the plugin can do the lasso and the opening from its own code.
> 2. What happens to the row "Draw on layer", now that Draw does not move a layer with the user's drawing to the top? Decided: the row stays, every layer can be chosen, and the sentence under it says whether that layer goes on top.
