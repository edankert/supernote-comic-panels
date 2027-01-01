---
type: "[[feature]]"
id: FEAT-0010
title: "Strokes the user partly erased are cleared, cut and copied like other strokes"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: user:owner
created: 2026-12-22
updated: 2027-01-01
source: ["Chat in supernote-event-probe, 2026-12-22: the shared plugin information is updated and each project gets its own notes", "supernote-event-probe TST-0016 and TST-0017, Event Probe 0.0.27 to 0.0.33 on an A5 X2, 2026-12-22", "Chat, 2026-12-22: FEAT-0010 is to be reviewed and planned", "Cockpit card e33864f68f26, 2026-12-22: when Draw changes, the round end of a rebuilt stroke, when Clear drawing is corrected, where the code that reads the note file lives", "Cockpit card 26beb63db64c, 2026-12-22: the choice \"Cut\" at \"Across the border\", and pen strokes another plugin made"]
goal: "Clear, the clean-up and Update this page treat a stroke the user has partly erased like any other stroke, instead of skipping it or refusing the page."
requirements: []
tasks: ["[[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]]", "[[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]]", "[[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]]"]
deferred: ["[[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]", "[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]", "[[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]", "[[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]]", "[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]", "[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]","[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]","[[FEAT-0007-Panels-Become-The-Page-Template]]","[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]","[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]"]
---

# Strokes the user partly erased are cleared, cut and copied like other strokes

## Goal
When the user has erased part of a stroke, Comic Panels treats what is left like any other stroke. "Clear drawing" removes it or cuts it at the panel border, the clean-up cuts it at a border, and "Update this page" copies it. The choice to cut in "Clear drawing" is new for whole strokes too. Before all that, Draw stops removing something the user cannot see: the whole stroke that the Supernote keeps hidden behind the parts.

> [!note] Requested — 2026-12-22
> A review of FEAT-0010 and a plan for building it.

## The owner's decisions (2026-12-22)
The first four are on cockpit card e33864f68f26, the last two on card 26beb63db64c.
1. **Draw changes now, before he walks 0.0.16.** The other call is measured on the tablet and Draw is changed at once. The walk then covers a version in which Draw has changed once more.
2. **Rebuilt strokes may end round, and they are cut like others.** A partly erased stroke that crosses a border is rebuilt and then cut, as every stroke is. This replaces the decision in [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] to leave such strokes alone.
3. **Clear is not corrected on its own.** It changes together with the rest, once strokes can be rebuilt.
4. **The code that reads the note file goes to the shared repo.** That is supernote-plugins-common.
5. **Clear gets a third choice, "Cut", at "Across the border".** Clear can then cut whole and partly erased strokes at the panel border. This is a larger task, since Clear has not cut strokes before. [[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]] builds it.
6. **Clear removes pen strokes another plugin made.** They count as the user's own drawing. [[TASK-0072-Clear-Removes-Partly-Erased-Strokes]] holds the rule.

Requested again on 2026-12-30, after test 4 of [[REL-0001-v1.0.0]]: Clear should also remove partly erased strokes, key words and headings. For that release the limit is accepted. Key words and headings are [[FEAT-0014-Clear-Drawing-Removes-Key-Words-And-Headings]].

## What is true today
Read in the code on 2026-12-22, after [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] was built (version 0.0.16).
- **The parts have no points, but the whole stroke is still in the note file, hidden, with all its points.** A plugin can read the file, take the points inside the part still visible, and write them as a normal stroke (supernote-plugins-common REF-0016).
- **Draw removes the hidden strokes of the page when it goes through the note file with new lines.** It then uses `PluginFileAPI.insertElements` (`src/supernote.ts:984`) and reloads. It takes that way when a clear is planned, when the old lines lie on another layer than the new ones or on several layers, when the lasso cannot hold them without a neighbour, and when the Supernote refuses the sticker. The parts look the same afterwards but can no longer be rebuilt exactly.
- **`insertPageElements` kept the hidden strokes** in the probe (REF-0016), so Draw could use it there. Whether Draw's read-back works after it is not known. Nor is whether `deleteElements`, which Draw also uses, keeps them.
- **"Clear drawing" counts such a stroke as unreadable** (`src/clear.ts:234`) and skips it without a message.
- **Clear never cuts a stroke today.** "Across the border" offers Keep and "Remove too".
- **The clean-up rules delete one that lies wholly outside the panels** and leave one that reaches into a panel (`src/cleanup.ts:587`). No page calls that file yet.
- **"Update this page" is refused on such a page** (`updateBlockers` and `updateRefusal` in `src/template.ts`, lines 213 to 283).
- **Rebuilding takes time.** In the probe, 400 parts took about 49 s to prepare and 6.5 s to write with a sticker (supernote-event-probe TST-0017). Only the strokes that need it are rebuilt here. A real comic page is not measured.
- **A plugin cannot read another plugin's tag through the library** (supernote-plugins-common REF-0003). The note file holds the tags, but the probe's reader does not read them.
- **The panel borders stay straight lines,** because every picker takes only straight dark lines for walls (supernote-plugins-common REF-0015).
- `PluginConfig.json` already asks for `FILE:READ`.

## Scope
In:
- Draw keeps the hidden strokes on every road through the note file.
- Reading the note file and rebuilding a stroke, with the code shared through supernote-plugins-common.
- Clear, "Update this page" and the clean-up with partly erased strokes.
- The choice "Cut" on the Clear page, for whole and partly erased strokes.

Out:
- Bringing back hidden strokes that an older build already removed.
- Rebuilding a piece the user moved. It is left and counted.
- Panel borders as pen strokes.

## Assumptions the owner can overrule
- **The shared code is copied, not a package.** Its source and tests live in supernote-plugins-common, and each plugin holds a byte-identical copy checked with `cmp`, as with `src/panels.ts`. The other reading of answer 4 is a package the plugins depend on ([[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]]).
- **How Cut works in detail.** [[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]], "Assumptions the owner can overrule", lists nine points. The main ones: Keep stays the choice at the start, the cut lies at the inner edge of the border, and lines and shapes across the border are not cut.
- **A note file with an unknown layout:** the strokes are left alone and the page says how many.
- **A piece whose hidden stroke is gone is left and counted,** not estimated from its outline.
- **New strokes go in before the pieces go,** which costs undo and never costs ink ([[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]).

## Open questions
None. Both were answered on 2026-12-22 (decisions 5 and 6).

## Impact analysis (2026-12-22)
Checked: `CLAUDE.md` ("Project-specific notes"), FEAT-0003, FEAT-0004, FEAT-0005, FEAT-0007, FEAT-0008 and FEAT-0009. The project has no requirements, decisions or phases that bind this work.
- **Draw's safety rules stay word for word.** [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] changes which calls run, not what may be deleted or in which order. If the measured calls cannot meet a rule, the task stops.
- **The rules of Clear in `CLAUDE.md` get longer, and none is dropped.** With Cut, Clear also puts new strokes on the page. Draw then checks how many strokes are cut and how many cannot be, beside how many go. What Clear never removes stays word for word ([[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]).
- **The walk of 0.0.16.** [[TST-0010-One-Working-Page-On-Device]] then walks a later version. This is accepted (decision 1).
- **[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] says a partly erased stroke is never cut.** Decision 2 replaces that. It holds until [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]] is built.
- **[[FEAT-0007-Panels-Become-The-Page-Template]] and [[TST-0008-Panels-Become-The-Page-Template-On-Device]] expect "Update this page" to be refused.** They stay right until [[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]], which waits for that walk.
- **supernote-plugins-common says it is a docs-only repo.** Its own task changes that sentence.

Risk scan: the feature depends on a file layout that Supernote does not document and can change. That is in [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]].

## Acceptance
- After a Draw that goes through the note file, with a clear or with old lines on another layer, the note file holds as many hidden strokes for the strokes Draw did not touch as before.
- "Clear drawing" removes a partly erased stroke wholly inside the panel, and one across the border when "Remove too" is chosen. The number on the page is the number Draw removes.
- With "Cut", the part of a stroke inside the panel is gone after Draw and the part outside is still there, for a whole stroke and a partly erased one. The numbers of strokes removed and cut are the numbers the page showed.
- "Clear drawing" removes a pen stroke another plugin made like the user's own.
- The Clear page and the line after Draw say how many strokes were left because they could not be read or cut.
- "Update this page" is offered on a page with partly erased strokes that can be rebuilt, and each shows on the new page.
- One press of "Clean up panels" leaves no ink of a partly erased stroke on or past a border.
- When new strokes are not found on the page, the old parts are still there and the plugin says so.
- With a note file of another layout, no partly erased stroke is rebuilt and the plugin says how many it left.

## Verification
Not built yet.

## Links
- Plan: `plan/PLAN.md`
- Tasks: [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]], [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]], [[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]], [[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]], [[TASK-0072-Clear-Removes-Partly-Erased-Strokes]], [[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]], [[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]], [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]], [[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]
- Tests: [[TST-0001-Unit-Tests]], [[TST-0011-Partly-Erased-Strokes-On-Device]]
- Risk: [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]
- Repo paths: `src/supernote.ts`, `src/clear.ts`, `src/ClearPage.tsx`, `src/cleanup.ts`, `src/template.ts`, `src/template-run.ts`
- Code to start from: supernote-event-probe `src/note-file.ts`, `src/erased.ts`, `src/erased-run.ts`

## Deferred
Deferred on 2026-12-30 to a version after 1.0.0 (cockpit card 91e42b74a89e). Its open tasks are deferred with it. What is already built stays in the code.
