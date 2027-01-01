---
type: "[[feature]]"
id: FEAT-0011
title: "Panel changes are worked out on outlines, not on pixels"
status: done
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, after trying version 0.0.16 on the Supernote"]
goal: "The plugin reads the page into panels once and keeps each panel as an outline, so every tap and every planned change is worked out on the outlines and answers quickly."
requirements: []
tasks: ["[[TASK-0079-A-Test-Compares-Old-And-New-Planning]]", "[[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]", "[[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]", "[[TASK-0115-The-Comparison-Run-Takes-Minutes-Instead-Of-Half-An-Hour]]", "[[TASK-0123-The-Tests-Have-A-Time-Limit-And-Keep-To-It]]"]
deferred: ["[[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: changes-requested
review_response: "Round two asked for missing tests. They were added the same day (commit 682bb1a), and no product code changed. No third review; the feature was accepted as it stands on 2026-12-30 (card 1316dc26fe8d)."
review_round: 2
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[REF-0003-How-Other-Tools-Select-Cut-And-Merge-Panels]]"]
---

# Panel changes are worked out on outlines, not on pixels

## Goal
The page is read into panels once, and from then on each panel is kept as an outline. Each side of an outline knows who drew its border, how wide the border is, where it lies, and what gap and which panel lie across it. Every cut, merge, move and change of width or colour works on the outlines. Pixels are used only to read the page at opening and by Draw. The owner gets a working page that answers a tap quickly; what he plans and what Draw puts on the note stay the same.

> [!note] Required — 2026-12-22, after version 0.0.16 was tried on the Supernote
> - Work on the panel pages gets much quicker. Drawing into the note is not meant.
> - Research how other tools select, cut and merge panels, and learn from them for a better design.
> - Look for open-source code that can cut panels more efficiently.
> - The way panels are found may not slow the plugin down. They can be kept as vectors, and go back into a template or a layer later.
> - The page is stored in pixels, but panels are changed as vectors or as another high-level model of those pixels.

## Why it is slow today
The plugin keeps the page as a grid of 4 px cells that mark border ink. The code calls these cells the walls. After every planned change it builds that grid again and fills it from cell to cell to find the panels again. It also measures each border again, often several times for one tap. The measured times are in [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]], "Findings" and "Measurements on the Mac". That task makes the present way faster. This feature replaces it.

## Words used here
- **Outline:** a panel's shape, kept as corners and sides.
- **Convex part:** a piece with no corner pointing inward. A rectangle is one part; an L is two or more.
- **Old way, new way:** planning on cells, and planning on outlines. In the code the setting is `PlanPage.planOn`, `'cells'` or `'outlines'`.
- **Fall-back:** one step is worked out the old way.
- **White mark:** a white line that hides part of an old border.

## What is kept for each panel
The outlines live in a new file, `src/shapes.ts`.

**The panel**
- A panel is a list of convex parts. A rectangle or a panel with four straight sides is one part. An L or another merged shape has several: each panel that was merged, plus the strip of the gap between them.
- It keeps one point deep inside itself. A planned change names its panel by that point.
- It keeps its kind: a rectangle, four straight sides, or another shape.

**Each side of a rectangle or of a panel with four straight sides**
- **Where it lies:** its two ends, from corner to corner along the middle of the border.
- **How wide it is:** the border's centre and thickness, whether it was measured to the pixel, and whether a border was found there at all.
- **Whether it slants,** and then the slanted line itself.
- **Who drew it:** this plugin (a line on the page with its tag, width, colour and ends, or a line that is only planned), the template, a straight line of the user's, other ink that was measured only on the 4 px cells, or nobody. Nobody means the edge of the page, the margin, or the dashed area of an empty page.
- **What is under it:** whether a border of the template or of the user still lies under this plugin's line once that line is gone.
- **What is across it:** which panel, which side of that panel faces it, and the gap in pixels. When there is no gap, the two panels share the border.

**The page**
- It keeps a list of loose ink, such as a straight line that ends inside a panel. Such ink can change a measurement today, so the new way must know where it is.
- It keeps the borders that a tap can select.

## How a change works on outlines
- **The arithmetic stays.** Each change is worked out by the same rules as today and gives the same lines, white marks and lines taken away. Only the source of the facts changes: the outline instead of the cells.
- **Then the outlines are moved on.** A cut makes two outlines out of one. A merge joins two lists of parts with the strip of gap between them. A moved border moves its side, the facing side, and the ends of the sides beside it.
- **A line never cuts an L.** That is refused today too, so an L is only selected, merged, removed, restyled or cleared.
- **One cell can still be asked for.** Some rules must know whether one spot is ink. That is answered from the page as it was read plus the planned lines, without building the grid.

The details for the implementer, function by function, are in the plan ([`plan/PLAN.md`](plan/PLAN.md)).

## What stays on pixels
- **Reading the page:** at opening, and again when the ticks under Panel layers or the margins change. The plugin then finds all panels in one pass and measures every side, slanted borders of the template included.
- **The ends of white marks.** They follow the template's ink, which does not change while the page is open, with the planned lines laid over it. Where the template's ink was not read, single cells are asked for.
- **Clear.** It counts the drawing in a panel on the same pixel area that Draw counts again. That area is built once for each planned clear.
- **A step the outlines cannot tell.** That one step falls back to cells, and the log counts it.
- **Draw.** Its steps, its safety rules and `src/supernote.ts` do not change.

## Scope
In:
- Everything the working page works out after a tap: the panel or border under the pen, the selection, the values in the column, and every kind of planned change.
- Small changes in `App.tsx`, where taps and the selection ask for panels.

Out:
- Draw, `src/supernote.ts`, making the template, and what Clear counts.
- Any change to what a tap plans, to a sentence on the screen, or to how the picture looks.
- The files shared with other repos, `src/pixels.ts` and `src/geometry.ts` among them.
- A tree of cuts as the model. The research suggested it ([[REF-0003-How-Other-Tools-Select-Cut-And-Merge-Panels]], section 4), but such a tree cannot hold an L or a border drawn by hand. Outlines hold both.

## Assumptions the owner can overrule
The main session took these on 2026-12-22. None of them needs him before the work starts.
1. **Same result as today.** The new way gives the same planned changes as the old in every existing test. In a randomly made plan a difference is allowed only when it is a rounding accident of the 4 px cells, was looked at, and is on a list with its reason.
2. **When the outlines cannot tell, that one step uses pixels.** Examples are a panel that is not closed, and unknown ink that a change touches. The answer is then slower but the same, and the log counts it. The change is not refused.
3. **`App.tsx` changes** where taps and the selection ask for panels. Without that the cells are still built after every press and most of the gain is lost.
4. **The panels a press touched are measured right after the press.** This adds an estimated 0.2 s to the press on the Supernote, and the next tap is quick.
5. **The old way is deleted only after the new one is confirmed on the tablet.** What a fall-back needs stays, because assumption 2 depends on it.
6. **No package is added.** Cutting a convex outline by a line and testing whether a point lies in a panel are about 35 lines of own code. An L is a list of convex parts, so no library for joining shapes is needed.

## The owner's question about open source
Open-source code for this exists, and none of it is worth adding here. The research found no library that cuts panels as a whole, and the cut itself is a few dozen lines ([[REF-0003-How-Other-Tools-Select-Cut-And-Merge-Panels]], section 5). One open-source drawing program with a tool for cutting panels has a licence (GPL) that does not fit this repo's MIT licence. Its way of working was read for ideas, and no code may be copied from it.

## Impact on other work
Every planned change is worked out in a new way, and that is the most used path of the plugin. No `REQ-*` or `ADR-*` note exists and no phase is in use, so no requirement, decision or phase conflicts.

Read for this: [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], [[FEAT-0004-One-Main-Page-With-Split-And-Merge]], [[FEAT-0005-Change-Panels-After-They-Are-Drawn]], [[FEAT-0007-Panels-Become-The-Page-Template]], [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]], [[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]], [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]], [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]], [[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]].

| Work | What it means for it |
| --- | --- |
| [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], [[FEAT-0004-One-Main-Page-With-Split-And-Merge]], [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] | Their rules for lines, merges, moves and white marks stay. This feature must give the same result, and their tests prove it. |
| [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]] | It changes the same code now. This feature starts on its finished code. |
| [[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]] | Its code is in, so the new way must snap the same. |
| [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] | It edits `App.tsx`, as [[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]] does. The two must not be built at the same time in one working tree. |
| [[FEAT-0007-Panels-Become-The-Page-Template]] | The template is made from the planned changes, and their form does not change. |
| [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] | Its "Clean up panels" button is not built yet. It can take its panels from the outlines later; nothing in this feature waits for it. |
| [[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]] | It changes Draw and Clear, which this feature leaves alone. |

**One tension, with a rule for it.** While both ways exist, a change to what a tap plans must go into both, or the comparison test fails. So other work on the planning rules waits until [[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]] is done, or is built in both ways.

## Risk scan
- **Old and new planning may disagree:** [[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]. The comparison test is the main protection.
- **Runtime:** this feature is the larger answer to [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]. A press costs a little more, because the touched panels are measured right after it.
- No other trigger applies: no new package, environment variable, artifact path, credential or licence.

## Acceptance
Amended on 2026-12-30 to the product as built.
- Every case in `__tests__/requests.test.ts` gives the same result the old and the new way.
- Randomly made plans give the same result both ways, apart from the differences on the list with their reasons. Amended on 2026-12-30 after the review: the list is empty, and `__tests__/both-ways/partHolds.both.ts` skips no seed it names (1 to 60, and 75), but it compares cells with outlines on the even seeds 2 to 60 only. The odd seeds, 75 among them, get only the check that no pixel of a row that is not held changes. The review found a difference at seed 42, which that file then left out; TASK-0176 mended it (commit a833de8).
- Selecting a panel or a border builds no grid of cells, unless the log counts a fall-back.
- A step that the outlines do not cover is worked out on the cells on purpose, not only when they cannot tell: Start again works out its removals on cells, and so does a change in a panel with ink inside it, a joined panel with a slanted part or two notches, and a slant of a border with several panels on one side. The slant of an outer border goes to the cells too. Amended on 2026-12-30 after the review: a move of a border with several panels on a side is worked out on outlines, not on cells.
- Draw and the numbers of Clear are unchanged by this feature.
- `package.json` has no new dependency.
- Amended: the old way of planning stays in the code. Deleting it was deferred ([[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]), because no user sees it and the fall-backs need it.
- On the Supernote the pages answer quickly enough: step 11 of [[TST-0012-Panel-Outlines-On-Device]]. Not walked.

## Verification
Run again on 2026-12-30 before closing, on the code of versionCode 60: npm test 4259 of 4259 passed in 65 s (the limit of 60 s was passed by 5 s; load of the Mac 19 at the end).

On 2026-12-30: `npm test` 4110 of 4110 passed and `npm run both-ways` 300 of 300 passed. Built by TASK-0079, TASK-0080, TASK-0082, TASK-0083, TASK-0115 and TASK-0123. TASK-0080 to TASK-0083 are done; [[TST-0012-Panel-Outlines-On-Device]] has a partial result only. [[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]] has the times seen on the Supernote, and [[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]] the slow move that is left. The times in the plan are estimates from before the work.

## Review

Round 1, 2026-12-30, verdict changes-requested. Two reviewers (claude-opus-5-6, each in a fresh context) read commit 6354d0d, and their two reports are combined here: a claim one of them refuted with evidence is refuted, and a claim one of them held and the other did not check holds. Neither reviewer could try anything on a Supernote.

| Claim | Verdict | What was found, and what was done |
|---|---|---|
| Every case in `__tests__/requests.test.ts` gives the same result both ways. | holds |  |
| Randomly made plans give the same result both ways, apart from the listed differences. | refuted | Seed 42: a tap found a panel on cells and none on outlines, the list of differences was empty, and the test skipped that seed. Mended in TASK-0176 (commit a833de8), after the reviewed commit. Criterion amended. |
| Selecting a panel or a border builds no grid unless the log counts a fall-back. | not checked | One reviewer pointed at a tap on a wall cell (`selectedAt`) and at a spot (`spotAt`) that build one, with no fall-back counted. Not settled. |
| Start again works out its removals on cells. | holds | One reviewer did not check it. |
| A change in a panel with ink inside it is worked out on cells. | holds | For a slant; other changes were not checked. |
| A joined panel with a slanted part or two notches is worked out on cells. | not checked |  |
| A border with several panels on a side is worked out on cells. | refuted | A slant is; a move is worked out on outlines (`moreOnOutlines`, `stateAfterMove`). One reviewer noted that a slant of a border with no panel across it also goes to the cells. Criterion amended. |
| Draw and the numbers of Clear are unchanged by this feature. | not checked |  |
| `package.json` has no new dependency. | holds |  |
| The old way of planning stays in the code. | holds |  |
| The pages answer quickly enough on the Supernote. | not checked | Step 11 of TST-0012 is not walked. |
| Everything after a tap is wired to the outlines. | holds |  |
| This feature changes nothing a tap plans. | refuted | Seed 42, as above. The sentences and the picture were not checked. |
| The files shared with other plugins are unchanged. | not checked |  |
| When the outlines cannot tell, the plugin falls back to the cells and is never silently wrong. | refuted | Seed 42 again: a tap gave a different answer with no fall-back. Mended in TASK-0176. |
| The comparison catches a change to a cut, a move, a slant or a merge. | holds | The reviewers broke each and a comparison failed. |
| The list of allowed differences is empty. | holds | But it did not show the skipped seed. |
| TST-0001 guards the reading of the panels beside a change and the refusals on the cells. | refuted | Taking away `near(p)` in `stateAfterMove`, the two throws in `stateFinder` and `selectedAt`, or the new reading in `nearPanelAfter` failed no test (278, 306 and 306 passed). To be mended in TASK-0177. |
| TST-0012 covers this feature on the Supernote. | not checked |  |

Seed 75, left out of the same test at the reviewed commit, showed a side drawn too thick at the page edge; TASK-0176 mended it.

### Round two

2026-12-30, verdict changes-requested, for tests that are missing. One reviewer (claude-opus-5-6, fresh context, separate copy) checked only whether the findings of round one were fixed, at commit 18f536a, and took the most important mends away one at a time to see a test fail. Nothing was tried on a Supernote.

- **Fixed:** seed 42 and seed 75 give the same panels both ways; the criterion on borders with several panels on a side; the two pairs of throws for a space closed off on the cells, which `__tests__/closedAgain.test.ts` now guards.
- **Not fixed then:** with `near(p)` in `stateAfterMove` or the new reading in `nearPanelAfter` taken away, the tests the reviewer ran still passed. The reviewer saw no fault in what the plugin does. Tests were added after round two, on the same day (commit 682bb1a): seed 75 is compared on cells and on outlines in `__tests__/partHolds.test.ts`, and two cases with panels with a slanted side are in `__tests__/closedAgain.test.ts`. Each fails when its reading is taken away, and no product code changed.

### Accepted by the owner
The review verdict stays changes-requested: no reviewer has approved this feature. The remarks of round two were put right afterwards and nobody reviewed that. It was accepted as it stands on 2026-12-30, on card 1316dc26fe8d. The list of open points was shown first, and the verdict changes-requested was on it. Decided: the features are closed, and 1.0.0 is released and published on GitHub with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The feature is done on that acceptance.

## Links
- Plan: `plan/PLAN.md`
- Research: [[REF-0003-How-Other-Tools-Select-Cut-And-Merge-Panels]]
- Tasks: [[TASK-0079-A-Test-Compares-Old-And-New-Planning]], [[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]], [[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]], [[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]], [[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]], [[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]
- Tests: [[TST-0001-Unit-Tests]], [[TST-0012-Panel-Outlines-On-Device]]
- Risks: [[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]], [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]
- Repo paths: `src/shapes.ts` (new), `src/requests.ts`, `src/edits.ts`, `App.tsx`, `__tests__/requests.test.ts`, `__tests__/edits.test.ts`, `__tests__/speed/`
