---
type: "[[change]]"
id: CHG-20261217-Replace-And-Tap-Fixes
title: "Replace and Split remove the old borders, and the first tap answers at once"
status: merged
owner: user:owner
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]", "[[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
---

# Replace and Split remove the old borders, and the first tap answers at once

## Summary
"Old panels: Replace" and Split now remove the old borders, and the first tap in a panel answers at once. Before, the old borders stayed under the new ones, because the plugin looked for its new lines before the note had reloaded and found none. Now it reloads the note first, reads the page again if the lines are not there yet, and deletes the old borders only when it has found all the new ones. Version 0.0.3 has both fixes and is installed in MyStyle on the Supernote. Neither fix has been run on the device yet, so TASK-0006 and TASK-0007 stay at backlog until the owner walks TST-0003.

## Impact
- No screen changed: this repo keeps no notes per screen (surface notes), so the changes are listed here.
- Replace and Split: the old borders are gone after the new ones are drawn. When the new lines cannot be found, nothing is deleted and the screen says the old ones were kept.
- Only the borders of the picked panel are removed by Split. Other panels and the user's own lines stay.
- The picker: it shows "Looking for the panel…" while it looks for the tapped panel, and the panel search is about 280 times faster.
- A tap made during a search is ignored, so it no longer unpicks the panel that was just picked.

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
- [ ] Walk [[TST-0003-Pick-A-Panel-On-Device]] on the Supernote, in particular step 5 (Split) and steps 2 and 14 (the first tap): [[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]].
