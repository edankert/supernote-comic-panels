---
type: "[[change]]"
id: CHG-20261228-A-Dialog-Says-When-Draw-Did-Not-Finish
title: "A dialog says when Draw did not finish"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0144-A-Dialog-Says-When-Draw-Did-Not-Finish; REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0144-A-Dialog-Says-When-Draw-Did-Not-Finish]]"]
---

# A dialog says when Draw did not finish

## Summary
When Draw did not do what the band said, the Supernote's own dialog now shows over the note after the screen has closed.

## Impact
- **When:** both pages stayed, nothing changed, only a part was done, or Draw failed. A good Draw shows no dialog.
- **Buttons:** "Close" leaves the note open; "Open again" opens Comic Panels on the open page.
- **If Draw never ended:** for instance when the plugin was stopped. The next opening says in the band to compare the page and the one after it.
- **If the dialog cannot be shown:** the band says the same words once at the next opening of that page.

## Verification
- Tests in `__tests__/drawUnfinished.test.tsx`, `__tests__/template.test.ts` and `__tests__/templateDevice.test.ts`.
- Not tried on a Supernote: showing the dialog and `showPluginView` after `closePluginView` are not measured.
