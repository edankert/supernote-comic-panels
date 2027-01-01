---
type: "[[risk]]"
id: RISK-0008
title: "The clean-up press changes the note with no preview, and cannot be undone"
status: open
owner: user:owner
created: 2026-12-21
updated: 2026-12-21
source: ["supernote-plugins-common REF-0014, \"What follows for a plugin\"", "supernote-plugins-common REF-0004, \"Cutting or trimming a stroke\"", "Chat, 2026-12-21, on removing the width 0.2 and starting the plan"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]", "[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]", "[[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]", "[[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]"]
related: ["[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
---

# The clean-up press changes the note with no preview, and cannot be undone

## Description
One press of "Clean up panels" cuts and deletes the user's own strokes with no screen and no preview. Until now the plugin changed the note only at Draw on the main page, after showing every planned change over a picture of the page. What can go wrong:
- The user presses it by mistake, or with the wrong layers ticked, and ink inside a panel near a border, or a stroke in the margin the user wanted, is cut or deleted.
- Cutting and deleting empty the Supernote's undo (REF-0004, "Cutting or trimming a stroke"), so the press cannot be taken back with undo.
- The panels found on the page differ from what the user sees (a thin border dropped, a ruled template read as panels), and ink is cut at the wrong line.
- A long run (200 strokes took 28.5 s in an earlier test) leaves the page half cleaned if the tablet sleeps or the plugin stops.

## Mitigation
- The press changes only what lies where the plan saw it, inserts and finds new pieces before old strokes change, and changes nothing when the page moved on ([[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]).
- Protected items are never touched; partly erased strokes are never rewritten ([[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]).
- The settings on the main page say that the clean-up cannot be undone, and start with the Panel layers unticked ([[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]).
- The speed of many strokes is measured before the build depends on it, and a long run shows a cover with progress and keeps the tablet awake (`whileAwake` in `src/supernote.ts`) ([[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]).

## Triggers
- A user reports ink missing inside a panel after a clean-up.
- A clean-up stops part way, or the log shows a run over 10 s.
