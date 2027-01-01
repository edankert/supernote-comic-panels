---
type: "[[change]]"
id: CHG-20261230-No-Thick-Piece-Of-Border-And-A-Margin-Tap-Finds-Its-Panel
title: "No short thick piece of border, and a tap in the margin finds its space every time"
status: merged
owner: user:owner
created: 2026-12-30
updated: 2026-12-30
source: ["TASK-0176, for release 1.0.0"]
commit: ""
pr: ""
impacts: ["src/edits.ts","src/cutOutlines.ts"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0176-Two-Small-Faults-The-Random-Changes-Found-Are-Gone]]"]
---

# No short thick piece of border, and a tap in the margin finds its space every time

## Summary
Dragging a side to the page edge no longer draws a short piece of border 32 px thick. A tap in the margin now finds a space that such sides closed off, every time.

## What changed
- A side that seems unusually thick is measured again at more places.
- When a planned line reaches the page edge, the tap is answered by the slower, exact way. It can take longer than before.

## Tested
Unit tests and 300 random plans with no difference between the two ways of working them out. Not seen on a Supernote.
