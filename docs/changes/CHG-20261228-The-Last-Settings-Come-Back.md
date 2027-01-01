---
type: "[[change]]"
id: CHG-20261228-The-Last-Settings-Come-Back
title: "The last settings come back"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0143; the owner, 2026-12-28, see REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0006-Remember-Settings-Between-Runs]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0143-The-Last-Settings-Come-Back]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The last settings come back

## Summary
Comic Panels now opens with the settings used last, also after a restart of the Supernote.

## Impact
- **Kept:** Layer or Template, Border width, Border colour, both gaps, the four margins and Snap. The ticks of Panel layers and the layer to draw on are not kept.
- **Where:** `settings.json` in the plugin's own folder, through the new Android module `ComicPanelsSettings` (`SettingsModule.kt`); `src/settings.ts` holds the rules and `src/supernote-settings.ts` the device calls.
- **Failure:** a missing or broken file, or a value that no longer exists, gives the default. A failed read or write is logged with "settings:" and changes nothing else.

## Verification
- `__tests__/settings.test.ts` and `__tests__/settingsFromTheApp.test.tsx`; gradle `buildCustomApkDebug` succeeded with the module in `app.npk`.
- Not proven on a Supernote A5 X2.
