---
type: "[[feature]]"
id: FEAT-0018
title: "Borders, gaps and background each get their own colour"
status: deferred
phase: "[[PHASE-0004-Colours-For-Borders-Gaps-And-Paper]]"
owner: user:owner
created: 2026-12-31
updated: 2027-01-01
source: ["Chat, 2026-12-31, on a background in another colour than white, for a later release", "Chat, 2026-12-31, on the 16 greys for borders and background"]
goal: "The user picks a colour for the borders, one for the gaps and the margin, and one for the background inside the panels: 16 greys with \"Template\"; with \"Layer\" the four colours of the pen for borders and gaps, and 16 greys for the background."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
---

# Borders, gaps and background each get their own colour

## Goal
The user picks a colour for the borders, one for the gaps and the margin, and one for the background inside the panels. With "Template" each has the 16 greys of the screen. With "Layer" the borders and the gaps have the four colours of the pen, and the background has the 16 greys.

## What was asked (2026-12-31)
- **First request:** the background can be white or any of the four pen colours that the panels do not use. It is not for the release of that time and may come later.
- **After the 16 greys were known:** with "Template", all 16 can be picked for the panel borders and for the background. Without "Template" only the four values of the pen are possible, and the template behind becomes one solid colour of the picked value.
- **Drawing Guides** has to find panel borders in every one of these colours once this is built.
- A review with proposals was requested.

## Three colours
Decided on 2026-12-31 (Decision record below):

| Colour | Where | With "Template" | With "Layer" |
| --- | --- | --- | --- |
| Border | the borders of the panels | 16 greys | 4 colours of the pen |
| Gaps | the gaps and the margin | 16 greys | 4 colours of the pen, or see-through |
| Background | inside the panels, the paper one draws on | 16 greys | 16 greys |

With "Template" all three are painted into the page's background picture. With "Layer" the borders and the strips over the gaps and the margin are pen lines, and the background is a template in one solid grey.

## Suggestion for the rest (not decided)
![[2026-12-31-three-colours-proposal.png]]

1. **One value for each grey,** from the middle of its range: 0, 82, 94, 104, 114, 126, 136, 146, 157, 170, 182, 192, 201, 210, 220, 255. The pen's own 157 and 201 stay as they are.
2. **One row with three squares,** Border, Gaps and Background, in the place of today's row "Colour", so the column gets no longer. A tap on a square opens the 16 greys, or the pen's four. On a narrow window the 16 stand in four rows of four.
   Confirmed 2026-12-31 with the settings column of 1.0.6 (TASK-0208): the proposed colour choices fit that layout. The row stands above the line "Gaps". The proposal picture still shows the older column.
3. **Every combination of the three colours is allowed, except all three the same.** Decided on 2026-12-31. So a colour is struck out in a list only when the other two both have it. With borders of more than one colour on a page, this is looked at for each of them.
4. **With "Layer" the gaps have a fifth choice, "See-through".** Decided on 2026-12-31 (this replaces the "Decline" in the Decision record, which was a misunderstanding). No strips are laid over the gaps and the margin, so the background shows there, and so does any drawing that runs over a border. The gaps then have the colour of the background, so the border must have another one. In the list it is a square that does not look like a colour, for example with a dashed edge. Strips laid by an earlier Draw go at the next one.
5. **Border changes the selected panels,** as today. Gaps and Background hold for the whole page.
6. **From "Template" to "Layer"** with a grey the pen does not have: the nearest pen colour that breaks no rule shows for Border and Gaps, and the band says so. Going back brings the old grey back.
7. **"Layer" with another background changes the note file once,** at the Draw that sets it. That Draw cannot be taken back with the Supernote's undo; the band says so before. Later Draws with the same background only lay lines, and undo works.
8. **A page with a template of another kind** (ruled paper, a sketch): a pick of a background replaces it. Without a pick it stays, as today.
9. **Page set-up** gets two more values in its table, Gaps and Background.

## What the background is mainly for
Stated 2026-12-31: the background is mainly meant as one more shade. When it differs from the four pen colours, a drawing has one colour more. The list of 16 therefore has to mark the four that a pen can have.
- **The paper is a fifth shade,** beside the four of the pen, and on grey paper the white pen shows as a highlight.
- **The pen's four are marked in the list of 16.** Decided on 2026-12-31: a small white dot with a black edge in the corner of the square, which shows on every grey, and one line under the list, "A colour of the pen". The frame for the picked colour and the stroke for one that cannot be picked stay as they are.
- **Greys far from the pen's four work best as a fifth shade,** since neighbours in the list are hard to tell apart: 220 lies between light grey and white, 182 between the two greys, and 94 to 126 between black and dark grey.

![[2026-12-31-background-as-a-shade.png]]

## A background for each panel: left out
One background holds for the whole page (decided 2026-12-31: the idea goes on the backlog and is not built now). The idea is [[FEAT-0019-A-Panel-Has-Its-Own-Background-Colour]]. The trial of the reading should say whether the plugin can tell the paper of each panel, so that it can be added later.

## How panels are found again
Worked out by thinking it through, not tried.
- **What is ink:** with a coloured inside it is no longer "everything dark". The plugin first has to tell which grey is the paper inside the panels; everything else of the 16 greys is then border or gap. The colour that touches the page edge is that of the gaps, unless a panel runs to the edge.
- **A page of one solid grey is empty.** That is every page made with "Layer" and a coloured background.
- **The width of a border** ends where the next grey begins. When the border has the colour of the gaps or of the background, its width cannot be measured; see the next section.
- **Drawing Guides needs the same reading,** in its own copy of the reader (`InkCells.kt`), with the same tests. Coloured strips of "Layer" would count as walls there; that should do no harm, since they lie outside the panels.
- **Do this part first:** a trial on the Mac with all kinds of colour combinations, panels at the page edge and few small panels on a large page. The rest of the feature rests on it.
- **Already so today:** Drawing Guides 2.1.0 does not see borders in the pen's two greys when they are in a template. As lines on a layer it does see them.
- **Risk:** a template of another maker with a surface of exactly one of the 16 greys could be misread. Now that is so for two values (TASK-0201).
- **To be shown first:** that `generateNoteTemplatePng` gives the greys back unchanged. The walk of 1.0.4 shows it for 157 and 201.

## A border in the colour of the gaps or the background
Decided on 2026-12-31 (point 3 above). How it is done below is a suggestion, not tried.
- **The panel is still found,** as long as the background inside it differs from the gaps, or the border differs from both. Only when all three are the same is nothing to be seen. So a colour is struck out in a list only when the other two both have it.
- **What cannot be measured is the width of the border,** and with it the split between border and gap, or between border and margin. The black between two panels may be a gap of 30 px with two borders of 8, or one of 46 with none.
- **On "Layer" nothing is missing.** The borders are lines of this plugin, and a line has its width.
- **With "Template" the widths go into the mark** that already keeps the corners and border widths of panels without a border (`src/shapeMark.ts`). This keeps to the rule of 2026-12-29: such facts are stored apart only when they cannot easily be read from the panels themselves. It is written only for such panels.
- **Without that mark,** such as on a page made from a saved template, the width set last is taken. The page looks the same whatever width is taken, because the edge that shows does not move. It shows only once the user gives the border or the gaps another colour, and can then be set with Width.
- **A panel without a border** on coloured gaps looks the same as one whose border has the colour of the gaps. The mark tells them apart.
- **Drawing Guides** only needs the inside of the panel, so nothing is missing there. When the border has the colour of the background, the inside reaches to its outer edge.

## Findings
- "Template" paints the background picture itself since TASK-0197, so any grey can go into it. "Layer" lays pen lines, which have only the four colours of the pen.
- The note app of the Manta shows a template with every value it has: all 256 greys and real colours, not the four of the pen (see the test page). The screen itself has 16 greys.
- The plugin reads black and the two greys of the pen as borders (TASK-0201). A grey or black background would today be read as one large border, so the reading at the opening has to tell a surface from a border.

## The test page (2026-12-31)
Requested: a template file with every possible grey, to test the colours of a template further. The file is `Grey test.png` in `MyStyle` on the Manta, 1920 by 2560 pixels: the 16 greys side by side and apart, all 256 greys as a band, the pen's four colours, eight panels on grey, black and white backgrounds, lines of 8 px, and six real colours. A screenshot over USB then tells which values the Supernote keeps; how far they can be told apart is for the eye.

Result (screenshot over USB, 11:49, with the note app open on a page with this template): every value measured is the one in the file. All 16 greys, all 256 steps of the band, the pen's four colours, the 8 px lines, and red, orange, yellow, green, blue and purple came through unchanged. So the note app does not bring a template down to four colours. A screenshot shows what the app hands to the screen, not what the e-ink makes of it; how many greys can be told apart is for the eye. Seen by eye the same day: 1 to 5 (values 0 to 68) look the same, and so do 15 and 16 (238 and 255). The 16 values of the test were evenly spaced, which was an assumption; the screen may place its steps elsewhere. `Grey test 2.png` in `MyStyle` has every value from 0 to 255 in eight rows, with a white strip to mark by pen where a change shows.

## Where the greys of the Manta change (2026-12-31, 11:54)
The owner put 14 pen marks on `Grey test 2.png`, read from a screenshot: 76, 88, 100, 108, 120, 132, 140, 152, 164, 176, 188, 196, 204 and 216. No mark in the rows 0 to 63 and 224 to 255.

That makes 15 greys. A sixteenth begins at about 224, where one row of the page ends and the next begins, so that the change could not be seen there. The owner confirmed it on the first page: squares 14 (221) and 15 (238) look different, and no change was marked from 224 on. So there are 16, as many as the screen is said to have.

| Grey | Values | Note |
| --- | --- | --- |
| 1 | 0 to 75 | black |
| 2 | 76 to 87 | |
| 3 | 88 to 99 | |
| 4 | 100 to 107 | |
| 5 | 108 to 119 | |
| 6 | 120 to 131 | |
| 7 | 132 to 139 | |
| 8 | 140 to 151 | |
| 9 | 152 to 163 | dark grey of the pen (157) |
| 10 | 164 to 175 | |
| 11 | 176 to 187 | |
| 12 | 188 to 195 | |
| 13 | 196 to 203 | light grey of the pen (201) |
| 14 | 204 to 215 | |
| 15 | 216 to 223 | ends at about 224: from squares 14 and 15 of the first page, not from a mark |
| 16 | 224 to 255 | white |

Seen by eye on one Manta. All marks lie on multiples of 4, where the page has its numbers, so a border may be a value or two off. Nothing is known of the A5X and the Nomad.

## Open questions
None now. Drawing Guides gets the pen's two greys in templates in its next version (decided 2026-12-31); asked of its own session the same day.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Where does the background colour go? The picture shows both ways.
> Decided: both ways can be picked. Some people may want off-white paper to draw on, and others another border. So there are:
> - border colour: 16 with "Template", 4 with "Layer"
> - gap colour: 16 with "Template", 4 with "Layer"
> - background colour: 16 with either

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> With "Layer", the gaps cannot match off-white paper, since the pen has four colours. Do the gaps get a fifth choice?
> Declined, since this was taken to be settled already. Point 4 under "Suggestion for the rest" replaces this answer.
