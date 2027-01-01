---
type: "[[change]]"
id: CHG-20261223-The-Template-Is-Kept-In-The-Plugins-Own-Folder
title: "The made template stays in the plugin's own folder unless Save as template is Yes, and an empty MyStyle folder no longer stops it"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23, after trying version 0.0.20; his words are quoted in TASK-0090."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# The made template stays in the plugin's own folder unless Save as template is Yes, and an empty MyStyle folder no longer stops it

## Summary
Draw as Template now saves the template when `MyStyle/Comic Panels` is empty. Before, the Supernote answered the empty folder's file list with nothing, and every save stopped there. "Save as template" now starts on No, so the made picture stays in the plugin's own folder unless the user asks for a copy in `MyStyle`. When the copy cannot be made, the page says why.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Template page, Save as template.** It starts on No. With Page on "No change" it is still fixed on Yes.
- **Main page, message line after Draw as Template.** A failed copy to `MyStyle/Comic Panels` now says why: the folder could not be made, the Supernote did not list its files, a file of that name is there already, or the copy did not arrive whole. After lines were drawn, it says "nothing else changed" instead of "nothing changed".
- **MyStyle/Comic Panels.** A second save with a name already there gets " (2)", as intended; the file list the Supernote gives is now read.

## Verification
- `__tests__/templateDevice.test.ts`, "TASK-0090": an empty folder answered with null, a taken name with the Supernote's `{path, type}` answers, and a folder that cannot be listed.
- `__tests__/template.test.ts`: the start value of Save as template, the reasons, and the line after lines were drawn.
- Not yet tried on the Supernote: steps 9 and 10 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated
