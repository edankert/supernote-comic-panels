---
type: "[[reference]]"
id: REF-0005
title: "Which panels to support, and what stays or goes"
status: active
owner: user:owner
created: 2026-12-27
updated: 2026-12-27
scope: "project"
source:
  - "Chat, 2026-12-27, on version 0.0.37, about which panels and functions are needed"
  - "https://www.visuallanguagelab.com/P/2017.JGNC.NCJAMDRYKP.pdf"
  - "https://visuallanguagelab.com/P/2016.SiC.KPNC.pdf"
  - "https://help.clip-studio.com/en-us/manual_en/540_comic/Frames_and_Panels.htm"
  - "https://docs.krita.org/en/reference_manual/tools/comic_panel_editing_tool.html"
related: ["[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]", "[[REF-0003-How-Other-Tools-Select-Cut-And-Merge-Panels]]", "[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]]", "[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]", "[[TASK-0118-Snap-Shows-That-A-Line-Snapped]]", "[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]"]
---

# Which panels to support, and what stays or goes

## The answer
Four kinds of panel cover nearly every comic page: rectangles, panels that run to the page edge, panels with slanted sides, and panels without any border. The four buttons that take off one side should go. No source shows a need for a panel with just one, two or three borders, apart from a side that runs to the page edge, and that is made by dragging the side there.

The research was asked for on 2026-12-27, after a try of version 0.0.37. Reported then: a side can be dragged to the page edge but not back again, and a panel whose borders are taken off does not really keep its shape. It was also asked why one, two or three borders of a panel should ever come off. The recommendations below are the main session's. The answers are under "Decision record".

## What real comics use
Two studies counted panels in printed comics. The first (Cohn and others, 2017) counted 60 comics from six groups. The second (Pederson and Cohn, 2016) counted 40 American superhero comics from 1940 to 2014. Figures with "about" were read off a chart by eye; the others are in the text.

| Kind of panel | How often | In this plugin |
| --- | --- | --- |
| Rectangle or square | About 90 % or more of the panels in Swedish, French, American mainstream and American indy comics; about 65 % in Hong Kong comics; about 35 % in Japanese ones | Works |
| Runs to the page edge ("bleed") | About 58 % in Japanese comics, about 50 % in Hong Kong ones, about 15 % in American mainstream ones, under 10 % in the others. In superhero comics it was almost absent before 1990 and has risen strongly since | Half: a side can go to the edge, but not come back |
| Four sides, one or more slanted | About 23 % in Hong Kong comics, about 5 % in Japanese ones, 2 % or less in the others | Works |
| No border at all | 16 % in French comics, 14 % in Swedish ones, under 7 % in the others | Half: the border goes, but the shape is not kept |
| Panel inside another panel (inset) | 4 % in American mainstream comics, about 1 % or less in the others | Not there |
| Panels that overlap | 14 % in American mainstream comics, about 2.5 % in the others | Not there |
| No gap between panels | 10 % in Hong Kong comics, 9 % in Swedish ones, about 2 % in the others | Works for a template or drawing that has it; a new line always gets a gap |
| Irregular, round or three-cornered | About 5 % or less everywhere | Not there |
| One, two or three borders missing, away from the page edge | Not counted by either study. One example was found in an article on borderless panels, open at the bottom | The four side buttons, new in 0.0.37 |

- **Size of a page:** 4.5 to 6.7 panels on average, in all six groups.
- **How panels are placed:** mostly a plain grid, rows with cuts that do not line up, a tall panel beside stacked ones, and panels as wide as the page. All four can be made with lines, Grid, Merge and Layout.

The studies count a bleed as a panel without borders that reaches the page edge. They do not say how many of its sides reach the edge.

## What other programs do
- **Clip Studio Paint** has one switch, "Draw border", for the whole panel. With it off the line is invisible, but the panel stays as it was. It has no switch for one side in the pages read. A triangle on each side sends that side to the page edge, and the panel can be resized with its handles afterwards.
- **Krita** cuts and merges only. Its page names no way to hide a border.

## What stays, what changes, what goes

| On the working page | Advice | Why |
| --- | --- | --- |
| Horizontal line, Vertical line, Grid, Merge, Layout | Stay | They make every common page |
| Moving a border, slanting it | Stay | The first cut is rarely in the right place; slanted panels are common in Hong Kong comics |
| Dragging a side to the page edge | Stays, and gets a way back | The second most common kind of panel. [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]] |
| Border off | Stays, and keeps the shape | One switch for the whole panel, as in Clip Studio Paint. [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]] |
| Top, Right, Bottom and Left border | Go | No need found; they also carry most of the exceptions in [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] |
| Snap | Stays, and shows itself | [[TASK-0118-Snap-Shows-That-A-Line-Snapped]] |
| Border width, Border colour, Gaps, Select all, Deselect all, Undo, Redo, Start again, Clear drawing, Page set-up, Draw as template | Stay | Nothing was reported against them, and the figures give no reason to drop one |
| A panel inside or across another panel | Do not build now | Rare outside American mainstream comics; dragging a rectangle on e-ink was turned down (2026-12-22, TASK-0043) |
| Round, three-cornered or irregular panels, bent cuts | Do not build | About 5 % or less in every group |

A single outer border that must go is still possible without the side buttons: drag it to the page edge.

## Limits of this research
- Only two studies were read, both from the same research group. A newer and larger count (1,030 comics) could not be opened.
- The chart figures can be off by a few percentage points.
- Nobody ran Clip Studio Paint or Krita for this note; their help pages were read.
- The figures are about printed comics, not about drawing on an e-ink tablet.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> Whether the buttons that take off one side (Top, Right, Bottom and Left border) are removed.
> Decided: they are removed. Border off remains and works on the whole panel. To take away one outer side, the user drags it to the page edge.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> What the plugin's picture shows for a panel without its border, so that its kept shape can be seen.
> Decided: a grey dashed outline in the place and size of the panel. It shows in the plugin only and is never put on the note.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> How a line shows that it snapped while the pen is still down.
> Decided: the grey dashed line becomes solid black, and a thin guide line over the page marks the border or middle it is in line with.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 9e09fef10cc4)
> The distance from which a line snaps. Until now it was a little over 1 mm on the glass.
> Decided: about 2 mm, so that it is noticed sooner. A line close beside another one may then need Snap turned off.
