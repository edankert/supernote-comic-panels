---
type: "[[change]]"
id: CHG-20261221-Version-0-0-15-New-Panel-And-Cover-Gaps
title: "Version 0.0.15: New panel and Cover gaps"
status: merged
owner: user:owner
created: 2026-12-21
updated: 2026-12-21
source: ["The owner, 2026-12-20, on the ten ranked items of REF-0001; his words are quoted in FEAT-0005."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[CHG-20261221-Version-0-0-14-Edit-Page-Slanted-Panels-Snapping-Cuts]]"]
---

# Version 0.0.15: New panel and Cover gaps

## Summary
The Edit page has two more changes, New panel and Cover gaps. Version 0.0.15 is in `MyStyle` on the Supernote, replacing 0.0.14, and holds every change of [[CHG-20261221-Version-0-0-14-Edit-Page-Slanted-Panels-Snapping-Cuts]] as well. Nothing in it has been walked on the tablet, so it is proven only by unit, pixel and screen tests.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **New panel** ([[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]). On the Edit page, Change: New panel shows the whole page. The pen down at one corner and lifted at the other draws a rectangle anywhere, also inside another panel. Four round handles on its corners resize it, and a side snaps to a border within 24 px or to the middle or a third of the panel it lies in. The rectangle becomes four black border lines. Borders inside it are taken away (this plugin's lines) or covered with white marks (the template and the user's lines). With Border width on "Same as template", the new lines take the default width.
- **Cover gaps** ([[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]). Lays white lines over the gaps between panels and the margin, so sketching that runs over a border is hidden. The Where row picks Whole page or Selected panels. It works on the top layer only, and refuses another layer with a sentence. Nothing of the user's drawing is deleted: the change only adds white lines tagged as this plugin's. A line is at most 48 px wide, so a wider gap gets lines side by side. On a template page, drawing that crosses a template border still shows on the border, and the page says so.

## Migration
None.

## Verification
- `npm test`: 26 suites, 687 passed, 0 failed. `npx tsc --noEmit` and eslint exit 0. The six files shared with Composition Guides are identical (`cmp`). Checked by the main session on 2026-12-21.
- `npm run install:device` on 2026-12-21 ended with "Version 0.0.15 is in MyStyle on the Supernote."
- **Observation, not explained.** Once in the session, one jest suite failed to run in a full pass and passed on two re-runs. The cause is unknown. `__tests__/screen.test.tsx` takes about 78 seconds, so a timeout is one guess, and it is only a guess.
- **Not verified:**
  - Every tablet box of [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]] and [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]] is unticked, so each task stays `doing`; the same holds for every earlier task of FEAT-0005 and FEAT-0004 in 0.0.14 and 0.0.13.
  - The widest white line the Supernote accepts. 48 px (`COVER_LINE_MAX_PX`) is a guess. The device probe was not built. The first tablet Draw of Cover gaps logs each white line with its width (`CPTIME plan:`), and the next opening logs the width the Supernote kept (`CPTIME on page:`).
  - Whether white covers a stroke made earlier on the same layer ([[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]).
  - A slanted gap cannot be moved ([[TASK-0041-Move-Border-With-The-Panel-Across-Following]], "Open"), and Remove of all panels cannot preview template borders coming back.
