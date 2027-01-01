---
type: "[[plan]]"
title: "Supernote's look plan"
status: done
owner: user:owner
created: 2026-12-24
updated: 2026-12-30
source: ["Handwritten on a page after trying version 0.0.32, 2026-12-24, on the new layout rules and the correct widgets"]
implements: ["[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
---

# Supernote's look plan

## Delivery sequence
One after the other, because all three change `App.tsx`. The plugin builds and works after each step.
1. [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]] (L): the shared files, the title bar, the band, the sizes, and the list of Panel layers over the full width.
2. [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] (L, under [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]): the toolbar of icons, the two rows under the picture and the page "Layer".
3. [[TASK-0099-A-Help-Page-Names-Every-Icon]] (M): the help page, which draws the icons of step 2.
4. The owner walks [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]] on the tablet. Until step 3 is in, nothing on the screen names an icon, so install after step 3.

5. [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]] (M): it waits for the owner's choice from a sheet of proposals (2026-12-27).

## Dependencies
- **Hard:** each task's `depends:`.
- **Other repos:** the shared files come from the working copies of supernote-perspective-guides and supernote-tone-fill. The tables in steps 1 and 3 name the source and the hash of each file.
- **Soft:** [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]] is open and changes `App.tsx` too.

## Open questions
None that blocks the work. Each task lists its assumptions, which the owner can overrule.
