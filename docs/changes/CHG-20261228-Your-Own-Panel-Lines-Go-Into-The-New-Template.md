---
type: "[[change]]"
id: CHG-20261228-Your-Own-Panel-Lines-Go-Into-The-New-Template
title: "Your own panel lines go into the new template"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0130; the owner, 2026-12-28, card 7246ed9bdafb"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0130-The-Users-Own-Panel-Lines-Go-Into-The-New-Template]]", "[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Your own panel lines go into the new template

## Summary
With "Template", the straight lines you drew yourself as panel borders are now part of the new background, so no panel is missing from it. Before, they came along as loose lines on Main Layer.

## Impact
- **The new page** has your panel lines in its background and no loose copies of them. A border you moved, merged away or took off shows only as you planned it.
- **The old page** keeps your lines as they are.
- **Other straight lines**, such as a box in a sketch inside a panel, are copied as drawing, as before. A straight line across a whole panel counts as a border.
- **The warning** "Lines you drew yourself close off … panels" is gone, as those panels are no longer missing.
- **Draw is on** with "Template" on a page that has only your own panel lines, with nothing planned.
- **A tap on "Layer on top"** no longer moves the page down one line when borders wait for Draw.

## Verification
- `__tests__/ownBorderLines.test.ts`, and tests in `__tests__/templateRun.test.ts` and `__tests__/screen.test.tsx`. `npm test`: 2739 of 2739.
- Not seen on a Supernote yet: step 15 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and step 45 of [[TST-0010-One-Working-Page-On-Device]].
