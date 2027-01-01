---
type: "[[plan]]"
title: "Clean up outside the panels plan"
status: draft
owner: user:owner
created: 2026-12-21
updated: 2026-12-21
source: ["Chat, 2026-12-21, four messages: the plan may start; the clean-up is planned and cuts marker strokes too; it is one press with no screen; the page may be blank for a while", "A plan file outside the repo, Part 1"]
implements: ["[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"]
related: []
---

# Clean up outside the panels plan

## Delivery sequence
1. [[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]] (M): measured in supernote-event-probe on the tablet; no code here.
2. [[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]] (L): `src/cleanup.ts`, unit-tested. Can be built beside step 1.
3. [[TASK-0051-Clean-Up-Settings-On-The-Main-Page]] (S): the Clean up setting on the main page, kept in memory.
4. [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]] (L): the second toolbar button, the press with no screen, the box and the cover, the `CLAUDE.md` rule reworded, install and the tablet walk of [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]].
5. [[TASK-0053-Lasso-Button-Cleans-The-Lassoed-Strokes]] (M), later: measure a lasso button that changes strokes, then build it.

## Dependencies
- **Hard:** step 4 needs steps 1, 2 and 3; step 5 needs step 4.
- **Soft:** [[FEAT-0007-Panels-Become-The-Page-Template]] comes first in the agreed plan's order (plan file: "Build order: the probe, the template on the layout page, then the clean-up"). The clean-up also works on panels this plugin drew on a layer.
- **Outside this repo:** the measurements of steps 1 and 5 are built in supernote-event-probe under a task filed there, and recorded in supernote-plugins-common REF-0014 and REF-0004.
- **Shared files:** none planned.

## Open questions
- Whether the settings must survive a restart of the plugin now, which would pull part of [[FEAT-0006-Remember-Settings-Between-Runs]] (filed for later) forward. Built in memory until another choice is made.
