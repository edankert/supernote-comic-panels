---
type: "[[test]]"
id: TST-0004
title: "Template read natively on a Supernote"
status: active
owner: user:owner
created: 2026-12-18
updated: 2026-12-30
source: ["Chat, 2026-12-18, with the go-ahead for the proposal whose third question was the native template reader in Comic Panels too"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0002-Pick-A-Panel-On-The-Page]]"]
issues: []
tasks: ["[[TASK-0008-Read-The-Template-In-Native-Code]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[RISK-0002-Native-Template-Reader-In-The-Shared-Host]]"]
after: []
---

# Template read natively on a Supernote

## Purpose
The first tap on a template panel is answered in about half a second, because the host loads this plugin's own native code and the template is read there. The run also shows that the other plugins still open when Comic Panels' native code is loaded beside theirs.

## Setup
The build with the native reader is in `MyStyle` (`npm run install:device`) and installed under Settings, Apps, Plugins. A note page has a template with a panel box on it. The Supernote is on USB. Clear the log first with `adb logcat -c`.

## Steps
1. Restart the plugin host, so no template is cached: turn the Supernote off and on, or reinstall the plugin.
2. Open the note page with the template. Tap "Comic panels" and, as soon as the page shows, tap inside a panel of the template. Note how long the screen takes to shade the panel.
3. Tap a second panel of the same template.
4. Open Drawing Guides once, on any page, and close it. Then open Comic Panels again and tap a template panel.
5. Read the log: `adb logcat -d | rg "CPTIME|nativeCodePackage|getPackages|ApkPluginLoader"`. If that log has been emptied, pull the tablet's saved log instead: `adb shell ls /sdcard/Logs/*/*`, then `adb pull` its `log_android.txt`.

## Expect
1. Nothing to read yet.
2. The panel shades within about two seconds, not after about 25 seconds.
3. The second panel shades at once; the template is read from memory.
4. Each plugin opens and works. Comic Panels shades the panel.
5. The log holds, for this plugin:
   - "PluginApp load nativeCodePackage:.../app_<number>.npk";
   - "PluginApp getPackages packageName:com.comicpanels.TemplateDecoderPackage";
   - "CPTIME panel: native decode N ms (in Kotlin M ms)" with N under 2000;
   - no "native decode unavailable" line, and no "Failed to load plugin", "Failed to extract" or ClassNotFoundException lines from `ApkPluginLoader`.

## Not this check
That the native answer gives the same cells as the JavaScript reader is checked on the Mac (`npm test` and `cd android && ./gradlew :app:testDebugUnitTest`). Splitting, Clear and the layers are [[TST-0010-One-Working-Page-On-Device]].

## Evidence (fill after running)
- **2026-12-18, version 0.0.4 (versionCode 4), installed by the owner; the log read over USB at 22:52. Part of step 5 only: the plugin was installed but not opened, so steps 2 to 4 and the timing line are still open.**
  - The log came from the tablet's own saved log, `/sdcard/Logs/26-12-18/05-48-25/log_android.txt` (`adb pull`). `adb logcat -d` held nothing older than 22:43:23, so its buffer had been emptied by then.
  - 22:07:02.378 "installPlugin pluginZipPath:/storage/emulated/0/MyStyle/ComicPanels.snplg", 22:07:02.994 "installPlugin: success, pluginName=Comic Panels … isUpgrade=false".
  - 22:07:02.774 "PluginApp load nativeCodePackage:/data/user/0/com.ratta.supernote.pluginhost/files/plugins/xmav25mqxic0dhob/app_1797631622748.npk".
  - 22:07:02.937 "PluginApp getPackages packageName:com.comicpanels.TemplateDecoderPackage".
  - Installed a second time after the uninstall: 22:07:35.035 "load nativeCodePackage:…/app_1797631655012.npk", 22:07:35.133 the same "getPackages" line, 22:07:35.149 "installPlugin: success". Both permissions were granted at 22:07:49.
  - No "Failed to load plugin", "Failed to extract" or ClassNotFoundException line between 22:06 and 22:52. `ApkPluginLoader` logged "Plugin loaded successfully" after each load.
  - The host restarted once, on purpose, not from a crash: Comic Panels was uninstalled at 22:07:27, and the host logged "schedule host restart after native uninstall" and "restart host to release native dex mappings", then stopped itself. The new host (pid 16727) loaded `com.comicpanels.TemplateDecoderPackage` again, and also `com.perspectiveguides.TemplateDecoderPackage`, with no error.
  - Not seen yet: any `CPTIME` line after the install. The last line of this plugin in the log is from before it. So "native decode N ms" and the time until the first panel answers are not measured.
