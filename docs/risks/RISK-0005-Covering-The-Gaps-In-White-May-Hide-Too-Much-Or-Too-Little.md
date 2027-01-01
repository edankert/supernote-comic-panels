---
type: "[[risk]]"
id: RISK-0005
title: "Covering the gaps in white may hide too much or too little, or make Draw slow"
status: open
owner: user:owner
created: 2026-12-20
updated: 2026-12-28
source: ["Chat, 2026-12-20, answer on the ten ranked items of REF-0001"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]", "[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]"]
---

# Covering the gaps in white may hide too much or too little, or make Draw slow

This risk is open again since 2026-12-28: [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] lays white gaps again, on the panel layer only. It was closed on 2026-12-22, when [[TASK-0066-The-Split-And-Edit-Pages-Go]] took the earlier Cover gaps out.

## Description
Draw lays white lines over the gaps and the margin of the panel layer. These things can go wrong:
- **Hides too much.** A white line that reaches into a panel hides drawing under it. A template border turned white cannot be drawn back, because the template lies under every layer.
- **Hides too little.** A strip of gap stays without white where a border of the template was measured a few px wider than it is, or between a slanted border and the white beside it.
- **Hides nothing.** White hides drawing only on layers below it. If the user later moves another layer above it, that drawing shows again.
- **Lines that stay are laid again.** When old lines cannot be lassoed alone, Draw lassoes every line on the panel layer and puts the ones that stay back in the sticker. If the sticker fails, they go back by the note's file, which empties the undo list; if that fails too, they are gone until the user taps undo.
- **A lasso over the whole page may miss a line** on the device, for instance one at the page edge. Then nothing is deleted and Draw goes by the file, without undo.
- **Draw is slow.** Working the white out takes an estimated 1 to 4 s on the tablet, and laying a whole layer of about 31 to 34 lines adds about 4 to 5 s for the sticker file.

## Mitigation
- The geometry is checked pixel by pixel in `__tests__/whiteGaps.test.ts`, with the widths seen on a Supernote (probe TST-0024).
- White lies under a border only when that border goes in after it in the same sticker.
- White and the new layer order come only on a layer with nothing but this plugin's lines.
- A line is deleted only by a lasso that holds exactly what the fresh read lists (the old lines, or the whole layer), or by the file way with a read-back.
- A line that is laid again is written through `src/straightLines.ts`, so it reads back at the same points.
- The step in [[TST-0010-One-Working-Page-On-Device]] looks at the result on a Supernote.

## Weight of this risk
It matters for every user who chooses "Layer on top". A user who works with "Template" gets no white lines.

## Triggers
- A tablet check where a gap shows a stripe of drawing, or a border shows a white notch.
- A CPTIME line where Draw takes over 30 seconds.
- A Draw that moves a border and leaves white inside a panel.
- A border that shifts after a Draw, or a CPTIME line that names route "file" for a Draw that moved a border.
