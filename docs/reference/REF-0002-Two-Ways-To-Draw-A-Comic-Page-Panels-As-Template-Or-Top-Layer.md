---
type: "[[reference]]"
id: REF-0002
title: "Two ways to draw a comic page: panels as the template, or panels as the top layer"
status: active
owner: user:owner
created: 2026-12-21
updated: 2026-12-21
scope: "project"
source: ["Chat, 2026-12-21, on two ways of working with comic panels", "https://docs.supernote.com/en/api-reference/supernote-plugin/types/layer.md", "https://docs.supernote.com/en/api-reference/supernote-plugin/plugin-file-api/sort-layers.md", "https://docs.supernote.com/en/plugin-base/file-op/element-op.md", "supernote-plugins-common REF-0002 (Layers), REF-0011 (Pictures as page templates), REF-0001 (Pen sizes)", "Chat, 2026-12-21, on the costs of Flow A", "Chat, 2026-12-21, on the template experiments in Layer Tools", "supernote-plugins-common REF-0004 (Notes, the lasso and SDK behaviour), \"Cutting or trimming a stroke\", corrected 2026-12-21", "supernote-event-probe TASK-0014 (probe: cut a pen stroke at a line)", "supernote-event-probe TST-0014, runs of 2026-12-21 (Event Probe 0.0.17 to 0.0.22)", "Chat, 2026-12-21, after a run of the cut probe"]
related: ["[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]", "[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
---

# Two ways to draw a comic page: panels as the template, or panels as the top layer

> [!note] Since TASK-0194 (2026-12-31)
> "Update this page" no longer replaces the page: it changes the page's background in the note file, and the page keeps everything on it. The sentences below about replacing the page tell how it was before.

## Purpose
This note compares two ways of working with comic panels on a Supernote, and recommends one. A "flow" here means one way of working, from an empty page to a finished page. In Flow A the panels become the page's template and the user draws over them. In Flow B the panels stay on the top layer and the user draws on layers under them. The recommendation is to make Flow A the main way, which is also what the request of 2026-12-21 leans to. The decision itself waits in [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]].

> [!note] Required — 2026-12-21
> - Two ways of working are supported. In the first, the panels become the template and the user draws over them. A clean-up that removes or erases drawing outside the panels is still worthwhile there. In the second, the panels are the top layer and the drawing layers lie under it.
> - The problem, to be recorded in the shared plugin notes too: the Supernote allows only 5 layers. The background layer, for the template, and the "main layer" cannot be removed.
> - The ideal order, from the top: comic panels, main ink, tone, sketch, and last the guides, which can go once the sketch is done.
> - Panels on top give a cleaner page and make it easier to draw up to the edges. Since that can be reached in other ways, the template solution is perhaps the one to focus on. A review with suggestions was requested.

## Contents

### The owner's answers on the costs of Flow A, 2026-12-21
The owner read the costs of Flow A below and answered four of them. This section holds the answers; the sections after it are written to match.

> [!note] Answers on the costs — 2026-12-21
> - Should Comic Panels get an option to create a template, as Layer Tools has? The answer leans to yes.
> - If only whole strokes can be deleted, the suggested option is no good. To be researched, because the normal eraser can erase part of a line.
> - Why must panels be final before they become the template? The user can change them and create a new template, and this has to be as easy as possible.
> - Borders under 4 px are no problem: it is already agreed that they are not recognised as panels.
> - Look at the experiments in Layer Tools on changing a template.

- **Making the template inside Comic Panels.** The answer of 2026-12-21 leans towards adding it to Comic Panels. Layer Tools already has "Create template", so the steps are known (supernote-plugins-common REF-0011). It is not decided yet; the decision is in [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]].
- **Panels need not be final before they become the template.** The user can change the panels and make a new template, as often as needed. The aim is to make that one step in this plugin. That step replaces the page, as Layer Tools' "Create template" with "Update this page" does (built in its version 0.1.13, not yet run on a Supernote in that form). No call in `sn-plugin-lib` 0.2.5 changes the template of a page that exists, and replacing the page is the only way (supernote-plugins-common REF-0011). Its costs, measured on the tablet in supernote-event-probe TST-0011: all 19 of 19 items came over to the new page, and both options were confirmed to work. The run took 7.6 to 9.9 s, of which 3 to 4.5 s were the probe's own waits. The Supernote's undo list is empty afterwards, so the old page cannot be brought back with undo. Layer Tools does not offer it on a page with headings, links, text boxes, stars or key words, because nobody has checked that a copy keeps them.
- **Borders under 4 px are not a cost.** This was already decided: template lines under 4 px thick are not panel borders (rule R1), and 3 px panels are not turned into templates ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], "Decision record"). This note no longer lists it as a problem.
- **Trimming strokes at a border looks possible.** No call erases part of a stroke, and the lasso takes whole strokes. But a stroke's point lists can be shortened: `setRange` on a list replaces a range of points with however many values it is given, so the list gets shorter (read in the `sn-plugin-lib` 0.2.5 source; supernote-plugins-common REF-0004, "Cutting or trimming a stroke"). This has not run on a tablet. A device probe comes first: supernote-event-probe TASK-0014, "Test cutting a pen stroke at a line".

### The layer limit that shapes both flows
A note page has five layers, and four of them can hold drawing. The five are the Background Layer (which holds the template), Main Layer and three extra layers. The owner's count of five is right: it includes the Background Layer and Main Layer, so three layers are left to add.

What is measured, and what is only read:
- **Seen on the Supernote.** A plugin that asks for a sixth layer (id 4) gets error 107, "insertLayer.layer.layerId must be <= 3". The layer list gives the Background Layer as id −1 and Main Layer as id 0. Sources: supernote-plugins-common REF-0002, from supernote-perspective-guides ISS-0009 and TASK-0007.
- **Read in the plugin API docs** (types/layer, 2026-12-21). The Background Layer cannot be deleted, renamed, reordered or made current. Main Layer cannot be deleted or renamed, but it can be moved up or down and made current. The three extra layers can be deleted, renamed and moved.
- **Read in the plugin API docs** (sort-layers). `sortLayers` puts layers in a given order, the first on top. No plugin of the owner's has run it on a Supernote. This plugin does not use it: Cover gaps asks the user to pick the top layer instead.
- **Not checked.** Whether the Supernote's own Layers panel lets the user drag Main Layer above another layer. Whether a hidden layer counts towards the five. Whether deleting a layer frees its number for a new one.

The owner's ideal stack, top first, is panels, ink, tone, sketch and guides. That is five drawing layers, and the page has four. Flow A fits it by putting the panels in the template. Flow B fits it only by deleting the guides layer before the tone layer is made. The common note supernote-plugins-common REF-0002 has the same count for all the plugins.

### Flow A: the panels become the template
The user lays out the panels, turns them into the page's template, and draws on top. The borders can then not be lassoed, erased or moved by accident.

Steps with the plugins as they are in version 0.0.15 of this plugin:
1. Open a page, empty or with a template. In Comic Panels, select the page or a panel, and plan the panels with Grid, Layout, Split, Merge and the Edit page. Draw puts them on a layer named "Panels".
2. Turn the Panels layer into the template. Today this takes a second plugin: Layer Tools, "Create template", with the Panels layer ticked and the choice that puts the template on this page. That replaces the page with a copy whose background is the picture, and copies the other layers across (supernote-plugins-common REF-0011). Then delete the Panels layer in the Layers panel, so its place is free.
3. Draw: guides on one extra layer, sketch on another, tone on the third, ink on Main Layer.
4. Tidy: Clear drawing in Comic Panels removes drawing inside the selected panels. Drawing in the gaps and the margin has no tool yet.

What already works:
- Laying out panels: Grid, Layout, Split, Merge, slanted sides, New panel, snapping cuts.
- Finding the panels of a template page: the native template reader, under a second on the first tap.
- Clear drawing inside a panel, on the layers the user ticks, with "Across the border" set to keep or remove crossing strokes whole.
- Making the template: Layer Tools' Create template is built (version 0.1.13) but has not run on a Supernote in that form. Its steps were measured one by one in supernote-event-probe TST-0011.
- A saved template can start the next page of a series from the Supernote's own template list (the open question of [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]).

What is missing:
- **"Make this page's panels the template" inside Comic Panels.** Today the user switches to Layer Tools, which knows nothing about panels. This is option (a) of [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]].
- **"Clean up outside the panels".** Required is a clean-up that takes away drawing outside the panels. Nothing does this yet. Its possible forms are below.

What the layer limit does to Flow A: nothing bad. The panels live on the Background Layer, which holds only a template anyway. Ink, tone, sketch and guides take the four drawing layers at once. During step 1 the Panels layer takes one extra layer for a while; the layout should come first, before the guides and the sketch take their layers.

Risks and costs:
- **Changing panels after drawing means making the template again.** The user changes the panels and makes a new template; the plugin should make that one step. It replaces the page, which took 7.6 to 9.9 s in the probe, and empties the Supernote's undo list (supernote-plugins-common REF-0011). The white-cover changes (Move border, Remove, To page edge and Border style on a template border) are not the way to do it after drawing has started, because the white line hides drawing on lower layers.
- **Strokes that cross a border show on the border.** The template lies under every layer, so a sketch line across a border stays visible until it is removed or covered.
- **Create template refuses some pages.** It does not update a page with headings, links, text boxes, stars or key words, because nobody has checked that a copy keeps them (supernote-plugins-common REF-0011).

### Flow B: the panels stay on the top layer
The user draws the panels on the top layer and draws everything else on layers under it. Drawing that runs past a border is hidden under the black border line and under white in the gaps.

Steps with the plugins as they are in version 0.0.15:
1. Open a page. In Comic Panels, plan the panels and Draw them on a new layer "Panels". A new layer goes on top.
2. Draw under it: guides and sketch on two extra layers, ink on Main Layer.
3. When the sketch is done, delete the guides layer. Make the tone layer, then move it under Main Layer in the Layers panel.
4. Tidy: Comic Panels, Edit, Cover gaps, "Whole page", with the Layer row on the Panels layer. It lays white lines over the gaps and the margin.

What already works:
- Every change on the Edit page works fully, because the borders are this plugin's own lines: they are taken away and drawn again, with no white over them.
- Cover gaps ([[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]) is built. It refuses any layer but the top one.
- A border this plugin drew on the top layer hides a stroke under it that crosses it.

What is missing:
- Moving the Panels layer to the top when it is not there. `sortLayers` could do it but has never run on a Supernote; today the user moves it in the Layers panel.
- Nothing on the tablet: Cover gaps has not been seen there, and the widest white line the Supernote accepts is not known ([[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]).

What the layer limit does to Flow B: it fits only in time order. While sketching, the page holds Panels, Main Layer, sketch and guides. The tone layer can only be made after the guides layer is gone, and it then has to be moved under Main Layer. A page that needs tone while the guides are still wanted has no room. Every other plugin that makes a layer competes for the same three places.

Risks and costs:
- **The panels must stay on top.** A layer moved above them shows its drawing in the gaps again.
- **Draw is slow for a whole page.** Cover gaps inserts about 0.175 s per white line, and refuses more than 200 lines ([[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]).
- **The white hides drawing meant to break out of a panel.** A figure that reaches past its panel, a common comic effect, is cut off unless the user covers only the selected panels.
- **The panels can be lassoed or erased by accident,** because they are ordinary lines on a layer.

### Which features built today serve which flow
| Feature | Flow A | Flow B |
| --- | --- | --- |
| Grid, Layout, Split, Merge, slanted sides, New panel, snapping cuts | Yes, before the panels become the template | Yes, all the time |
| Finding panels from the template (native reader, the 4 px rule) | Yes: this is how Flow A pages are read | Only when the page starts from a template |
| Move border, Remove, To page edge, Border style on a template border | Partly: they work by white cover, which hides drawing under it; after drawing has started, change the panels and make the template again | Not needed: the borders are this plugin's lines |
| The same changes on this plugin's own lines | Yes, before the template is made | Yes |
| White marks (white lines over an old border) | Partly: safe only before drawing starts | Rarely needed |
| Cover gaps | Partly: needs a free top layer, hides drawing in the gaps, but crossing strokes still show on template borders | Yes: this is its main use |
| Clear drawing inside a panel | Yes | Yes |
| The Layer row and "New layer: Panels" | Only while laying out | Yes |

### What "clean-up outside the panels" could be in Flow A
"Outside the panels" means the gaps between panels and the margin round them.
- **Delete strokes that lie wholly outside.** A stroke whose every point lies in a gap or the margin is deleted. Clear drawing already sorts each stroke into "inside", "across the border" and "outside" for one panel (`sortPage` and `whereIs` in `src/clear.ts`). The clean-up needs the same sorting against all the panels together. It keeps Clear's safety rules: it never deletes this plugin's lines or white marks, white strokes, pictures, text, headings or links, and Draw counts again before it deletes. This form needs no new device call.
- **Cut strokes that cross a border.** This works for the pens and poorly for the marker (supernote-event-probe TST-0014, run on an A5 X2 on 2026-12-21; the facts are in supernote-plugins-common REF-0004, "Cutting or trimming a stroke"). No call erases part of a stroke. Instead the plugin shortens the stroke's point lists with `setRange` and inserts a new stroke for each further piece, in about 0.1 s per stroke. The ink runs on past the last point by half the pen's drawn width, so each end point is set back from the border by that much. Then pen ink stops 0 to 1 px short of the border and never lies on it. What the user sees:
  - **Pens:** clean, but a round end leaves a small white corner on each side where it meets the straight border.
  - **The marker:** its cut ends come out tilted, chevron-shaped or round, whatever the points say, with white wedges of about 5 to 15 px. The suggestion of 2026-12-21 is to say plainly that the clean-up does not work well with the marker, which does not write over colours already on the page.
  - **The eraser's straight cut cannot be copied.** The Supernote's eraser leaves pieces that keep only an outline and show straight, flat ends. A plugin cannot get such an outline drawn: the Supernote draws a stroke a plugin writes from its points, and a stroke with no points draws as nothing.
  - **Strokes the user partly erased are left alone.** They have no points, so there is nothing to cut. Writing one back made it vanish on the tablet ([[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]). The clean-up leaves them, or deletes them whole only when they lie wholly outside the panels.
  - Every cut empties the Supernote's undo list. Not checked yet: the lasso, the eraser and reopening the note on cut strokes.
- **No white or border drawn over the cut ink (decided 2026-12-21).** Drawing white and the border again on top of the cut strokes would hide the white corners, but this was rejected: each layer stays independent.

  > [!note] Decided — 2026-12-21, after a run of the cut probe (supernote-event-probe TST-0014)
  > No border and no white is painted on these layers, because each layer stays independent. To consider: saying that the clean-up does not work very well with the marker, which does not write over colours that are already there.
- **Cover crossing strokes in white on a top layer.** This hides them but needs a free layer on top; see "Finish the frame" below. Whether the owner's decision above also rules this out, on a separate new layer, is open in [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]].
- **Leave the note alone and clean only an export.** Copy the note, cover the gaps in the copy, make a picture of the page with `generateNotePng`, and delete the copy. The note itself keeps every stroke. This gives a clean picture to share, not a clean note.

Each form deletes or hides drawing, so each needs a way to keep a panel's drawing that is meant to break out, for example by covering only the selected panels.

### Other ways to get clean edges without a top panel layer
The owner's point is that the clean edge, the main gain of Flow B, can be had in other ways. Four ways:
1. **Clean up at the end** (above): delete what lies outside, and cut crossing pen strokes at the border; the marker's cut ends stay ragged.
2. **Finish the frame at the end.** When the sketch is done and the guides layer is deleted, its place is free. On a new top layer, Cover gaps lays white over the gaps, and Border style draws each template border again as a black line over the crossing strokes. This uses code that is built today, only at the end, and fits within four drawing layers. The owner's decision of 2026-12-21 against white and border over cut ink may rule this out too; he has not said whether it covers a separate top layer.
3. **A clean export** (above), for sharing, with the note unchanged.
4. **Wider borders.** A thicker border hides more of a stroke that ends near it. This costs nothing but changes the look.

### Comparison
| | Flow A: panels as the template | Flow B: panels on the top layer |
| --- | --- | --- |
| Fits four drawing layers | Yes, all at once | Only if the guides go before the tone |
| Borders safe from the lasso and the eraser | Yes | No |
| Clean edges while drawing | No: crossing strokes show until tidied | Yes |
| Change panels after drawing | Change the panels and make the template again: one step once it is built, several seconds, undo emptied | Easy |
| Reuse a page of panels for a series | Yes, from the Supernote's template list | Only by copying lines |
| What still has to be built | Make the template from Comic Panels; clean-up outside the panels | Moving the layer to the top; a tablet check of Cover gaps |
| Device facts not yet checked | Create template on the device as a whole; the lasso, eraser and reopening on cut strokes (cutting itself was measured in supernote-event-probe TST-0014) | `sortLayers`; the widest white line |

### Recommendation
Make Flow A, the template, the main way of working, and keep Flow B's tools as an optional last step.

Reasons:
- Flow A fits the owner's ideal stack within the four drawing layers at once. Flow B fits only if the user deletes the guides before making the tone layer, and every other plugin that makes a layer competes for the same places.
- In Flow A the borders cannot be lassoed or erased by accident.
- A comic page is laid out first and drawn second. When a panel must change after drawing, the user changes it and makes the template again, in one step once it is built.
- A page of panels saved as a template serves a whole series from the Supernote's own template list, which [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]] already leans towards.
- The clean edge of Flow B can be had at the end, with "Finish the frame" built from Cover gaps and Border style, which exist today.

Costs:
- Two new features, below. The template one rests on Layer Tools' steps, measured on the device one by one but never run there as a whole.
- Cutting strokes that cross a border works for the pens, with a small white corner at each round end, and poorly for the marker, with white wedges of 5 to 15 px. Strokes the user partly erased cannot be cut and stay on the borders.
- Making the template again replaces the page. It takes several seconds and empties the Supernote's undo list, and the user should be told so before it runs.

What it would change in the roadmap. This is a proposal; nothing changes until the owner decides in [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]].
- **Stays as it is** ([[FEAT-0005-Change-Panels-After-They-Are-Drawn]], all built): slanted sides, snapping cuts, New panel, and the Edit page changes on this plugin's own lines. They are how a page is laid out before it becomes a template. The tablet walk of these goes first.
- **Lower priority:** the white-cover side of Move border, Remove, To page edge and Border style on template borders, and Cover gaps as an everyday tool. They stay built and are walked on the tablet, but further work on them waits. [[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]] matters less, because Cover gaps becomes a last step on a free top layer.
- **New feature: "Make this page's panels the template".** One action in Comic Panels that turns the Panels layer into the page's template and frees the layer. Run again after the panels change, it makes the new template in the same step. The answer of 2026-12-21 leans towards having it in Comic Panels rather than only in Layer Tools. It settles [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]] with option (a).
- **New feature: "Clean up outside the panels".** It deletes strokes that lie wholly in the gaps and the margin, and cuts strokes that cross a border by their points (measured in supernote-event-probe TST-0014). It leaves strokes the user partly erased as they are, and draws no white or border over the cut ink.
- **Possible later:** "Finish the frame", Cover gaps and Border style in one step on a new top layer; and a clean export.

## Maintenance
- When the owner decides in [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]], add the decision here and mark which flow is the main one.
- When a device run settles one of the facts marked "not checked", change it here and in supernote-plugins-common REF-0002, with the run's note.
