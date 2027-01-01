---
type: "[[risk]]"
id: RISK-0017
title: "On a landscape page a sticker may land in the wrong place, and only one Manta was measured"
status: open
owner: user:owner
created: 2026-12-30
updated: 2027-01-01
source: ["Risk scan of FEAT-0017, 2026-12-30", "supernote-plugins-common REF-0004: on a landscape note the sticker's box is too narrow (A5 X2, 2026-12-30)"]
likelihood: medium
impact: high
mitigation: ["[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]"]
related: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]", "[[RISK-0016-The-Sticker-File-Format-Can-Change]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
---

# On a landscape page a sticker may land in the wrong place, and only one Manta was measured

## Description
Draw with "Layer" puts its lines on the page as a sticker. On a landscape page the Supernote gives a box round the sticker that is too narrow. A sticker placed by that box can land beside its place. Until [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]], "Template" put the user's drawing on a page that way too and removed the old page; it no longer does.

This was seen once, with lines of another plugin on a page of 2560 × 1920. A page of 1872 × 1404, lines that all lie in the right part, and a sticker file the plugin writes itself were never tried.

A tablet held the other way from the note adds a second fault, measured with Drawing Guides 2.0.4 on a Manta: the Supernote puts a sticker on the page at short side / long side of its size (0.75 on a Manta), also on an upright note. Comic Panels was tried that way on a Manta with 1.0.11 (2027-01-01): the lines lay at most 0.7 px off ([[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]]). The repair ([[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]]) was seen to work on a Manta in Drawing Guides 2.0.5 (2026-12-30): `resizeLassoRect` scales lines and pen width from the box's left and top edges, also past a cut box. It still rests on things nobody has seen: that the window is wider than high exactly when the note app shows the page sideways; what `getStickerSize` gives for a sticker at the smallest selection size; and that a box with one flat line leaves about 6 px beside the line.

## Mitigation
**Since [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] (2026-12-31), "Template" puts no drawing on a page as a sticker and removes no page.** What is left of this risk is where "Draw" places its lines. For the background of a landscape page see [[RISK-0018-Writing-The-Note-File-Can-Damage-A-Note]].

- Held the other way, Draw makes the sticker as large as the page is shown and only moves it; when that does not work it asks for the full size. It reads the lines again and logs when they are not at full size.
- Draw reads its lines back and moves them by the difference it finds. It does not trust the box alone.
- The tests' stand-in for the Supernote learns the narrow box, and is asked with both answers where nobody has seen the real one.
- The owner tried it on a copy of a landscape note with 1.0.11 (2027-01-01, [[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]).

## Triggers
- The device log line `sticker: box ... did not come in at full size` shows on a tablet held the other way.
- The device log line `sticker: size:` ends in `read after: lines at 0.75 of their length` or `no line found`, or its "by the box" and "by the window" differ.
- The device log says that the lines of a sticker lie more than 4 px from their place on a landscape page.
- A user of an A5 X or a Nomad reports lines beside their place in a landscape note.
