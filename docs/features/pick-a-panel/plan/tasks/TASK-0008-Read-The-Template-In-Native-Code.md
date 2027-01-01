---
type: "[[task]]"
id: TASK-0008
title: "Read the template picture in native code"
status: done
phase:
owner: user:owner
created: 2026-12-18
updated: 2026-12-30
source: ["Chat, 2026-12-18, approval of a proposal in three parts, the third being the native template reader in Comic Panels too"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]", "[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0004-Template-Read-Natively-On-Device]]"]
---

# Read the template picture in native code

The first time the picker reads a page's template, the user waits about 25 seconds; after this task it should take about half a second. The template is the background picture of the page, and the picker needs it to find panels drawn by a template. Today `readTemplateInkMap` in `src/supernote.ts` decodes that PNG in JavaScript with pako. Perspective Guides moved the same step into a small Kotlin module and measured 554 to 573 ms on the owner's tablet. This task copies that module into Comic Panels. Only the template read moves: the panel search, the preview and the drawing stay in JavaScript.

Build this right after the same change is built in supernote-composition-guides (its task for the native template reader, Part A of the brief of 2026-12-18). `src/pixels.ts` is shared and must come over from there byte for byte.

## Definition of Done
- [x] A Kotlin module named `ComicPanelsTemplateDecoder` lives in the package `com.comicpanels` under `android/app/src/main/java/com/comicpanels/`. It is copied from Perspective Guides' `TemplateDecoderModule.kt`, `TemplateDecoderPackage.kt` and `InkCells.kt`, and its package is registered with an `add(...)` line in `MainApplication.kt`. The module name differs from every other plugin's, because all plugins run in one host process.
- [x] The Kotlin ink rule is the one this plugin's JavaScript uses: a 4 by 4 pixel cell (`CELL = 4` in `src/pixels.ts`) is ink when any pixel in it has alpha above 128 and `299r + 587g + 114b` below 128000 (`isInkPixel`). Checked on 2026-12-18: these are Perspective Guides' values too, but the implementer checks again before copying.
- [x] A JUnit test, copied from Perspective Guides' `InkCellsTest.kt` to `android/app/src/test/java/com/comicpanels/`, checks the ink rule and the bit order. `cd android && ./gradlew :app:testDebugUnitTest` passes.
- [x] `src/pixels.ts` has `unpackInkBits` and is byte-identical to Composition Guides' copy. `cmp` reports no difference for `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts` and `src/geometry.ts`. A unit test checks that the native answer unpacks to the same cell grid as `inkMapFromRaw`.
- [x] `src/supernote.ts` holds the module name and calls the module first. It logs "CPTIME panel: native decode N ms (in Kotlin M ms)". When the module is missing or throws, it logs "CPTIME panel: native decode unavailable: <reason>" and reads the template in JavaScript as today. The cache of ink maps by template md5 works for both paths.
- [x] The build ships the small `app.npk` that holds only this plugin's own classes (`slimNpk` in `android/app/build.gradle`, as in Perspective Guides 1.2.5). `buildPlugin.sh` stops with an error when gradle fails, and when `app.npk` lacks `com.comicpanels.TemplateDecoderPackage` (`verify_npk_has_native_package`). `build/generated/PluginConfig.json` names the package in `reactPackages` and the file in `nativeCodePackage`.
- [x] `npx jest`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass, and the test count is at least 243.
- [~] On the Supernote, [[TST-0004-Template-Read-Natively-On-Device]] passes; its Evidence holds the three log lines below and the version. Moved to TST-0004 step 2: the tests on the computer pass (`__tests__/nativeTemplate.test.ts`); nobody has seen this on the Supernote yet.

## Steps
1. Read `REF-0013-Native-Code-In-A-Plugin` in supernote-plugins-common: how native code gets into a plugin, the answer format and the costs.
2. Copy the Kotlin files, the JUnit test, the `add(...)` line, `slimNpk` and the two build checks from supernote-perspective-guides (its TASK-0097 to TASK-0103 describe them). Rename the package and the module.
3. Copy `src/pixels.ts` from supernote-composition-guides after its native task, and check the four shared files with `cmp`.
4. Add the native call with its fallback to `readTemplateInkMap` in `src/supernote.ts`.
5. Run gradle in the background (the first build can take minutes; check it at least every four minutes), then jest, tsc and eslint.
6. The main session installs with `npm run install:device`, which raises the version. The owner goes through TST-0004.

## Acceptance checks reopened
- [[TST-0003-Pick-A-Panel-On-Device]], steps 3 and 4: a tap on the template panel now waits about half a second the first time, not about 25 seconds. Nothing else on the screen moves.

## What the device test must show
In the log read over USB after the first template read (`adb logcat -d | rg "CPTIME|nativeCodePackage|getPackages|ApkPluginLoader"`):
1. The host line "PluginApp load nativeCodePackage:.../app_<number>.npk" for this plugin.
2. The host line "PluginApp getPackages packageName:com.comicpanels.TemplateDecoderPackage".
3. The plugin's line "CPTIME panel: native decode N ms (in Kotlin M ms)", with N under 2000, and no "native decode unavailable" line.
4. No "Failed to load plugin", "Failed to extract" or ClassNotFoundException lines from `ApkPluginLoader`.

## Notes
- The progress text and the awake hold around the template read assume about 26 s (`holdMs(26)` in `readTemplateMap`). Keep them for the JavaScript fallback. Follow what Composition Guides does for the native path, so the two plugins stay alike.
- `src/PanelPicker.tsx` will later be replaced by a copy from Composition Guides with new optional props (its panel-by-panel screens). This repo's tests must still pass then. That copy is not part of this task.
- If the small `app.npk` does not load on a future firmware, the JavaScript reader still works, only slower. Perspective Guides puts the full package back with `FULL_NPK=1 npm run build:plugin`; keep that switch.
- No version change and no install here: `npm run install:device` does both, from the main session.
- Version 0.0.4 is the version in MyStyle (installed 2026-12-18 at 21:07). The `.snplg` is 874,585 bytes, holds `app.npk` (678,779 bytes), and its PluginConfig.json names nativeCodePackage `/app.npk` and `com.comicpanels.TemplateDecoderPackage`.
- Walk [[TST-0004-Template-Read-Natively-On-Device]] first, because it needs a fresh plugin host with no cached template. Then walk [[TST-0006-One-Main-Page-On-Device]]. The handoff for both is in [[TASK-0019-Run-The-Main-Page-On-The-Supernote]].
- This task stays `doing` until the owner has run TST-0004: its last box is the device run, and TST-0004 is not passing.

## Outcome
The template picture is now read by the Kotlin module `ComicPanelsTemplateDecoder` first, and by the JavaScript decoder only when the module is missing or fails. Nothing has run on the Supernote yet: the last box waits for `npm run install:device` and the owner's run of [[TST-0004-Template-Read-Natively-On-Device]].

- Kotlin: `TemplateDecoderModule.kt`, `TemplateDecoderPackage.kt` and `InkCells.kt` in `android/app/src/main/java/com/comicpanels/`, copied with only the package, the module name and the task references changed. `MainApplication.kt` adds `TemplateDecoderPackage()`. The ink rule was checked again: `CELL = 4`, alpha above 128 and `299r + 587g + 114b` below 128000.
- JUnit: `android/app/src/test/java/com/comicpanels/InkCellsTest.kt` and its fixture `android/app/src/test/resources/ink-fixture.txt`. `cd android && ./gradlew :app:testDebugUnitTest` passed 9 of 9 tests.
- `src/pixels.ts` was copied from supernote-composition-guides. `cmp` finds no difference in `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts` and `src/geometry.ts`.
- `src/supernote.ts`: `TEMPLATE_DECODER_MODULE`, `decodeTemplateNative` and the native-first branch in `readTemplateInkMap`, as in Composition Guides. It logs "CPTIME panel: native decode N ms (in Kotlin M ms)", or "CPTIME panel: native decode unavailable: <reason>" before the JavaScript read.
- The progress text follows Composition Guides' TASK-0017: "Reading the template" still shows; the bar plans 1 s on the native path and 26 s once the JavaScript decode takes over. The awake hold stays at `holdMs(26)` and ends with the read.
- Tests: the new `__tests__/nativeTemplate.test.ts` (17 tests) covers the native answer, a missing module, a module that rejects or answers a wrong grid, the cache by md5 for both paths, `unpackInkBits` against `inkMapFromRaw`, and the fixture shared with the JUnit test.
- Build: `slimNpk` in `android/app/build.gradle` (with `FULL_NPK=1` kept), and `verify_npk_has_native_package` and the exit on a failed gradle build in `buildPlugin.sh`. `npm run build:plugin` on 2026-12-18 (version 0.0.3, not raised): `build/generated/app.npk` is 678,779 bytes with a `classes.dex` of 13,376 bytes, and `build/outputs/ComicPanels.snplg` is 874,528 bytes. `build/generated/PluginConfig.json` has `"nativeCodePackage": "/app.npk"` and `"reactPackages": ["com.comicpanels.TemplateDecoderPackage"]`. The root `PluginConfig.json`, `package.json` and `app.json` are unchanged.
- Checks on 2026-12-18: `npx jest` 260 of 260 passed in 13 suites; `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` passed.
