---
type: "[[task]]"
id: TASK-0142
title: "The row Panels says what it is for"
status: superseded
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
superseded_by: "[[TASK-0149-The-Settings-Look-Like-The-Other-Plugins]]"
---

# The row Panels says what it is for

After this task, the row that chooses between a layer and a template has a name that says what it is for, stands last under the picture, and has a line that says what the choice does.

> [!note] Reported — 2026-12-28
> Remark 7: the name "Panels" does not tell what the row does, and other names are wanted. "Layer" makes a top layer with the panels and the gaps, which can hide drawing below it. "Template" only puts the panels in a template: it hides nothing, but needs no extra layer.

## What changes
- The button says "Layer" instead of "Layer on top".
- The row goes under "Draw on layer" and "Page set-up".
- One line under it describes the chosen one. Layer: "A top layer with the panels and white gaps. It hides the drawing underneath." Template: "The panels go into the page's template. No extra layer, and nothing is hidden."
- The row is called "Draw panels in" (decided 2026-12-28, card 27c1d2676743).

## Definition of Done
- [~] Failing screen tests first: the name, the place of the row, the description for each choice, the picture still large enough. The tests exist (`__tests__/panelsRow.test.tsx`) but were written after the code.
- [x] Every screen word, the help page, README and `CLAUDE.md` say "Layer" and the new name; a change note is written. (`CLAUDE.md` changed 2026-12-28, 20:13.)
- [~] The owner finds the row clear on the Supernote. Superseded by [[TASK-0149-The-Settings-Look-Like-The-Other-Plugins]].

## Outcome
The row is called "Draw panels in" (decided 2026-12-28), stands last under the picture and describes the chosen button, and the picture keeps its size.

The two rows above it are 81 high instead of 93, which gives the new line its room.

The first box stays open because the place of the row got its screen test only after the code; the name, description and row height tests failed first.

The second box stays open because `CLAUDE.md` still says "Layer on top" and "Panels".

## Handoff
Left to do: the `CLAUDE.md` sentences and the owner's look on the Supernote.
