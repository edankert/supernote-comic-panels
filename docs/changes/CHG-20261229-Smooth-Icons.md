---
type: "[[change]]"
id: CHG-20261229-Smooth-Icons
title: "The icons have real curves and the arrow stands in the middle (0.0.55)"
status: merged
owner: user:owner
created: 2026-12-29
updated: 2026-12-29
source: ["Chat, 2026-12-29, after trying 0.0.54"]
commit: ""
pr: ""
impacts: ["src/ToolBar.tsx", "src/toolPictures.ts", "src/toolIcons.ts", "src/PageTable.tsx", "src/HelpPage.tsx", "assets/icons", "scripts/make-icons.js"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0171-Smooth-Icons-And-An-Arrow-In-The-Middle-Of-Its-Button]]"]
---

# The icons have real curves and the arrow stands in the middle (0.0.55)

## Summary
The icons of the toolbar and the help page have round curves and slightly rounded corners. Before, they were made of short straight bars.

## What changed
- **Icons** are pictures, made by `scripts/make-icons.js` from the chosen shapes, one size for a Manta and Nomad and one for an A5X.
- **The arrow** on Page set-up is drawn too, in the middle of its button. The font of the Supernote has no arrow of its own.
- **Grey buttons** of the toolbar have one plain grey, with no darker dots where lines meet. Other grey buttons and rows are made paler as a whole.

## Tested
3904 unit tests. Not yet seen on a Supernote; a Nomad or A5X was never tried.
