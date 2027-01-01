---
type: "[[change]]"
id: CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built
title: "The owner's remarks on 0.0.46 are built"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["REF-0007; TASK-0145 to TASK-0150"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
---

# The owner's remarks on 0.0.46 are built

## Summary
Version 0.0.47 has the changes that came out of the try of 0.0.46: lines in line are held as one, slanted lines snap, a hidden template is left out, and the settings have a new form.

## Impact
- **Lines in line (TASK-0147):** a tap on a cut, or between two rows, holds every piece in line with it, straight or slanted, however it was made. The grips and the numbers change all of them. To change one row, select its panels first.
- **Snap (TASK-0148):** a slanted line snaps to the slanted gap beside it and to gap ends and corners. A straight line beside a slanted panel finds the whole gap.
- **Hidden template (TASK-0145):** the page opens without the Background Layer ticked when that is hidden. The lines of a page are read in the order they were drawn.
- **Extra line (TASK-0146):** a border no longer runs over a gap that the same Draw made. A page that has such a line keeps it.
- **Place of the lines (TASK-0150):** Draw with "Layer" could put every new line 20 to 40 px too far right and down. It placed them by the middle of the Supernote's box as soon as one line read back differed by more than 1 px. It now goes by most of the lines and checks the page after the save. Pages drawn before keep their shift.
- **Settings (TASK-0149):** one row for each setting, "Draw panels in" as the first row under the picture, and "Draw on layer" grey while Draw makes a template.

## Verification
- Tests against a stand-in Supernote, and replays of the owner's page on the Mac.
- Not tried on a Supernote yet: steps 56 to 61 of [[TST-0010-One-Working-Page-On-Device]].
