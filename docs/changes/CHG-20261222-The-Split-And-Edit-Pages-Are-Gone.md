---
type: "[[change]]"
id: CHG-20261222-The-Split-And-Edit-Pages-Are-Gone
title: "Version 0.0.16: the Split and Edit pages are gone, and one working page does their jobs"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in FEAT-0009."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0066-The-Split-And-Edit-Pages-Go]]", "[[CHG-20261222-One-Working-Page-With-One-Column]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Version 0.0.16: the Split and Edit pages are gone, and one working page does their jobs

## Summary
From version 0.0.16 you make every panel change on one page, on the picture of the note page. The Split and Edit pages are deleted, together with the functions only they had. Version 0.0.16 is in `MyStyle` on the Supernote and has not been walked yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.

What you no longer find, compared with version 0.0.15, and what does each job now:

| No longer there | What does the job now |
| --- | --- |
| The Split page and the Edit page | The working page. |
| The Change drop-down | The tools and the selection row. A new border width or colour comes from the Border width and Border colour rows. A border is moved by dragging it on the picture. |
| Manual cuts and Reset on the Split page | Lines on the picture: "Vertical line" or "Horizontal line" adds one, its grips move and slant it, and Undo takes a press back. |
| To page edge | Drag an outer border and let it go near the edge of the page. |
| Remove with "All panels" | "Start again", which also takes off the white lines an older version put on the page. |
| New panel (dragging a rectangle) | Nothing. A page that already has panels cannot get one more in the free space beside them. |
| Cover gaps | Nothing. |

One rule changed for you. A gap on a slanted line is now measured the same way in a rectangle and in a panel with a slanted side: along the border the line meets. Before, a panel with a slanted side measured it square to the line.

Two messages that named controls which are gone were reworded.

## Contracts
- `src/SplitPage.tsx` and `src/EditPage.tsx` are deleted, with the rules and texts only they used.
- In `src/supernote.ts` only `analysePanels`, its type and their imports went. Draw is unchanged.

## Migration
None. White lines that an older version put on a page with Cover gaps carry this plugin's tag, so "Start again" takes them off.

## Verification
- On 2026-12-22 `npm test` ran 34 suites, 1090 passed, 0 failed (1128 before). 40 tests of rules that are gone were removed, 36 were rewritten to reach a rule that stays another way, and 2 were added.
- `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- `npm run install:device` ran at 14:53 UTC with exit 0 on a connected Supernote and ended with "Version 0.0.16 is in MyStyle on the Supernote."
- Not run on the tablet: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner walks [[TST-0010-One-Working-Page-On-Device]] on version 0.0.16.
