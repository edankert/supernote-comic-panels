---
type: "[[task]]"
id: TASK-0046
title: "Rules for making the page template: what goes in, the name, the choices and the warnings"
status: done
phase:
owner: unassigned
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21", "A plan file outside the repo, Part 2"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[TASK-0045-Border-Width-No-Longer-Offers-3-px]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Rules for making the page template: what goes in, the name, the choices and the warnings

After this task, a new file `src/template.ts` decides everything about making a template that does not need the tablet, and `npm test` checks it. Nothing changes on screen yet; [[TASK-0047-Device-Steps-That-Make-The-Page-Template]] and [[TASK-0048-Draw-As-Template-On-The-Main-Page]] use it.

## What the rules decide
- **Which items stay in the copy of the note** from which the picture is made: on the Panel layers, this plugin's border lines and white marks (the plugin's tag, `cp` and digits; `protectionOf` in `src/clear.ts` already tells them apart). Every other item on every layer is emptied in the copy. The page's background stays.
- **Which items come back after "Update this page"**: every item that is not this plugin's line or white mark, layer by layer, with the count per layer that the read-back must match. A layer left with no items is named, so the main page can offer to remove it.
- **Whether "Update this page" is offered**: not on a page with a heading, a link, a text box, a star or a key word, and not on a page with a stroke the user partly erased on a layer that would be copied (a pen stroke whose `points` list is empty while `contoursSrc` is not; [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]), since a copy of it is stored but not drawn. The reason is a sentence the main page shows, such as "Update this page is not offered: this page has a heading. Add an empty page instead."
- **The name**: the note's file name without `.note`, a space, "p" and the page number; characters a file name cannot hold become "-"; a name already in `MyStyle/Comic Panels` gets " (2)", " (3)" and so on.
- **Which choices go together**: with Page "No change", Save as template is fixed on Yes. "Template" is the start value of Draw as (assumption, see [[FEAT-0007-Panels-Become-The-Page-Template]]).
- **The warning on thin borders**: every border line under 4 px on the Panel layers, and every line of the page's background that is a border today but would be dropped as too thin, is counted, and the main page shows one sentence, such as "2 borders are under 4 px; they will not be found as panels in the new template." Draw stays on (decided in TASK-0035, "Decision record": only warn).
- **The texts**: "Cannot be undone" while "Update this page" is chosen; what a finished run reports.

## Definition of Done
- [x] Unit tests (`__tests__/template.test.ts`, describe "TASK-0046") for each bullet above: a page with own lines, white marks and user strokes on a Panel layer keeps only the first two in the copy; the come-back list and counts for "Update this page"; a layer with only panels is named as empty; each of heading, link, text box, star, key word and a partly erased stroke stops "Update this page"; names with odd characters and with a name already taken; the fixed Yes under "No change"; the thin-border count and its sentence.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged.

## Notes
- How the Supernote tells a text box, a star and a key word apart from a stroke is in `src/clear.ts` (`TYPE_TITLE`, `TYPE_LINK`) for two of them; key words and stars come from `getKeyWords` and the element types listed in the plugin API docs (https://docs.supernote.com/llms.txt). Check the types there before writing the rule.
- Learn from supernote-event-probe `src/template.ts` and `src/template-run.ts` (never import from them; no other plugin is named outside `docs/`).

## Evidence
- `npx jest __tests__/template.test.ts`: describe "TASK-0046", "Tests: 34 passed, 34 total", exit 0 (2026-12-21).
- The tests can fail: with `settleTemplateChoices` changed so Save as template is never fixed on Yes, 2 of the 34 failed ("fixes Save as template on Yes while Page is No change" and "leaves out Update this page when it is not offered…"); restored, 34 passed.
- Full `npx jest`: "Test Suites: 27 passed, 27 total", "Tests: 735 passed, 735 total", exit 0.
- `npx tsc --noEmit`: exit 0. `npx eslint --max-warnings 0 src __tests__ App.tsx index.js`: exit 0.
- `cmp` against supernote-composition-guides: `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are the same.

## Outcome
`src/template.ts` now holds the rules; nothing on screen changed. What each part decides:
- **The picture**: `goesInPicture` and `pictureCopyPlan` keep this plugin's lines and white marks on the ticked Panel layers. Every other layer of the copy is emptied whole, and the other items on a Panel layer are deleted by number.
- **What comes back**: `comeBack` lists every layer with the numbers and count of its items. This plugin's lines on a layer that is not ticked come back, since they are not in the picture. A layer that held only panels is named in `empty`, except Main Layer, which cannot be removed. `countsDiffer` compares the read-back counts.
- **Update this page**: `updateBlockers` and `updateRefusal` refuse it on a page with a heading, link, text box, star, key word or partly erased stroke. Two more reasons were added: a picture (type 200), and an item of unknown type or a stroke whose point counts were not read. A copy of those was not checked either.
- **The name**: `startTemplateName`, `cleanTemplateName` and `freeTemplateName` build it. A taken name gets " (2)", " (3)", and capitals are not told apart. `templatePicturePath` gives `MyStyle/Comic Panels/<name>.png` or the plugin's one `template.png`.
- **The choices**: `settleTemplateChoices` fixes Save as template on Yes under No change. When Update this page is refused, it leaves it out and puts Page back on No change. Page starts on No change.
- **The thin-border warning**: `thinBorderCount` counts this plugin's border lines under 4 px (384 pen units) on the Panel layers, and `thinBorderLine` turns the count into a sentence. The background gets no count of its own: the same 4 px reader already reads it today, so a background line under 4 px is no border today either.
- **The texts**: `CANNOT_UNDO_MESSAGE`, `templateNotes` and `templateReportLine`.
