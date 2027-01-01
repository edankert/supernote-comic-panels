---
type: "[[task]]"
id: TASK-0066
title: "The Split and Edit pages and the dropped rules go"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]"]
blocks: []
related: ["[[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[TST-0006-One-Main-Page-On-Device]]", "[[TST-0007-Changing-Drawn-Panels-On-Device]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The Split and Edit pages and the dropped rules go

After this task, the old Split and Edit pages and the rules nobody can reach are gone from the code, the README and `CLAUDE.md` describe the one page, and the owner has walked it on the tablet.

## What goes
- `src/SplitPage.tsx` and `src/EditPage.tsx`, with their screen tests.
- **New panel:** `planNewPanel`, `newPanelRect`, `snapNewPanel` and their tests.
- **Cover gaps:** `planCoverGaps`, `coverWidths` and the helpers only they use, and their tests. `coverStretch` and `coverView` stay: Remove and Move border use them.
- The Change drop-down (`EDIT_CHANGE_CHOICES`, `EditChange`), `splitPageRows`, the 'new' and 'cover' kinds of `LineChange`, and the request kinds for New panel and Cover gaps that [[TASK-0058-Planned-Changes-Keep-What-Was-Asked]] kept for the old pages.

- **Three functions in `src/edits.ts` that only tests use** since [[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]: `undoLast`, `applyRecounts` and `addChange`. A comment in `src/requests.ts` still names `applyRecounts`. Tests in `__tests__/edits.test.ts` that call them to check a rule that stays are rewritten, not removed.
- **A limit Cover gaps breaks** goes with it: for one panel it can plan up to 332 lines of 1 px, against its limit of 200. No fix is needed once Cover gaps is gone.

- **`analysePanels` in `src/supernote.ts`** has had no caller since [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]].

## For TASK-0066 to delete
Handed over when [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] was built:
- `src/SplitPage.tsx` and `src/EditPage.tsx`.
- The rules, texts and tests only those two pages use.
- The page descriptions in `CLAUDE.md`: its "Project-specific notes" still describe four pages.

A search on 2026-12-22 found these exports that no source file uses except the two pages. Check each against "What stays" and the tests before deleting it; `splitRequest` or a Manual rule may also have tests of rules that stay.
- `src/edits.ts`: `tapShare`, `addCut`, `cutAt`, `snapCut`, `snappedTo`, `snapEndAngle`, `cutPosition`, `nudgeCut`, `moveStartSide`, `edgeStartSide`, `snapNewPanel`, `splitReady`.
- `src/layouts.ts`: `DEFAULT_LAYOUT`, `SPLIT_DIRECTIONS`, `DEFAULT_SPLIT_DIRECTION`.
- `src/plan.ts`: `startBorderUnits`, `splitPageRows`, `GRID_ROW_DESCRIPTIONS`, `RESET_BUTTON_LABEL`, `EDIT_PAGE_TITLE`, `EDIT_CHANGE_CHOICES`, `DEFAULT_EDIT_CHANGE`, `editPageRows`, `EDIT_ROW_NAMES`, `EDIT_ROW_DESCRIPTIONS`, `REMOVE_WHAT_CHOICES`, `COVER_WHERE_CHOICES`, `SIDE_CHOICES`, `NEW_PANEL_DRAWING_STAYS_MESSAGE`, `knownSplitWay`, `SPLIT_PAGE_TITLE`, `TAP_TO_CUT_MESSAGE`, `REMOVE_CUT_LABEL`, `CUTS_HINT_MESSAGE`, `cutSelectedLine`, `SNAP_CHOICES`, `cutProblemLine`, `splitPreviewLine`, `splitTapLogLine`, `splitCutLogLine`.
- `src/requests.ts`: `splitRequest`.

## What stays
- `planSplit`, `planMerge`, `planRemove`, `planStyle`, `planMoveBorder` and `planToEdge`, with their unit and pixel tests.
- White lines that an older build put on a page with Cover gaps carry this plugin's tag. Start again takes them off, as Remove with "All panels" did.

## Points to decide here
Found while [[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]] was built, and left as they are. Neither is a defect of that task.
- **Split opens a shared border.** A normal Split opens a border shared with a panel that is not selected; a line across the page leaves it whole. The Split page goes here, but `planSplit` stays, so check that no remaining way to add a line still opens such a border.
- **Manual on the Split page measures a slanted gap differently** in a rectangle than in a panel with a slanted side. If the Manual rules stay after the page goes, make the two agree.

## Definition of Done
- [x] The two files and the rules above are gone; a search for their names in `src`, `App.tsx` and `__tests__` finds nothing; no test of a rule that stays was removed.
- [x] The README describes the one page: adding and moving lines, Grid and Layout, Start again, a new page, Page set-up. It names no other plugin.
- [x] `CLAUDE.md`, "Project-specific notes", names one working page and its list pages in place of the four pages, and says what each change plans now. The words that a slanted side drawn by anyone else is refused go ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]). The sentences on how Draw deletes old lines and what Clear never removes stay word for word.
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. Run on 2026-12-22 at 14:53 UTC with exit 0, one device listed by adb; its last line was "Version 0.0.16 is in MyStyle on the Supernote.", and `package.json` says 0.0.16. The owner is told the version in the report of this task.
- [~] The owner walks [[TST-0010-One-Working-Page-On-Device]] on a copy of a note. The replay times of the log go into [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]. The walk of all steps is the verdict on [[TST-0010-One-Working-Page-On-Device]], recorded in the release ledger, where the steps nobody has tried are named. The tests on the computer pass. Tablet times are in TASK-0085 and RISK-0009.
- [x] [[TST-0007-Changing-Drawn-Panels-On-Device]] is retired; [[TST-0006-One-Main-Page-On-Device]] keeps only steps this walk does not cover, or is retired. [[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]] is closed. TST-0007 is `retired` and RISK-0005 is `closed`. TST-0006 is kept, rewritten to the steps the new walk does not cover.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- README pass: the README does not describe "Draw as: Template" at all.
- Files: as above, `README.md`, `CLAUDE.md`.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.

## Outcome
Built on 2026-12-22, and version 0.0.16 is in `MyStyle` on the Supernote. The code now holds only what the one working page reaches, and the README and `CLAUDE.md` describe that page ([[CHG-20261222-The-Split-And-Edit-Pages-Are-Gone]]). Nothing has been opened or walked on the tablet. The task stays `doing` until the owner's walk of TST-0010 and the replay times for RISK-0009.

- **Code.** `src/SplitPage.tsx`, `src/EditPage.tsx` and 105 other declarations are gone, most of them in `src/edits.ts` and `src/plan.ts`. `src` went from 20987 to 17800 lines. Nothing in Draw changed. In `src/supernote.ts` only `analysePanels`, its type and the imports they needed went.
- **Tests.** 40 tests of rules that are gone were removed, 36 were rewritten to reach a rule that stays another way, and 2 were added. `npm test` ran 34 suites, 1090 passed, 0 failed. `npx tsc --noEmit` and eslint were clean, and the six shared files were identical.
- **Split opens a shared border: no way is left.** A line, a Grid and a slanted border keep a border whole when it is shared with a panel that is not selected. A Layout only goes on the area inside the margins. Only `planSplit` with placed cuts still opens such a border, and no request asks for that. A test for the slanted border was added.
- **The slanted gap is now measured the same.** The rules for placed cuts (`planSplit` with the way 'tap') stay, because a line across the page uses them. In a panel with a slanted side the gap was measured square to the cut, and in a rectangle along the border the cut meets. Both now measure it along the border. A test compares the two.
- **Two sentences changed,** because they named controls that are gone: `MOVE_SLANTED_SIDE_MESSAGE` and `EDGE_PANEL_BETWEEN_MESSAGE` in `src/plan.ts`.

## Next Actions
Handed over on 2026-12-22. The only open box needs the owner and the tablet.

- **Done.** All fourteen tasks of FEAT-0009 are built and tested on the Mac: 34 suites, 1090 tests passed, `npx tsc --noEmit` and eslint clean, the six shared files identical with supernote-composition-guides. `npm run install:device` put version 0.0.16 in `MyStyle` on the Supernote at 14:53 UTC. Nothing is committed: the repo has no commits yet and no commit was requested, so the working tree holds all of it.
- **0.0.16 was opened on the Supernote on 2026-12-22.** Two points were reported: the pages are too slow ([[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]), and the four selection buttons are in the wrong place ([[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]). His walk of TST-0010 is not reported as done.
- **Next.** The owner installs 0.0.16 from `MyStyle` and walks [[TST-0010-One-Working-Page-On-Device]] on a copy of a note. The `CPTIME replay` lines of the device log then go into [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]. After a walk that passes, this task and the thirteen before it go to `done`.
- **Blocker.** None in the code. The page layout, the device steps for the white template after Start again, and the wait after an earlier line is moved have never been seen on a Supernote.
- **Waiting for the owner's answer.** Whether the template reader should keep steep slanted borders ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]], "Open question for the owner"). Whether Clear drawing should also remove straight lines under 4 px (`isEdgeLine` in `src/clear.ts`). The names of the two gaps (FEAT-0009, "Assumptions the owner can overrule").
- **Also open.** Requested 2026-12-22: a review and a plan of [[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]. Four decisions for it wait in the cockpit as card e33864f68f26 (filed under this task, the focus item): whether Draw may change before the walk, whether round ends are acceptable on a rebuilt stroke, whether Clear is corrected first, and where the code that reads the note file lives. Nothing of FEAT-0010 is started, and no note or code was changed for it.

## Notes
- **Set aside: stopping a jest process by its name.** A jest run from supernote-composition-guides (pid 53853) has used a full core since 2026-12-17. It was not started in this work and was left running, because the rule is to stop only a process one started oneself, by its pid.
- **Set aside: rewriting the whole `SNAPSHOT.yaml` in one write.** The verification gate (HC-003) refuses it with "ISS-0005 -> TST-0014 is 'missing'", a test of another repo that ISS-0005 only quotes. Narrow edits of the snapshot pass.
- **Set aside: believing a single red test run.** One run showed 2 failures that three later runs did not. A screen test that raced two timers was fixed in TASK-0061, and Node 24.14.0 crashed once inside a run (TST-0001, "Unreliable runs seen").
- **Decisions of 2026-12-22.** The buttons "Done" and "Cancel" are refused. Every planned line can still be moved (TASK-0058). White marks are used; an earlier remark about white on the layers was about another matter. Slanted template borders get a task of their own: panels and lines of a template behave like those on any ticked layer. A new panel is not made by dragging a rectangle, because that works badly on e-ink. The page made after Start again can become the new template. The 4 px rule also goes into the other plugins and the common plugin project. Large plans are not shown in the sidebar; decisions are asked as specific questions above the terminal.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-22 (user:owner)
> 4 questions
> Decided:
> 1. May Draw keep the hidden whole strokes behind partly erased strokes before 0.0.16 is walked? A Draw with a planned clear writes through the note file, which removes them for good. Decided: now. The other call is measured on the tablet and Draw is changed right away, so the walk covers the changed Draw.
> 2. May a stroke rebuilt from the note file end round where the eraser left a flat end? Decided: yes. A stroke that is partly erased and lies across a border is rebuilt first and then cut as all others are.
> 3. Is Clear drawing corrected on its own first, since it skips partly erased strokes without saying so, also those wholly inside the panel? Decided: no. Clear changes only when the rebuilding is built.
> 4. Where does the code that reads the note file live, about 1,000 lines from the probe? Decided: in the common plugin project.
