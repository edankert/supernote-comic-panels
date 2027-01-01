---
type: "[[change]]"
id: CHG-20261223-A-Slant-Of-A-Border-On-The-Page-Is-Worked-Out-On-Outlines
title: "A new slant of a border on the page is worked out on kept panel outlines when the panels beside it are boxes"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Coordinator task for TASK-0082, TASK-0085 ninth round, 2026-12-23"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# A new slant of a border on the page is worked out on kept panel outlines when the panels beside it are boxes

## Summary
A slant given to a border on the page is now planned on the kept panel outlines when the two panels beside the border are kept as boxes. The merge inside the slant is a Merge on outlines, and the joined panel is cut as a slanted line is cut, so the page keeps its outlines afterwards. On the owner's page nothing changes yet: the panels beside its slanted border have a slanted side and ink inside, and those still go to the cells. What is planned is the same as before: the full comparison of the two ways finds no difference on 300 random plans.

## Impact
- **Main page, a held border on the page let go at another slant.** The same plan as before. On a page of boxes, the panels after it are kept, so the next press does not measure the page from the cells.
- **`src/edits.ts`.** `joinPair` and `planSlantBorder` take an optional `joinedOn`: where the page after the merge is read. By default it is the painted walls, as before; the arithmetic is unchanged.
- **`src/requests.ts`.** 'slant' is in `ON_OUTLINES`; new `joinedOnOutlines` and `makerOn`. A slant beside a panel kept by its cells goes to the cells before any merge is tried.

## Verification
- `npm test`: 1461 passed in 55 suites, none skipped.
- `npm run both-ways`: 300 seeds, 0 with a difference (1554 s; started 22:46:53, last source edit 22:46:22).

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
