---
type: "[[change]]"
id: CHG-20261217-Pick-A-Panel
title: "Pick the panel to split or clear on a picture of the page"
status: merged
owner: user:owner
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17, agreeing to the plan for picking a panel on a picture of the page"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
---

# Pick the panel to split or clear on a picture of the page

## Summary
Split and Clear now start from a picture of the note page, where the user taps the panel. This works for panels that are part of the template, which cannot be lassoed. Version 0.0.2 has it.

## Impact
- No screen changed: this repo keeps no notes per screen (surface notes), so the changes are listed here.
- The toolbar screen has an Action row: Draw a layout, Split and Clear. Split and Clear open the picture with nothing picked.
- The lasso button "Panel" opens the picture with the lassoed panel picked.
- "Panel layers" lists the layers and the template, each with a tick. The panels are found again when a tick changes. The "Panel edges" row is gone.
- The borders this plugin drew now count as panel edges only when their layer is ticked. Before, they always counted.
- A panel of the template can be cleared, but still not split.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Run it on the Supernote: [[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]].
