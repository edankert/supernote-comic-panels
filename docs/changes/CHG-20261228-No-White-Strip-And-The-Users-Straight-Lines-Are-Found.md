---
type: "[[change]]"
id: CHG-20261228-No-White-Strip-And-The-Users-Straight-Lines-Are-Found
title: "No white strip inside a panel, and panels split by your own straight lines are found"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0124; TASK-0125; the owner, 2026-12-28, on 0.0.39"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]]", "[[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# No white strip inside a panel, and panels split by your own straight lines are found

## Summary
The drawing inside a panel now runs up to the border, and a page opens with the panels you split with your own straight lines.

## Impact
- **White marks are narrower.** A mark over an old border is now 1 px wider than that border on each side (4 px before). It is asked a little wider still, because the Supernote draws white lines narrower than asked.
- **Old marks stay.** A page drawn with 0.0.39 keeps its wide marks until Start again and Draw.
- **Panel layers** also start ticked for a layer with a straight line of yours that splits a panel. A layer you unticked stays unticked while the plugin runs.
- **Select all** leaves out a strip narrower than 24 px, such as the one between a pair of your lines.
- **Draw is about 4 s quicker** on a page where the lasso round the old lines would also have caught a line that stays: the whole layer is taken at once.

## Verification
- `__tests__/whiteStrip.test.ts` (pixels after Draw), `__tests__/lineTicks.test.ts`, one screen test in `__tests__/screen.test.tsx` and one in `__tests__/draw.test.ts`.
- Not seen on a Supernote yet: step 42 of [[TST-0010-One-Working-Page-On-Device]].
