---
type: "[[task]]"
id: TASK-0095
title: "Draw as Template starts on Update this page, and says before Draw what it does to the page"
status: done
phase:
owner: unassigned
created: 2026-12-24
updated: 2026-12-30
source: ["Card 542573d0c16b, 2026-12-24 (in [[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]], \"Decision record\")", "Chat, 2026-12-23, on version 0.0.20 on the Supernote, about where the templates are kept"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]", "[[TASK-0047-Device-Steps-That-Make-The-Page-Template]]", "[[TASK-0048-Draw-As-Template-On-The-Main-Page]]", "[[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Draw as Template starts on Update this page, and says before Draw what it does to the page

After this task, each time the plugin opens with Draw as "Template", the Page choice on the Template page starts on "Update this page". A Draw then replaces the open page with one that has the panels as its background, and nothing is written to `MyStyle`. Before Draw, the working page says in plain words that the page will be replaced and that the Supernote's undo cannot take it back. On a page where "Update this page" is not offered, Page starts on "No change" with "Save as template" on No, and Draw draws only the planned lines and makes no template; the page says so.

> [!note] Decided — 2026-12-24, card 542573d0c16b (recorded in [[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]], "Decision record")
> With Draw as "Template", a Draw updates the open page unless the user chooses otherwise: the panels become its background. The picture is kept only in the plugin's own folder, where the next one overwrites it, and nothing is put in MyStyle. The replacement takes about 10 s, and undo on the Supernote cannot bring the old page back.

It follows what was asked for on 2026-12-23 ([[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]): templates are kept in the plugin's own folder, since by default they can be thrown away.

## What changes
- **Page starts on "Update this page"** (`DEFAULT_PAGE` in `src/template.ts`). The working page sets Page back to its start value at every opening (`openMain` in `App.tsx`), as before. "Save as template" still starts on No (TASK-0090), so a default Draw writes no file to `MyStyle/Comic Panels`.
- **Where "Update this page" is refused, Draw makes no template unless the user chooses one.** Page shows "No change", "Save as template" stays on No and can be changed, and Draw draws only the planned lines, as "Lines on a layer" does. With nothing planned, Draw is off. The working page and the Template page say: "Draw only draws the planned lines and makes no template. To make one, choose Add an empty page, or Save as template Yes, on the Template page."
- **The sentence before Draw says what happens to the page.** While Page is "Update this page", the working page shows under the two rows of buttons, and the Template page under its rows: "Draw replaces this page with a copy that has the panels as its background. The Supernote's undo cannot take this back." It replaces "Cannot be undone: undo cannot bring back the page as it was.", which did not say that the page is replaced.

## Where "Update this page" is refused, and what Draw does then
"Update this page" is taken off the Page list when the page's items read at opening (`readTemplateFacts`) show one of these (`updateBlockers` and `updateRefusal` in `src/template.ts`). The message line names what was found.
1. A heading.
2. A link.
3. A text box (also a quote or digest text).
4. A star.
5. A key word (`getKeyWords` counts more than 0).
6. A picture.
7. A pen stroke the user partly erased, on a layer whose items would be copied (RISK-0006: a copy of it is stored but not drawn).
8. An item Comic Panels cannot copy: an item of a type it does not know, a stroke or line that is not one of this plugin's lines on a Panel layer and has no layer it can write to (0 to 3), or a pen stroke whose two counts were not read or that has neither points nor an outline.

Two more cases are no refusal:
- **While the page is being read**, Page stays on "Update this page", Draw is off, and the message line says "Checking whether this page can be updated…". The read makes one device call per pen stroke, so on a full page this can take seconds.
- **When that read fails**, "Update this page" stays offered. Draw's own run reads the page again (`runTemplate`, step 2) and stops with "refused", "unreadable" or "not-read" before the page is touched. Lines that Draw put in first stay, and the message says that nothing else changed.

At Draw, the run also stops before it touches the note when an item has no number or no layer ("unreadable"), whatever Page is.

### The start value where it is refused
The rule from the brief: the plugin never starts on a choice that puts a file among the owner's files without his asking, and never on one that changes the note in a way he did not choose. Of the three Page choices, "No change" fixed "Save as template" on Yes, which writes a file to `MyStyle/Comic Panels`. "Add an empty page" adds a page he did not ask for. So neither may be the start. What is left is "the lines are drawn and no template is made".

The existing rule "Page 'No change' fixes Save as template on Yes" stood in the way. It is kept for a "No change" the owner picks himself, since then a saved file is the only thing a template Draw can make. It no longer applies when the refusal moved Page from "Update this page" to "No change": Save then keeps its own value, which starts on No (`settleTemplateChoices`). Page "No change" with Save No happens only that way, and it is the one case in which Draw draws the lines and makes no template (`makesNoTemplate`). App.tsx then runs the Draw of "Lines on a layer" and never calls the template run, whose own rule would turn Save to Yes.

## Assumptions the owner can overrule
- **On a refused page, Draw draws only the lines.** The other reading of his answer is "Add an empty page" as the next best start. That adds a page he did not ask for, so it was not taken.
- **A Save Yes he chose earlier is kept on a refused page.** "Save as template" is remembered while the plugin runs. If he set it to Yes, a refused page starts on "No change" with Save Yes and saves the file, since he asked for that.
- **Picking "No change" by hand still fixes Save on Yes**, as before. So on a refused page the Page row can show "No change" with Save No (the start) or with Save fixed on Yes (after he picks it); the Save row shows which.
- **The sentence names the replacement and undo, not the 10 s.** The progress bar shows the steps while it runs. A longer sentence that also said "your drawing is copied onto the same layers" pushed the warnings under the picture past their five lines when the warning about the user's own lines showed too, so "a copy" says it in fewer words.

## Audit of "Update this page" in `src/template-run.ts`
Read only; nothing in `src/template-run.ts`, `src/supernote.ts` or in what Draw may delete was changed. "This plugin on the tablet" means a run of this plugin's code on the owner's A5 X2. "Measuring plugin" means the one run of the same calls in supernote-event-probe TST-0011 (2026-12-17), recorded in supernote-plugins-common REF-0011, "A page that exists gets a new background by being replaced": 19 items on two layers, 9.9 s.

[[TST-0008-Panels-Become-The-Page-Template-On-Device]] has no step with a result. The only log of this plugin's template run on the tablet is version 0.0.20 (2026-12-23, in TASK-0090, "What the tablet's log shows"): two Draws with Page "No change" made the picture and stopped at the listing of `MyStyle/Comic Panels`. The steps before the picture therefore ran there; nothing after it did.

| Step that removes or replaces | Check before it | When the check fails | Had a result on the tablet |
| --- | --- | --- | --- |
| Delete an earlier `template-copy.note` and `template.png` (step 3) | The path lies in the plugin's own folder and is not the note (`isInFolder`); the device's `deleteFile` refuses any other path | Stops with "no-picture"; the note is untouched | This plugin, 0.0.20 (the picture was made after it) |
| In the copy of the note: `deleteElements` of the items left out of the picture, then `clearLayerElements` of layers that keep nothing (step 3) | The copy holds as many items per layer as the page; afterwards it must hold exactly the kept items, all this plugin's lines on Panel layers | Stops with "no-picture"; the note is untouched | This plugin, 0.0.20, as far as the picture was made; the quoted log lines do not say whether `deleteElements` ran. Measuring plugin: `clearLayerElements` only |
| Delete the copy of the note (step 3, and at the end of every run) | Only paths in the plugin's own folder | Logged; the next run deletes it | This plugin, 0.0.20 |
| After Start again: a white page with the kept lines is added in the copy (`whitePageInCopy`) | Page count of the copy grows by one; the white page holds the kept items | Stops with "no-picture"; the note is untouched | Never run (RISK-0007) |
| Take the added page away again (`takeNewPageAway`, after a wrong background, a changed page, a failed copy or a count that differs) | Only the page count: the note must have exactly one page more than before. Nothing checks that the page after the open one is the page that was added | The page stays, and the message says it could not be taken away and can be deleted | Never run, by this plugin or the measuring plugin |
| Remove the old page (`removeNotePage`, step 7) | No refusal (list above); the new page shows the picture (MD5); the open page still holds the same count of items per layer; every layer is on the new page with its name; each layer's count on the new page matches; right before, the note has one page more and the open page still the same counts | Before: the new page is taken away and the old page stays. After: if the page count did not drop back, "old-not-removed", and both pages stay | Measuring plugin only (19 items, two layers). Never run by this plugin |

What the checks do not cover: they compare counts per layer, not the items themselves. A stroke that comes over changed, or a thing that is not an item on this page (a link elsewhere that points to this page, for example), is not compared. The refusals keep out the kinds of item known to be unsafe.

Never tried at all (REF-0011, "Not tried", and what this audit adds):
- Headings, links, text boxes, stars and key words on a replaced page (refused today, so not reached).
- A hidden layer.
- A page with hundreds of strokes.
- Taking an added page away again (`takeNewPageAway`).
- The white page in the copy after Start again.
- Whether the Supernote's undo still works after a run that added a page, reloaded and took the page away again.
- A link in another page or note that points to the replaced page (this audit's addition; not in REF-0011).

## Definition of Done
- [x] Unit tests in `__tests__/template.test.ts`: Page starts on "Update this page"; a refused page settles on "No change" with Save as it was and not fixed; a "No change" picked by hand still fixes Save on Yes; `makesNoTemplate`; the two sentences.
- [x] Screen tests in `__tests__/screen.test.tsx`: the Template page starts on "Update this page" and the working page shows the replacement sentence before Draw; on a refused page Page shows "No change", the sentence about no template shows, Draw draws the lines and the template run is not called; with nothing planned Draw is off.
- [x] README, the steps of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] that name start values, a change note, and [[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]] say what is true now.
- [x] `npm test`, `npx tsc --noEmit`, the linter, both `cmp` sets and `validate-docs.sh` pass.
- [~] On the Supernote: steps 1, 5, 6 and 7 of TST-0008 have a result. Moved to TST-0008 step 5: the tests on the computer pass (`__tests__/template.test.ts`); nobody has seen this on the Supernote yet.

## Evidence
- `npm test`: "Test Suites: 57 passed, 57 total", "Tests: 1493 passed, 1493 total" (1488 before; five tests added).
- `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js`: exit 0.
- `cmp`: the six files shared with supernote-composition-guides and the five copied from supernote-plugins-common are unchanged.
- `bash tools/scripts/validate-docs.sh`: OK.
- The layout test "where everything on the working page stands" failed with the first, longer sentence ("picture-column is 28 too low"), and passes with the shorter one.

## Notes
- Files: `src/template.ts` (`DEFAULT_PAGE`, `settleTemplateChoices`, `makesNoTemplate`, `CANNOT_UNDO_MESSAGE`, `LINES_ONLY_MESSAGE`, `templateNotes`, `templateSummary`), `App.tsx` (which Draw runs, when Draw is on), `__tests__/template.test.ts`, `__tests__/screen.test.tsx`, `README.md`.
- `CLAUDE.md` is not changed here. The sentence to add after "The plugin changes the note only when Draw is tapped on the working page." is in the change note.
