---
type: "[[change]]"
id: CHG-20261227-A-Page-Can-Be-Saved-As-A-Named-Template
title: "A page can be saved as a template with its own name"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, about saving templates"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# A page can be saved as a template with its own name

## Summary
Page set-up has a row "Templates". It opens the saved templates as tiles, with "New" first. "New" asks for a name and for what goes in: the page's own template, the panels, and any layer. The template is stored in `MyStyle/Comic Panels`.

## Impact
- **Saving** adds nothing to the note. The picture also holds what is planned and not drawn yet.
- **A tap on a saved template** asks first, and then adds a page with it after the open one. The open page stays. The Supernote's undo cannot take the new page back.
- **Holding a tile** gives Rename, Delete and Select All. Delete asks first. A page that already uses a template keeps its own copy.
- **A copy that does not arrive whole** is deleted by the plugin again.
- **The rows "Save as template" and "Name"** are gone from the Template page. Draw no longer writes to `MyStyle`.
- **New permission:** the plugin asks for permission to delete files (`FILE:DELETE`), for Delete, Rename and the clean-up of its own unfinished copy.
- **The note can now change without Draw** in one case: the page added after a yes.
