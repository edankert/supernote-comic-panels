---
type: "[[task]]"
id: TASK-0084
title: "Planning stops rebuilding pixels, and the old way is deleted"
status: deferred
phase: "[[PHASE-999-Parking-Lot]]"
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, two messages: work on the panels pages of the plugin, not the drawing in the note, must be much quicker; panels are found in pixels, but are to be changed as vectors or another high-level model"]
parent:
origin: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "M"
due: ""
depends: ["[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]"]
blocks: []
related: ["[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Planning stops rebuilding pixels, and the old way is deleted

After this task no planned change builds the page's cells again, and the old way of planning is gone from the code. The deletion waits until the new way is confirmed on the tablet. This is step S5 of the plan.

## What is built
1. **No grid per step.** `wallsAfter` in `src/requests.ts` no longer runs for every step of a plan. The cells are built only for a counted fall-back, and for the panel area of a planned clear.
2. **The owner confirms.** The build goes on the Supernote, and he walks all of [[TST-0012-Panel-Outlines-On-Device]].
3. **The old way goes, after his confirmation.** Deleted are the setting `PlanPage.planOn` with `onOutlines` and `ON_OUTLINES`, the path that works a whole plan out on cells, and every function that then has no caller.

**What stays.** The rules in `src/edits.ts` that a fall-back needs stay, and `__tests__/edits.test.ts` keeps testing them. Assumptions 2 and 5 of the feature note need this together.

**The comparison test loses its old side.** Before the deletion, its results of the old way are written to a file. Afterwards the test compares the new way with that file.

## Files
`src/requests.ts`, `src/edits.ts`, `src/shapes.ts`, `App.tsx` where it still names the cells, the comparison test and its file of results, `README.md` if it describes the wait.

## Hard cases
- **A fall-back in the middle of a plan.** The cells are built for that step only, and the outlines of the touched panels are measured from them. The steps after it go on with outlines.
- **A plan with a clear.** Its cells must still be the ones Draw counts again.
- **Code that only looks unused.** Draw, the template and the picture also use `src/edits.ts`. Check every caller before deleting.

## Definition of Done
- [ ] A plan of 15 requests of every kind is worked out again without building a grid of cells, shown by a test that counts the builds.
- [ ] `npm run speed` before and after is in this note, beside the numbers from before this feature.
- [ ] `npm run install:device` puts the build on the Supernote, and the owner is told the version.
- [ ] The owner has walked all of [[TST-0012-Panel-Outlines-On-Device]] on the Supernote and has agreed that the new way may replace the old. The result and the date are in this note.
- [ ] After that, and not before, the old way is deleted, and no function without a caller is left behind.
- [ ] Before the deletion the results of the old way are saved, and the comparison test passes against them.
- [ ] The comparison test of old and new passes one last time right before the deletion.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- [ ] `cmp` finds both sets of shared files unchanged: the six shared with supernote-composition-guides and the five shared with supernote-plugins-common (listed in the plan, "Checks at the end of every step").
- [ ] The times from the tablet are in [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]], and [[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]] is closed or says what is left.
- [ ] After the deletion the build is installed once more, and the owner is told the version.
- [ ] A change note says what changed.

## Steps
- [ ] Stop building the cells for every step.
- [ ] Install, and ask the owner to walk the check.
- [ ] Save the results of the old way.
- [ ] Delete the old way, with its setting.
- [ ] Install again and close the risk.

## Notes
- The first part needs no answer from the owner. Build and install it, then wait only with the deletion.
- The sentences about planning in `CLAUDE.md`, "Project-specific notes", need a look after the deletion. The main session changes them.
