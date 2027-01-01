---
type: "[[change]]"
id: CHG-20261222-Lines-Are-Added-And-Gripped-On-The-Page-Picture
title: "Lines are added, moved, slanted and removed on the main page's picture"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0064."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
---

# Lines are added, moved, slanted and removed on the main page's picture

## Summary
You can now add, move, slant and remove panel lines on the picture of the page, without opening the Split or Edit page. Planned lines and borders already on the page both work this way. The change is not on the Supernote yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, new row under the picture.** It has "Vertical line", "Horizontal line", Snap and "Remove line". A line button turns black, the message says "Tap where the line should go", and the next tap on the picture places one line across the selected panels.
- **Main page, selecting a line.** A tap on a line selects it. The line shows dashed with three round grips: the middle one moves it and the ends slant it. An outer border has the middle grip only. A second row shows the two end positions and the angle, each with − and +.
- **Main page, moving a line.** Only the dashed line follows the pen, and the plan is worked out once, when the pen lifts. A move that would break a later change is refused with a sentence. Border width, Border colour and Gaps show and change the selected line.
- **Main page, planned clears.** When a moved line changes the shape of a panel with a planned clear, the number of items to clear is counted again.
- **Main page, layout.** The picture never changes place or size.
- **Main page, refusals.** A move refused because the panel across is longer or shorter now advises only a step that works. A tap on a border between two L-shaped panels says why it cannot be selected.
- **Main page, new page.** A tap no longer shows "Looking for the panel…" on a page with no panels.
- **Split and Edit pages.** They stay until [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] and share the drag code of the grips.

## Contracts
- Two new files: `src/LineTools.tsx` (the rows under the picture) and `src/LineGrips.tsx` (the grips and the drag code).
- Draw, `drawTemplate` and `src/supernote.ts` are unchanged.

## Limits
- A border beside a panel without four straight sides cannot be selected.
- By calculation, with Draw as "Template" and a message of three lines, the numbers can reach the selection row.
- How long working the plan out takes on the Supernote is unknown ([[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]).

## Migration
None.

## Verification
- The implementer's run on 2026-12-22: `npm test` 33 suites, 1135 passed, 0 failed (1098 before). `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- No Draw test and no existing screen test needed a new expectation. Two unit tests changed because one refusal sentence changed.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
- [ ] [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] moves the line controls into the column.
