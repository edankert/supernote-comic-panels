---
type: "[[change]]"
id: CHG-20261223-A-Press-Measures-Panels-By-Rows-Not-Cells
title: "Selecting a panel and adding a line are about three times quicker on a template page"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23, version 0.0.17 on the Supernote; his words are quoted in TASK-0085."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]"]
---

# Selecting a panel and adding a line are about three times quicker on a template page

## Summary
The owner waits about a third as long after selecting a panel or adding or moving a line on a page with a template. Selecting a panel on his page with the slanted cut should show in about 0.5 s instead of 2 to 3 s, and a line in 1 to 2 s instead of 5 to 11 s. Merge now shows as offered a moment after the press shows, not with it. What is planned does not change.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, selection row.** After a press, Merge shows as not offered until the page has worked out whether it can be offered, a moment later.
- **Device log.** A tap's `CPTIME tap time` line ends with "; parts: …" naming each part of 20 ms or more. The work done after the press shows has its own line, such as "CPTIME after add a line: outlines 120 ms, merge 35 ms, 160 ms in all".
- **Scripts.** `npm run speed:tablet` replays the owner's presses on pages like his without the JIT compiler, which predicts the tablet's times at about one fifteenth.

## How it was done
The rules that measure a panel (whether it has four straight sides, its middle, its hull, its slanted sides) read its region once into runs of cells on each row (`src/regionRuns.ts`) instead of visiting every cell several times per press. The details and the figures are in [[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]].

## What is left
On the owner's page every line is still worked out on the cells, because slanted panels are not cut on outlines yet (TASK-0081, part d), and the outlines of the new panels are measured from the cells after each press.
