---
type: "[[risk]]"
id: RISK-0002
title: "Native code for the template reader runs in the host that every plugin shares"
status: open
owner: user:owner
created: 2026-12-18
updated: 2026-12-18
source: ["Chat, 2026-12-18, approval of a proposal in three parts, the third being the native template reader in Comic Panels too"]
likelihood: low
impact: high
mitigation: ["[[TASK-0008-Read-The-Template-In-Native-Code]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TST-0004-Template-Read-Natively-On-Device]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
---

# Native code for the template reader runs in the host that every plugin shares

## Description
A crash in Comic Panels' native code could close every plugin on the Supernote, not only this one. All plugins run in one host process, and the native template reader (TASK-0008) adds Kotlin code to it. The scan found four more risks from the same change:
- **A native build step.** The build now needs gradle, JDK 21 and the Android SDK on the Mac. A gradle failure must stop the build, or a package without the native code would ship unnoticed.
- **A larger package.** `app.npk` adds to the `.snplg`. The full package was 7.0 MB in Perspective Guides; the small one, with only the plugin's own classes, was 0.68 MB.
- **Two plugins with one name.** A module or class name that another plugin also uses could make the host load the wrong one. Each plugin has its own package (`com.comicpanels`) and module name (`ComicPanelsTemplateDecoder`).
- **Firmware.** A firmware update may change how the host loads `app.npk`. Nothing in the plugin can prevent that.

## Mitigation
- The JavaScript reader stays as the fallback. When the module is missing or throws, the plugin logs "CPTIME panel: native decode unavailable: <reason>" and reads the template as before, about 25 s.
- The Kotlin code only decodes a PNG into ink cells. Perspective Guides' module catches every error (`Throwable`) and rejects the promise instead; the copy keeps that.
- `buildPlugin.sh` stops when gradle fails and when `app.npk` lacks `com.comicpanels.TemplateDecoderPackage`.
- `FULL_NPK=1 npm run build:plugin` builds the full package if the small one stops loading.
- [[TST-0004-Template-Read-Natively-On-Device]] opens the other plugins after Comic Panels has loaded its native code.

## Triggers
- The log shows "native decode unavailable", or no "getPackages packageName:com.comicpanels.TemplateDecoderPackage" line.
- `ApkPluginLoader` logs "Failed to load plugin", "Failed to extract" or ClassNotFoundException.
- Another plugin stops opening after Comic Panels is installed.
- The build passes while gradle printed an error.
