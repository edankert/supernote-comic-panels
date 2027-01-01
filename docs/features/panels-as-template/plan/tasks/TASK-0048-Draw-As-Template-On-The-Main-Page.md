---
type: "[[task]]"
id: TASK-0048
title: "Draw as Template on the main page: the rows, the warnings and Draw"
status: done
phase:
owner: unassigned
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, at the start of the plan", "A plan file outside the repo, Part 2"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "L"
due: ""
depends: ["[[TASK-0046-Rules-For-Making-The-Page-Template]]", "[[TASK-0047-Device-Steps-That-Make-The-Page-Template]]"]
blocks: []
related: ["[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[TASK-0045-Border-Width-No-Longer-Offers-3-px]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Draw as Template on the main page: the rows, the warnings and Draw

Later, [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] moves Draw as to the Page set-up page. The rows, the warnings and what Draw does stay as this task built them.

After this task, the main page has a row **Draw as** beside Draw, with "Template" and "Lines on a layer". With "Template", the user sees the template's name, Save as template and Page, and Draw puts the planned lines in and then makes the template in the same run ([[TASK-0047-Device-Steps-That-Make-The-Page-Template]]). "Lines on a layer" is Draw as it is today.

## What the main page shows
- **Draw as**: "Template" (start value; the planner's assumption, see [[FEAT-0007-Panels-Become-The-Page-Template]]) or "Lines on a layer".
- With "Template": **Name** (filled in, can be changed), **Save as template** (Yes, No; fixed on Yes while Page is "No change"), **Page** ("No change", "Update this page", "Add an empty page"; "Update this page" left out with its sentence on a page with headings, links, text boxes, stars or key words).
- The message line: "Cannot be undone" while "Update this page" is chosen; the thin-border sentence of [[TASK-0046-Rules-For-Making-The-Page-Template]] when there are borders under 4 px.
- After an update, a layer that came back empty is offered for removal: one question, Remove or Keep. Assumption: it is asked in a small box over the note after the plugin's screen closes, as measured in supernote-plugins-common `docs/reference/REF-0014-Plugin-Buttons-And-How-A-Plugin-Opens.md`, "A box or popup over the live note"; Keep is what a tap outside the box does.

Where the rows sit is this task's to propose. The settings column of [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] already holds six rows and nothing scrolls. One way: Draw as sits beside Draw at the foot of the screen, and Name, Save as template and Page open from it as a small page of their own, like Panel layers. Show the owner the layout before building it if it moves an existing row.

## Draw
- "Lines on a layer": unchanged.
- "Template": the planned lines go in as today (the same safety rules), then the template steps run with the page read again. Draw is on also with nothing planned, as long as the page has panels.
- What Draw did is reported in the message line on the next open, or in the box over the note: the picture's name and where it is, and the page made or updated.

## Definition of Done
- [~] Screen tests: the rows and their start values; the fixed Yes under "No change"; "Update this page" missing with its sentence on a page with a heading; "Cannot be undone" and the thin-border sentence; Draw with "Template" calls the template steps after the lines go in, and with "Lines on a layer" does not. The page has changed since: the rows it names are gone (TASK-0122, TASK-0166). `__tests__/screen.test.tsx` tests the row Page, the warning and the thin-border line as they are now.
- [x] `CLAUDE.md` ("Project-specific notes"): the sentence "The plugin changes the note only when Draw is tapped on the main page." is replaced by the wording in [[FEAT-0007-Panels-Become-The-Page-Template]], "Rule that changes", limited to what is built; the paragraph on what the main page does names Draw as. README describes the new rows. Checked 2026-12-30: `CLAUDE.md` "Project-specific notes" and README.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged (`src/PanelPicker.tsx` and `src/DropDown.tsx` are shared: a change there is made in supernote-composition-guides too, or avoided). 2026-12-30: `npm test` 4110 of 4110, `tsc` clean, eslint no errors (5 warnings), shared files identical.
- [~] Install with `npm run install:device`, tell the owner the version, and walk [[TST-0008-Panels-Become-The-Page-Template-On-Device]] with him on a copy of a page. Moved to TST-0008 step 5: the tests on the computer pass (`__tests__/screen.test.tsx`); nobody has seen this on the Supernote yet.

## Notes
- Lines that Draw put on the page before a template run that then fails stay on the page. The message says "Drew …" and then that nothing changed. [[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]] did not change this.
- **Screen tests still missing.** No test in `__tests__/screen.test.tsx` covers Draw as "Template". Its stand-in device has `readTemplateFacts`, and the `open` helper picks "Lines on a layer" ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]).
- Files: `App.tsx`, `src/plan.ts` (texts), possibly a new small page component, tests.
- The template name needs a text field; check that the Supernote's keyboard opens over the plugin's screen, and say so in the Outcome.
