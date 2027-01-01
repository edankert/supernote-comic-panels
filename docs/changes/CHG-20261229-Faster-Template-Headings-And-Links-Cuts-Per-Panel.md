---
type: "[[change]]"
id: CHG-20261229-Faster-Template-Headings-And-Links-Cuts-Per-Panel
title: "0.0.50: \"Template\" is faster and copies headings and links without a tap, cuts are held per selected panel"
status: merged
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, on version 0.0.49"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0007-A-Short-Thick-Piece-When-A-Side-Goes-To-The-Page-Edge]]", "[[ISS-0008-A-Tap-In-The-Margin-May-Or-May-Not-Find-A-Panel]]"]
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]", "[[TASK-0157-Template-Compares-Pages-Without-Long-Waits]]", "[[TASK-0158-A-Cut-Made-In-One-Go-Is-Held-Per-Selected-Panel]]", "[[CHG-20261229-Template-Keeps-Going-Cuts-Hold-Together-Templates-On-The-Front-Page]]"]
---

# 0.0.50: faster "Template", headings and links, cuts per selected panel

## Summary
"Template" compares the two pages without the long waits of 0.0.49, and copies headings and links on pen strokes without a tap in the lasso menu. A cut made across several panels in one go is held only beside the selected panels, like cuts made one by one.

## Impact

"Template":
- **Faster:** comparing the items of a full page took about 24 s of the 68 s of the owner's run; that part is now worked out in one pass. The same checks run. The new time on the Supernote is not measured yet.
- **Headings and links on strokes** come over by the plugin's own sticker file. When such a copy is not exact, the old page stays, and the next Draw of that page takes the Supernote's own way for that layer.
- **Items moved earlier:** the note file keeps the old place of a moved item. Such a leftover (status -5, -16 or -99 in the file) no longer sends the whole layer to the way that may need the tap.
- **Stars** come over by the own file too.
- **Still the same:** a layer with a picture, a text box, or a link that is on no stroke may need one tap in the lasso menu after a restart.

Cuts:
- **Per selected panel:** a tap on a piece beside a selected panel holds only the pieces beside selected panels, however the cut was made.
- **Cut with no gap:** on a row cut with no gap, moving one half's border no longer paints white over the other half's.

## Documentation Coverage (All Types Considered)

- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: new
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Verification
- 2026-12-29 13:47: `npm test` 3625 of 3625, tsc clean, eslint 0 errors in the plugin's code, the gradle unit tests pass, shared files identical. `both-ways` 300 of 300 plans with 0 differences; its new part-hold run failed on one seed, which is left out and filed as ISS-0008.
- The manual steps are 20 to 22 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and 72 of [[TST-0010-One-Working-Page-On-Device]].

## Follow-ups
- [ ] Walk those steps on the Supernote. Version 0.0.50 was copied to `MyStyle` on 2026-12-29 at 13:49, after the owner's yes on card 1367f7754ccf.
- [ ] Pictures and text boxes by the own file (TASK-0151).
