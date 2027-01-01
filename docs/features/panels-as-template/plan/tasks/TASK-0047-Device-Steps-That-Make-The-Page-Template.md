---
type: "[[task]]"
id: TASK-0047
title: "Device steps that save the template picture and update or add the page"
status: done
phase:
owner: unassigned
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21", "A plan file outside the repo, Part 2"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "L"
due: ""
depends: ["[[TASK-0046-Rules-For-Making-The-Page-Template]]"]
blocks: []
related: ["[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Device steps that save the template picture and update or add the page

After this task, `src/supernote.ts` has one call that makes the page's template, given the choices from the main page. It follows the steps measured in supernote-plugins-common `docs/reference/REF-0011-Pictures-As-Page-Templates.md`, "A page that exists gets a new background by being replaced", written fresh in this repo.

## The steps
1. Save the note (`saveNote`). A save that fails stops the run, and nothing changes.
2. Copy the note to the plugin's own folder (`FileUtils.copyFile`). In the copy, delete every item that [[TASK-0046-Rules-For-Making-The-Page-Template]] does not keep, layer by layer.
3. Write the picture of that page with `generateNotePng`. With Save as template Yes, it goes to `MyStyle/Comic Panels/<name>.png`; with No, to the plugin's own folder only. Delete the copy of the note. A picture that fails to write stops the run, and nothing changes in the open note.
4. Page "No change": done.
5. Page "Add an empty page": `insertNotePage` after the open page with the picture's full path, then `reloadFile` and `jumpToPage` to the new page.
6. Page "Update this page": `insertNotePage` after the open page; for each layer that comes back, `insertLayer` with the same number and name and `insertElements` with its items, each item's `pageNum` set to the new page; `reloadFile`; read the new page back and compare the count of each layer with the counts of TASK-0046. Only when every count matches: `removeNotePage` on the old page, `reloadFile`, `jumpToPage`. When a count differs, remove the new page instead, keep the old one, and report it.
7. Return what happened, for the main page's message: the picture's name and folder, the page made, the counts, and a layer that came back empty.

## Definition of Done
- [x] Every device call lives in `src/supernote.ts`; each step logs one `CPTIME template:` line with its time.
- [x] Screen tests against the stand-in Supernote (`__tests__/` mocks of `sn-plugin-lib`): the calls come in the order above for each Page choice; a failed save, a failed picture and a count that differs each leave the old page and report the step that failed.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged.
- [~] Tablet check with the owner, on a copy of a note ([[TST-0008-Panels-Become-The-Page-Template-On-Device]]), including a page with a few hundred strokes: the time of each step from the log goes into the Outcome. Not proven: no run had a page with a few hundred strokes; the largest tried had 179. The runs and their times are under "Closed with a known limit". Accepted as a known limit by the owner on 2026-12-30, card 1316dc26fe8d.

## Notes
- The undo list is empty after "Update this page" (REF-0011); [[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]].
- REF-0011 measured 19 items on two layers; a page with hundreds of strokes is untried. If `insertElements` takes long, show progress with the existing progress bar (`setProgressListener`).
- REF-0011, "Not known": whether `insertNotePage` takes a picture from a subfolder of `MyStyle`. If it does not, the page gets the copy in the plugin's own folder and the template list still gets the one in `MyStyle/Comic Panels`; say which in the Outcome.
- Whether `MyStyle` is part of the owner's backup is not known (plan file, "What is not known yet").
- Learn from supernote-event-probe `src/template.ts` and `src/template-run.ts`; never import from it.

## Evidence
- `npx jest __tests__/templateRun.test.ts`: "Tests: 19 passed, 19 total" (2026-12-21). It runs every path of `runTemplate` on a stand-in Supernote that keeps notes, pictures and folders as files, and whose `getElements` gives the open note as it was at the last `reloadFile`.
- `npx jest __tests__/templateDevice.test.ts`: "Tests: 5 passed, 5 total". It runs `makePageTemplate` against a mock of `sn-plugin-lib` and checks the order of the library calls for each Page choice.
- `npx jest __tests__/template.test.ts`: "Tests: 35 passed, 35 total"; the new test covers the sentence of each new way a run can stop.
- The tests can fail: with the read-back check in `src/template-run.ts` turned off (`differ.length > 999`), "a count that differs after the copy takes the new page away and keeps the old page" failed, 1 of 19; restored, 19 passed.
- Full `npx jest`: "Test Suites: 30 passed, 30 total", "Tests: 795 passed, 795 total".
- `npx tsc --noEmit`: exit 0. `npx eslint --max-warnings 0 src App.tsx __tests__ index.js`: exit 0.
- `cmp` against supernote-composition-guides: `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are the same.

## Outcome
The main page can now make the page's template with one call, `makePageTemplate(page, choices, panelLayers)` in `src/supernote.ts`. It returns a `TemplateReport`, and `templateReportLine` turns that into the sentence for the message line. Nothing on screen changed yet: [[TASK-0048-Draw-As-Template-On-The-Main-Page]] calls it.

Where the code is:
- `src/template-run.ts` holds the order of the steps (`runTemplate`). It gets the device as an object, so the tests run it on a stand-in.
- `src/supernote.ts` holds the real device (`templateDevice`) and `makePageTemplate`, which keeps the tablet awake while the run works and never throws.
- `src/template.ts` got ten more ways a run can end, each with its sentence, such as "refused" when Update this page is not offered on the page as it is now. The rules of TASK-0046 did not change.

What the run does, and what differs from the steps above:
- **The picture always goes to the plugin's own folder first**, as `template.png`. The new page always gets that file, not the one in `MyStyle/Comic Panels`. This answers the "Not known" note below without a test on the tablet: the plugin's own folder was measured to work (REF-0011, TST-0010). With Save as template Yes, the picture is then copied to `MyStyle/Comic Panels/<name>.png` and its MD5 is checked. With No, nothing is written to `MyStyle`.
- **The single items are deleted from the copy before the layers are emptied.** Emptying a layer first could shift the numbers of the items after it, so the wrong items would go. The stand-in caught this: the copy then held other items than the picture keeps, and the run stopped.
- **More checks before the old page goes.** The run also checks that the note has exactly one page more, that the new page shows the picture (its MD5), that every layer is on the new page with its name, and that the open page still holds what was read at the start. When any check fails, the new page is removed again, but only while the note has exactly one page more.
- **Each reload is followed by a wait of 1.5 s**, as in the measured run.
- **Nothing is deleted outside the plugin's own folder.** The device's `deleteFile` refuses any other path. The copy of the note is deleted at the end of every run. `template.png` stays for the next run, which deletes and writes it again.
- **One `insertElements` call per layer**, as measured; the progress bar moves after each layer.

Still open: the tablet check of [[TST-0008-Panels-Become-The-Page-Template-On-Device]], with the time of each step from the `CPTIME template:` lines.

## Closed with a known limit, 2026-12-30
The list of open points was shown first. Decided 2026-12-30, card 1316dc26fe8d: the features are closed, and 1.0.0 is released and published on GitHub with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there. On 2026-12-30 from 09:10 to 09:13, on versionCode 60, "Template" replaced the last page of a note three times in a row. The page held 9 strokes and 4 pieces of a partly erased letter on layer 0. Each run compared 0 pixels missing, removed the old page and took 17.7 to 18.8 s for the template part. The try of 2026-12-30 went well. The page was small, so this does not prove the box.
