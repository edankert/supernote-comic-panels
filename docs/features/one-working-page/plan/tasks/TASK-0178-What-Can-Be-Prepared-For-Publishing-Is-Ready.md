---
type: "[[task]]"
id: TASK-0178
title: "What can be prepared for publishing is ready"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Chat, 2026-12-30, on preparing the release overnight"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0177-What-The-Independent-Reviews-Of-1.0.0-Found-Is-Mended]]", "[[REL-0001-v1.0.0]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# What can be prepared for publishing is ready

## What this gives
When publishing is approved, only the pushing and the upload are left. Nothing is published by this task.

## Done when
- [x] A title picture for InkHub, 1100 px square, stands in `docs/images/1-title-picture.png`, made by a script in `scripts/`, in the style of the sister plugins. It shows comic panels and no page of the owner's. Made by `node scripts/make-title-picture.js`; `sips` reports 1100 x 1100; looked at full size and at 300 px.
- [x] The text for InkHub stands in this note, true for 1.0.0, with the values of the form. See "Text for InkHub". The address of the repository is open.
- [x] A search of every file git would publish lists what is private: names of folders on this Mac, the e-mail address, serial numbers, keys, pages with handwriting. The list stands in this note, without the private values themselves. What is plainly a leftover, such as a path of a temporary folder in a note, is reworded. Pictures of handwritten pages and the e-mail address wait for the owner's answer. See "What a search found"; 27 paths reworded in 21 notes.
- [x] The README opens with the title picture. It stands right under the title, without a width, as the pictures in the sister READMEs do.
- [x] The build of 1.0.0 stays as it is: no file that goes into the package changes. Nothing under `src/`, `assets/` or `android/` changed, nor `App.tsx`, `index.js`, `package.json`, `PluginConfig.json`, `buildPlugin.sh` or `build/`; the md5 of the package is still `26191f3207ef508ccc6f55bf32b0c30a`.

## Outcome

The title picture, the InkHub text and the list of private things are ready. Nothing was pushed, uploaded or sent. Publishing waits for the owner: what of `docs/` goes public, the address of the repository, and the tap on "Upload". The five InkHub screenshots are not made.

## Text for InkHub

The text below was written for 1.0.0 and is out of date. The text for 1.1.0 is in [[REL-0002-v1.1.0]], "Text for InkHub".

InkHub is the plugin store on the Supernote. Its upload form has one field for the description, so the block below goes in as it is. The numbers were checked against `src/`: twelve layouts (`LAYOUTS`), a Grid of up to 6 by 6 (`GRID_MAX`), ten border widths (`BORDER_WIDTHS`) and three shades. The times agree with REL-0001, measured on the tablet on 2026-12-30: about a second for a line of a Grid, 2.9 s for one border on a page with a template.

### Values for the form

| Field | Value |
|---|---|
| Title | Comic Panels |
| Category | Plugins |
| Subcategory | Drawing |
| License | MIT |
| Package | `ComicPanels.snplg` from `MyStyle`, the build of 1.0.0 (versionCode 60), md5 `80476ac8320bf7f2a1531f0f01eefaa6` |
| Open Source | ticked; https://github.com/edankert/supernote-comic-panels |
| Icon | comes from the package (`assets/icon@3x.png`, 144 px); nothing to do |

### The whole text for the form

The first three paragraphs are the description. The address works only once the repository is public (added 2026-12-30).

```text
Comic Panels draws comic-book panels on a page of a note. A tap on "Comic panels" in the toolbar opens a picture of the page, where every change is made as a plan. "Draw" then puts the plan on the note, and "Cancel" leaves the note as it was.

Start with a ready layout, a Grid, or single lines drawn with the pen. Panels can be split, merged, moved and slanted afterwards. This also works on panels in the page's template and on panels made with Smart Straight Line.

The panels go on a layer of their own, with white gaps, or into the background of the page, where the eraser leaves them alone. A page of panels can be saved as a template and used again.

Features:
- Layouts: twelve ready pages, or a Grid of up to 6 by 6.
- Lines: level, upright or slanted, moved by dragging. Snap puts them in the middle, on a third, a quarter or a fifth, or in line with other panels.
- Borders: ten widths from 0.3 to 2.0, or as wide as those of the template; black, dark grey or light grey. Gaps and margins are set to the pixel.
- Merge, Border off, and panels that run to the edge of the page.
- Layer or Template: panels on a layer of their own, or in the background of the page.
- Templates: save a page of panels under a name, add new pages with it, rename and delete.
- Clear drawing: removes the drawing inside the selected panels, on the chosen layers.
- Undo and Redo for every planned change, and a help page behind the "?".

Limits: notes only, one page at a time; no PDFs and no notes with real-time recognition. The Supernote's undo cannot bring back cleared drawing, or a page that "Template" replaced, so a first try on a copy of a note is best. Strokes that were partly erased are not cleared. Moving a line of a Grid takes about a second; a border on a page with a template can take about three. Tried on a Manta (A5 X2) only, held upright; not tried on an A5 X or a Nomad.

Source code and documentation: https://github.com/edankert/supernote-comic-panels

Developed using an LLM.
License: MIT
```

### Pictures for the upload

The title picture comes first. On 2026-12-30 it was decided that it has to change (see "Decision record"). The sister listing used six pictures. Five more could be made from the tablet, each on a page drawn for the purpose: the working page with a panel selected, a finished page, a slanted line being moved, the list of layouts, and the Templates page.

## What a search found

Searched on 2026-12-30: every file git tracks, for e-mail addresses, `/Users/` and temporary paths, home-folder paths, serial numbers, keys and tokens, names of private notes, and pictures with handwriting. All eleven pictures under `docs/` were looked at.

| Kind | What was found | Where | State |
|---|---|---|---|
| Pictures with handwriting | 3 | `docs/reference/assets/comments-0.0.35-page-16.png`, `-17.png` and `-19.png`; page 16 also shows the name of a test note and the Supernote's own toolbar | waits |
| Other pictures under `docs/` | 8, all screens and icons drawn on a computer, no handwriting | `docs/reference/assets`, `docs/reference`, `docs/features/one-working-page/images` | nothing to do |
| Personal e-mail address | 1 | `tools/cockpit/pyproject.toml`, shared template, not edited | waits |
| E-mail address in commits | none personal: the authors use GitHub's no-reply address | git history | nothing to do |
| Folder names on this Mac (`/Users/`) | 1 real, 6 lines of examples in code comments | `.project-os-sync` (where the template was copied from); 3 files under `tools/cockpit/` | waits |
| Temporary folders | 12 in 7 notes; 2 more are made-up paths in tests of the shared template | notes under `docs/`; `tools/scripts/` | the 12 are reworded |
| Path of a plan file in the home folder | 15 in 15 notes | notes under `docs/` | reworded |
| Serial numbers of the tablet | none | | |
| Keys, tokens, passwords | none; `android/app/debug.keystore` is the public debug key every React Native project has (`CN=Android Debug`) | | nothing to do |
| Names of the owner's test notes | 5 lines in 4 notes, and the page 16 picture | TASK-0035, TASK-0151, ISS-0006, REF-0004 | waits |
| The owner's name and quotes | in 363 of the files under `docs/` | notes; the name is also in `LICENSE`, on purpose | waits |
| Other plugins and the shared library, by name | about 590 lines in 159 files under `docs/`; outside it in `CLAUDE.md`, in comments of `src/`, tests and `android/app/build.gradle`, and in `tools/` | the project's rule says only notes name other plugins; one comment in `src/supernote.ts` and one test break it | waits; no code changed, since the build is made |

## Publishing code and notes without the handwriting and the e-mail address

1. Leave out the three `comments-0.0.35-page-*.png` pictures. One note shows them: [[REF-0004-Owners-15-Comments-On-Version-0-0-35]], as embeds under its page headings; no other note links them. Take the embeds out of the public copy. The note also retells the handwriting in typed words, so decide whether it goes too.
2. Take the address out of line 13 of `tools/cockpit/pyproject.toml` in the public copy, or leave `tools/` out. A lasting fix belongs in the project-os template.
3. Leave out `.project-os-sync`, or blank its `source:` line.
4. Decide on the test-note names, the quotes and the names of other plugins.
5. Do not push this repository. Its history still holds the three pictures, the address and the old paths, and deleting a file in a new commit keeps it there. Copy the files that go public into a new folder, run `git init` there, make one commit with the no-reply address, and push only that. Tag `v1.0.0` on that commit. The commit id `f09e860` in REL-0001 will not exist in the public repository.

## Publishing only code and README

1. Keep `src/`, `App.tsx`, `index.js`, `assets/`, `android/`, `ios/`, `__tests__/`, `testing/`, `scripts/`, the package, build and settings files, `README.md`, `LICENSE`, `SECURITY.md` and `.gitignore`.
2. Keep two files from `docs/`: `docs/images/1-title-picture.png`, which the README shows, and `docs/reference/assets/2026-12-29-toolbar-icons-drawing-2.json`, which `scripts/make-icons.js` and `__tests__/toolPictures.test.tsx` read.
3. Leave out the rest of `docs/`, `tools/`, `.claude/`, `.codex/`, `.agents/`, `.cursor/`, `.claude-plugin/`, `.github/` (both checks are for the notes), `CLAUDE.md`, `AGENTS.md`, `CONTEXT.md`, `LLM_BRIEF.md`, `ROADMAP.md`, `SNAPSHOT.yaml` and `.project-os-sync`. This also removes the handwriting, the address and the folder names.
4. Code comments cite task ids such as TASK-0171, which a reader then cannot look up.
5. Publish from a fresh first commit, as in step 5 above, and run `npm ci` and `npm test` in that folder before pushing: this list was read from the files, not tried.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Is the title picture right for InkHub and the top of the README? It is docs/images/inkhub-title-picture.png and becomes public with the repository.
> Decided: no, it has to change; what to change follows.
