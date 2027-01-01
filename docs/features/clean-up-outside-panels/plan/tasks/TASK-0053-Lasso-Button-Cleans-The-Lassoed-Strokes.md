---
type: "[[task]]"
id: TASK-0053
title: "A button in the lasso toolbar cleans only the lassoed strokes"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-21
updated: 2027-01-01
source: ["Chat, 2026-12-21", "A plan file outside the repo, Part 1"]
parent:
origin: "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"
effort: "M"
due: ""
depends: ["[[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]"]
blocks: []
related: ["[[RISK-0008-The-Clean-Up-Press-Changes-The-Note-With-No-Preview]]"]
tests: ["[[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]"]
---

# A button in the lasso toolbar cleans only the lassoed strokes

After this task, the lasso toolbar has a Comic Panels button that cleans only the strokes in the lasso, with the same rules and settings as "Clean up panels". It is a later task: the whole-page button comes first, and a lasso button that changes the lassoed strokes has not been measured. The probe measured only that a no-screen press from the lasso toolbar reaches the plugin and leaves the selection as it was (supernote-plugins-common `docs/reference/REF-0014-Plugin-Buttons-And-How-A-Plugin-Opens.md`).

## What it needs
- Measure first, in supernote-event-probe: a lasso-toolbar press with no screen that cuts and deletes lassoed strokes, and what happens to the lasso afterwards (does it stay, does it hold the cut pieces, can it be moved).
- Then: a lasso button with `showType` 0 and `editDataTypes: [0]` (handwriting), a new id in `src/buttons.ts`, the strokes of the lasso (`readLassoBox` and the elements in it) passed to the plan of [[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]. The existing lasso button "Panel" (id 101) stays.
- Name: "Clean up" (assumption).

## Definition of Done
- [ ] The measurement is recorded in REF-0014 and here.
- [ ] Screen tests: only the lassoed strokes are planned; the rest of the page is untouched.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged.
- [ ] Tablet check with the owner ([[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]).
