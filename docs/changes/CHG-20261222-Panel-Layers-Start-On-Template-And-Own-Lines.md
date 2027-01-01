---
type: "[[change]]"
id: CHG-20261222-Panel-Layers-Start-On-Template-And-Own-Lines
title: "Panel layers start on the template and layers with this plugin's lines"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0055."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]", "[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]"]
---

# Panel layers start on the template and layers with this plugin's lines

## Summary
A page now opens with only Background Layer and the layers that hold this plugin's lines ticked under Panel layers. Main Layer starts unticked, so your own drawing there cuts no panel until you tick it. The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screen is named here.
- **Main page, Panel layers.** Background Layer and every layer with lines this plugin drew start ticked. Any other layer starts unticked, including Main Layer and a layer that is only named "Panels".
- **Unchanged:** ticks you change stay as you set them while the plugin runs, on every page. So a layer with this plugin's lines on another page can start unticked; [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]] is to fix that.

## Migration
None. If your own panel borders are on Main Layer, tick it under Panel layers.

## Verification
- `npm test` on 2026-12-22: 31 suites, 809 passed, 0 failed, run by the implementer and again at close-out.
- The implementer's run of `npx tsc --noEmit` and eslint reported nothing, and `cmp` found the six files shared with Composition Guides identical.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]], step 11.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [x] A layer with this plugin's lines starts ticked over remembered ticks ([[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]).
