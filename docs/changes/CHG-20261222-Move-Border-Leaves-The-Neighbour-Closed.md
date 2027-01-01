---
type: "[[change]]"
id: CHG-20261222-Move-Border-Leaves-The-Neighbour-Closed
title: "Changing one panel's border no longer opens the panel beside it"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0060."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
---

# Changing one panel's border no longer opens the panel beside it

## Summary
Move border, To page edge and Border style no longer paint white over the neighbouring panel's part of a border that both panels share. Two other faults on the present pages are fixed too: a corner that could sit about 2 px off, and a Merge that planned nothing after Move border. The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Edit page.** When two panels share a border with no gap, Move border (making the panel smaller), To page edge and Border style leave the neighbour closed. Before, a top or bottom border of the template or of your own drawing that ran across both panels lost part of the neighbour's side.
- **Split and Edit pages.** A level or upright line that you drew is now measured to the pixel. Where it meets a slanted line of yours, the corner no longer sits about 2 px off.
- **Main page.** Merge after Move border on a template now plans the merge. Before, it could plan no change at all.

## Not on any screen yet
The plugin's rules can now hold, move, slant and remove a border that is already on the page. No page offers this until [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]].

## Migration
None.

## Verification
- On 2026-12-22 `npm test` ran 32 suites, 1014 passed, 0 failed (975 before). The implementer's run and a second run at close-out agree.
- `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- No existing test expectation changed. There is no new kind of planned change, and `src/supernote.ts` is untouched.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
- [x] [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] fixes a refusal sentence that can advise a move that is refused too, and checks a tap between two L-shaped panels.
