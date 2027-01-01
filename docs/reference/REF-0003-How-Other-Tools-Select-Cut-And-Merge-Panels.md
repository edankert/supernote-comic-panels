---
type: "[[reference]]"
id: REF-0003
title: "How other tools select, cut and merge panels"
status: active
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
scope: "project"
source:
  - "Chat, 2026-12-22, on how other tools select, cut and merge panels"
  - "Chat, 2026-12-22, on open-source code for cutting panels"
  - "https://help.clip-studio.com/en-us/manual_en/540_comic/Frames_and_Panels.htm"
  - "https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Cutborder.htm"
  - "https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Operation.htm"
  - "https://tips.clip-studio.com/en-us/articles/611"
  - "https://ask.clip-studio.com/en-us/detail?id=18410"
  - "https://medibangpaint.com/en/use/2016/12/how-to-create-panel/"
  - "https://medibangpaint.com/en/tutorial/pc/create-comics/"
  - "https://medibangpaint.com/en/tutorial/android/try-to-draw-manga-2/"
  - "https://medibangpaint.com/en/tutorial/ipad/create-comics-2/"
  - "https://ibispaint.com/lecture/index.jsp?no=38&lang=en"
  - "https://ibispaint.com/lecture/index.jsp?no=185"
  - "https://docs.krita.org/en/reference_manual/tools/comic_panel_editing_tool.html"
  - "https://krita-artists.org/t/new-tool-for-comic-panels-knife-tool-asking-for-feedback/116713"
  - "https://phabricator.kde.org/T15305"
  - "https://wolthera.info/2017/08/writing-a-comics-manager-for-krita/"
  - "https://plasq.com/helpfiles/Comic_LIfe_manual.pdf"
  - "https://github.com/Stanestane/gutterline"
  - "http://visal.cs.cityu.edu.hk/static/pubs/journal/siggraphasia2012-layout.pdf"
  - "http://visal.cs.cityu.edu.hk/static/pubs/conf/mm14-panels.pdf"
  - "https://github.com/njean42/kumiko"
  - "https://www.callstack.com/newsletters/react-native-evals-expo-sdk-55-and-webassembly-in-hermes"
related: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]", "[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]"]
---

# How other tools select, cut and merge panels

## Purpose
Other drawing tools mostly keep each panel as a shape, and no open-source library does the whole job of cutting panels. This note holds the research requested on 2026-12-22: how those tools select, cut and merge panels, how they store them, and which open-source code exists, with licences. Read it before changing the way this plugin stores or cuts panels.

The findings below are the research agent's report of that day, whole; "I" in it is that agent. Only the headings were tidied, and one opening sentence about the report itself was left out.

**What this project took from it.** [[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]] keeps each panel as an outline, which is suggestion (b) of section 4. It does not use the tree of cuts of suggestion (a), because a tree cannot hold an L or a border drawn by hand. It also adds no library for merges that make an L: an L is kept as a list of convex parts, the other choice section 5 names.

## Summary

The main finding for section 5 is that no open-source library does panel cutting as a whole. The cut itself is simple enough that about fifty lines of the project's own TypeScript beat any dependency. Only a merge that makes an L shape needs a polygon union library; martinez-polygon-clipping (MIT) is the smallest suitable one.

Tags: [D] documented by the manual, README or npm metadata; [S] read in the source; [T] seen in a tutorial or forum thread; [I] my inference. Source keys are listed at the end.

## 1. Per tool

### Clip Studio Paint

- Selecting: tap a frame's border with the Object tool, or tick frame border folders in the Layer palette [D C1]. Merging several frames needs that layer-palette multi-select [T C7].
- Cutting: drag across the frame, see a preview while the pen is held, release to cut [D C1]. Shift limits the cut to horizontal, vertical or 45° steps; the step size can be changed [T C4]. A "Step of angle" option exists [D C2].
- Gutter: straight cuts take a Vertical or Horizontal gutter depending on the cut's angle; polyline and spline cuts take a "Gap"; 0 gives one shared line [D C2]. Whether one cut crosses several frames: not verified.
- Merging: Layer > Ruler/Frame > Combine frames. "Combine border" joins the borders into one; "Combine only folder" leaves the lines as they are [D C1]. Frames that do not touch can be combined, but their shape does not change [D C1]. The shape after merging into an L: not documented.
- Moving a border: drag the border line [D C1]. "Keep gutters aligned" decides who follows: None moves only that side; "Horizontal & adjacent" also moves connected gutters and the next frame; All moves every connected border [D C3]. Borders wider than the gutter may not follow [D C3]. "Snap to other frame borders" snaps to neighbours and their extended lines [D C3].
- Width and gutter: line width is set when the frame folder is created; Brush Size changes the width of an existing selected frame [D C1]. Gutters are used only at the moment of cutting [D C2].

### MediBang Paint

- Selecting: tap the panel with the Operation Tool; a toolbar appears on it [D M1].
- Cutting: drag with the Divide Tool from one edge right across the panel; a partial line does not divide [D M2]. Shift makes a diagonal cut [D M1]. Android and iPad also need the line to cross the whole panel [D M3, M4].
- Gutter: "Kerning" and "Leading", 0 to 100 px [D M3]. Gap values set before a split are used by that split [D M1]. Whether they change existing gaps: not stated.
- Panel Settings changes the line width and colour of an existing panel [D M1]. Merging: no source found.
- Moving: drag a corner handle or a border with the Operation Tool [D M1, M3]. Whether neighbours follow: not stated.

### ibisPaint (Frame Divider)

- Before dividing, the user sets Horizontal/Vertical Interval, Frame Thickness and Border Color, then divides along a rough sketch [D I1, I2].
- Several frames are picked by dragging diagonally from outside the canvas. Thickness and colour can be changed after selecting; a handle changes a frame's shape [D I1].
- Not found: the cut gesture in detail, slanted cuts, merging, and whether neighbours follow.

### Krita (Comic Panel Editing Tool, 5.3 and later)

- Works on shapes on a vector layer, starting from one rectangle [D K1].
- Cutting: press and drag; the line must cross every shape to be cut, so one stroke cuts several shapes [D K1]. Gap widths come from three presets (Thick, Thin, Special). "Automatic" picks the preset from the line's angle [D K1].
- Merging: drag from one side of a gap to the other. One gap at a time; the line must cross exactly two shape edges [D K1].
- The developer says each cut makes two independent, ordinary vector shapes, and the gutter is just empty space that cannot be selected [T K2]. Moving a shared border with its neighbour was only planned at the time [T K2]. Which corner points to keep in a merge was still undecided [T K3].
- The Comics Manager plugin handles pages and metadata, not panels [T K5].

### Comic Life

- Users pick a page template, or use "New Page with Grid Layout" with rows, columns and one gutter [D L1].
- Each panel is its own box with resize handles. An "Irregular" option gives 3 to 8 free corners [D L1]. No split or merge feature found.

### Gutterline (small open-source browser editor, MIT)

- Commands split a panel side by side or top and bottom. Deleting a panel lets its neighbour take its space [D G1].
- Dragging a gutter's middle moves it; dragging near an end slants it. Snaps to 1/4 to 3/4 of the parent; double-click straightens [S G1].

Not verified: Procreate (recent guides say it has no native panel tool), Photoshop, Affinity, Jump Paint and Canva's gutter settings.

## 2. Data models

Independent shapes, one vector path or folder per panel (Clip Studio [D C1], Krita [T K2], MediBang's "Panel Material" objects [D M1], Comic Life [D L1]):
- Selecting is cheap: test which polygon contains the tap.
- Cutting is a polygon operation on each shape the line crosses.
- Merging means joining outlines; L shapes and diagonal joins are expressible [I].
- Moving a border with its neighbours needs extra links: Clip Studio's "Keep gutters aligned" setting [D C3], or Krita's proposed bindings between points [T K3].
- Changing one gap means finding and moving two edges [I].

Tree of cuts (Gutterline: each split stores a direction and two end positions as fractions of its parent, and unequal ends make a slant [S G1]; Cao 2012: rows and columns split recursively [D P1]):
- Moving or slanting a border changes one number. The layout is recomputed only below that split [I].
- The gap can be a property of the split; Gutterline uses one width for the whole page [S G1].
- Merging two sibling panels deletes their split. Merging panels that are not siblings cannot be expressed, so no L shapes [I].
- Cao states that nested panels cannot be represented by recursive splitting [D P1]. Borders drawn by hand have no place in the tree [I].

Grid (Comic Life's grid page, Clip Studio's "Divide frame border equally" [D L1, C1]): only good for making a new page; it is a special case of the tree.

Pixels (finding panels by flood fill, which the plugin does today):
- Research methods label the connected white background first, then split recursively, including diagonal splits; the result is a tree [D P2].
- Joined or open panels break simple connected-region methods [D P2]. Kumiko, which uses contour detection, cannot yet separate interlocked panels [D P3].
- Any shape can be found, but every edit means scanning the page again [I].

## 3. Shared and differing patterns

- Shared: the gutter is set before a cut and used at the moment of the cut (Clip Studio, MediBang, ibisPaint, Krita).
- Shared: the gutter width depends on the cut's angle (Clip Studio's two gutters, Krita's Automatic preset, ibisPaint's two intervals).
- Shared: a cut is a stroke that must cross the whole panel (MediBang, Krita).
- Shared: angles are limited by Shift or an angle step (Clip Studio, MediBang; Krita proposed a 5° tolerance [T K2]).
- Shared: line width and colour can be changed on an existing panel (Clip Studio, MediBang, ibisPaint).
- Differs: merging. Clip Studio uses a menu after a layer multi-select; Krita uses one stroke across a gap; the others have nothing documented.
- Differs: whether neighbours follow a moved border. Clip Studio has a setting; Gutterline's tree makes it automatic; the rest have nothing documented.
- Differs: one cut across several panels. Krita cuts every shape the line crosses; Clip Studio is unverified.

## 4. Suggestions for the e-ink tool

- (a) Keep the plan as a tree of cuts inside each panel found on the page. Each split stores its direction, its two end positions (so it can slant), its gap and its width. Run the flood fill once when the page is read, and again only to check at Draw. Evidence: G1, P1, and P2, which recovers such a tree from pixels. The gain: a move, slant or gap change touches one split, so only that part of the picture needs repainting [I].
- (b) Fall back to a plain polygon where the tree cannot express a panel: a merge of panels that are not siblings (L shapes), nesting, or a border drawn by hand. This is the shapes model of Clip Studio and Krita [D C1; T K2].
- (c) Cut with one pen stroke and redraw once, when the pen lifts. Snap the angle to fixed steps and cut every panel the stroke crosses [D K1, C2; T K2]. Choose the gap from the angle [D C2, K1]. This needs no live preview and no fine dragging [I].
- (d) Merge with one stroke across the gap between two panels, as Krita does [D K1]. It needs no selection step.
- (e) In the tree, the panels on both sides of a moved split follow automatically. That gives Clip Studio's "All" behaviour without a setting [D C3; I]. On e-ink, prefer "tap where the border should go" or step buttons over a drag [I].
- (f) Because the tree stores the gap, a gap or width pick can change an existing split, not only later cuts [I].
- Poor on e-ink [I]: previews while the pen is held (Clip Studio); small drag handles (Clip Studio, MediBang, Comic Life); ibisPaint's selection box dragged from outside the canvas; Shift and other modifier keys (no keyboard, so use a toggle); multi-select in a layer list; and Krita's gutter preview drawn while the stroke moves.

## 5. Open-source code for the cutting itself

Full polygon boolean libraries (union, intersection, difference). All are plain JavaScript or TypeScript with no DOM:
- martinez-polygon-clipping, https://github.com/w8r/martinez: MIT; dist about 12 to 14 KB unminified; depends on splaytree, tinyqueue and robust-predicates (Unlicense, a public-domain grant); 0.9.1 released 2026-11-08 [D]. The smallest full union. **Worth taking as a dependency, only for L-shape merges.**
- polygon-clipping, https://github.com/mfogel/polygon-clipping: MIT; 29 KB minified; depends on splaytree and robust-predicates; last release 0.15.7 on 2023-12-18 [D]. The README says floating-point round-off can cause infinite loops, which it guards with limits set through environment variables [D]. Whether `process.env` exists on Hermes needs checking [I]. Second choice.
- polyclip-ts, https://github.com/luizbarboza/polyclip-ts: MIT; a TypeScript fork of polygon-clipping, about 40 KB; uses bignumber.js; 0.16.8 released 2024-12 [D]. Big-number arithmetic is likely slow on a weak ARM chip [I]. Only worth reading.
- greiner-hormann, https://github.com/w8r/GreinerHormann: MIT; about 4 to 7 KB; no dependencies; 1.5.0 released 2026-01 [D]. That algorithm is weak on shared or overlapping edges, which panels have [I]. Only worth reading.
- @velipso/polybool, https://github.com/velipso/polybool: 0BSD (allowed); 31 KB minified; 2.0.11 released 2024-09; also clips open line segments [D]. Usable, but larger than martinez.
- @flatten-js/core, https://github.com/alexbol99/flatten-js: MIT; active (pushed 2026-12-22). It has `Polygon.cut` by a polyline, boolean operations and a `contains` test; offsetting is a separate package [D]. The main build is 343 KB [D], too big. Only worth reading.

Clipper ports (these add offsetting, which is the gutter):
- clipper2-ts, https://github.com/countertype/clipper2-ts: Boost (BSL-1.0, allowed with MIT; keep its licence text with any copied source); 3.0.1 released 2026-12-17; pure TypeScript with integer coordinates; minified build 122 KB [D]. Its offset is far more than a gutter needs [I].
- clipper2-js (IRobot1): Boost; last release 2024-01 [D].
- clipper-lib (junmer, Clipper 6): package says BSL, GitHub detects no licence file; last release 2019 [D].
- js-angusj-clipper: MIT wrapper; WebAssembly with an asm.js fallback; 1.9 MB unpacked [D]. Hermes WebAssembly support is tied to newer React Native releases (a 0.84 talk) [T]; this project is on 0.79.2. **Reject.**

Line splitting:
- polygon-splitter, https://github.com/rowanwins/polygon-split: MIT; 13 KB minified; splits GeoJSON polygons by a polyline; last push 2022-07 [D]. It lists `glob`, a Node-only package, as a dependency [D], which could break the React Native bundler [I]. Only worth reading.
- split-polygon (mikolalysenko): MIT; 2014 [D]. I saw only its npm metadata, not its source.

Offsetting and planar subdivision libraries:
- straight-skeleton, https://github.com/StrandedKitty/straight-skeleton: MIT; 2.1 MB unpacked [D]. Not needed: a gutter is just two lines parallel to the cut, each moved half the gap [I].
- No usable half-edge (DCEL, a planar subdivision structure) library found:
  - ejpbruel/dcel: MIT, untouched since 2016 [D].
  - shawn0326/dcel.js: no licence, so read only [D].
  - three-halfedge-dcel: tied to three.js [D].
- Guillotine and slicing-tree page layout: nothing reusable beyond Gutterline below [I].

Comic panel code:
- Krita's knife tool (`plugins/tools/tool_knife`), https://github.com/KDE/krita: **GPL-2.0-or-later, so read for ideas only** [S]. How it cuts, from CutThroughShapeStrategy.cpp lines 222 to 279 [S]:
  - It takes two lines parallel to the stroke, half the gutter away on each side; the gutter width comes from the line's angle.
  - It builds one polygon on each side of the gutter by cutting a large rectangle along those lines.
  - It intersects every crossed panel outline with each side.
- How it merges: `removeGutterSmart` in kis_algebra_2d.h joins two outlines at the edges the merge stroke crossed [S].
- Gutterline, https://github.com/Stanestane/gutterline: MIT; one `index.html`; last push 2026-09; 0 stars [D]. It keeps a slicing tree, and a function `clipHalf` cuts the parent polygon by a half-plane moved half the gutter inward [S]. Worth copying the idea, keeping its MIT notice; too immature to depend on [I].
- open-manga-canvas (MIT, a Svelte app) has a split command, but I could not find how it stores panels [D]. PanelCraft (MIT) has no cut feature I could find [D]. Both are only worth reading.

Recommendation: write the geometry in the project's own TypeScript, about 50 to 100 lines, and add no dependency for cutting [I].
- Every rectangle and every four-sided panel with slanted sides is convex. Cutting a convex polygon by a straight line moved half the gutter to each side always gives two convex polygons. A Sutherland–Hodgman clip against one half-plane does this in about 25 lines, with no sweep-line round-off problems.
- Finding the panel under a tap is a crossing-number test of about 10 lines.
- A panel's outline is simply its list of corners, read as straight segments.
- Moving a border is a change to one split in the tree; the area below that split is then worked out again (Gutterline's approach, which matches Krita's two-parallel-lines construction).
- An L shape is the one case a single half-plane clip cannot handle. Clipping a concave polygon can produce two pieces on one side of the cut. So either store an L as two convex parts plus its outline, or call martinez-polygon-clipping's union (about 12 KB, MIT) only for that merge. Note that the union must include the gutter strip between the two panels, because the panels do not touch.

## Sources

- C1 https://help.clip-studio.com/en-us/manual_en/540_comic/Frames_and_Panels.htm
- C2 https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Cutborder.htm
- C3 https://www.clip-studio.com/site/gd_en/csp/toolguide/csp_toolguide/100_reference/Operation.htm
- C4 https://tips.clip-studio.com/en-us/articles/611
- C7 https://ask.clip-studio.com/en-us/detail?id=18410
- M1 https://medibangpaint.com/en/use/2016/12/how-to-create-panel/
- M2 https://medibangpaint.com/en/tutorial/pc/create-comics/
- M3 https://medibangpaint.com/en/tutorial/android/try-to-draw-manga-2/
- M4 https://medibangpaint.com/en/tutorial/ipad/create-comics-2/
- I1 https://ibispaint.com/lecture/index.jsp?no=38&lang=en
- I2 https://ibispaint.com/lecture/index.jsp?no=185
- K1 https://docs.krita.org/en/reference_manual/tools/comic_panel_editing_tool.html
- K2 https://krita-artists.org/t/new-tool-for-comic-panels-knife-tool-asking-for-feedback/116713
- K3 https://phabricator.kde.org/T15305
- K5 https://wolthera.info/2017/08/writing-a-comics-manager-for-krita/
- L1 https://plasq.com/helpfiles/Comic_LIfe_manual.pdf
- G1 https://github.com/Stanestane/gutterline
- P1 http://visal.cs.cityu.edu.hk/static/pubs/journal/siggraphasia2012-layout.pdf
- P2 http://visal.cs.cityu.edu.hk/static/pubs/conf/mm14-panels.pdf
- P3 https://github.com/njean42/kumiko
- Hermes and WebAssembly: https://www.callstack.com/newsletters/react-native-evals-expo-sdk-55-and-webassembly-in-hermes

Licences, versions and dates come from `npm view` and the GitHub API. Bundle sizes come from unpkg file listings; bundlephobia refused automated requests. I downloaded no package and wrote no file in any repo.

## Maintenance
The findings are a reading of 2026-12-22 and are not kept up to date. Check versions, dates and licences again before taking any code. Code under GPL is for ideas only and is never copied into this repo.
