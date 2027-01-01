---
type: "[[change]]"
id: CHG-20261228-Template-Adds-No-Page-For-A-Clear-Alone
title: "Template adds no page for a clear alone"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0135; the owner, 2026-12-28, on 0.0.43"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0135-Template-Adds-A-Page-Only-When-The-Panels-Change]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Template adds no page for a clear alone

## Summary
With "Template" and "Update this page", a Draw with only a planned clear now removes the drawing and stops there when nothing would go into a new background. The band no longer says that it adds a page.

## Impact
- **When:** only clears are planned, no line of this plugin stays on a layer that goes into the background, and no straight line of the user's is a panel border.
- **What is gone:** the sentence about the new page in the band, the warnings under the rows about it, and the 4 s of work on a page that was then refused.
- **What stays:** the warning that undo cannot take the clear back. A Draw that changes panels, and "Add an empty page", add a page as before.
- **Help and README** say that a page is added when the background changes.

## Verification
- Tests under "TASK-0135" in `__tests__/screen.test.tsx` and `__tests__/template.test.ts`.
- Not seen on a Supernote yet: step 49 of [[TST-0010-One-Working-Page-On-Device]].
