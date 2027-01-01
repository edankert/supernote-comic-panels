---
type: "[[task]]"
id: TASK-0051
title: "Clean-up settings on the main page: which layers, and Cut or Remove"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-21
updated: 2027-01-01
source: ["Chat, 2026-12-21, on the clean-up and its plan", "A plan file outside the repo, Part 1"]
parent:
origin: "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[ISS-0002-Panel-Layers-List-Needs-A-Better-Control]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]"]
---

# Clean-up settings on the main page: which layers, and Cut or Remove

With [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], the "Clean up" row goes on the Page set-up page ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]) instead of the settings column. Panel layers no longer start with Main Layer ticked ([[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]), so the clean-up's start value then includes Main Layer on most pages.

After this task, the main page has a setting **Clean up** that says which layers the "Clean up panels" button cleans and what it does with a stroke across a border: "Cut" (start value) or "Remove". The press itself is [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]].

## What it shows
- The layers, ticked or not. Start value: every layer that is not a Panel layer.
- "Across a border": Cut or Remove.
- One line under it: "Clean up panels cannot be undone." There is no screen before the press, so this is where the user reads it.
- Where it sits is this task's to propose: the settings column of [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] already holds six rows and nothing scrolls. One way: a row "Clean up" with a summary ("3 layers, Cut") that opens a small page of its own, like Panel layers.

## Keeping the settings
The settings are kept in memory while the plugin runs, as `widthMemory` in `App.tsx` keeps the Border width, and the press reads them from there. After the Supernote restarts the plugin, the press uses the start values. Keeping them across restarts belongs to [[FEAT-0006-Remember-Settings-Between-Runs]], which is filed for later; this task does not build it. This is the planner's assumption.

## Definition of Done
- [ ] Screen tests: the setting shows its start values; a change is kept when the main page is closed and opened again within one run; the press reads the same values.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged.
