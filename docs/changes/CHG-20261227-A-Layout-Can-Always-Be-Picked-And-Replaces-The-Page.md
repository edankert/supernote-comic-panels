---
type: "[[change]]"
id: CHG-20261227-A-Layout-Can-Always-Be-Picked-And-Replaces-The-Page
title: "A layout can always be picked, and it replaces every panel of the page"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten remarks on version 0.0.35, read 2026-12-27, comment 11"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A layout can always be picked, and it replaces every panel of the page

## Summary
The Layout button can be tapped on any page, whatever is selected. On a page that already has panels, picking a layout takes the place of all of them, and one Undo brings the old panels back. Before, the button was grey there and gave no reason, so the owner had to press Start again first and then Layout, with an Undo for each.

## Impact
- **Layout button:** on whenever the plugin can plan, with nothing, one panel, several panels or a line selected.
- **The pick:** on a page with panels it plans Start again and then the layout, as one press. The ticks under Panel layers go off and the layout's panels are selected, as after Start again. One Undo gives back the lines, the ticks and the selection. A second pick right after the first changes the same layout. The owner's own drawing stays: nothing is cleared.
- **On a page with no panels, and right after a layout,** a pick works as before.
- **The band of the list of layouts** says "A layout replaces every panel on this page." when the page has panels. With Draw as "Lines on a layer", or with Page not on "Update this page", and a template that has panels, it adds that the template's panels stay in the background of the note, because only Draw as Template with Page on "Update this page" rebuilds that background.
- **Help page:** the step of "Start a Page" about Layout says it replaces every panel the page has.
- **Unchanged:** the rule for Grid, the device calls and the safety steps of Draw.

## Verification
- `__tests__/layoutReplaces.test.ts` compares one pick with Start again and then the layout on a page of this plugin's panels and on a page of template panels, and checks one Undo and the second pick. `__tests__/screen.test.tsx` checks the button, the band, going back without a pick, Undo and that Draw takes away and draws the same lines both ways.
- Not installed on the Supernote yet. The owner walks step 29 of TST-0010 after the next install.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner walks step 29 of TST-0010 after the next install.
- [ ] The sentences of CLAUDE.md that must change are written in the Outcome of TASK-0103.
