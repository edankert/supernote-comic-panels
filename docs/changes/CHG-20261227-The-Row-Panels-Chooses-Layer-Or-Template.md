---
type: "[[change]]"
id: CHG-20261227-The-Row-Panels-Chooses-Layer-Or-Template
title: "The row Panels chooses between a panel layer and a template"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, on the choice between a panel layer and a template"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The row Panels chooses between a panel layer and a template

## Summary
A row "Panels" stands under the picture with two buttons, "Layer on top" and "Template". The chosen one is black. It replaces the row "Draw as" that was hidden on Page set-up.

## Impact
- **A tap** changes the choice at once, and the band says what Draw will do with it.
- **The template row** on Page set-up and the warnings under the rows show only with "Template".
- **The picture** is about 1 % smaller, to make room for the row.
- **Not built yet:** with "Layer on top" the lines go on the layer you chose, as before. The layer is not moved to the top and the gaps are not made white ([[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]).
