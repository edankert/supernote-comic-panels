---
type: "[[change]]"
id: CHG-20261228-Draw-Always-Closes-The-Screen
title: "Draw always closes the screen"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0132; the owner, 2026-12-28"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0132-Draw-Always-Closes-The-Screen]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw always closes the screen

## Summary
The plugin's screen now closes after every Draw, also when something went wrong. What you have to know is said in the band before Draw.

## Impact
- **Every Draw closes:** with "Layer on top" and with "Template", also when Draw changed nothing or a step failed.
- **The texts that showed after a Draw** go to the device log only. That includes where to look when a "Template" Draw could not remove a page it added, and that a new page was not made.
- **Before Draw** the band says why the Supernote's undo cannot take this Draw back, that "Template" adds a page after this one, and that an old border stays in sight. A refused step or an unreadable stroke cannot be known beforehand.
- **"Close"** at the left of the title bar no longer shows after a Draw. A tap on a saved template and the pages of the templates are as before.
- No safety step of Draw changed.

## Verification
- Tests in `__tests__/screen.test.tsx`, `help.test.tsx` and `layerOnTop.test.ts`.
- Not seen on a Supernote yet: step 47 of [[TST-0010-One-Working-Page-On-Device]].
