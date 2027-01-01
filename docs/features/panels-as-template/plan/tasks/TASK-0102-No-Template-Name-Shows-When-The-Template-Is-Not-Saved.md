---
type: "[[task]]"
id: TASK-0102
title: "No template name shows when the template is not saved in MyStyle"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten on version 0.0.35, read 2026-12-27, comment 7", "Chat, 2026-12-27, after the review of the comments was read"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]", "[[TASK-0095-Draw-As-Template-Starts-On-Update-This-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# No template name shows when the template is not saved in MyStyle

After this task, the plugin shows and asks for a template name only while "Save as template" is Yes. Today the name stands on two pages also when it is No, although no file with that name is made in MyStyle.

> [!note] Reported — handwritten on version 0.0.35, read on 2026-12-27
> - Comment 7: the template name need not be shown while the template is not saved in MyStyle.

> [!note] Decided — 2026-12-27, after the review of the comments was read
> The review is approved. Changes to what the plugin does and how it is used come first in this project. Template saving, and a new layer for the drawing, are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35. The Template page always has the row "Name" (`src/TemplatePage.tsx`). The summary line on Page set-up always starts with the name, such as: "Chapter 2 p5", not saved as a template, this page updated (`templateSummary` in `src/template.ts`). The row "Page set-up" on the working page does not show it.

## What changes
- With "Save as template" on No, the Template page has no Name box, and the summary line leaves the name out: "Not saved as a template, this page updated".
- With Yes, also when it is fixed on Yes because Page is "No change", both show the name as today.
- A name the owner typed is kept while the choice is No, and is there again after Yes.

## Definition of Done
- [x] Failing tests come first: `templateSummary` with Save on No and on Yes for each choice of Page; and on the Template page the Name box is absent with No, present with Yes and present with the fixed Yes.
- [x] A typed name comes back after No and then Yes.
- [x] No sentence shown before or after Draw names a template that was not saved. A test covers the good ending and one failed ending.
- [x] What Draw does is unchanged: `__tests__/templateRun.test.ts` passes with no change to it.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/template.ts` and `src/plan.ts`) were checked. No sentence there promises a name.
- [x] [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]] has one new step for the owner: on the Template page, set "Save as template" to Yes, then to No, and read the summary on Page set-up. The steps of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] that read the name with "Save as template" on No are corrected.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass. 2026-12-30: `npm test` 4110 of 4110, `tsc` clean, eslint no errors (5 warnings), shared files identical, validator OK.

## Outcome
Done on 2026-12-27 and not yet walked on the tablet, so the status stays doing.
- `templateSummary` in `src/template.ts` leaves the name out with Save No: "Not saved as a template, this page updated". With Yes, also fixed Yes, it is as before.
- `src/TemplatePage.tsx` has the rows Save as template, Name and Page. The Name box shows only while `choices.save` is Yes (the settled choice, so the fixed Yes counts). The typed name lives in the App's state, so it is there again after No and Yes.
- Tests: `__tests__/template.test.ts` (summary, and no name in the sentences of a good and a failed run with nothing saved), new `__tests__/templatePage.test.tsx` (Name box present and absent), `__tests__/screen.test.tsx` (the whole page, the typed name kept). `__tests__/templateRun.test.ts` is unchanged. `npm test`: 64 suites, 1899 passed, 0 failed; `npx tsc --noEmit` and eslint print nothing.
- The help page, `src/plan.ts` and the screen words of `src/template.ts` promise no name. The sentences after Draw name the template only when `saved` is true.
- Edited: README, TST-0008 steps 1 and 2 and their expectations, TST-0013 step 9, and CHG-20261227-No-Template-Name-Shows-When-The-Template-Is-Not-Saved.
- Not ticked: `validate-docs.sh` is left to the closer; the owner's tablet step 9 of TST-0013 is not walked.
- Sentences of `CLAUDE.md` that must change: none. It does not mention the Name row or the summary text. It may add `__tests__/templatePage.test.tsx` if the file list there should be complete.
- For TASK-0103 to TASK-0109: the Template page rows are now Save as template, Name, Page, so a task that adds a row or reads `template-rows` by position must count the Name row as present only with Save Yes. Row texts are in `TEMPLATE_ROW_DESCRIPTIONS`.

## Assumptions the owner can overrule
The review was approved. Everything more detailed than the decisions above is the main session's or the planner's reading.
1. The Name box stands directly under "Save as template" when it shows, so the row above it does not move. Today it is the first row.
2. The plugin may still use the name inside its own folder. Only the screens leave it out.

## Notes
- The owner measures the template saving itself in the probe project (comment 1, [[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]]). This task changes only words on the screen, so it does not wait for that.
- Files: `src/template.ts`, `src/TemplatePage.tsx`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).
