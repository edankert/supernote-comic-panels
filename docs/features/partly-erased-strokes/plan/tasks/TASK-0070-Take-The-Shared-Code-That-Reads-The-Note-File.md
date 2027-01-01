---
type: "[[task]]"
id: TASK-0070
title: "Comic Panels takes the shared code that reads the note file and rebuilds a stroke"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-22
source: ["Chat, 2026-12-22", "Cockpit card e33864f68f26, 2026-12-22, on where the code that reads the note file lives"]
parent: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]"]
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Comic Panels takes the shared code that reads the note file and rebuilds a stroke

After this task, Comic Panels holds the code that reads the pen strokes of a page from the note file and works out the points of a partly erased stroke. Nothing calls it yet.

## Where the code lives
The source and its tests get a home in supernote-plugins-common, with a test command there. Each plugin takes a byte-identical copy, checked with `cmp`, as `src/panels.ts` is shared today.

> [!note] Assumption the owner can overrule
> Decided 2026-12-22: the code goes into the common plugin project. Copies in each plugin are the reading taken. The other reading is a package that every plugin depends on. The copy was taken because the plugins already share files that way, the build needs no change, and a plugin does not break when the shared code moves on.

## First, in supernote-plugins-common
That repo holds notes only: no code, no test command, and its `CLAUDE.md` and `docs/ARCHITECTURE.md` say so. The main session opens a task there by its own rules. It was opened and finished there on 2026-12-22 as TASK-0002 and TASK-0003 of its FEAT-0001; its `npm test` passes 33 tests. What it had to deliver:
- **Two source files,** `note-file.ts` and `erased.ts`, from supernote-event-probe, that import nothing but each other. Today `erased.ts` takes helpers from the probe's `cut.ts`, `cut-outline.ts`, `plan.ts` and `undo.ts` (`boxOfPoints`, `drawnWidth`, `inside`, `Rect` and texts). The helpers move in with it; the probe's texts, tags and button settings stay behind.
- **A check of the file's version.** The probe names the layout `noteSN_FILE_VER_20260016` only in a comment and never checks it. The shared code must read the version and answer "unknown layout" for any other.
- **An answer about tags.** A plugin gets only its own tags from the library (supernote-plugins-common REF-0003), but the note file holds every plugin's. The reader does not read them. Find out whether a stroke's record holds them, and if so give the tag and the id of the plugin that wrote it. [[TASK-0072-Clear-Removes-Partly-Erased-Strokes]] needs this to keep guides of other plugins.
- **No plugin named in the code or its comments,** because the copy lands in repos where only `docs/` may name another plugin.
- **Tests** beside it, with the small note the probe builds in code (`testing/noteBytes.ts`), and a command that runs them.

## Definition of Done
- [x] `src/note-file.ts`, `src/erased.ts` and their tests are here, and `cmp` finds them identical with supernote-plugins-common. Checked 2026-12-22: all five files identical.
- [x] The tests cover a note of another version, a page with no strokes, a record that does not fit, a stroke erased twice, a piece the user moved, and a piece whose hidden stroke is gone.
- [x] `CLAUDE.md`, "Project-specific notes", lists the new shared files and where they come from.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged. Run 2026-12-22: 36 suites, 1123 tests passed, 0 failed; tsc and eslint printed nothing; the six files identical.

## Notes
- Files: `src/note-file.ts`, `src/erased.ts`, `__tests__/note-file.test.ts`, `__tests__/erased.test.ts`, `testing/noteBytes.ts`, `CLAUDE.md`.
- Needs no answer from [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]], so it can be built beside [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]].
- `PluginConfig.json` already asks for `FILE:READ`.

## Outcome
The five files are in this repo since 2026-12-22, copied from supernote-plugins-common. Nothing calls them yet.

- **The version check is `readNote`.** It answers `{kind: 'unknown-layout', version}` for any file that does not state `noteSN_FILE_VER_20260016`, reads no stroke then, and does not throw. `readNotePage` still reads without the check, so this plugin calls only `readNote`.
- **The tag question is not answered.** Nothing known says whether a stroke's record in the note file holds the tag and the plugin that wrote it, and no real note bytes are kept anywhere to look. supernote-plugins-common REF-0017 says what settles it: a note with one stroke drawn by hand and one a plugin put in with a known tag, and a search of the saved file for that tag. Clear no longer needs the answer, because it was decided that Clear removes pen strokes of another plugin ([[TASK-0072-Clear-Removes-Partly-Erased-Strokes]]).
- **`src/erased.ts` is not the probe's file.** It holds only the calculation, with the five small helpers it needs. The probe's own copies differ now and take the shared ones later (REF-0017).
- **One comment in `src/erased.ts` names supernote-plugins-common.** That is the repo the copy comes from, not another plugin, so the rule that only `docs/` names other plugins is kept.
