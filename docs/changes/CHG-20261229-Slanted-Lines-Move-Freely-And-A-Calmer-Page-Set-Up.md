---
type: "[[change]]"
id: CHG-20261229-Slanted-Lines-Move-Freely-And-A-Calmer-Page-Set-Up
title: "A line can be moved after other rows were moved, and Page set-up is calmer (0.0.54)"
status: merged
owner: user:owner
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, after trying 0.0.53"]
commit: ""
pr: ""
impacts: ["src/requests.ts", "src/edits.ts", "src/plan.ts", "src/PageTable.tsx", "src/PageSetUp.tsx", "src/PanelPicker.tsx"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0169-A-Slanted-Line-Can-Be-Moved-After-Other-Lines-Were-Moved]]", "[[TASK-0170-Page-Set-Up-Without-A-Message-At-Its-Foot-And-A-Better-Place-For-The-Button]]"]
---

# A line can be moved after other rows were moved, and Page set-up is calmer (0.0.54)

## Summary
A line drawn through several panels can still be moved after some of its rows were slanted on their own. Before, the plugin refused it with a sentence nobody understood.

## What changed
- **Moving:** only the part that is held moves; the rows changed before stay. A refusal now says what is in the way and what to do.
- **A gap that closes again** shows the old border as it was, with no white and no step.
- **Page set-up:** no text at its foot, a line above Panel layers, and an arrow button halfway down on a line between "This page" and "New pages" in place of "Use for new pages →".
- **The message band** is two lines high on the front page only, and one line on the other pages.

## Tested
3913 unit tests, among them the pages at 1024 × 1365, 994 × 1325 and 749 × 998 units. Not yet tried on a Supernote; a Nomad or A5X was never tried.
