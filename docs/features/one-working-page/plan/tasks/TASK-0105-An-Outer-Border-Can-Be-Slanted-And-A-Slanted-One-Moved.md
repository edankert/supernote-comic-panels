---
type: "[[task]]"
id: TASK-0105
title: "An outer border can be slanted, and a slanted outer border can be moved"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten comment 14 on version 0.0.35, read 2026-12-27", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# An outer border can be slanted, and a slanted outer border can be moved

After this task, the owner can slant the outer side of a panel with an end grip, and move an outer side that is slanted. An outer border is one with no panel across it. Today it can only be moved, and only while it is straight.

> [!note] Reported — 2026-12-27, handwritten on version 0.0.35
> - Comment 14: the outer sides of the panels can be selected and dragged too.

> [!note] Decided — 2026-12-27, after the review of the comments
> The review is accepted. Changes to functions and screens come first in this project. Saving templates and drawing on a new layer are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35 (`changeBorder` in `src/requests.ts`, from line 2449). An outer border can be tapped, selected and moved with its middle grip. An end grip is refused: "No panel lies across this border, so it can move but not slant." A slanted one is refused altogether: "This border is slanted and no panel lies across it, so it cannot move." Within 24 px of the page edge a moved one goes to the edge.

## What changes
- A selected outer border has three grips. An end grip slants it, and the two sides that meet it get longer or shorter to reach it.
- A slanted outer border moves with its middle grip and keeps its slant.
- The old border goes the way it does in every change: a line this plugin drew is taken away, and a border of the template or of the user's own drawing gets white marks.
- A straight outer border let go near the page edge still goes to the edge.

## Definition of Done
- [x] Failing unit tests come first: each of the four sides is slanted both ways, and a slanted one is moved both ways. The panel stays closed and keeps its other sides in line.
- [x] Unit tests: the same on a border of this plugin, of the template and of the user's own drawing. No stub of the old border is left.
- [x] Unit tests: a slant that would cross the opposite side, run off the page or make the panel too small is refused with a sentence, and the plan stays as it was.
- [x] Unit tests: an end let go within 3 degrees of straight, 15, 30 or 45 degrees turns to that angle with Snap on.
- [x] Unit test: Undo takes the slant back in one press, and the panel can be cut, merged and moved afterwards.
- [x] Screen test: an outer border shows three grips, and the numbers with their − and + work for it.
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines.
- [~] `npm run speed:tablet` ran before the first change and after the last one (7 tests passed both times, 5.8 s before and 5.6 s after). Both outputs are in the session scratchpad (`speed-before.txt`, `speed-after.txt`). Of 116 timings, none is more than 25 percent slower and none more than 3 ms slower. Opened again on 2026-12-27: these rows do not hold the new press, a slant of an outer border, which is worked out on the cells. It is being measured now. The slant of an outer border is a new press, so it has no figure from before. Its later figures are in Outcome.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. The sentence "A border with no panel across it can move but not slant" is gone, and so are the two refusals in `src/plan.ts` when nothing uses them.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: slant the right side of a panel at the edge of the panels, move it, and Draw. Step 6 no longer expects only a middle grip.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the decision above is the main session's or the planner's reading.
1. A slanted outer border does not go to the page edge, because the edge is straight. It stops with a refusal when an end would leave the page.
2. An outer border may go outside the margins, as a moved one may today.
3. Only panels with four straight sides take part, as in the other changes of borders. An L shape is refused as today.

## Outcome
- An outer border has three grips. An end grip slants it, and the middle grip moves it with its slant. `planSlantOuter` in `src/edits.ts` draws the new line from end to end and fixes the two sides at its ends: a line of this plugin is drawn again, a template side that grows gets a continuation line, and one that shrinks gets white marks. `planSlantBorder` hands an outer border to it. In `src/requests.ts`, a `slant` request has `outer: true` for such a border, outlines hand it to the cells (`OnCells`), and `whyNoSlant` uses `outerSlantProblem`. The two old refusals are gone from `src/plan.ts`; one new sentence, `OUTER_SLANT_SIDES_MESSAGE`, stands for a side beside the border that is slanted.
- Reading chosen: a border is refused when a side at one of its ends is slanted (assumption 3, four straight sides, read as sides that are level or upright beside the border). The slanted side itself can still be slanted or moved. A slanted outer border is never snapped to the page edge (assumption 1). A slanted outer border was already drawn by this plugin or is a slanted foreign side; both are found again after Draw (tested).
- Speed of the new press, rows added to `__tests__/speed/tabletTimes.speed.ts` (`otherPresses`, each followed by Undo; tablet column in ms, the same in two runs within 10 ms): the owner's slanted page, left side of the left foot strip: slant with an end grip 50 and 50; move the slanted border 60 and 50; one line in the panel after the slant 90 and 90. Page of six panels, left side of the first panel: 60 and 60; 90 and 90; 150 and 150. All of them run on the cells ("way" shows cells), and the outlines for the next tap, worked out afterwards in the background, take 8 to 17 ms on the Mac (about 120 to 260 ms on the tablet). The ruled page has no panel and so no border on the page, and a planned line is no outer border, so it has no row; the page of six panels stands in for it. Nothing is over 1000 ms, so the code is as it was and the slant is not worked out on outlines.
- Tests: `npm test` gave 66 suites, 2095 passed, 0 failed. `npx tsc --noEmit` printed nothing. eslint has no errors. `cmp` of the shared files is the same. `validate-docs.sh` is OK. `npm run both-ways`: 2 suites, 18 tests passed, no difference between cells and outlines. A slant of an outer border runs on cells only, so it is compared with itself there, not with outlines.
- Help page: the step "A border with no panel across it can move but not slant" is gone. README and [[TST-0010-One-Working-Page-On-Device]] (step 31, step 6 changed) are updated. Change note: [[CHG-20261227-An-Outer-Border-Can-Be-Slanted]].
- Not ticked: nothing in the list above. The task stays `doing` until the owner walks step 31 on the tablet.
- Sentences of `CLAUDE.md` that have to change. (1) In the passage "A selected line, planned or already on the page, is moved with its middle grip and slanted with an end grip." add: "An outer border, one with no panel across it, is slanted and moved the same way; its two end sides get longer or shorter to reach it, and it is refused when a side at one of its ends is slanted." (2) Delete "An outer border moves but does not slant." (3) In "Let go near the edge of the page, it goes to the edge" add "a slanted outer border does not go to the edge." (4) In the file list, `src/cutOutlines.ts` still says "moves a level or upright border that is on the page (to the page edge too)"; add that a slant of an outer border is worked out on the cells.

## Notes
- The comment also asks to drag and select the outer sides. Both work today for a straight one. [[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]] adds that the outer borders in line with it go along.
- This ends assumption 25 of [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "An outer border can move but not slant".
- Files: `src/requests.ts`, `src/edits.ts`, `src/cutOutlines.ts`, `src/LineGrips.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure). White marks along more slanted borders add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].- [x] `npm run speed:tablet` ran before the first change and after the last one, and has rows for the new press (see Outcome). No row of the old presses got slower (7 tests passed, 5.8 s before and 5.6 s after; of 116 timings none is more than 25 percent or more than 3 ms slower). The new rows are 150 ms or less in the tablet column, so the slant stays on the cells.
type: "[[task]]"
id: TASK-0105
title: "An outer border can be slanted, and a slanted outer border can be moved"
status: doing
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comment 14 on version 0.0.35, read 2026-12-27", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# An outer border can be slanted, and a slanted outer border can be moved

After this task, the owner can slant the outer side of a panel with an end grip, and move an outer side that is slanted. An outer border is one with no panel across it. Today it can only be moved, and only while it is straight.

> [!note] Reported — 2026-12-27, handwritten on version 0.0.35
> - Comment 14: the outer sides of the panels can be selected and dragged too.

> [!note] Decided — 2026-12-27, after the review of the comments
> The review is accepted. Changes to functions and screens come first in this project. Saving templates and drawing on a new layer are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35 (`changeBorder` in `src/requests.ts`, from line 2449). An outer border can be tapped, selected and moved with its middle grip. An end grip is refused: "No panel lies across this border, so it can move but not slant." A slanted one is refused altogether: "This border is slanted and no panel lies across it, so it cannot move." Within 24 px of the page edge a moved one goes to the edge.

## What changes
- A selected outer border has three grips. An end grip slants it, and the two sides that meet it get longer or shorter to reach it.
- A slanted outer border moves with its middle grip and keeps its slant.
- The old border goes the way it does in every change: a line this plugin drew is taken away, and a border of the template or of the user's own drawing gets white marks.
- A straight outer border let go near the page edge still goes to the edge.

## Definition of Done
- [x] Failing unit tests come first: each of the four sides is slanted both ways, and a slanted one is moved both ways. The panel stays closed and keeps its other sides in line.
- [x] Unit tests: the same on a border of this plugin, of the template and of the user's own drawing. No stub of the old border is left.
- [x] Unit tests: a slant that would cross the opposite side, run off the page or make the panel too small is refused with a sentence, and the plan stays as it was.
- [x] Unit tests: an end let go within 3 degrees of straight, 15, 30 or 45 degrees turns to that angle with Snap on.
- [x] Unit test: Undo takes the slant back in one press, and the panel can be cut, merged and moved afterwards.
- [x] Screen test: an outer border shows three grips, and the numbers with their − and + work for it.
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines.
- [~] `npm run speed:tablet` ran before the first change and after the last one (7 tests passed both times, 5.8 s before and 5.6 s after). Both outputs are in the session scratchpad (`speed-before.txt`, `speed-after.txt`). Of 116 timings, none is more than 25 percent slower and none more than 3 ms slower. Opened again on 2026-12-27: these rows do not hold the new press, a slant of an outer border, which is worked out on the cells. It is being measured now. Same box as above, written twice.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. The sentence "A border with no panel across it can move but not slant" is gone, and so are the two refusals in `src/plan.ts` when nothing uses them.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: slant the right side of a panel at the edge of the panels, move it, and Draw. Step 6 no longer expects only a middle grip.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the decision above is the main session's or the planner's reading.
1. A slanted outer border does not go to the page edge, because the edge is straight. It stops with a refusal when an end would leave the page.
2. An outer border may go outside the margins, as a moved one may today.
3. Only panels with four straight sides take part, as in the other changes of borders. An L shape is refused as today.

## Outcome
- An outer border has three grips. An end grip slants it, and the middle grip moves it with its slant. `planSlantOuter` in `src/edits.ts` draws the new line from end to end and fixes the two sides at its ends: a line of this plugin is drawn again, a template side that grows gets a continuation line, and one that shrinks gets white marks. `planSlantBorder` hands an outer border to it. In `src/requests.ts`, a `slant` request has `outer: true` for such a border, outlines hand it to the cells (`OnCells`), and `whyNoSlant` uses `outerSlantProblem`. The two old refusals are gone from `src/plan.ts`; one new sentence, `OUTER_SLANT_SIDES_MESSAGE`, stands for a side beside the border that is slanted.
- Reading chosen: a border is refused when a side at one of its ends is slanted (assumption 3, four straight sides, read as sides that are level or upright beside the border). The slanted side itself can still be slanted or moved. A slanted outer border is never snapped to the page edge (assumption 1). A slanted outer border was already drawn by this plugin or is a slanted foreign side; both are found again after Draw (tested).
- Tests: `npm test` gave 66 suites, 2095 passed, 0 failed. `npx tsc --noEmit` printed nothing. eslint has no errors. `cmp` of the shared files is the same. `validate-docs.sh` is OK. `npm run both-ways`: 2 suites, 18 tests passed, no difference between cells and outlines. A slant of an outer border runs on cells only, so it is compared with itself there, not with outlines.
- Help page: the step "A border with no panel across it can move but not slant" is gone. README and [[TST-0010-One-Working-Page-On-Device]] (step 31, step 6 changed) are updated. Change note: [[CHG-20261227-An-Outer-Border-Can-Be-Slanted]].
- Not ticked: nothing in the list above. The task stays `doing` until the owner walks step 31 on the tablet.
- Sentences of `CLAUDE.md` that have to change. (1) In the passage "A selected line, planned or already on the page, is moved with its middle grip and slanted with an end grip." add: "An outer border, one with no panel across it, is slanted and moved the same way; its two end sides get longer or shorter to reach it, and it is refused when a side at one of its ends is slanted." (2) Delete "An outer border moves but does not slant." (3) In "Let go near the edge of the page, it goes to the edge" add "a slanted outer border does not go to the edge." (4) In the file list, `src/cutOutlines.ts` still says "moves a level or upright border that is on the page (to the page edge too)"; add that a slant of an outer border is worked out on the cells.

## Notes
- The comment also asks to drag and select the outer sides. Both work today for a straight one. [[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]] adds that the outer borders in line with it go along.
- This ends assumption 25 of [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "An outer border can move but not slant".
- Files: `src/requests.ts`, `src/edits.ts`, `src/cutOutlines.ts`, `src/LineGrips.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure). White marks along more slanted borders add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].
