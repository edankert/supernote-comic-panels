---
type: "[[change]]"
id: CHG-20261227-The-Four-Side-Buttons-Are-Gone
title: "The four side buttons are gone, and Border off stands beside Clear drawing"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0119-The-Four-Side-Buttons-Go]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The four side buttons are gone, and Border off stands beside Clear drawing

## Summary
The buttons Top, Right, Bottom and Left border are gone from the toolbar. Border off is one switch for the whole panel, and it now stands right beside Clear drawing. The toolbar has three rows instead of four.

## Impact
- **Border off:** white takes all borders of the selected panels off. Black puts all four back.
- **One side only:** drag an outer border to the edge of the page. That is the only way left to take a single side off.
- **Pages from version 0.0.37** with one to three sides off still open. Such a panel can be selected, and Border off gives it all four borders.
- **Unchanged:** the device calls and the safety steps of Draw.
- **Not yet seen on a Supernote.** It is not in version 0.0.37.
