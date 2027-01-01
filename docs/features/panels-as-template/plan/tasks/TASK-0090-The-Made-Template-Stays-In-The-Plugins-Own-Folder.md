---
type: "[[task]]"
id: TASK-0090
title: "The made template stays in the plugin's own folder, and a failed save to MyStyle says why"
status: done
phase:
owner: unassigned
created: 2026-12-23
updated: 2026-12-30
source: ["Chat, 2026-12-23, version 0.0.20 on the Supernote", "Chat, 2026-12-23, about the notes of supernote-plugins-common on templates"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0047-Device-Steps-That-Make-The-Page-Template]]", "[[TASK-0048-Draw-As-Template-On-The-Main-Page]]", "[[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# The made template stays in the plugin's own folder, and a failed save to MyStyle says why

After this task, Draw as Template keeps the picture it makes in the plugin's own folder unless the user sets "Save as template" to Yes. Nothing of it shows among the user's files, and the next Draw writes over it. When the copy to `MyStyle/Comic Panels` cannot be made, the page says why in a plain sentence and no longer claims that nothing changed after lines were drawn.

> [!note] Requested — 2026-12-23, version 0.0.20 on the Supernote
> Templates are kept in the plugin's own folder. Unless the user asks for more, they need not last.

## What the tablet's log shows
Both Draws (14:54 and 15:01) made the picture and then stopped. Page was "No change", so "Save as template" was fixed on Yes.
- `template: permission: ok`, `template: generateNotePng /data/user/0/com.ratta.supernote.pluginhost/files/plugins/xmav25mqxic0dhob/template.png: ok`. The picture was made in the plugin's own folder.
- `template: exists /storage/emulated/0/MyStyle/Comic Panels: true`.
- `template: listFiles /storage/emulated/0/MyStyle/Comic Panels: null`, then `template: ended not-kept at listFiles`.
- The page then showed "Drew 52 lines on Panels. The template could not be saved in MyStyle/Comic Panels, so nothing changed." The second half is wrong: 52 lines had just been drawn. It also does not say why.

## Why listFiles answered null
**Proven from the library's source.** `FileUtils.listFiles` answers `null` for a folder with no files in it. `RTNFileModule.listFiles` in `sn-plugin-lib` 0.2.5 (`android/src/main/java/com/ratta/supernote/pluginlib/modules/RTNFileModule.java`) resolves `null` when `File.listFiles()` gives null or an empty list, with the comment "Empty directory". It rejects a folder that does not exist. The folder `MyStyle/Comic Panels` existed and was empty, because no template had ever been saved in it. Permission and the space in the path are not the cause: the permission step answered ok, and a missing folder would have been rejected, not answered with null.

A second fault waited behind it. For a folder with files, `listFiles` gives objects `{path, type}`, not strings (supernote-plugins-common REF-0004, "More about the calls"). The plugin kept only strings, so it would have seen no names there. The check with `exists` before the copy would then have stopped the run whenever the name was taken, instead of choosing " (2)".

The template step needs that folder listing only to choose a name that no file there has (`freeTemplateName`), so that nothing in `MyStyle` is ever written over.

## What the common notes say, and what this task follows
- **The picture for the page lives in the plugin's own folder.** supernote-plugins-common REF-0011, "One file in the plugin's own folder can serve every template": write the picture with `generateNotePng` to a fixed name in the folder of `getPluginDirPath`, give `insertNotePage` that full path, and write over the same file next time; the picture does not appear in the template list and `MyStyle` stays clean. This plugin already does this (`template.png`), so the device can use a template from there.
- **The plugin's file may be thrown away.** REF-0011, "Where copies of the picture stay": each note that uses the picture holds its own copy, so a page keeps its background when the file goes.
- **The template list sees only MyStyle.** REF-0011, "The Supernote lists the picture by itself": a picture in `MyStyle` or a subfolder of it appears in the user's template list. REF-0005 says a plugin may write its own folder there. So "Save as template: Yes" still copies the picture to `MyStyle/Comic Panels`.
- **"Save as template" is fixed on Yes while Page is "No change".** REF-0011, "How Layer Tools offers it": otherwise Draw would make nothing. This stays.
- **Where the notes are short.** Neither REF-0004 nor REF-0019 says that `listFiles` answers null for an empty folder. That line is missing there; nothing in them disagrees with the tablet's log.

## What changes
- "Save as template" starts on No (`DEFAULT_SAVE` in `src/template.ts`). With No, the picture stays only in the plugin's own folder; with "Update this page" or "Add an empty page" the page still gets it as its background.
- With Page "No change" the save stays fixed on Yes. So a user who picks Page "No change" still gets a file in `MyStyle/Comic Panels`. Page starts on "Update this page" since [[TASK-0095-Draw-As-Template-Starts-On-Update-This-Page]] (decided 2026-12-24).
- The folder listing reads `null` as an empty folder when the folder exists, and reads the `path` of each `{path, type}` answer. The check with `exists` before the copy stays, so no file in `MyStyle` is written over.
- The sentence after a failed copy says why: the folder could not be made, the Supernote did not list its files, a template of that name is there already, or the copy did not arrive whole. After lines were drawn first it says "nothing else changed" instead of "nothing changed".

## Definition of Done
- [x] A test with the stand-in Supernote that answers `listFiles` with `null` for the empty folder failed before the change, and now ends with the template saved.
- [x] A test with `{path, type}` answers picks " (2)" when the name is taken.
- [x] Tests for the new start value of "Save as template" and for the sentences.
- [x] `npm test`, `npx tsc --noEmit`, the linter, both `cmp` sets and `validate-docs.sh` pass.
- [x] On the Supernote: the new steps of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] have a result. 2026-12-30, 1.0.0 (versionCode 58), result in the release ledger: at 08:11 the Supernote answered null for the empty folder, and "Comic Template 1.png" was saved there whole. Saving a second time under the same name was not tried.

## Notes
- Files: `src/supernote.ts` (`templateDevice.listFiles`), `src/template.ts` (`DEFAULT_SAVE`, `templateReportLine`, `templateDrawLine`), `__tests__/templateDevice.test.ts`, `__tests__/template.test.ts`.
- For supernote-plugins-common (not changed here): REF-0004, "More about the calls", could add "`FileUtils.listFiles` answers `null` for an empty folder and rejects a folder that does not exist (`RTNFileModule.java`, `sn-plugin-lib` 0.2.5)".
