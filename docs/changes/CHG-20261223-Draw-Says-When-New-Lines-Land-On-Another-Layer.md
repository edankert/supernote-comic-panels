---
type: "[[change]]"
id: CHG-20261223-Draw-Says-When-New-Lines-Land-On-Another-Layer
title: "Draw checks which layer its new lines landed on, and says so when it is not the chosen one"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23, after trying version 0.0.20; his words are quoted in TASK-0089."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]]", "[[RISK-0011-A-Layer-Made-In-The-Same-Draw-May-Not-Be-Opened]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw checks which layer its new lines landed on, and says so when it is not the chosen one

## Summary
Draw no longer says "Drew 52 lines on Panels" when the lines are on Main Layer. After the sticker it checks the layer of every new line. When they are on another layer, the plugin stays open, names that layer, and asks the user to take them away with the Supernote's undo and draw again. Draw deletes nothing to repair it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, message line after Draw.** When the new lines landed on another layer, it reads, for example, "The 52 new lines went onto Main Layer, not onto Panels. Close this screen and tap the Supernote's undo to take them away, then open Comic Panels and draw them again." When old lines were taken away too, it adds that a second tap brings them back. The plugin does not close.
- **Main page, message line after Draw, when the layer cannot be read.** It adds "Comic Panels could not check which layer the new lines are on." and names the layer they belong on. The plugin does not close.
- **Draw as Template.** No template is made from lines that landed on another layer, or whose layer is not known.
- **Device log.** New lines `CPTIME landing: …` (the layers of the new lines and where they were read), `CPTIME draw: getLayers, after opening N` and `CPTIME layer: the file says the open layer is N`. The route line adds where the new lines landed.

## Verification
- `__tests__/draw.test.ts`, "Draw checks the layer its new lines landed on (TASK-0089)": a stand-in Supernote that cannot open a layer made in the same Draw, as on the tablet; the layer read from the selection; the page read when the selection gives no layer; the layer not known; `newLayerByFile` on and off. No delete call in any of them.
- Not yet tried on the Supernote: step 24 of [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: new
- changes: new
- snapshot: updated
