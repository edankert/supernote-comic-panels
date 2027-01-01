---
type: "[[phase]]"
id: PHASE-999
title: "Parking lot"
status: planned
order: 999
owner: user:owner
created: 2026-12-12
updated: 2027-01-01
goal: "Hold work that is wanted later but has no release yet."
features: []
requirements: []
tasks: ["[[TASK-0084]]"]
issues: ["[[ISS-0002]]", "[[ISS-0006]]"]
related: []
tags: []
---

# Parking lot

## Goal
Hold work that is still wanted but belongs to no feature put in a phase. The delivery phases are PHASE-0001 to PHASE-0006 in `docs/phases/`.

## Scope
- [[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]: parked from FEAT-0011.
- [[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]] and [[ISS-0006-A-Line-Was-Left-Over-After-A-Draw]].
- [[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]] was filed here and left on 2027-01-01, when it was fixed.
- The features put off to a later version left on 2027-01-01 for PHASE-0003 to PHASE-0006, with their parked tasks.
- [[FEAT-0006-Remember-Settings-Between-Runs]] was filed here and left on 2026-12-30, narrowed to the values used last, which are built.
- [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] was filed here on 2026-12-19 and left on 2026-12-20, when undo was requested after the walk of build 0.0.9.

## Out of Scope
- Anything with a release planned.

## Exit Criteria
- [ ] Every item here is re-adopted into a feature or cancelled.

## Notes
- Created by the deferral procedure in `tools/skills/status-transition/SKILL.md`.
