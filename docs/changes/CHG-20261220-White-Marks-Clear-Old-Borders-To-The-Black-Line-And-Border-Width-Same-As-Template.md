---
type: "[[change]]"
id: CHG-20261220-White-Marks-Clear-Old-Borders-To-The-Black-Line-And-Border-Width-Same-As-Template
title: "White marks clear old borders up to the new line, Border width offers Same as template (in version 0.0.13)"
status: merged
owner: user:owner
created: 2026-12-20
updated: 2026-12-20
source: ["Chat, 2026-12-20, after walking build 0.0.9", "Chat, 2026-12-20, answering the open question about a Border width choice \"Same as the template\""]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0031-Border-Width-Offers-Same-As-The-Template]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[CHG-20261220-Version-0-0-12-Merge-Lines-Fit-Margins-And-Gaps-On-Main-Page-Border-Colour]]"]
---

# White marks clear old borders up to the new line, Border width offers Same as template

## Summary
After a split, a cut or a merge of template panels, the old border is now cleared right up to each new black line, so no stub of it stays beside the line. The Border width drop-down also gains "Same as template". Both changes are in version 0.0.13, which is in `MyStyle` on the Supernote and replaces 0.0.12. The install on 2026-12-20 ended with "Version 0.0.13 is in MyStyle on the Supernote." Nothing in it has been walked on the tablet yet.

## Impact
- **White marks** ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]). The Supernote draws the ends of a white mark round, and the plugin placed them as if square. That left 1 to 4 px of the old border beside each new line, which looked like lines sticking out of the panels. `markAlong` in `src/edits.ts` now places each end by a pixel model (`coversPixel`), border row by row. It clears up to the black line drawn after it and never past that line's far edge, nor into a border that stays. `splitLines`, the cut ends of `cutLines` and `planMerge` use it.
- **Longer lines.** A split's new lines now reach the outer pixel of an old border read to the pixel. A merge's closing lines run from the upper border's top pixel to the lower border's bottom pixel. A slanted cut gets a second white mark beside each slanted line.
- **Border width, Same as template** ([[TASK-0031-Border-Width-Offers-Same-As-The-Template]]). With the choice, a split's new lines are as wide as the panel's template border: upright lines take the left and right borders' width, level lines the top and bottom borders', the thinner where the two differ. When no border of the panel is read to the pixel, the lines take the width of this plugin's own lines there, or 6 px, and the Split page says "No template border found here: new lines are 6 px." Merge does not change.
- **A second defect, fixed on the way.** On a panel whose borders are 9 px on one side and 8 px on the other, Grid ended the new panels half a pixel past the panel's edge. The split then drew a black line along the old bottom border and planned no white mark there. `placeCells` in `src/layouts.ts` now ends the last column and row on the panel's own edge.

## Migration
None. A note drawn with an earlier version opens as before.

## Verification
- `npm test`: 24 suites, 533 passed, 0 failed. `npx tsc --noEmit` and eslint exit 0. The six files shared with Composition Guides are identical (`cmp`). Checked by the main session on 2026-12-20.
- **Not verified:** nothing here has been walked on a Supernote. The tests draw the plan pixel by pixel on a model of the device. Whether the real round ends match that model, whether "Same as template" is cut short in its box, and whether any stub remains are open. Both tasks stay `doing` with their tablet boxes unticked. See [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] and [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]].
