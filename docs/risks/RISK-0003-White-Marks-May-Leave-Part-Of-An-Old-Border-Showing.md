---
type: "[[risk]]"
id: RISK-0003
title: "A white mark may leave part of an old border showing"
status: closed
owner: user:owner
created: 2026-12-19
updated: 2027-01-01
source: ["Chat, 2026-12-19, on starting from the panels that exist, with white marks and black lines to split and merge them", "Cockpit card 3c062a377c4a, 2026-12-19, on building all of the proposal in the first build", "Chat, 2026-12-22, on white marks, and on template borders that behave like other lines"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]]", "[[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]"]
---

# A white mark may leave part of an old border showing

**Closed on 2027-01-01:** no Draw puts a white mark over an old border any more, so no mark can leave part of one showing: "Layer" lays every line of the panels anew and does not draw the planned white marks (`src/panel-lines.ts`, TASK-0198), and "Template" paints a fresh background and puts no line or mark on the page (TASK-0197). An old border of the template can still stay in sight with "Layer"; that is meant, and the band names it before Draw. White over the gaps is RISK-0005 and stays open.

## Description
Split and Merge hide an old border of the template, or of the user's own drawing, by drawing white over it instead of deleting it. An old border this plugin drew is not hidden: Draw deletes its lines and draws the new panels whole, only after the new lines are found on the page ([[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]). White marks remain for template panels and for a result that cannot be drawn as plain lines. Three things can leave part of the border visible:
- **The width.** A white mark narrower than the border leaves a thin line beside it. The plugin measures a template border's thickness from the template picture; a wrong measure leaves an edge.
- **A grey edge.** The template picture may draw its border with grey, smoothed pixels at the sides. Those can stay visible beside a mark that covers the black part.
- **The layer order.** White on the "Panels" layer covers the template and the layers below "Panels". It does not cover drawing on a layer above "Panels"; a border drawn there stays.
- **Round ends.** The device draws the ends of every line round, white marks and black lines alike. Measured on page 19 (2026-12-20) for a white mark, and on a copy of the owner's note (2026-12-24) for black lines of 6 and 10 px: at a distance d from its middle line, a line W px wide covers only sqrt((W / 2)^2 - d^2) past its end point. Until [[TASK-0100-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets]] the plugin took a black line's ends for flat, so a border stood out past the corner as a dot. A border now ends where its round end reaches the outer pixel of the border it meets. A white mark beside it stops at that round end, and clears up to 2 px of its rounded corners so that no pixel of the old border stays in the gap. Across itself a line W px wide covers exactly W pixels, x - floor((W - 1) / 2) to x + ceil((W - 1) / 2). `markOver` stopped each mark half its width short of each end, which left a stub of 1 to 4 px of the old border beside each new line. [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] places each end by this rule (`coversPixel` and `markAlong` in `src/edits.ts`). Where the border was measured only on the 4 px cells (the template's pixels could not be read), up to 3 px may still stay at a corner, because the plan does not know the border's exact pixels.
- **A mark bigger than planned (seen 2026-12-20).** On build 0.0.9, a split of a template panel with 8 px borders left a round white blob about 26 px wide and 41 px tall over the old border. Page 19 (build 0.0.12) showed that the device draws each line exactly as wide as asked, so the device does not widen marks. Page 19's 20 px marks were sized on the 4 px cells: a 9 px border measures 12 px on the cells, plus 4 px on each side. Those plans were made before 0.0.12 read borders to the pixel. The blob on page 16 most likely came from another plan; its log was lost. The tablet check of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] looks for it again.
- **Slanted cuts add marks while the bigger marks are unexplained (2026-12-20).** [[TASK-0025-Cut-Where-I-Tap-Takes-Several-Cuts-With-Draggable-Ends]] lets a cut slant, with a white mark over the old border at each end. [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] is still open, so these marks may land bigger than planned too. The mark at a slanted cut's end runs along the border, and the device draws round ends, so the corners where the slanted black lines meet the border may stay uncovered or be nibbled. The tablet check of TASK-0025 looks at those corners.
- **A mark along a slanted border is the hardest to land.** From [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]] on, a slanted border of the template or of the user's own drawing gets a white mark along its slant. A template's slant must be measured from its pixels, and an error of half a degree is about 9 px at the end of a 1000 px border. The border's stepped, grey edge and the round ends of the mark add to it.
- **Known before the tablet check (2026-12-22).** Pixel tests draw the plan on a page in the code and check it pixel by pixel. Splits and merges leave 0 pixels of an old slanted border uncovered. White reaches at most 5.0 px past the old border. Beside a corner it reaches up to 6.3 px on borders up to 9 px wide, and up to 11.5 px on a 24 px border. The angles covered are 3° and 8° on an 8 px template border, and 15°, 30° and 45° on a user's line of 4, 6, 9 and 24 px. What the Supernote itself draws has not been seen ([[TST-0010-One-Working-Page-On-Device]]).
- **A moved or re-slanted gap (measured in pixel tests, 2026-12-22).** [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] moved a slanted gap 40 px left and 40 px right and gave it another slant. No pixel of the old borders is left uncovered and all corners are closed. White reaches 5 px past an old template border. A new slanted line can stand up to 3 px past the border it ends on, at its corner. The Supernote has not drawn any of this.
- **A sticker moves or shrinks the marks.** When [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] puts a Draw in as a sticker, a resized sticker shrinks every line by about 2 %, which moves a mark off the border it should cover. The box is moved, never resized.

## Mitigation
- The mark is the measured thickness plus a few pixels on each side ([[TASK-0016-Rules-For-Planned-Splits-And-Merges]]).
- Each end of a mark is placed by the measured pixel model, so its round end clears the border up to the black line drawn after it and not past it. At a slanted cut a second mark beside each line clears the wedge the round end cannot reach ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]).
- The device check looks for a grey edge where gaps meet old borders and where panels were merged ([[TST-0010-One-Working-Page-On-Device]], steps 7, 14 and 15).
- Draw deletes only lines with this plugin's tag, so a white mark can never be taken for an old border to delete, and a user's line is never deleted.
- The white marks carry this plugin's tag, so a later version can find and widen them.
- A slanted border is covered over its whole length and drawn again, so the new line hides small errors. A pixel test checks marks at several slants ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]).

## Triggers
- Beside a redrawn or moved slanted border, a thin dark sliver or stepped edge of the old one shows.
- A new black line looks nibbled where it meets an old border (seen on 0.0.9, 2026-12-20).
- After a Draw, a thin grey or black line shows inside a gap or across a merged panel.
- A border on a layer above "Panels" still shows after a merge.
