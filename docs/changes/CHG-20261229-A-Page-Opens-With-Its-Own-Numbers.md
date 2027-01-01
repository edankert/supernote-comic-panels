---
type: "[[change]]"
id: CHG-20261229-A-Page-Opens-With-Its-Own-Numbers
title: "0.0.52: a page opens with its own margins and gaps, both are typed to the pixel, and \"Template\" no longer keeps a good copy's old page"
status: merged
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, on version 0.0.51"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]]"]
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[REF-0009-Owners-Remarks-On-0.0.51]]", "[[TASK-0159-The-Picture-Check-Allows-Every-Soft-Edge-Of-The-Old-Template]]", "[[TASK-0160-The-Old-Place-Of-A-Dragged-Line-Shows-No-White]]", "[[TASK-0161-A-Straight-Line-Snaps-To-The-End-Of-A-Slanted-Gap]]", "[[TASK-0162-Margins-And-Gaps-Are-Set-To-The-Pixel]]", "[[TASK-0163-The-Settings-Are-Kept-With-The-Page-And-The-Note]]", "[[TASK-0164-Page-Set-Up-Shows-This-Page-And-New-Pages]]", "[[CHG-20261229-Template-Copies-Pictures-And-Text-Boxes]]"]
---

# 0.0.52: a page opens with its own margins and gaps

## Summary
A page with panels opens with the margins, gaps and border width of those panels, and every number is set to the pixel. The three faults reported on 0.0.51 are fixed: the old page that stayed after "Template", the white lines while a line is dragged, and the straight line that did not snap to a slanted gap.

## Impact

Page set-up and the numbers:
- **Margins and gaps** are number fields with − and +: margins 0 to 600 px, gaps 12 to 96 px.
- **A page with panels** shows its own margins, gaps and border width, measured from the panels. A border width that is not in the list shows as "Same as template". An empty page starts with the values last set. Nothing about them is stored in the note.
- **Page set-up** shows both sets of values side by side, "This page" and "New pages". Every value for new pages can be set by hand, and "Use for new pages" takes over those of the page.

"Template":
- **The old page goes again** when a new white line covers the soft grey edge of an old template border. In 0.0.51 two pixels of such an edge kept page 19 although page 20 was the same.

Lines:
- **While a line is dragged,** its old place looks like the panels around it, with no white between two selected panels.
- **A straight line snaps** to the place where a slanted gap of the row beside it ends.

## Documentation Coverage (All Types Considered)

- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: new
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Verification
- 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin unit tests pass, `both-ways` 300 of 300 plans with 0 differences.
- `npm test` took 68 s and `both-ways` 200 s, over the limits of 60 s and 180 s, with another project's tests running on the Mac (load 42 to 62). On a quiet Mac the time is still to be measured; before the slow tests were made quicker it was 62 s.
- An independent review found twelve faults in the new code of Page set-up, in two rounds; all are fixed or named in TASK-0164. Draw differs from 0.0.51 only in the page check of TASK-0159 and one log sentence.
- The manual steps are 23 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and 73 to 78 of [[TST-0010-One-Working-Page-On-Device]].

## Follow-ups
- [ ] Walk those steps on the Supernote. Version 0.0.52 was copied to `MyStyle` on 2026-12-29 at 17:36, as decided on card 26a5d46ee037.
- [ ] ISS-0009: moving a line of a large Grid takes seconds.
