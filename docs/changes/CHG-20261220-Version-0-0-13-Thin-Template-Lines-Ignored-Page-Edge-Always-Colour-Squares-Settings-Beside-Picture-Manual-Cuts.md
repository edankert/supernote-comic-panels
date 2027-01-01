---
type: "[[change]]"
id: CHG-20261220-Version-0-0-13-Thin-Template-Lines-Ignored-Page-Edge-Always-Colour-Squares-Settings-Beside-Picture-Manual-Cuts
title: "Version 0.0.13: ruled pages count as empty, the page edge always shows, colour squares, settings beside the picture, Manual cuts both ways"
status: merged
owner: user:owner
created: 2026-12-20
updated: 2026-12-20
source: ["Cockpit, 2026-12-20: the limits for template ink of ISS-0003 (R1), recorded in TASK-0021, Decision record", "The requests after version 0.0.12 are recorded in FEAT-0004."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0033-Page-Edge-Shows-On-Every-Page]]", "[[TASK-0034-Border-Colour-Shows-Grey-Squares]]", "[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[CHG-20261220-White-Marks-Clear-Old-Borders-To-The-Black-Line-And-Border-Width-Same-As-Template]]", "[[CHG-20261220-Version-0-0-12-Merge-Lines-Fit-Margins-And-Gaps-On-Main-Page-Border-Colour]]"]
---

# Version 0.0.13: ruled pages count as empty, the page edge always shows, colour squares, settings beside the picture, Manual cuts both ways

## Summary
A ruled, dotted or grid page now counts as an empty page, so a comic can be started on it. The main page also changes its look: the page picture sits on the left and the settings in a column on the right. Version 0.0.13 has all of this and is in `MyStyle` on the Supernote, replacing 0.0.12. It also holds the white marks and Border width "Same as template" described in [[CHG-20261220-White-Marks-Clear-Old-Borders-To-The-Black-Line-And-Border-Width-Same-As-Template]] ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] step 2 and [[TASK-0031-Border-Width-Offers-Same-As-The-Template]]). Nothing in it has been walked on the tablet, so it is proven only by unit and screen tests.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Thin template lines** ([[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]). A dark line of the template counts as a panel border only from a thickness of 4 px and a length of 48 px. Ruled lines, dots and thin grid lines no longer count, so such a page shows the dashed rectangle at the margins and a tap inside it selects the page inside the margins. Template borders 4 px or thicker keep their panels, and lines on ticked layers count at any width. Clear drawing on a ruled page now offers the page inside the margins where it offered one strip. The limits are two constants in `src/pixels.ts` and in `InkCells.kt`; the Kotlin and the JavaScript reader give the same walls (shared fixture). A first read writes a `CPTIME template walls` line with its time. The same change was made in supernote-composition-guides as its TASK-0031, but that repo has built no package and installed nothing. supernote-perspective-guides TASK-0118 is held back, so its `src/pixels.ts` differs from this one for now.
- **Page edge** ([[TASK-0033-Page-Edge-Shows-On-Every-Page]]). The thin black frame at the page's edge now shows on every page, also one with panels. The dashed rectangle still shows only where a tap would select the empty page. Neither goes on the note.
- **Colour squares** ([[TASK-0034-Border-Colour-Shows-Grey-Squares]]). The Border colour drop-down became three squares filled black, dark grey and light grey. A tap picks one and a black frame marks it. The row starts on Black as before.
- **Settings beside the picture** ([[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]). The picture takes about two thirds of the width on the left. The settings run down the right: Panel layers, Layer, Border width, Border colour, Gaps, Margins. The selection row, the message line and Draw run across the foot. Nothing scrolls. The second Gaps name is now "Above and below". Panel layers is a box that opens the page of ticks. A `CPTIME main page` line gives the window and picture size.
- **Manual cuts** ([[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]). "Cut where I tap" is now called Manual. A new cut is selected at once, and only the selected cut shows its two handles and a dashed line along its gap. A tap on a cut selects it. Changing Direction keeps the cuts, and one panel can hold cuts both ways, which plan the same lines as Grid. A slanted cut cannot be crossed, and the page says so.

## Migration
None. A note drawn with an earlier version opens as before.

## Verification
- `npm test`: 26 suites, 575 passed, 0 failed. `npx tsc --noEmit` and eslint exit 0. The six files shared with Composition Guides are identical (`cmp`). Checked by the main session on 2026-12-20.
- `npm run install:device` on 2026-12-20 ended with "Version 0.0.13 is in MyStyle on the Supernote."
- **Not verified:**
  - The window size of 1024 x 1365 units is assumed in the tests. The real size, whether every drop-down opens whole and whether the rows fit without scrolling are open.
  - A slanted template border tilted over about 10 degrees from upright or level drops out under the new rule, because both its runs are shorter than 48 px. Whether any of the owner's templates has one is not known ([[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]).
  - Whether the three greys can be told apart on the e-ink screen.
  - Every tablet box of TASK-0021, 0031, 0032, 0033, 0034, 0035 and 0036 is unticked, so each task stays `doing`. The two numbers 4 and 48 have not met the owner's real ruled, dotted and grid pages.
