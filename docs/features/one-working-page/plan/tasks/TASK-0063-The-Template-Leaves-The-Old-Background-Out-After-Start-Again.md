---
type: "[[task]]"
id: TASK-0063
title: "After Start again, the new template leaves the old background out"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0062-Start-Again-Plans-An-Empty-Page]]"]
blocks: []
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[TASK-0046-Rules-For-Making-The-Page-Template]]", "[[TASK-0047-Device-Steps-That-Make-The-Page-Template]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# After Start again, the new template leaves the old background out

After this task, "Draw as: Template" after Start again makes a template of the new panels alone. Decided 2026-12-22: what is drawn after Start again can become the new template. As built, the picture for the template holds the page's present background plus this plugin's lines ([[FEAT-0007-Panels-Become-The-Page-Template]], "Scope"), so the old template's panels would come back under the new ones.

## The rule
- When the plan holds a Start again, the picture starts from white and holds only this plugin's lines. Otherwise it is made as today.
- `style_white` is the name of the Supernote's white template and works in `insertNotePage` (supernote-plugins-common `REF-0011`). One way: in the copy of the note that the template steps already make, add a white page, put this plugin's lines on it, and make the picture of that page.
- The rest of the template steps, their read-back check and their refusals stay as they are.

## Assumptions the owner can overrule
- Leaving the old background out follows from that decision; it was not asked as a question of its own. A ruled or decorated background goes too, not only its panels.
- The Template page says "The old background is left out." while this applies.

## Definition of Done
- [x] Unit tests in `__tests__/template.test.ts`: which background the picture takes, with and without Start again, and after Start again was undone.
- [x] Tests against the stand-in device (`__tests__/templateDevice.test.ts`, `__tests__/templateRun.test.ts`): the picture is made from a white page with only this plugin's lines; a failed step leaves the note as it was.
- [x] Screen test: the sentence shows on the Template page after Start again and not otherwise.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Outcome

After Start again, "Draw as: Template" makes the picture from white, with this plugin's lines and white marks alone. The old template's panels are no longer in it. **Nothing was tried on a Supernote.** Whether a Supernote makes this picture must come from the walk ([[TST-0010-One-Working-Page-On-Device]]).

**New device calls, in order.** They run only when the plan holds a Start again. They come after the copy of the note is emptied and read back, and before the picture is made. All of them name the copy (`template-copy.note` in the plugin's own folder), never the user's note:
1. `getNoteTotalPageNum` on the copy.
2. `insertNotePage` on the copy, after the open page, with the template name `style_white`.
3. `getNoteTotalPageNum` on the copy: it must be one more.
4. `insertLayer` on the white page, once for each layer whose lines go into the picture, lowest first, with the same number and name. Main Layer is there already.
5. `insertElements` on the white page, once for each such layer.
6. `getElements` of the white page: every layer must hold as many items as before, all of this plugin.
7. `generateNotePng` as before, but of the white page instead of the open page's copy.

**In the device log.** The line "template: the old background is left out; the picture is made from white page N in the copy" comes first. Then each step writes its own line with its answer and time, ending in "in the copy". The last such line shows where a run stopped.

**A step that fails.** The run stops with "The template picture could not be made, so nothing changed.", and the copy is deleted. A step that throws gives the sentence for something unexpected, as before. With new lines planned, Draw has already put those on the page before the template steps start, as today; the message line says that first.

**Where the code is:** `whitePageInCopy` in `src/template-run.ts`; `pictureBackground`, which asks `startsAgain(plan)`, and the sentence "The old background is left out." in `src/template.ts`; one more argument on `makePageTemplate` in `src/supernote.ts`; `App.tsx` passes it on.

**Without a Start again nothing changed.** `__tests__/templateCalls.json` holds every device call of 18 runs, recorded from the code before this task: 13 of the run on its stand-in, 5 at the plugin library. The tests compare today's calls with it.

**Choices made here:**
- The sentence shows on the Template page only, as the rule says, not on the main page's message line.
- White holds as long as the plan holds the Start again, also when the user ticks Background Layer again afterwards. Borders of the old template that the new panels lean on are then missing from the new template, and nothing warns of that.
- After Draw and a new opening of the plugin the plan is empty. A template made then holds the page's background again, also when the lines were drawn after a Start again.

**Evidence (2026-12-22):** `npm test`: 33 suites, 1098 tests, all passed. `npx tsc --noEmit` and `npx eslint --max-warnings 0 src __tests__ App.tsx index.js`: exit 0. `cmp`: the six shared files are the same as in supernote-composition-guides. With the read-back of the white page turned off, 1 test failed; with the page added to the user's note instead of the copy, 16 failed.

## Notes
- Files: `src/template.ts`, `src/supernote.ts`, `App.tsx`, tests.
- Making a picture of a white page added to the copy has not been tried on a Supernote. The walk checks it. This is a device call of a kind already covered by [[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]; no new trigger applies.
