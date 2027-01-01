---
type: "[[task]]"
id: TASK-0174
title: "A slant leaves no specks at the old corners"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: 2026-12-30
source: ["Found by the agent in the check of TASK-0173 on 2026-12-29, 23:13"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0173-A-Border-Moves-With-Several-Panels-On-One-Side]]","[[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A slant leaves no specks at the old corners

## What is seen
On a page whose borders are straight lines the user drew, slanting a border with one panel on each side leaves specks of 1 or 2 pixels at the old corners. They are pixels of the old upright side above the first row of the slanted line. For a border with several panels on a side this was mended in TASK-0173: the white mark there goes on to the middle of the new line.

## Done when
- [x] A failing pixel test first, level and upright, for the user's lines and for a template border.
- [x] No speck stays, no hole shows in a new border, and no border that stays loses a pixel. (For the cases of the test; see "Outcome".)
- [x] Plans that have no such speck stay as they are, and the two ways of working a plan out give the same.
- [x] `npm test` and both-ways pass.
- [~] The owner sees it on the Supernote. Not proven: nobody has reported a slant with specks, or without, since the mend. Accepted as a known limit by the owner on 2026-12-30, card 1316dc26fe8d.

## Outcome

A slant with one panel on each side now covers the specks at the old corners, also over the user's own straight lines. With one panel on each side the slant is planned as a cut, not by `sideSlant`, so the mend of TASK-0173 did not apply.

- The cause: the second white mark beside a slanted line (`besideSlant` in `src/edits.ts`) was laid only over a border of the template measured to the pixel. It is now laid over the user's own lines too (`exactBorder`).
- That mark may also move by less than 1 px to take one more speck. A mark that would have to move further stays where it was, because it then reaches into a border that stays.
- Test: `__tests__/slantSpecks.test.ts`, four cases (level and upright, user's lines and a template with exact ink). All four failed before the change.

Checks on 2026-12-30: `npm test` 4110 of 4110 in 59 s, both-ways 300 of 300 with no difference in 156 s.

Not proved: nothing was tried on a Supernote. The test uses panels 300 px wide and four steep slants. On some slanted cuts of a template a corner pixel stays where only a mark further off could cover it.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Whether the whole project is committed to git on this Mac, as a fixed state of 1.0.0.
> Decided: commit it on this Mac and push nothing.

## Closed with a known limit, 2026-12-30
The list was shown first, and card 1316dc26fe8d was answered on 2026-12-30. Decided: the features close with the open points as known limits, and 1.0.0 is released and published on GitHub (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there.
