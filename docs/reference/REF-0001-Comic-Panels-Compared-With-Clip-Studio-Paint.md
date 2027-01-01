---
type: "[[reference]]"
id: REF-0001
title: "Comic Panels compared with Clip Studio Paint's panel tools"
status: active
owner: user:owner
created: 2026-12-20
updated: 2026-12-20
scope: "project"
source:
  - "Chat, 2026-12-20: compare the panels of this plugin with what Clip Studio Paint does now, see whether anything is missing, and suggest what to change and add for a very good tool for panel layouts"
  - "https://help.clip-studio.com/en-us/manual_en/540_comic/Frames_and_Panels.htm"
  - "https://help.clip-studio.com/en-us/manual_en/210_file/Creating_a_New_Canvas.htm"
  - "https://help.clip-studio.com/en-us/manual_en/270_canvas/Margins.htm"
  - "https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Cutborder.htm"
  - "https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Operation.htm"
  - "https://tips.clip-studio.com/en-us/articles/9401"
  - "https://tips.clip-studio.com/en-us/articles/9422"
  - "https://tips.clip-studio.com/en-us/articles/5619"
  - "https://tips.clip-studio.com/en-us/articles/612"
  - "https://tips.clip-studio.com/en-us/articles/9950"
  - "https://www.clipstudio.net/en/comics-manga/tool/paneling/"
  - "https://www.clipstudio.net/en/dl/release_note/latest/"
  - "https://docs.supernote.com/en/plugin-base/plugin-comm/geometry.md"
  - "https://docs.supernote.com/_llms/en/api-reference.txt"
related: ["[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]", "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]", "[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
---

# Comic Panels compared with Clip Studio Paint's panel tools

## Purpose
Comic Panels already makes panels in most of the ways Clip Studio Paint does, but it cannot change a panel once it is drawn. Clip Studio Paint lets the artist drag a border, push a panel to the page edge, delete a panel and restyle its border afterwards. This plugin can only split, merge and clear. That is the largest difference, and most of the recommendations below follow from it.

This comparison was requested on 2026-12-20. Read it when deciding what to build after [[FEAT-0004-One-Main-Page-With-Split-And-Merge]]. It is a reading of the documents, not a plan. The ten ranked items were decided on the same day, and the accepted ones became tasks (see "the owner's decisions" below).

## How this was checked
- **Clip Studio Paint** was read from its official manual and tutorials, listed under Sources. Nobody ran Clip Studio Paint for this note. The newest version seen in the release notes is 5.1.5, released on 2026-10-05.
- **This plugin** was read from `README.md`, the FEAT-0004 note, its tasks TASK-0021 to TASK-0032 and the three issues, on 2026-12-20. All twelve tasks have the status `doing`. The README describes their behaviour as present, and the table below does the same. Several of them have not been checked on the tablet yet.
- **Words.** Clip Studio Paint calls a panel a "frame" and the gap between panels a "gutter". This note says panel and gap, and keeps Clip Studio Paint's own names for its tools and settings in quotation marks.

## What the Supernote lets a plugin do
Every recommendation is measured against these limits. The first five are the plugin's own rules today (`CLAUDE.md`, "Project-specific notes").

- The plugin draws straight lines on a note layer, in four colours: black, dark grey, light grey and white.
- The plugin hides an old border with a white mark (a white straight line over it). It cannot erase a border that is part of the page's template, but covering it in white and drawing the new border looks the same to the user. So a template border can be moved, removed, pushed out or restyled that way (2026-12-20, under "the owner's decisions" below).
- The plugin can delete its own lines, because each carries its tag. It deletes them only at Draw.
- The plugin cannot mask. Clip Studio Paint hides everything drawn outside a panel; nothing on a Supernote does that.
- The note changes only when Draw is tapped. The Supernote's undo takes a Draw back with one tap only when nothing was planned to clear.
- The screen is greyscale e-ink and redraws slowly. A drag that Clip Studio Paint follows live may only update here when the pen lifts.
- A Supernote page has room for three extra layers.

## Feature by feature
Verdicts: **has it**, **partly**, **missing**, or **not applicable** on an e-ink note.

| Feature | What Clip Studio Paint does | What this plugin does today | Verdict |
| --- | --- | --- | --- |
| Page margins | A comic page has an "Inner border" (the rectangle the panels sit in) with a set size and an X and Y offset, plus a trim size, a bleed width and a safety margin. New panels snap to the inner border. | Four margins, Top, Left, Bottom and Right, each 0 to 300 px in steps of 20. They apply only to a page with no panels. The picture shows them as a dashed rectangle. | partly |
| First panel of a page | Layer menu, "New Layer", "Frame Border folder" makes one panel the size of the inner border. | Grid 1 by 1 on a page with no panels draws the outer border alone. | has it |
| Split by a line | "Divide frame folder" and "Divide frame border": drag a line across a panel at any angle and both halves appear with the gap between them. Shift or "Step of angle" holds the line to set angles. | Cut where I tap: each tap adds a cut from border to border, and dragging an end slants it. All cuts of one panel run the same way and may not cross. Nothing holds a slant to a set angle. | partly |
| Split into equal parts | "Divide frame border equally" takes a number of vertical and horizontal divisions. "Fit to Side Direction of Frame" makes the divisions follow a panel that is not a rectangle. | Grid, 1 to 6 across and down. A panel that is not a rectangle is refused. | partly |
| Split a slanted or odd-shaped panel | Any panel can be divided again, whatever its shape. | A panel with a slanted side cannot be split or merged. An L shape can be merged and cleared, not split. | missing |
| Zig-zag and curved cuts | "Divide by polyline" and "Divide by spline" cut along a bent or curved line. | Straight cuts only. | missing |
| Gap between panels | "Vertical gutter" and "Horizontal gutter" on the tool, or one default pair in Preferences. A gap of 0 divides with a single line. | Two gaps, "Side by side" and "One above the other", 12 to 96 px in steps of 4. A gap narrower than the border width plus 4 px is refused, so there is no single-line split. | partly |
| Ready-made layouts | "Framing template" materials: drag one onto the page and it fits the inner border. A new page can start with a template. | Layout: twelve layouts, fitted to the page or to any rectangular panel. | has it |
| Saving your own layout | Any panel arrangement can be registered as a template material and used again. | The twelve layouts are fixed. A page's panels cannot be saved or used on another page. | missing |
| Draw a panel anywhere | "Rectangle frame" drags a rectangle anywhere on the page, also over other panels. "Fill inside the frame" puts white under it, so an inset or overlapping panel hides what is below. | Panels come only from splitting. There is no way to place a panel inside or across other panels. | missing |
| Panels that are not made of straight sides | "Rectangle frame" can make an ellipse, a polygon or rounded corners. "Polyline frame" and "Frame border pen" draw any outline. | Straight sides only. A line the user draws with the Supernote's Smart Straight Line on a ticked layer counts as a border. | missing |
| Merge panels | "Combine frames" joins the selected panels and their borders. | Merge joins two or more selected panels that touch across one gap. The result may be an L shape. Slanted panels are refused. | has it |
| Move a border afterwards | The Object tool drags a side or a corner. "Keep gutters aligned" (None, "Horizontal & adjacent", All) makes the neighbouring panels follow so the gap keeps its width. "Snap to other frame borders" lines a side up with other panels. | A drawn border cannot be moved. The user merges the two panels and cuts again. | missing |
| Resize, rotate or reshape a panel | The Object tool has handles for the whole panel, each side, each corner and a rotation. | None of these. | missing |
| Panel to the page edge (bleed) | A triangle on each side pushes that side out to the neighbouring panel, and again to the page edge. | Margins of 0 put a whole new page's panels at the page edge. One side of one panel cannot be pushed out. | partly |
| Border width | "Brush Size" sets the width when a panel is made, and changes it later for any selected panels. | Border width, pen sizes 0.2 to 2.0 or "Same as template", when the border is planned. A drawn border keeps its width. | partly |
| Border colour | The main colour, any colour, when made and later. | Black, Dark grey or Light grey, when the border is planned. A drawn border keeps its colour. | partly |
| Border style | "Brush shape" gives patterned or textured borders, and anti-aliasing smooths slanted ones. "Draw border" off gives a panel with no visible border. | Plain solid lines. | not applicable |
| Hiding drawing outside a panel | Each panel is a "frame border folder" with a mask: layers inside it show only inside the panel. | Nothing is hidden. Clear drawing removes the user's strokes inside the selected panels, and "Across the border" keeps or removes the strokes that cross it. | not applicable |
| Delete a panel | Delete asks "Delete with layer" or "Delete only border". | No way to take a panel's borders off the page. Merge removes one shared border; Clear removes drawing, never borders. | missing |
| Work on several panels at once | Shift selects several panels in one folder; width and colour then change together. | Any number of panels can be selected. Split, Merge and Clear work on all of them. | has it |
| See it before it is final | Each drag shows the new borders until the pen lifts. Every step can be undone. | The picture shows every planned line before Draw, and Undo last change takes planned changes back one by one. After Draw, the Supernote's undo works only when nothing was cleared. | partly |
| Panels on a page that already has printed borders | Not needed: a panel is an object, never part of a picture. | Template panels are found from the template picture and split or merged with white marks. | not applicable |
| Settings kept for next time | Gap defaults live in Preferences and every tool keeps its settings. | Width, colour, gaps and margins stay only while the plugin runs. | missing |
| Units | Millimetres or pixels. | Pixels only. | partly |
| Several pages | The EX edition holds a story of many pages; a new page can start from a template. | One page at a time. | missing |
| Panel numbers and reading order | No built-in command was found. Panels are ordered only as folders in the layer list. | None. | not applicable |
| Snapping the pen to a panel | A panel is also a ruler the pen can follow. | None. The Supernote's own Smart Straight Line serves instead. | not applicable |

## What to change and add, in order
The order weighs how often someone laying out a page on the tablet meets the gap against what it costs to build. Sizes are rough: S is a day or two, M about a week, L more than that or with an unknown in it.

The twelve tasks of FEAT-0004 come before all of this. Until they pass on the tablet, the "has it" verdicts above are claims about code, not about the Supernote.

1. **Move a border that is already drawn, and let the neighbouring panel follow. (L)** This is what a layout session mostly consists of: the first cut is rarely in the right place. Today the user merges and cuts again, and loses any slant. Clip Studio Paint's "Keep gutters aligned" is the model: the gap moves as one piece and keeps its width. For borders it drew, the plugin deletes the tagged lines and draws them again in the new place. A template border is moved by covering it in white (a white mark, as Split and Merge already do) and drawing the new border. Now [[TASK-0041-Move-Border-With-The-Panel-Across-Following]]. Drawing inside the panels stays where it is. The preview may follow the pen only when it lifts.
2. **Take a panel's borders off the page, and offer "Remove all panels". (S)** A page that went wrong has no way back once the plugin has closed, other than erasing by hand. Clip Studio Paint offers "Delete only border". The plugin already deletes its tagged lines safely at Draw, and deleting its white marks brings a template border back. A template panel, or a border the user drew, is removed by covering its borders in white. Now [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]].
3. **Split and merge panels with slanted sides. (L)** A slanted cut is a dead end today: the two panels it makes cannot be split, merged or put in a grid. Action pages use slanted panels in rows, so this stops real layouts. Clip Studio Paint's "Fit to Side Direction of Frame" shows the rule for a grid in such a panel. Nothing in the Supernote blocks this; the cost is in the plugin's own rules, which assume level and upright borders. `ROADMAP.md` listed it under Later. Now [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]].
4. **Cover the gaps in white, so drawing that runs over a border is hidden. (M)** This is the nearest the Supernote comes to Clip Studio Paint's mask. Sketching over the border is normal, and a page then looks untidy. The plugin would lay wide white lines along each gap and outside the outer border, on a layer above the drawing. `ROADMAP.md` has "Clean the gaps" under Later. Limits: the white hides and does not erase, it needs a layer above the drawing, and the widest line the Supernote accepts is not known. Now [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]], with the owner's caveat about templates.
5. **Push one side of a panel out to the page edge. (M)** A bleed panel is an ordinary part of comic layout, and margins of 0 give it only to a whole new page. For a panel the plugin drew, it deletes that side and draws the two adjoining sides on to the edge. For a template panel it covers the whole side in white and continues the two adjoining borders to the edge. A note has no trim line, so "to the edge" means the edge of the page picture. Now [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]].
6. **Remember the settings, and offer named sets of them. (S)** Width, colour, two gaps and four margins start from their defaults each time the plugin opens. Someone drawing a twenty-page story sets the same eight values twenty times. Clip Studio Paint keeps them in Preferences. Unknown: whether a plugin can write and read back a small file of its own. The plugin already writes a sticker file to its own folder, so a test is cheap. Filed for later as [[FEAT-0006-Remember-Settings-Between-Runs]].
7. **Make cuts land exactly: snap them, and show their position. (M)** A pen tap on e-ink is less exact than a mouse drag, so snapping matters more here than in Clip Studio Paint. Three parts: a cut snaps to the middle and thirds of the panel and to the borders of neighbouring panels ("Snap to other frame borders"); a slant snaps to set angles ("Step of angle"); and the Split page shows the cut's position as a number with − and +. All of it is on the plugin's own screen, so the Supernote sets no limit. Now [[TASK-0038-Cuts-Snap-And-Show-Their-Position]].
8. **Save a page's panels as a layout, and add more built-in layouts. (M)** Twelve fixed layouts run out fast, and a series reuses its own page designs. Clip Studio Paint lets any arrangement become a template. Rectangular layouts fit the code as it is. Layouts with slanted sides wait for item 3. How to save them waits on the owner's choice in [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]].
9. **Change the width or colour of borders already drawn. (S)** Choosing a width is a guess until the page has drawing on it. Clip Studio Paint changes "Brush Size" for the selected panels at any time. The plugin can delete and redraw its own lines with the new width. A template border gets the new width or colour by being covered in white and drawn again. The pen has only three greys. Now [[TASK-0040-Border-Style-Changes-Drawn-Borders]].
10. **Draw a panel by dragging a rectangle, inside or across other panels. (M)** Inset panels, such as a close-up set into a wide shot, cannot be made by splitting. The plugin would draw the four sides and put white marks over the borders that cross the new panel. Limit: there is no fill, so drawing already under the new panel stays visible until Clear removes it. Now [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]].
11. **Draw the same layout on several pages. (M)** A story needs many pages, often with one base layout. The plugin docs list calls to add a page and to work on a page by its number. Unknown: whether they work from this plugin, and those Draws could not be undone with one tap.
12. **Allow a gap of 0, one line between two panels. (S)** Newspaper strips and thumbnail pages use it. Today a gap under the border width plus 4 px is refused. The plugin's rule that a gap is measured between two lines would need a case for one line.
13. **Show millimetres beside pixels. (S)** Margins and gaps are thought of in paper sizes. This is a change of labels only.
14. **Zig-zag cuts. (M)** Clip Studio Paint's "Divide by polyline". Straight lines can draw it, but it is rare on a page and depends on item 3.

## The owner's decisions, 2026-12-20
Eight of the ten ranked items are accepted, item 6 is put off and item 8 is left open. The accepted items are tasks of [[FEAT-0005-Change-Panels-After-They-Are-Drawn]]; their build order and sizes are in that note. One size changed: item 2 is now M, not S, because its task also builds the Edit page that items 1, 4, 5, 9 and 10 use.

> [!note] Decided — 2026-12-20, on the ten ranked items above
> - Items 1, 2, 5 and 9: covering a border in white is a fully acceptable way to do them, since the user does not care how it is done. They are not to be called impossible for a template border.
> - Accepted: items 1, 2, 3, 4, 5, 7, 9 and 10.
> - Item 4 was tested and works while the layer lies at the top. It does not work when templates and the Background Layer are the main way.
> - Item 6 is for later. Something like it was done before in another plugin.
> - Item 8 is a maybe: the panels can be stored as a template, or as a layout in the folder of the plugin, which is then not backed up. Templates are probably the better way.

**A template border can be changed.** An earlier summary of this note said that items 1, 2, 5 and 9 work only on borders this plugin drew, and that a template border can be covered in white but never moved or erased. Decided: a user does not care how it is done, so covering a border in white and drawing the new border is an acceptable way to do all four. The items above now say so.

**Item 4, Cover the gaps.** White over drawing was tested: it works as long as the layer with the white sits at the top of the page. The limit given with it: it does not work when templates and the Background Layer are the main way. Read as: when the panel borders come from the template, they lie on the Background Layer under every other layer. White in the gaps hides the drawing in the gaps, but a stroke that crosses a template border lies above that border, so it stays visible on the border. Unclear: whether more than that is meant, for example that Cover gaps should not be offered on a template page at all. [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]] builds the reading above and says the limit on the screen.

**Item 6, Remember the settings.** The decision names another plugin that did this before. The nearest found, read-only, is supernote-figure-guides. It keeps saved characters and poses, each as a small Supernote note in `MyStyle/Figure Guides characters`, with the values in the hidden `userData` text of one line on page 1, read back with `getElements`. Its tablet runs show that the plugin's own folder survived a new build and that a note in MyStyle was written and read back in 557 ms. No plugin keeps screen settings between runs; supernote-tone-fill looked for a way and built none. Filed for later as [[FEAT-0006-Remember-Settings-Between-Runs]].

**Item 8, Save a page's panels.** They can be stored as a template, or as a layout in the plugin's folder, which is not backed up. A template is thought the likely way, not yet decided. The plugin docs have no call named for writing a template, but a plugin can make one: `generateNotePng` writes a picture of a page, and a picture in `MyStyle` appears in the Supernote's template list by itself (measured in supernote-event-probe, recorded in supernote-plugins-common REF-0011). The choice and what each way needs are in [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]].

## What to leave out on purpose
- **A mask for each panel and a layer folder for each panel.** The Supernote has neither, and a page has room for three extra layers. Item 4 covers the visible part of the need.
- **Curved cuts, the freehand "Frame border pen" and patterned border brushes.** The plugin draws straight lines. The user can draw a freehand border with the pen.
- **Round and many-sided panels.** The plugin docs do list circle and ellipse geometry. The panel finder, Split, Merge and Clear would all need new rules, for a shape that is rare on a page.
- **Rotating a panel and free transform.** Slanted cuts and a movable border give the layouts people use.
- **Print set-up: trim size, bleed width, crop marks, safety margin, binding side and page numbers.** A note page is not a print sheet. Four margins are enough.
- **White fill inside a panel.** No fill call is known, and filling with lines would put hundreds of lines on the note.
- **Panel numbers.** Clip Studio Paint has none either, as far as its documents show.
- **Speech balloons, the story editor and a pen that snaps to the border.** They are other tools, not panel layout.

## What is not known
- Nobody ran Clip Studio Paint for this note. Setting names come from the current manual where it has them, and from the older tool guide and the tutorials otherwise. The documents disagree on where the gap defaults live in Preferences ("Layer/Frame" or "Ruler/Unit").
- The 2026 release notes were searched, not read in full. The only panel change found is in 5.1.4: templates with a border effect can now be imported.
- Whether Clip Studio Paint's batch processing can put a template on every page of a story was not confirmed.
- TASK-0021 to TASK-0032 are not all checked on the tablet. A verdict of "has it" may still fail there.
- Two facts about the Supernote decide items 4 and 11 and were not tested: the widest line it accepts, and whether a plugin can draw on a page other than the open one. Whether a plugin can keep data between runs (items 6 and 8) is answered under "the owner's decisions" below.

## Sources
Clip Studio Paint, all read on 2026-12-20:
- Manual, "Frames and Panels": https://help.clip-studio.com/en-us/manual_en/540_comic/Frames_and_Panels.htm
- Manual, "Creating a New Canvas": https://help.clip-studio.com/en-us/manual_en/210_file/Creating_a_New_Canvas.htm
- Manual, "Margins": https://help.clip-studio.com/en-us/manual_en/270_canvas/Margins.htm
- Tool guide, cut border settings: https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Cutborder.htm
- Tool guide, Object tool settings: https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Operation.htm
- Tutorial, "Setting up Comic Frame Panels": https://tips.clip-studio.com/en-us/articles/9401
- Tutorial, "Paneling Comics and Webtoons": https://tips.clip-studio.com/en-us/articles/9422
- Tutorial, "Creating Comic Panels Part Two - Cutting Panels": https://tips.clip-studio.com/en-us/articles/5619
- Tutorial, "How to make a basic frame border 3": https://tips.clip-studio.com/en-us/articles/612
- Tutorial, "Specific features for manga and comics": https://tips.clip-studio.com/en-us/articles/9950
- Product page, paneling: https://www.clipstudio.net/en/comics-manga/tool/paneling/
- Release notes: https://www.clipstudio.net/en/dl/release_note/latest/

Supernote plugin docs:
- Geometry: https://docs.supernote.com/en/plugin-base/plugin-comm/geometry.md
- API reference index: https://docs.supernote.com/_llms/en/api-reference.txt

## Maintenance
- Rewrite a row of the table when the plugin gains or loses the feature, and move a recommendation out of the list when it becomes a task.
- Check the Clip Studio Paint columns again before relying on them for a new decision; its tools change with each version.
