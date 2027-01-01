---
type: "[[risk]]"
id: RISK-0011
title: "A layer made in the same Draw may not be opened, so the sticker lands on another layer"
status: closed
owner: user:owner
created: 2026-12-23
updated: 2027-01-01
source: ["Report of 2026-12-23, version 0.0.20 on the Supernote"]
likelihood: high
impact: medium
mitigation: ["[[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]]"]
related: ["[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
---

# A layer made in the same Draw may not be opened, so the sticker lands on another layer

**Closed on 2027-01-01:** the cause was found and repaired (`insertLayer` now opens the new layer itself) and Draw checks where its lines landed, and on a Manta with 1.0.0 a new layer was made and all 23 new lines lay on it (TASK-0089, "Definition of Done", log of 2026-12-30 08:01).

## Description
On the tablet with version 0.0.20, the first Draw on a page with only Main Layer put its 52 lines on Main Layer instead of the new layer Panels. Every step answered success. Draw made the layer with `insertLayer`, opened it with `modifyLayers`, waited 1 s and put the lines in as one sticker. A sticker lands on the layer that is open, so the open note most likely never opened the new layer. The library's comment on `modifyLayers` says layers that do not exist are ignored; the open note may not know a layer that `insertLayer` wrote only into the file. This is likely, not proven. [[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]] has the log lines and describes the one measurement that would settle it.

Wrong lines on Main Layer cost the user more than an untidy layer list. Panel layers and Draw as Template read the panels from the chosen layer, so the template made right after was empty of panels. Main Layer is also where the user draws.

## Mitigation
- After the sticker, Draw checks the layer of every new line: from the selection, or from a read of the page. When they are on another layer, the page names it and points to the Supernote's undo, and no template is made. Draw deletes nothing to repair it.
- `NEW_LAYER_BY_FILE` in `src/supernote.ts` sends a Draw that makes its layer the file way, which landed the second Draw's lines on Panels. It is off: that way loses the Supernote's undo for the Draw and removes every hidden stroke of the page ([[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]). The owner decides.
- The measurement in TASK-0089 says which order of calls lands a sticker on a new layer while keeping undo.

## Triggers
- The page says the new lines went onto another layer.
- A `CPTIME landing` line in the log names a layer other than the chosen one.
- A template made right after a Draw holds no panels.
