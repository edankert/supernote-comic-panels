---
type: "[[change]]"
id: CHG-20261220-Version-0-0-12-Merge-Lines-Fit-Margins-And-Gaps-On-Main-Page-Border-Colour
title: "Version 0.0.12: merge lines fit template borders, margins and gaps on the main page, a Border colour row, an empty page with an outline"
status: merged
owner: user:owner
created: 2026-12-20
updated: 2026-12-20
source: ["Chat, 2026-12-20, about version 0.0.10: the vertical closing lines of a merge lie about a pixel off; an empty page shows its edge and a dashed panel area; margins on the main page; a choice of border colour; more gap sizes, set apart for level and upright gaps."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]", "[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]", "[[TASK-0028-Margins-Row-Moves-To-The-Main-Page]]", "[[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]", "[[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[CHG-20261220-Version-0-0-11-Several-Cuts-Slanted-Cuts-Reset-Keeps-Settings]]"]
---

# Version 0.0.12: merge lines fit template borders, margins and gaps on the main page, a Border colour row, an empty page with an outline

## Summary
The main page gains three rows (Margins, Gaps, Border colour), an empty page is no longer blank in the picture, and a merge's short closing lines now lie on the template border they continue. Version 0.0.12 has all of this and is in `MyStyle` on the Supernote, replacing 0.0.11. Nothing in it has been walked on the tablet yet, so it is proven only by unit and screen tests (`npm test`: 23 suites, 482 passed).

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Merge, closing lines on a template border** ([[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]). When two template panels one above the other are merged, each short upright closing line now has the width of the template border it continues and lies on that border's pixels. Before, it lay on the middle of the 4 px cells the border touches and had the Border width row's width, so it sat about a pixel to the side and was a pixel too wide. A split of a template panel measures the old border to the pixel too. Panels this plugin drew already lined up and are not changed. A border the user drew by hand is still measured on the cells.
- **Empty page** ([[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]). On a page with no panels, the picture shows a thin black frame at the page's edge and a dashed rectangle at the four margins. A tap inside the rectangle selects it. Nothing dashed goes on the note. A page whose template has ruled lines or dots still shows no rectangle, because that page does not count as empty yet ([[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]).
- **Margins row** ([[TASK-0028-Margins-Row-Moves-To-The-Main-Page]]). The four Margins drop-downs (Top, Left, Bottom, Right, 0 to 300 px, starting at 120) moved from the Split page to the last row of the main page. The Split page no longer has them.
- **Gaps row** ([[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]). The Gap row of three buttons (Narrow, Medium, Wide) became two drop-downs, "Side by side" and "One above the other", each 12 to 96 px in steps of 4, both starting at 48. Grid and Layout use the first between columns and the second between rows. Cut where I tap uses the gap of its Direction. A split whose gap is less than the Border width plus 4 px is refused with a sentence. Merge uses no gap.
- **Lasso reach.** The fixed 11 px reach of the lasso that takes old lines away is gone. Draw now stops the lasso 1 px short of each neighbouring line, and takes the file way (the delete-after-read-back route) when that leaves too little reach.
- **Border colour row** ([[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]). A drop-down under Border width offers Black, Dark grey and Light grey (pen colours 0, 157 and 201). It starts on Black and is kept while the plugin runs. Every new line of a split, and a merge's closing lines, take the chosen colour. White marks stay white. The picture shows planned lines in the same grey.

## Migration
None. A note drawn with an earlier version opens as before.

## Verification
- `npm test`: 23 suites, 482 passed, 0 failed. `npx tsc --noEmit` and eslint exit 0. The six files shared with Composition Guides are identical (`cmp`).
- `npm run install:device` on 2026-12-20 ended with "Version 0.0.12 is in MyStyle on the Supernote."
- **Not verified, and the main uncertainties:**
  - The pixel model of the merge fix rests on one screenshot of page 19. It assumes a line at x with a width of W pixels is dark from x - floor((W - 1) / 2) to x + ceil((W - 1) / 2). The screenshot also shows the right closing line one pixel further right than that rule predicts, so the rule may be off by a pixel on one side. Opening the plugin on page 19 writes `CPTIME on page:` lines that show whether a planned W px line lands W or W+1 px wide.
  - Whether the main page, now with Margins, Gaps and Border colour rows, needs scrolling on the A5 X2.
  - Whether dark grey and light grey lines show clearly on the e-ink screen, and whether the template reader still finds them as borders. Recorded in [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]].
  - The tablet boxes of the five tasks are unticked, so each task stays `doing`.
