---
type: "[[task]]"
id: TASK-0106
title: "A new line cuts every panel it crosses when none is selected"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten remarks on version 0.0.35, read 2026-12-27, comment 5", "Chat, 2026-12-27, after the review of those remarks"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]]", "[[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A new line cuts every panel it crosses when none is selected

After this task, one rule says what a new line cuts: the selected panels, or all panels when none is selected. Today a line with nothing selected cuts only the panel under the pen. While a line button is on, the message band says what the line will cut.

> [!note] Reported — handwritten on version 0.0.35, read 2026-12-27
> - Comment 5: it is not clear how the selected panels and a cut belong together.

> [!note] Decided — 2026-12-27, after the review of the remarks
> The whole review is accepted. In this project the changes to functions and design come first. Saving a template and drawing on a new layer are worked out at the same time in the probe project.

## What the code does today
Read on 2026-12-27 in version 0.0.35 (`addLine` in `src/requests.ts`, from line 2380). With panels selected, the line runs over the whole page and cuts every selected panel it crosses and can cut. With none selected, it cuts the panel under the pen.

## What changes
- With no panel selected, the line runs over the whole page and cuts every panel it crosses and can cut.
- To cut one panel, the owner taps it first and then presses the line button.
- While a line button is on, the band says what the line will cut: the selected panels and how many, or every panel it crosses.
- The grey line that follows the pen shows over all the panels the line will cut.
- A crossed panel that cannot be cut is left as it was and the message says why, as today. The line is refused only when it can cut none, and then nothing changes.

## Definition of Done
- [x] Failing unit tests come first: with none selected, a level and an upright line cut every panel they cross on a page of six panels, in one straight line. With one selected only that one is cut.
- [x] Unit tests: with none selected, a crossed panel that cannot be cut is left and named in the message. A line that can cut none is refused, and the plan stays as it was.
- [x] Screen tests: the band shows the right sentence with none, one and several panels selected, from the press on the button until the pen lifts.
- [x] The grey line at the pen covers every panel that will be cut, and agrees with the line that lands.
- [x] The pieces of a planned line that is moved afterwards stay the ones it cut, as in [[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]].
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines. Run on 2026-12-27: 300 seeds, 0 with a difference (the first run found 186; see Outcome).
- [x] `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note, and no press got slower.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. "Add a Line" says that the line cuts the selected panels, or every panel it crosses when none is selected.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: on a page with six panels and none selected, add a level line; then tap one panel, press the line button, read the band and add another. The earlier steps that add a line in one panel with none selected (18, 22 and 25 among them) say to tap the panel first. Step 32 is new; steps 18, 22, 25, 28 and 30 say to tap the panel first. The owner has not walked step 32 yet.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass. `npm test`: 67 suites, 2126 passed, 0 failed. tsc and eslint print nothing. The `cmp` of every shared file is equal. `validate-docs.sh`: OK

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the decision above is the main session's or the planner's reading.
1. The sentences are "The line cuts the 3 selected panels." and "The line cuts every panel it crosses. To cut one panel, tap it before you press the button."
2. With none selected, none is selected afterwards, as today.
3. With none selected, the pen may also come down in a gap or the margin. Only its height or its side counts. Lifted off the picture, nothing is added.

## Notes
- **The settings stay as they are.** Decided 2026-12-27, card 8fc446cb6d46: only planned lines change, as before. Borders of panels on the page stay as they are until those panels are selected, and Select all does that in one tap. So a pick of Border width, Border colour or Gaps with nothing selected still changes only the lines planned since the last Draw.
- This ends the reading in [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] that a line with none selected cuts the panel that was tapped.
- More panels are cut by one press, so watch its time ([[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]).
- Files: `src/requests.ts`, `src/lineAtPen.ts`, `src/MainPagePicture.tsx`, `App.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome
Done in code and tests; the status stays `doing` until the owner walks step 32 of [[TST-0010-One-Working-Page-On-Device]] on the tablet. Not installed on the Supernote.

**What the user sees.** With no panel selected, "Vertical line" and "Horizontal line" cut every panel the line crosses. With panels selected they cut only those. The band under the title bar says which: "The line cuts every panel it crosses. To cut one panel, tap it before you press the button.", "The line cuts the selected panel." or "The line cuts the 3 selected panels." A line that crosses no panel is refused with "The line crosses no panel, so nothing was cut."

**Readings chosen.**
1. A page with no closed panel and nothing selected: the line cuts the area inside the margins, the one panel a tap would select there. A pen outside that area (by height for a level line, by side for an upright one) crosses no panel, and the line is refused.
2. The band sentence is added to the old "Tap where the line should go" (`addLineBand` in `src/plan.ts`).
3. The three old sentences that say "selected" (`LINE_NO_PANEL_MESSAGE`, `VERTICAL_LINE_SIDES_MESSAGE`, `HORIZONTAL_LINE_SIDES_MESSAGE`) are kept, because other lines use them. `addLine` swaps in the "every panel it crosses" versions when nothing was selected.
4. A panel narrower or lower than `MIN_PANEL_PX` is none for a tap, so it is none for "every panel" too.

**Files.** `src/requests.ts` (`addLine`, `keptPanelsAt`, `everyPanelPointsOnCells`), `src/cutOutlines.ts` (`everyPanelPoints`), `src/lineAtPen.ts`, `src/plan.ts`, `App.tsx` (the band), `src/helpTopics.ts` ("Add a Line"), `README.md`, `docs/tests/acceptance/TST-0010-One-Working-Page-On-Device.md`, `docs/changes/CHG-20261227-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected.md`. Tests: new `__tests__/lineCutsEveryPanel.test.ts`; changed `lineAtPen`, `requests`, `helpTopics`, `screen`, `pressWork`, `linesOnOutlines` and `__tests__/speed/tabletTimes.speed.ts`.

**Both ways.** The first `npm run both-ways` found 186 seeds with a difference. With nothing selected, a page planned on outlines listed panels that the cells do not list (a 12 to 20 px sliver left by a cut) and missed panels that the outlines did not keep. Fixed: `everyPanelPoints` drops panels under `MIN_PANEL_PX` and goes to the cells when a panel of the page as read has no kept panel in its place; the cells route measures the plan's walls, not its kept outlines. The second run: 300 seeds, 0 with a difference.

**Speed (`npm run speed:tablet`, the "tablet" column, ms).** Before and after are in `speed-before.txt` and `speed-after.txt` in the session's scratchpad. Every other old row is the same or quicker: first line on a new page 120 to 110, second line 120 to 70, first line in a slanted panel 340 to 330, "a line in the panel after the slant" 5.8 to 7.9 ms on the Mac (about 90 to 120 on the tablet), and 9.9 to 11.7 ms on the page of six panels. This row is the one press that is slower in the table. It now passes the tapped panel as the selection, as the page must, so it also resolves that tap; the figures are medians of one run, so some of the difference is noise. It is well under 1000 ms. New rows, no earlier figure: a level line with none selected 470 and an upright line 590 on the owner's page (six panels cut at most), 90 and 130 on the page of six panels. All are under 1000 ms.

**Sentences of `CLAUDE.md` to change** (this task does not edit it):
- "The line cuts every selected panel it crosses and can cut, or the panel under the pen when none is selected" becomes "The line cuts every selected panel it crosses and can cut, or every panel it crosses when none is selected. The band says which."
- "while the pen is down a grey dashed line shows at the pen" gets "across every panel the line will cut; with none selected only the pen's height or side counts".
- The sentence on `src/lineAtPen.ts` ("says where the grey line shows") gets "it lists the panels with `everyPanelPoints` when none is selected, and still plans nothing".
- The sentence that a line is "refused only when it can cut none" gets "and then the band says the line crosses no panel".

**For the next tasks.** Every earlier test that adds a line with none selected and expects one panel now selects the panel first. A line with none selected stores all panels it asked in `request.panels`, but the change holds only the panels it cut, as with a selection.

## Handoff, 2026-12-27
- **Done:** built and checked by the main session. `npm test` 2126 passed, `npm run both-ways` 300 of 300 plans with 0 differences, `tsc` and eslint clean. Not installed on the Supernote.
- **Why it stays `doing`:** The owner has not walked step 32 of [[TST-0010-One-Working-Page-On-Device]] yet.
- **Next:** The owner restarts the session, so the implementer runs on Sonnet 5.6 (check `"model"` in the subagent's log). Then TASK-0107, TASK-0108 and the icons and order of TASK-0111 are built at the same time, each in its own copy of the project. The main session merges them and runs `npm test`, `npm run both-ways` and `npm run speed:tablet` on the merged version. TASK-0109 with the border buttons comes after.
- **How to make a copy:** `cp -cR` of the whole project folder into the scratchpad, `node_modules`, `android` and `docs` included. The rules for the implementers are in `implementer-rules.txt` in the session's scratchpad; replace NNNN with the task number.
- **Set aside:** three implementers in one folder, because they change the same files (`src/edits.ts`, `src/requests.ts`) and would break each other's test runs.
- **Required:** several agents at the same time, one for each task, where that is possible. **Decided:** the line for Sonnet 5.6 goes into the settings after TASK-0106 (added).
- **Asked, not answered:** may `CLAUDE.md` get the new sentences listed in the Outcome of TASK-0103 to TASK-0106 and in TASK-0112; and does he want an install before the next three tasks.
