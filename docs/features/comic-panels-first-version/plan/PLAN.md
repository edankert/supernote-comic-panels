---
type: "[[plan]]"
title: "Comic Panels first version plan"
status: superseded
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17, the request for a comic panels plugin", "Cockpit card a99d7ab5b8b5, 2026-12-17"]
implements: ["[[FEAT-0001-Comic-Panels-First-Version]]"]
related: []
---

# Comic Panels first version plan

## Delivery sequence
1. Build the first version: the notes, the layouts, the clear rules, the device calls, the two screens, the icon and a package ([[TASK-0001-Build-The-First-Version]]).
2. Install the package and run it with the owner on a Supernote, on a copy of a note ([[TASK-0002-Run-It-On-The-Supernote]]).

## Dependencies
- Step 2 needs step 1, the owner and his Supernote.

## Open questions
All are answered by the device run in step 2; see [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]].
- Are the numbers `getLassoRect` answers with page pixels?
- Does `getElements` list headings and links with the stroke numbers they hold?
- Does an ellipse's angle count in degrees or radians? The plugin samples both and treats the ellipse as inside only when both agree.
- Does a tag survive the note being closed and opened again?
- Do element numbers stay the same between two reads of an unchanged page?
