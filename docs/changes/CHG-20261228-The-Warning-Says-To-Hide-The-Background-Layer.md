---
type: "[[change]]"
id: CHG-20261228-The-Warning-Says-To-Hide-The-Background-Layer
title: "The warning says to hide the Background Layer"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0136; chat, 2026-12-28, on 0.0.44"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0136-The-Warning-Says-To-Hide-The-Background-Layer]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The warning says to hide the Background Layer

## Summary
When an old border of the template stays in sight with "Layer on top", the band now says "An old border stays: it is in the template. Hide the Background Layer." It said "Set another one." before. Once that layer is hidden, the band and the picture no longer name the old border.

## Impact
- **Who hides it:** the user, in the Supernote's own layer list. A plugin cannot.
- **A line of the user's on a hidden layer** is not named either.
- **Draw** does the same as before.
