---
type: "[[task]]"
id: TASK-0157
title: "Template compares pages without long waits"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["Device log of the owner's test of 0.0.49, 2026-12-29"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Template compares pages without long waits

A Draw with "Template" took 68.5 s on a page of 86 strokes and 31.5 s on one of 29 strokes. Much of the longer time went into comparing lists of items in the plugin, not into the Supernote.

## What the log shows (0.0.49, 2026-12-29)
| Time in the 68.5 s run | What happened |
|---|---|
| about 17 s, 12:50:29.9 to 12:50:47.3 | The check for a twin (a page next to the open one that reads the same) compared 118 items with the 1561 items of the page before, each with each (`holdsSameItems`, `contentDiffers` in `src/template-run.ts`) |
| about 7 s, 12:51:16.3 to 12:51:23.2 | The points of 86 strokes were compared, each copy with each original, every list to its end (`inkCopiesDiffer`, `inkDiffers`) |
| about 7 s in all | The 1561 items of the page before were read four times, 1.8 s each |
| about 8 s in all | The points of the strokes were read three times, 2.7 s each |

## What changes
- Pages with another number of items are not twins, and nothing more is compared. Equal lists are matched by a key made once per item.
- A copy is compared first with the original at the same place in the order, and a comparison that only asks "equal or not" stops at the first difference.
- No check goes away, and no read right before the removal goes away: those are the proof that the right page is removed.

## Definition of Done
- [x] Failing tests first: a page of 118 items next to one of 1561 is compared with few steps (counted, not timed), and so are 86 strokes.
- [x] The answers of the comparisons are the same as before, tested against the old way on random lists, the words in the log too.
- [x] `npm test`, tsc and eslint pass; the review finds no weaker check. (2026-12-29, the speed part: the independent review ran 2.25 million old-against-new calls and found the speed part clean; `npm test` passed 3571 of 3571 on this code.)
- [~] On the Supernote the same kind of page takes clearly less time. Not proven: no later run had a page with over 1000 items next to it, so the slow check was not timed again. Accepted as a known limit on 2026-12-30, card 1316dc26fe8d.

## Seen so far, 2026-12-30
The last box stays open. On 2026-12-29 at 17:41 (0.0.52) a page with 138 strokes was replaced in 36.5 s, against 68.5 s for 86 strokes on 0.0.49. No later run had a page next to it with more than 143 items, so the check for a twin page, which took about 17 s next to 1561 items, has not been timed again on a Supernote.

## Outcome, 2026-12-29: built and tested on the Mac, not yet run on a Supernote
The comparisons in `src/template-run.ts` now take few steps. They give the same answers and the same words in the device log.

- **The check for a twin page.** Pages with another number of items are told apart without looking at any item. With the same number, the content of each item is made once. Before, 118 items next to 1561 took about 17 s.
- **The points of the strokes.** A stroke is compared only with strokes on the same layer that have as many points and the same first point. A comparison that only asks "equal or not" stops at the first difference. Among equal candidates the first in the list is taken, which in a copy is the one at the same place in the order.
- **Other comparisons.** `contentDiffers`, `orderDiffers`, `smallNoteDiffers` and the search before the panel lines are deleted make the content of an item once. Words are made only for the first 20 differing items, as only those are written.
- **Tests.** `__tests__/templateCompare.test.ts` compares the new functions with the old ones, kept unchanged in `testing/oldCompare.ts`, on random lists with duplicates and copies 1 px off. It counts steps for 118 items next to 1561 and for 86 strokes. Five of these tests failed before the change.

No read and no check is gone. The points of the open page are read twice, at the start and right before the removal, and those of the new page once. The first read stops the run before a page is added when points cannot be read. The proof for the removal compares the copies with that first read, after showing that the second read equals it. Comparing with the second read alone would prove the same about the removal and save about 2.7 s, but the run would then stop later. So both stay.

Still open: the review, and the time on the Supernote.

## Closed with a known limit, 2026-12-30
The list of open points was shown first. Decided 2026-12-30 (card 1316dc26fe8d): the features are closed and 1.0.0 is released and published on GitHub, with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there. On 2026-12-30 from 09:10 to 09:13, on versionCode 60, "Template" replaced the last page of a note three times in a row. The page held 9 strokes and 4 pieces of a partly erased letter on layer 0. Each run compared 0 pixels missing, removed the old page and took 17.7 to 18.8 s for the template part. Reported afterwards: no step in the borders and nothing else wrong. The page before held 6 items, so this does not prove the box.
