---
type: "[[plan]]"
title: "Undo a drawing with one tap: delivery plan"
status: done
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, on notes for the comic panels and figure guides plugins", "Chat, 2026-12-20, after walking build 0.0.9 on the tablet"]
implements: ["[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"]
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[TST-0005-Undo-A-Drawing-On-Device]]"]
---

# Undo a drawing with one tap: delivery plan

## Delivery sequence
1. [[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]: a Draw with no planned clears that takes no old lines away goes on the page as one sticker, with today's route as the fallback.
2. [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]: a Draw that takes this plugin's old lines away takes them with the lasso before the sticker goes in.
3. [[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]: cancelled, and [[TST-0005-Undo-A-Drawing-On-Device]] is retired. Undo is tried in the first of the five tests of [[REL-0001-v1.0.0]].
4. Close-out: a change note, the independent review, the README's sentence about undo, and [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] updated with what the tablet showed.

## Dependencies
- **Hard:** step 1 before step 2; both before step 3, which needs the owner and his Supernote.
- **Soft:** step 1 of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] (the log lines in `drawPlan`) lands before step 1 here. Both change `drawPlan`, and the sticker way uses those log lines to check that lines land where planned.
- **Soft:** the siblings' tablet checks (supernote-tone-fill TST-0008, supernote-perspective-guides TST-0017, supernote-composition-guides TST-0004). None was walked by 2026-12-20; read their Evidence first if one has been.

## Settled while planning
- Old lines go before the new ones come in. Only that order was shown to keep undo (2026-12-19).
- The sticker file is written before anything is removed, so most refusals happen while the page is still untouched (2026-12-19).
- The user ends on the layer they were on before the Draw (2026-12-19).
- Today's route stays as the fallback. A drawing without undo is better than no drawing, and the page says so (2026-12-19).
- A Draw with planned clears keeps today's route: open question 1, option (a), taken as the default on 2026-12-20.
- The sticker box is moved, never resized, because a resize shrinks lines by about 2 % (2026-12-20).
