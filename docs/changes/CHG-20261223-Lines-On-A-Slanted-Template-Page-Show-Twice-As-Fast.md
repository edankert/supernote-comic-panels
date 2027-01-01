---
type: "[[change]]"
id: CHG-20261223-Lines-On-A-Slanted-Template-Page-Show-Twice-As-Fast
title: "Adding and moving a line on a page with a slanted template shows about twice as fast"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23, version 0.0.19 on the Supernote; the aim of about 300 ms per press is in TASK-0085."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]"]
---

# Adding and moving a line on a page with a slanted template shows about twice as fast

## Summary
On the owner's page with the slanted cut, a new or moved line should show in about 0.4 to 0.5 s on the tablet instead of about 1 to 1.3 s, and moving the oldest line in about 0.8 s instead of 1.7 s. On a ruled page the second and third line show at once instead of after 3 to 5 s. The aim of 0.3 s is not reached yet; TASK-0085 says what is left. What is planned does not change.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, picture.** Adding, moving or removing a line no longer shows "Working it out…" first when the last working-out took less than a second: the answer shows in one render. After a slower one the sentence still shows first. Other ticks and other margins still show it.
- **Main page, picture.** While the middle grip of a planned line is dragged with Snap on, the grey line shows where Snap will put it. A border on the page still snaps only when it is let go.
- **Tests.** `__tests__/pressWork.test.ts` counts the work of a line and its moves on the owner's page and fails when a press reads cells, builds walls or measures a panel beside the cut again. `__tests__/deepPoint.test.ts` checks the quick deepest point of a rectangle against the slow one.
- **Scripts.** `SPEED_PROFILE=1 npm run speed:tablet` also prints where each press spent its time. The speed table names the new pieces measured, the panels measured again and the panels that kept their facts.

## How it was done
- A panel with a slanted side keeps a record of the wall cells and template pixels its measuring read. A cut that changes none of them keeps the panel's facts instead of measuring it again (`whyMeasureAgain` in `src/cutOutlines.ts`).
- Snap's look for the gaps beside a line reads the wall runs of each row from the kept lines (`gapMiddles` in `src/edits.ts`), not each cell.
- The cells under each planned line are kept per page, and the deepest point of a rectangular panel is worked out by arithmetic (`deepPointOfBox` in `src/requests.ts`).
- `workThen` in `App.tsx` runs a quick press at once in one render (`QUICK_WORK_MS`).

## Verification
`npm test` (53 suites; 1415 passed, 5 skipped), `npx tsc --noEmit`, eslint, both `cmp` sets, and the full `npm run both-ways` with 300 seeds and `ALLOWED_DIFFERENCES` empty.
