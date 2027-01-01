---
type: "[[change]]"
id: CHG-20261228-The-Band-Shows-A-Warning-Sign
title: "The band shows a warning sign"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0133; the owner, 2026-12-28, card e3d44d351d4e"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0133-The-Band-Shows-A-Warning-Sign]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The band shows a warning sign

## Summary
A warning in the band under the title bar now has a black triangle with "!" and bold text, so it cannot be taken for a hint.

## Impact
- **What warns:** undo cannot take this Draw back, "Template" adds a page, and an old border stays in sight. With more than one, what cannot be undone comes first.
- **Hints give way:** while a warning shows, the band drops the count of selected panels, "Planned: …", the hint about selecting and the sentence of the row Panels.
- **Other messages**, such as the answer to a tap or why a choice is off, stand on the line under the warning.
- **"Template" text** is now "Draw adds a page after this one. Undo cannot take it back." Beside another warning about undo, the second sentence is left out.
- **Help:** one step under "Draw and Undo" says what the triangle means.
- `src/Look.tsx` and `__tests__/look.test.tsx` were copied from Drawing Guides.

## Verification
- Tests under "a warning in the band (TASK-0133)" in `__tests__/screen.test.tsx`, and `look.test.tsx`.
- Not seen on a Supernote yet: step 48 of [[TST-0010-One-Working-Page-On-Device]].
