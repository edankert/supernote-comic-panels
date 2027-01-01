---
type: "[[task]]"
id: TASK-0036
title: "Manual cuts: the way is renamed, the selected cut is marked, and cuts of both directions stay"
status: superseded
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, after using build 0.0.12 on the tablet"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]","[[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]]","[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0006-One-Main-Page-On-Device]]"]
superseded_by: "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]"
---

# Manual cuts: the way is renamed, the selected cut is marked, and cuts of both directions stay

Superseded by [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]). Kept: lines of both directions in one panel, and one dashed selected line with handles. Changed: the middle handle moves a line and the end handles slant it, whatever other lines the panel has. Its tablet check is dropped; [[TST-0010-One-Working-Page-On-Device]] walks the new page.

After this task, the Split page's way "Cut where I tap" is called **Manual**. The selected cut is marked with a dashed line and is the only cut that shows its round drag handles. Changing Direction no longer takes the cuts away: it sets the way of the next cut, so one panel can hold cuts side by side and one above the other at once. Straight cuts of the two directions may cross, and make a grid of pieces. A slanted cut may not be crossed.

> [!note] Reported — 2026-12-20, after using build 0.0.12 on the tablet
> Wishes:
> - The gaps, line widths and margins stand beside the picture of the page, in a good layout.
> - The page border always shows, also on a page with panels.
> - The border colours show as real colours, as the other plugins do.
> - Split selection:
>   - "Cut where I tap" is renamed Manual.
>   - The selected cut is easier to see.
>   - Cuts stay when the direction changes.
>   - Only the selected cut shows its drag handles. This is a suggestion; another way to mark it is open.

This task answers the four "Split selection" points. It builds on [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] (several cuts, draggable ends).

## Today
- The three ways on the Split page are Grid, Layout and Cut where I tap (`SPLIT_WAY_CHOICES` in `src/plan.ts`; the value `'tap'`).
- Every cut shows two round handles, 28 units across, white with a black ring, filled black when the cut is selected (`CutHandle` in `src/SplitPage.tsx`). A cut itself shows only as its two planned black lines, so a selected cut looks like any other. A new cut is not selected.
- All cuts of a panel share one direction (`SplitWay` `{kind: 'tap', direction, cuts}` in `src/edits.ts`). Changing Direction takes all cuts away.

## Why TASK-0025 refused crossing cuts and two directions
- A cut runs from border to border of the whole panel. `cutLines` in `src/edits.ts` draws each cut as two long black lines, from the old border's outer edge to the opposite outer edge, with a white mark where each end meets an old border. It knows nothing of crossings.
- `cutsOnPage`, `cutProblem` and `moveCutEnd` measure cuts along one axis only: they sort the cuts by where they start and check each against its neighbour.
- So a side-by-side cut and a one-above-the-other cut would cross, and each cut's black lines would run straight through the other cut's gap. The new panels would be closed off by lines lying in the gaps. Two crossing cuts of one direction can only happen when one is slanted, and they make triangles, which Split and Merge later refuse.
- Keeping one direction and no crossings made these cases impossible. "Changing Direction takes all cuts away" (`setDirection` in `src/SplitPage.tsx`) kept a panel to one direction.

## The cut model after this task
Assumptions; the owner can overrule them:
- **Each cut has its own direction.** A cut becomes `{direction, from, to}`. The Direction row sets the direction of the next tapped cut only. Changing it keeps every cut, and does not turn the selected cut.
- **Cuts of one direction only:** everything stays as in TASK-0025. Cuts may slant by their handles, may not cross, and must leave each new panel at least `MIN_PANEL_PX` (24 px) wide at both ends. The lines come from `cutLines`, as today.
- **Cuts of both directions:** every cut is straight and runs from border to border, so each side-by-side cut crosses each one-above-the-other cut. The pieces form a grid: columns between the side-by-side cuts (with the side-by-side gap), rows between the other cuts (with the one-above-the-other gap). `newPanels` returns these rectangles, and `splitLines` plans their black lines and white marks piece by piece, exactly as it does for Grid today. So the black lines stop at every crossing gap, white marks go only where a gap meets an old template or user border, and a side this plugin drew is taken away and redrawn in pieces.
- **The rules within one direction still hold** when both are present: cuts of one direction may not come closer than 24 px plus the gap, or closer than that to the panel's side. Cuts of different directions always cross; that is allowed.
- **A handle moves the whole cut while the panel has cuts of both directions.** Both ends follow the finger, so the cut stays straight and parallel. With cuts of one direction only, a handle slants its cut, as today.
- **A slanted cut may not be crossed.** A tap that would add a cut of the other direction while a slanted cut exists adds nothing, and the message line says: "A slanted cut cannot be crossed. Make it straight or remove it first." (An end dragged to less than 8 px from the other end makes a cut straight again, `SNAP_STRAIGHT_PX`.)
- **Several selected panels:** the cuts are kept as shares of the panel and applied to every selected panel, as today.
- **Reset** takes every cut away, of both directions, and keeps Manual chosen.
- **Draw needs no change.** It already takes the straight lines and white marks that Grid plans. The new route uses Grid's planning, so this mix is not new to Draw.

## How the selected cut looks on the e-ink screen
Recommendation; the owner can overrule it:
- **The selected cut:** a dashed black line along the middle of its gap, 4 units wide, dashes 12 units long and 8 apart, from one end of the cut to the other. Its two round handles are shown, 36 units across (up from 28), filled black with a white ring, in the 56-unit touch square.
- **Every other cut:** only its two planned black lines, exactly as Draw will put them in. No handles and no dashes.
- **Why dashes and not a thicker line:** the black lines in the preview are the preview of the Draw, so they keep their real width. A dashed line in the gap is on the screen only and reads clearly in black and white. The dashes are short views turned to the cut's slant, built like `lineStyle` in `src/PlannedLines.tsx`. `borderStyle: 'dashed'` is not used, because Android draws it only with equal widths on all four sides and does not turn it.
- **Choosing a cut:** a new cut is selected as soon as it is added, so its handles show at once. A tap on another cut selects that cut, as today (`cutAt`). Remove cut takes away the selected cut; then no cut is selected, and the message line says "Tap a cut to select it." With no cut selected, Remove cut takes away the last cut added, as today. The message line for a selected cut stays "Cut 2 is selected. Remove cut takes it away."

## The rename
- `SPLIT_WAY_CHOICES`: the label "Cut where I tap" becomes "Manual". The value `'tap'` stays, so the way remembered while the plugin runs (`knownSplitWay`) still works.
- Every screen text and the README say Manual. Code comments may say Manual too. The Direction row's description becomes "The next cut you tap runs this way. Cuts made before keep their own way." (72 characters, under `ROW_DESCRIPTION_MAX` 85).
- The notes under `docs/` that describe the Split page (FEAT-0004 "Split", [[TST-0006-One-Main-Page-On-Device]]) say Manual once this lands.

## Steps
Three commits, in this order, so each can be checked on its own:
1. **The rename**, with the tests that name the label.
2. **The selected cut**: the dashed line, handles only on the selected cut, a new cut selected at once.
3. **Both directions**: a direction per cut, Direction keeps the cuts, the grid route for straight cuts of both directions, whole-cut moves, and the refusal for crossing a slanted cut.

## Definition of Done
- [x] Unit tests (`src/edits.ts`): one side-by-side cut and one one-above-the-other cut on a panel give four rectangles and the same lines as Grid 2 by 2 with the cuts in the same places; two side-by-side cuts and one other cut give six pieces; a cut of one direction too close to another of the same direction is refused as today, while cuts of different directions crossing is not refused; adding a cut of the other direction while a slanted cut exists is refused with the sentence above; with cuts of both directions a handle moves both ends; `gapsUsed` names both gaps when both directions are present, so a gap too narrow for the Border width is refused; a side this plugin drew is redrawn in pieces with no white mark on it; the cuts as shares give the same pieces in two selected panels of different sizes. Evidence: `npx jest __tests__/edits.test.ts -t "TASK-0036"`, 8 passed, in the describe "Manual with cuts both ways"; and `npx jest __tests__/whiteMarks.test.ts -t "TASK-0036"`, 6 passed (one and two cuts each way on a template border measured to the pixel, gaps 48 and 32).
- [x] Unit tests: `SPLIT_WAY_CHOICES` labels are Grid, Layout, Manual; the Direction row's description fits `ROW_DESCRIPTION_MAX`. Evidence: `__tests__/plan.test.ts` expects the labels `['Grid', 'Layout', 'Manual']` and the values `['grid', 'layout', 'tap']`, and the Direction description within `ROW_DESCRIPTION_MAX`; passes in `npm test`.
- [x] Screen tests against the stand-in Supernote: the Split page shows Manual; a tap adds a cut that is selected at once and shows two handles and the dashed line; a second tap adds a second cut, which takes the selection, and the first cut loses its handles and dashes; a tap on the first cut selects it again; switching Direction keeps both cuts and the next tap adds a cut the other way; the preview then shows the grid of pieces; Reset takes all cuts away and keeps Manual chosen; ‹ plans the split and Draw receives its lines. Evidence: `npx jest __tests__/screen.test.tsx -t "TASK-0036"`: "5 passed", including "a new cut is selected at once and alone shows its handles and a dashed line; Direction keeps the cuts and the next cut runs the other way, making a grid (TASK-0036)" and "with cuts both ways a handle moves the whole cut, which stays straight; ‹ plans the grid of pieces and Draw receives its lines (TASK-0036)".
- [x] One CPTIME log line per cut added, moved, removed or refused, as today, now naming the cut's direction. Evidence: the screen tests match `CPTIME split cut: added cut 3 one above the other, ends …`, `removed cut 1 side by side`, `cut 1 side by side not moved (cross)` and `cut 3 side by side refused (side)`.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds the shared files identical with supernote-composition-guides (`src/pixels.ts` may differ only while [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] is being built). Evidence, 2026-12-20: `npm test` "Test Suites: 26 passed, 26 total", "Tests: 575 passed, 575 total"; `npx tsc --noEmit` printed nothing; `npx eslint src __tests__ App.tsx index.js` printed nothing; `cmp` found all six shared files identical, `src/pixels.ts` included.
- [x] The README, FEAT-0004's "Split" section and the Split steps of [[TST-0006-One-Main-Page-On-Device]] describe Manual, the selected cut and cuts of both directions. Evidence: README "The Split page" names Manual; FEAT-0004 "Split" has the Manual bullet with its five rules; TST-0006 steps 3b and the new 3c, and their Expect entries, use Manual, the selected cut and cuts both ways.
- [ ] Tablet check with the owner on a new build: he can see at a glance which cut is selected; only that cut has handles; a cut each way on one panel is drawn on the note as the preview showed, with the gaps open at the crossing.


## Outcome
On the Split page the way "Cut where I tap" is now called Manual; the stored value stays `tap`. A new cut is selected as soon as it is added. Only the selected cut shows its two round handles (36 units, black with a white ring) and a dashed line along the middle of its gap; the other cuts show only their planned black lines. A tap on a cut selects it. After Remove cut no cut is selected and the message line says "Tap a cut to select it."

Changing Direction keeps the cuts: it sets the direction of the next cut only. Each cut carries its own direction (`Cut = {direction, from, to}` in `src/edits.ts`). Cuts of one direction behave as in TASK-0025 and are drawn by `cutLines`. When a panel has straight cuts of both directions, `newPanels` returns the grid of pieces and `splitLines` plans their lines, the same code Grid uses; a cut at the middle each way gives the same lines as Grid 2 by 2. While a panel has cuts both ways, a handle moves the whole cut, which stays straight (`moveCut`). A tap of the other direction while a slanted cut exists adds nothing and says "A slanted cut cannot be crossed. Make it straight or remove it first." (`addCut`, `cutsProblem`). Draw did not change.

The dashes are short views, turned to the cut's slant when it slants (`dashStyles` in `src/SplitPage.tsx`), and are only on the screen. Each CPTIME split cut line now names the direction, for example `CPTIME split cut: added cut 3 one above the other, ends …,500 and …,500 on the page, 3 cuts`, and a refused tap adds a line such as `cut 3 side by side refused (side)`. The preview line for cuts both ways reads `tap 3 cuts, side by side at 0.33 and 0.75, one above the other at 0.37`.

Readings chosen where the note left room: a refused tap logs both the tap line and a "refused" cut line; when a cut of the second direction arrives, cuts that had been made straight by snapping get both ends at their mean share; a plan with cuts both ways and a slanted cut is refused with the slanted sentence; the three steps were built in one working tree, not three commits, since committing is the closer's job. Not done: the tablet check.

## Notes
- Impact: this changes four of TASK-0025's assumptions ("All cuts of one panel share one direction", "Two cuts may not cross", "A new cut is not selected on its own", "Changing Direction takes all cuts away"). TASK-0025's tablet check is still open and its status stays as it is; its Outcome gets one line pointing here when this lands.
- [[TASK-0030-Finer-Gaps-Side-By-Side-And-One-Above-The-Other]] gave each direction its own gap. With cuts of both directions both gaps are used at once.
- The white marks where a gap meets an old border are the ones Grid already makes; [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] applies as before.
- Files: `src/edits.ts`, `src/SplitPage.tsx`, `src/plan.ts`, `src/PlannedLines.tsx` (only if the dashes go there), README and tests. None of them is a shared file, and none is a file [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] is changing now, so this task can be built beside the main-page tasks.
- Risk scan: no trigger applies. No new package, path, setting or environment variable.
