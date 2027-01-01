---
type: "[[task]]"
id: TASK-0136
title: "The warning says to hide the Background Layer"
status: done
phase:
owner: unassigned
created: "2026-12-28"
updated: "2026-12-28"
source: ["Chat, 2026-12-28, about hiding layers, and after a try in the Supernote's own layer list"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]", "[[TASK-0133-The-Band-Shows-A-Warning-Sign]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The warning says to hide the Background Layer

After this task, the band tells the user an easy way to get rid of an old border of the template that stays in sight with "Layer on top": hide the Background Layer in the Supernote's own layer list. The Panels layer holds every border, so the page keeps its panels.

## How it is in 0.0.44
The band says "An old border stays: it is in the template. Set another one." Setting another template is more work, and it is harder to undo. A plugin cannot hide the Background Layer itself: `modifyLayers` refuses it (see [[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]], "Can the plugin hide a layer?"). It can be hidden by hand.

## What changes
- The warning reads "An old border stays: it is in the template. Hide the Background Layer." The two other warnings of an old border stay as they are.
- When `getLayers` says that the Background Layer is hidden (`isVisible: false`), no old border of the template is in sight, so the band does not warn of it and the picture does not mark it. The same holds for a line of the user's on a hidden layer. Draw itself does not change.
- **Not known yet:** whether `getLayers` really answers `isVisible: false` for a hidden Background Layer. If it does not, the warning simply stays.

## Definition of Done
- [x] Failing tests first: the new sentence; no warning of the template with the Background Layer hidden; no warning of a user's line on a hidden layer.
- [x] README, help, a step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it where needed.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner sees the new sentence on the Supernote, and no warning once the Background Layer is hidden.

## Outcome, 2026-12-28
Built and tested in node, not in 0.0.44. `sightOf` in `src/drawWhite.ts` leaves out the template and the user's lines on a hidden layer; `oldBorderWarning` in `src/plan.ts` has the new sentence. Two tests in `__tests__/layerOnTop.test.ts` failed before the change.

- **Checks:** `npm test` 2778 of 2778 in 45 s (18:30), tsc and eslint. In the run before, a jest worker crashed (the known Node fault), and `stepWalls.test.ts` took 20.1 s against the limit of 20 s; it took 19.5 s in the last run and 11 s alone.
- **Seen in the Supernote's log** at 18:27: its note app lists `layerId=-1, isVisible=false` for the page where the owner hid the Background Layer. What `getLayers` answers a plugin for it is not read yet.
- **The help page** needed no change: it says that the band names old borders that stay.
- **CLAUDE.md** has the rule.

## Handoff, 2026-12-28, 18:34
- **0.0.45 is in `MyStyle` on the Supernote** since 18:34, with this task (approved on card 0ad5fb729860).
- **Next:** The owner tries step 50 of [[TST-0010-One-Working-Page-On-Device]]. The device log runs into `try43/log.txt` in the scratchpad; the part for 0.0.45 starts at line 42265.

## Seen on the Supernote, 2026-12-28, 0.0.45
All three steps passed: the band says to hide the Background Layer, on one line; with that layer hidden the old border is gone and every panel keeps its borders; opened again, the picture shows the page and its panels, and after another merge the band names no old border. So `getLayers` tells a plugin that the Background Layer is hidden.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> Install Comic Panels 0.0.45, with the new sentence about hiding the Background Layer?
> Decided: install 0.0.45.
