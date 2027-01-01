---
type: "[[change]]"
id: CHG-20261229-Template-Keeps-Going-Cuts-Hold-Together-Templates-On-The-Front-Page
title: "0.0.48: \"Template\" copies strokes without a tap, cuts behave, Templates is on the front page"
status: merged
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, on version 0.0.47, see REF-0008"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0155-The-Lasso-Button-Panel-Goes]]", "[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]", "[[RISK-0016-The-Sticker-File-Format-Can-Change]]", "[[TASK-0152-The-Picture-Check-Allows-The-Edge-Of-An-Old-Border]]", "[[TASK-0153-Lines-Held-Together-Also-After-A-Move-And-Beside-Selected-Panels]]", "[[TASK-0154-Templates-And-Messages-On-The-Front-Page]]", "[[REF-0008-Owners-Remarks-On-0.0.47]]"]
---

# 0.0.48: "Template", held cuts and the front page

## Summary
In 0.0.48 "Template" copies pen strokes without a tap in the lasso menu after a restart. It no longer keeps a page only because the soft edge of an old border is gone, the faults with cuts from 0.0.47 are solved, and Templates and all messages are on the working page. Version 0.0.48 was copied to `MyStyle` on 2026-12-29 at 12:04 and never installed: "Template" does not work in it, because the copy was not moved back to its place. Version 0.0.49, installed on 2026-12-29 at 12:42, has that move and replaced two of the owner's pages exactly, without a tap, and its Draw also stops when another page is open after an interruption (TASK-0156).

## Impact

"Template":
- **Before:** on 2026-12-29 the plugin kept page 8 and added a copy, although the copy was complete. 2 very light pixels at the edge of an old template border were missing.
- **Now:** such pixels beside a white line of this plugin are allowed, and the page is replaced. Missing pen ink still keeps both pages.
- **No tap for strokes:** the plugin writes the copy of a layer of strokes itself, from the saved note, and compares every copied stroke with its original before the old page goes (TASK-0151). Before, the Supernote refused each copy after a restart until a plugin's button was tapped in the lasso menu.
- **Still the same:** a layer with a picture, text box, heading or link needs that one tap after a restart. The dialog after Draw then says what to do.

Cuts:
- **Outer border:** an outer border of a panel with a slanted side now snaps to the outer borders and gaps of other panels, not only to the margin.
- **After a move:** all pieces of a line show held at once, not one piece first.
- **While dragging:** the old place of a cut is grey between selected panels, so no white strip shows there.
- **Tap away from the selection:** a tap on a cut beside no selected panel holds the whole line. A tap beside a selected panel still holds only the pieces there.
- **After a Gap pick:** a border already on the page can still be moved and merged, and a move keeps the new gap. A Gap pick on one single drawn line now changes it; before, nothing happened.

Lasso menu:
- **"Panel" is gone:** Comic Panels opens from the toolbar only. A tap on a panel in the picture selects it, as before (TASK-0155).

Working page:
- **Templates:** the row "Templates" stands under "Draw panels in" and is gone from Page set-up.
- **Messages:** the notes about "Template" stand under the title bar with the other messages. Nothing stands under the last row.
- **"Layer" and "Template":** the two buttons together are as wide as the drop-down of Width.
- **"Draw on layer":** the sentence says whether Draw moves the layer to the top, or leaves it because your drawing is on it.

## Documentation Coverage (All Types Considered)

- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: new
- changes: new
- snapshot: updated

## Verification
- On 2026-12-29 at 10:57, with the copy without a tap: `npm test` 3449 of 3449 in 55 s, and 3454 of 3454 at 12:03 after the button "Panel" went; tsc clean, eslint 0 errors, 33 gradle unit tests pass. The Supernote accepted such a sticker file from the plugin Event Probe at 10:27 (TASK-0151).
- On 2026-12-29 at 10:20, before that part: `npm test` 3407 of 3407 in 54 s, tsc clean, eslint 0 errors, the gradle unit tests pass, `both-ways` 9588 comparisons with 0 differences.
- The manual steps are in [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and [[TST-0010-One-Working-Page-On-Device]].

## Follow-ups
- [x] Installed as 0.0.49; steps 1 to 3 were run on 2026-12-29. What came next is in [[CHG-20261229-Faster-Template-Headings-And-Links-Cuts-Per-Panel]].
