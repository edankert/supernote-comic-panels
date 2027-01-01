---
type: "[[change]]"
id: CHG-20261228-The-Row-Says-Draw-Panels-In
title: "The row says Draw panels in"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0142; the owner, 2026-12-28, see REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0142-The-Row-Panels-Says-What-It-Is-For]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The row says Draw panels in

## Summary
The row "Panels" is now called "Draw panels in", stands last under the picture, and has one line that says what the chosen button does.

## Impact
- **Buttons:** "Layer on top" is now "Layer".
- **The line under Layer:** "A top layer with the panels and white gaps. It hides the drawing underneath."
- **The line under Template:** "The panels go into the page's template. No extra layer, and nothing is hidden."
- **Sizes:** the rows "Draw on layer" and "Page set-up" are 81 high instead of 93, so the picture keeps its size.
- **Help and README** use the new words.

## Verification
- `__tests__/panelsRow.test.tsx` and the screen tests.
- Not seen on a Supernote.
