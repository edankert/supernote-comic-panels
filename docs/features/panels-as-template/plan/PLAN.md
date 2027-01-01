---
type: "[[plan]]"
title: "Panels become the page template plan"
status: done
owner: user:owner
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, on leaving out the 0.2 border width and starting the plan", "A plan file outside the repo, Part 2"]
implements: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
related: ["[[TASK-0045-Border-Width-No-Longer-Offers-3-px]]"]
---

# Panels become the page template plan

## Delivery sequence
1. [[TASK-0046-Rules-For-Making-The-Page-Template]] (M): `src/template.ts`, unit-tested: what goes into the picture, what comes back after an update, the name, which choices go together, the thin-border warning.
2. [[TASK-0047-Device-Steps-That-Make-The-Page-Template]] (L): the measured steps of supernote-plugins-common REF-0011 in `src/supernote.ts`, with the read-back check before the old page goes.
3. [[TASK-0048-Draw-As-Template-On-The-Main-Page]] (L): the Draw as row and its choices on the main page, Draw that makes the template, the `CLAUDE.md` rule reworded, install and the tablet walk of [[TST-0008-Panels-Become-The-Page-Template-On-Device]].

4. [[TASK-0102-No-Template-Name-Shows-When-The-Template-Is-Not-Saved]] (S): from the owner's comments on version 0.0.35. Its place in the build order is in the plan of [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]].

## Dependencies
- **Hard:** step 2 needs step 1; step 3 needs steps 1 and 2.
- **Soft:** [[TASK-0045-Border-Width-No-Longer-Offers-3-px]] (FEAT-0004) lands first, so the thin-border warning only meets older pages.
- **Outside this feature:** [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] still waits on the owner's tablet walk, and step 3 adds to the main page that task laid out. A defect the walk finds is fixed first under its own task.
- **Shared files:** none planned. `src/PanelPicker.tsx` and `src/DropDown.tsx` are shared with Composition Guides; step 3 avoids changing them, or changes them in both repos.

## Open questions
- Whether "Lines on a layer" stays as a choice, or the panels are always saved as a template (asked on 2026-12-21). Built as the second choice until it is decided otherwise.
- Where the extra rows sit on the main page; step 3 proposes it.
