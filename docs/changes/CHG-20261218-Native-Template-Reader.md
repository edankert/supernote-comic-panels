---
type: "[[change]]"
id: CHG-20261218-Native-Template-Reader
title: "The first read of a page's template takes under a second"
status: merged
owner: user:owner
created: 2026-12-18
updated: 2026-12-18
source: ["Chat, 2026-12-18, agreeing to the proposal whose third question was the native template reader in Comic Panels too"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]", "[[TASK-0008-Read-The-Template-In-Native-Code]]", "[[TST-0004-Template-Read-Natively-On-Device]]"]
---

# The first read of a page's template takes under a second

## Summary
A user who taps a panel that comes from the page's template should wait under a second for the first read, where it took about 25 seconds. Later reads of the same template were already instant. This is not yet seen on a Supernote: version 0.0.4 is in `MyStyle` and nothing has run on the tablet.

## Impact
- No screen changed: the picker and its texts are as before. Only the time the first template read takes changes. This repo keeps no notes per screen (surface notes).
- The plugin now carries a small Kotlin module, `ComicPanelsTemplateDecoder` in the package `com.comicpanels`. It reads the template picture and returns which 4 by 4 pixel cells hold ink. The panel search, the preview and the drawing stay in JavaScript.
- When the module is missing or fails, the plugin logs "CPTIME panel: native decode unavailable: <reason>" and reads the template in JavaScript, as before, in about 25 seconds.
- The package `ComicPanels.snplg` holds a second file, `app.npk` (678,779 bytes), with only this plugin's own classes. The whole package is 874,585 bytes. `PluginConfig.json` in the package names `/app.npk` and `com.comicpanels.TemplateDecoderPackage`.
- The build now needs the JDK (21) and the Android SDK on the Mac. `npm run build:plugin` stops with an error when gradle fails, or when `app.npk` lacks the plugin's package. `FULL_NPK=1 npm run build:plugin` builds the full `app.npk` instead.
- `src/pixels.ts` gained `unpackInkBits`. It is the same file as in Composition Guides, as are `src/panels.ts`, `src/PanelPicker.tsx` and `src/geometry.ts`. `src/PanelPicker.tsx` also gained two optional props that this plugin does not pass ([[TASK-0009-Take-The-Shared-Picker-File-With-Its-New-Options]]).

## What it costs
A crash in the native code could close every plugin on the Supernote, because all plugins share one host process. The risk is written up, with its mitigations and triggers, in [[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]. [[TST-0004-Template-Read-Natively-On-Device]] opens the other plugins after this one has loaded its native code.

## Checks run on 2026-12-18
- `npm test`: 13 suites, 260 passed, 0 failed. `npx tsc --noEmit`: clean.
- The four shared files are byte-identical with Composition Guides (`cmp`).
- The gradle unit test (`./gradlew :app:testDebugUnitTest`): 9 passed.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Walk [[TST-0004-Template-Read-Natively-On-Device]] on the Supernote, then [[TST-0003-Pick-A-Panel-On-Device]]. The handoff is in [[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]].
