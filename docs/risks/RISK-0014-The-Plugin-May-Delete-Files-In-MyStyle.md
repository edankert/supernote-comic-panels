---
type: "[[risk]]"
id: RISK-0014
title: "The plugin may now delete files in MyStyle"
status: open
owner: user:owner
created: 2026-12-27
updated: 2026-12-27
source: ["Risk scan of TASK-0122, 2026-12-27: the new permission FILE:DELETE"]
likelihood: low
impact: medium
mitigation: ["[[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
---

# The plugin may now delete files in MyStyle

## Description
Delete and Rename on the Templates page need the permission `FILE:DELETE`. A deleted template cannot be brought back. `FileUtils.deleteFile` on a file in `MyStyle` was not measured by this plugin.

## Mitigation
- Only a .png file directly in `MyStyle/Comic Panels` can be deleted; every other path is refused, and tests check that.
- Delete asks first and says how many.
- Rename deletes the old file only after the copy was read back the same.
- The plugin deletes a file without asking only when it was writing that file itself, under a name that was free right before, and the copy did not arrive whole.
- Notes keep their own copy of a template, so a deleted file changes no page.

## Triggers
- A template is gone that nobody ticked.
- The plugin closes on Delete or Rename.
