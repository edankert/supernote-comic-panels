---
type: "[[task]]"
id: TASK-0222
title: "A side dragged back from the page edge snaps to its old place again"
status: backlog
phase: "[[PHASE-0002]]"
owner: agent:claude
created: 2027-01-01
updated: 2027-01-01
source: ["Found while the old planner was taken out, TASK-0217"]
parent: "[[ISS-0011]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0116]]", "[[TASK-0199]]", "[[TASK-0217]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A side dragged back from the page edge snaps to its old place again

A user drags a side of a panel to the page edge and, before Draw, drags it back. In 1.0.0 the line snapped to where it had been. Since the planner on outlines (TASK-0199, 1.0.4) it does not, and no note says that this was dropped on purpose.

## What is known
- `edgeSnapTargets` in `src/edits.ts` gave the old place, only while the drag to the edge was still planned. `borderPlaces` in `src/outlineSnap.ts` gives the margin and other borders or gaps only.
- The old place stands in `plan.steps`, in the state before the request `toEdge` made (`src/outlineHeld.ts`). It must be offered both while dragging (`heldSnapTargets` in `src/outlineAsk.ts`) and at the release (`snapped` in `src/outlineHeld.ts`).
- The pull of 12 px to where a held line started was no separate snap place in 1.0.0 either: it only shortens the reach of a place that lies there. Nothing to repair.

## Definition of Done
- [ ] With Snap on, a side whose drag to the edge is still planned snaps to its old place, while dragging and at the release, upright and level.
- [ ] A test fails without the repair.
- [ ] `CLAUDE.md` says what Snap does here.
