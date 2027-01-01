---
type: "[[change]]"
id: CHG-20261224-The-Planners-Work-Out-Lines-Quicker
title: "The planners of border lines and white marks work quicker inside"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Coordinator task for TASK-0085 twelfth round, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# The planners of border lines and white marks work quicker inside

## Summary
Presses that plan border lines and white marks show 2 to 6 ms sooner on the Mac without the JIT, about 30 to 90 ms on the tablet, with every line, white mark, message and order the same. After seven cuts, a Border width pick on one panel shows in 27 ms instead of 33 ms, and on the owner's page Border width with nothing selected in 44 ms instead of 49 ms. Three rules in `src/edits.ts` changed inside, and no rule changed what it answers.

## Impact
- **`plannedLines`.** It used to look through every later change for each planned line, to leave out a line a later change takes away. It now files the lines changes take away by the sum of their end points (`removalsByEnds`) and looks only among those with the same sum.
- **`coverOf`.** It gives `coversPixel` for one line, with the line's direction and length worked out once, in the same steps. `bandPixels`, `rowSpanOf` and `darkUnder` use it.
- **`darkUnder`.** It no longer builds small arrays for each column it reads. The app's Babel set-up turns each `[a, b] = [...]` into a helper call, on the tablet too.
- **Tests.** `__tests__/edits.test.ts` compares `plannedLines` with the old search on 300 random lists of changes, and `coverOf` with `coversPixel` pixel by pixel on 200 random lines.

## Verification
- `npm test`: 1466 passed in 55 suites, none skipped. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` are clean; both `cmp` sets are unchanged.
- `npm run both-ways`: 300 seeds, 0 with a difference, in 1584 s (`bothways-r12b.txt`). It started at 02:11:27 on 2026-12-24; the last source edit was at 02:09:04 (a test, `__tests__/screen.test.tsx`; the last edit of `src/` was at 02:00:48).
- `npm run speed:tablet`: the figures are in TASK-0085, "Outcome, twelfth round".

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated
