---
type: "[[issue]]"
id: ISS-0004
title: "A page's panels cannot be saved and used again on another page"
status: fixed
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, on the ten ranked items of REF-0001"]
reported_by: "user:owner"
question: ""
severity: low
component: "src/layouts.ts (Layout), src/supernote.ts (device calls)"
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]", "[[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]", "[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]", "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A page's panels cannot be saved and used again on another page

## Problem
A user who has laid out a page cannot keep that layout for the next page. The twelve layouts under Split, Layout are fixed, and a series reuses its own page designs. This is item 8 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]], which also asks for more built-in layouts. The answer of 2026-12-20 was "maybe", with the question whether the panels could be saved as templates, so the way to store them waits for a decision.

> [!note] Reported — 2026-12-20 (more in [[FEAT-0005-Change-Panels-After-They-Are-Drawn]])
> Item 8: a page's panels can be kept as a template, or as a layout in the plugin's folder, where no backup reaches them.
> Later the same day: perhaps, and then as templates.

## What each way needs from the plugin API
Checked on 2026-12-20 in the Supernote plugin docs (https://docs.supernote.com/llms.txt and the API pages it lists) and in the shared notes of the owner's plugins (supernote-plugins-common REF-0011 "Pictures as page templates", REF-0002 "Layers").

**(a) A Supernote template.**
- The SDK has no call named for writing a template, and none that changes the template of a page that exists. But a plugin can make one: `PluginFileAPI.generateNotePng` writes a picture of a page, 1920 x 2560, and a picture in `MyStyle` (also in a subfolder) appears in the Supernote's template list by itself, named `user_` plus the file name. Measured on the A5 X2 in supernote-event-probe TST-0003 (REF-0011).
- The picture holds the page's template and all its lines. To keep only the panels: save the note, copy its file to the plugin's folder (`FileUtils.copyFile`), empty every layer but the panel layers in the copy (`clearLayerElements`), make the picture, delete the copy. Measured in supernote-event-probe TST-0011; `generateNotePng` took 1.0 s. Supernote Layer Tools builds the same steps as "Create template" (not yet run on a Supernote in that form).
- Unknown: whether the page's own template (a ruled page, say) can be left out of the picture. The Background Layer's visibility can be set, but whether `generateNotePng` honours it is untested.
- A plugin can also start a new page with the picture: `insertNotePage({notePath, page, template})` with the picture's full path (REF-0011).
- What the user gets: the saved layout in the Supernote's own template picker, for any note; the note keeps its own copy of the picture, so it shows on another Supernote. Its borders are template borders from then on: Split, Merge and the changes of [[FEAT-0005-Change-Panels-After-They-Are-Drawn]] handle them with white marks, as the correction of 2026-12-20 allows. It cannot be fitted inside one panel like the twelve layouts.

**(b) A layout in the plugin's folder.**
- The SDK has no key-value store and no call that writes a file's contents. `PluginManager.getPluginDirPath()` gives the folder; reading and writing there needs no permission.
- The way that works on the device: keep the layout as lines in a small note in that folder (`createNote`, `insertElements`, read back with `getElements`), as supernote-figure-guides keeps its saved characters. The folder survived a new build there (its TST-0011, step 5).
- What the user gets: saved layouts under Split, Layout beside the twelve, fitted to any rectangular panel and drawn as this plugin's own lines, so they can be changed like any other. Not backed up (stated 2026-12-20). Probably lost when the plugin is removed.

**(c) As (b), with the note in `MyStyle/Comic Panels`.** Needs FILE:WRITE, which Draw already asks for. MyStyle is shown under Customization in the Files app; whether it is backed up was not checked.

## Recommendation
(a) first. It is the way that is preferred so far, every device step is measured in the owner's other plugins, and the layout travels with the note and with its backups. If saved layouts that fit inside one panel are wanted later, (c) adds them without the backup gap of (b). "More built-in layouts" does not depend on this choice: rectangular layouts fit `src/layouts.ts` as it is, and layouts with slanted sides need [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]].

**Since 2026-12-21.** It was asked whether the template should be the main way of working. If option (A) of [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]] is chosen, this issue is settled with option (a) here, as a feature "Make this page's panels the template" ([[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]).

## Decision
Settled on 2026-12-21 with option (a): the panels become a Supernote template, made in Comic Panels. The choices "Template first" and "In Comic Panels" were made in cockpit card fb039c6274f6 ([[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], "Decision record"), and the plan was started with the border width 0.2 left out. [[FEAT-0007-Panels-Become-The-Page-Template]] builds it: Draw as Template on the main page saves the picture in `MyStyle/Comic Panels` and can update the page or add an empty page. Options (b) and (c) are not built; saved layouts that fit inside one panel can follow later. This issue is fixed when FEAT-0007 is done.

## Expected
The user saves the panels of the open page under a name and uses them on another page.

## Actual
There is no way to save them.

## Evidence
- `src/layouts.ts`: the twelve fixed layouts.
- supernote-plugins-common `docs/reference/REF-0011-Pictures-As-Page-Templates.md` and `REF-0002-Layers.md`.
- Sibling search: no sibling found (searched `docs/issues/` for: layout, template, save, store).

## Next Actions
- [x] The choice between (a), (b) and (c): (a), "Template first", made "In Comic Panels" (2026-12-21).
- [x] Then a feature of its own, with a tablet check: [[FEAT-0007-Panels-Become-The-Page-Template]] and [[TST-0008-Panels-Become-The-Page-Template-On-Device]].
- [~] Which new built-in layouts are wanted: never asked, and not part of this issue.

## Fix
Fixed on 2026-12-30. A page can be saved as a named template under "Templates", and a tap on it adds a page with it ([[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]]). `__tests__/templatesPages.test.tsx` and `__tests__/templatesRun.test.ts` check it. Nobody has tried saving or adding on the Supernote: step 14 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]].
