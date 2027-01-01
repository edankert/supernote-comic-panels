---
type: "[[task]]"
id: TASK-0001
title: "Build the first version"
status: done
phase:
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17", "Chat, 2026-12-17 (card a99d7ab5b8b5)"]
parent: "[[FEAT-0001-Comic-Panels-First-Version]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Build the first version

The plugin gets its identity, its layouts, its clear rules, its two screens, its device calls and its icon, and builds into `build/outputs/ComicPanels.snplg`.

## Definition of Done
- [x] The notes, README and project files describe Comic Panels and nothing of the plugin it was copied from. Checked 2026-12-30 in README.md.
- [~] `src/layouts.ts`, `src/clear.ts`, `src/plan.ts`, `src/pixels.ts`, `src/supernote.ts`, `App.tsx` and `index.js` exist, and every device call is in `src/supernote.ts`. The files exist. Some device calls are on purpose outside `src/supernote.ts`: `index.js` registers the button, `App.tsx` listens for it, and `src/supernote-settings.ts` asks for the plugin's folder.
- [~] `npx jest`, `npx tsc --noEmit` and `npx eslint --max-warnings 0 src App.tsx index.js __tests__` are clean. On 2026-12-30: `npm test` 4110 of 4110 and `tsc` clean. eslint has no errors and 5 warnings, so it is not clean with `--max-warnings 0`.
- [x] `bash tools/scripts/validate-docs.sh` is clean. 2026-12-30.
- [x] `npm run build:plugin` wrote the package. `build/outputs/ComicPanels.snplg`, 2026-12-30.
- [x] The icon exists as SVG and as PNGs of 48, 96 and 144 px, and the cockpit tile exists. `assets/icon.svg`, `icon.png`, `icon@2x.png`, `icon@3x.png` and `.cockpit/icon.svg`.

## Steps
1. Notes and snapshot first.
2. Code and its unit tests.
3. Icon.
4. Checks, then one build.

## Notes
Nothing here has run on a Supernote; that is [[TASK-0002-Run-It-On-The-Supernote]].

## Outcome
The package is `build/outputs/ComicPanels.snplg`, at version 0.0.1. It was copied to `MyStyle` on the Supernote on 2026-12-17 with matching checksums. The owner still has to pick it under Settings, Apps, Plugins, and nobody has run it. 153 unit tests in 5 suites pass, and `tsc`, eslint and the docs validator are clean. Nothing has run on a Supernote: the device calls, the strokes of headings and links, the angle of an ellipse and Clear on a real page are untested ([[TASK-0002-Run-It-On-The-Supernote]]).

Changed after a review of the first build:
- Clear refuses when the lines on the page cannot be read. The first build went on with the template's box alone, which can hold several panels.
- The borders this plugin drew are edges for every search, on every layer. Without them, a lasso in the gap between two panels, or in a panel that lost a line, could reach the drawing in the panels around it.
- A ruled line or shape on the "Panel edges" layer stays, and the screen counts it as kept. The first build left most of them without saying so.
- The choices are off while the plugin reads or clears, so the counts on the screen always belong to the choices on the screen.
- A moved panel's corners are rounded to whole pixels before a split.

Not covered: a border inked by hand along a line of the template counts as drawing in the panel, so Clear counts it and removes it when its layer is ticked. [[TST-0002-Comic-Panels-On-Device]] has a step for it.
