# <img src="assets/icon.svg" alt="" width="40" height="40"> Comic Panels for Supernote

![Comic Panels, a Supernote plugin that draws comic panels in a note: three drawn pages of panels, one with slanted gaps and one with a line being moved, and five facts about the plugin](docs/images/1-title-picture.png)

Comic Panels is a plugin for Supernote tablets that draws comic-book panels on a note page. You make, split, merge and clear panels on one page, on a picture of your note.

It is made for the Manta (A5 X2), the A5 X and the Nomad, held upright or sideways, and for notes made upright or landscape. It was tried on one Supernote, a Manta, held upright and sideways, with upright and landscape notes. Nothing was tried on an A5 X or a Nomad. For those two, the pages were only checked on a computer, in windows of their size. Clear drawing removes drawing from your note, and "Template" writes into the note file itself, so try both on a copy of a note first.

## Pictures

These are screens of a Manta.

| The working page, with five panels from a layout | A selected line, slanted with an end point |
| --- | --- |
| <img src="docs/images/2-working-page.png" width="400" alt="The working page: at the left a picture of the note page with five panels, two rows of two and a large one under them; at the right the buttons and the rows for width, colour, gaps and a selected line; under both the rows for drawing, layers, templates, the backup and page set-up"> | <img src="docs/images/3-slanted-line.png" width="400" alt="The same page with a slanted line through the large panel, which is grey because it is selected; the line has a round point at each end and a black one in the middle, and a label beside it says 1000 px and -30 degrees; short marks on the borders show where the line snaps"> |

| The note after Draw | The layouts |
| --- | --- |
| <img src="docs/images/4-note-after-draw.png" width="400" alt="The note page after Draw, with six black panels and a slanted gap between the two at the bottom, beside the Supernote's own toolbar"> | <img src="docs/images/5-layout.png" width="400" alt="The Layout page: 42 small pictures of pages with panels, under the names 2 rows, 3 rows, 4 rows, and Tall and large"> |

| Page set-up | The help page |
| --- | --- |
| <img src="docs/images/6-page-set-up.png" width="400" alt="Page set-up: margins, gaps, borders and where panels are drawn, with one column for this page and one for new pages, an arrow in each direction between them, and a button to reset to defaults"> | <img src="docs/images/7-help-page.png" width="400" alt="The top of the help page: every button with its name, then the steps for starting a page and for adding a line, with small pictures"> |

## The working page

Tap "Comic panels" in the toolbar. The plugin opens with a black title bar: "Cancel" at the left and "Draw" at the right. Right under it is a white band, where every message stands. The band is always two lines high, so the page does not move when a second line comes. A still longer message makes the band higher, and the page moves down a little. On the pages that open from this one, such as Page set-up and Templates, the band is one line high. The round "?" at the right end of the band opens the help page.

A picture of your page is on the left. At the top of the column on the right is the toolbar: three rows of square buttons that show only an icon, five places across. Some places are empty.

- The first row works on lines: Horizontal line, Vertical line, Grid, Merge and Snap.
- The second row is for the selection and the panels: Select all and Deselect all at the left, Border off and Clear drawing at the right. Each of the two selection buttons stays in its place and is grey when it would change nothing.
- The third row is for the page: Undo and Redo at the left, Start again and Layout at the right.

| Button | Its icon |
| --- | --- |
| Horizontal line | A small frame with a level line across it |
| Vertical line | A small frame with an upright line through it |
| Grid | A frame cut in four |
| Merge | A frame with two arrows that point at each other |
| Snap | A magnet over a dashed line |
| Select all | Three grey panels |
| Deselect all | The same three panels in white, struck through |
| Clear drawing | An eraser in a panel |
| Border off | A dotted square |
| Undo | An arrow that bends back to the left |
| Redo | The same arrow, turned to the right |
| Start again | A round arrow around one panel |
| Layout | A wide frame above two frames of different widths |

A black button is on. A grey button cannot be used now, and it keeps its place. Under the toolbar is one row each for "Width" and "Colour". Then the name "Gaps" stands on a line across the column, with the rows "Horizontal", the gap between panels on top of each other, and "Vertical", the gap between panels side by side. A gap is a number with − at its left and + at its right. − and + change it by 1 px, and a tap on the number opens the keyboard. Several quick taps count as one change, which one Undo takes back. Under the two gaps a second name on a line says what the next two rows are for: "Line", with "Selected" and "Angle", or "Grid", with "Columns" and "Rows". The two rows are always there and always as high. With no line selected and Grid not in use, "Line" and both rows are grey and show "–".

Under the picture are four rows. With the Supernote held upright they run over the full width of the page, under the picture and the column. Held sideways they are only as wide as the picture, the column on the right keeps its full height, and an upright line stands between the two. "Draw panels in" and "Page set-up" take a whole row each. Between them stand "Draw on layer" beside "Panel layers", and "Templates" beside "Backup"; on a Nomad held sideways these four stand under each other, and the page scrolls. "Draw panels in" has two buttons at the right, "Layer" and "Template", and the chosen one is black. Its sentence says what the chosen one does, or, while "Template" cannot change this page, why. A tap on a button changes it, and the band says in one sentence what Draw will do. "Draw on layer" shows the layer Draw will draw on, and says whether that layer goes to the top or stays where it is because your drawing is on it; it is grey while "Template" is chosen, since no line goes on a layer then. "Panel layers" shows the layer in which panels are found, or the number of layers, such as "3 layers". Its row opens a list with the template ("Background Layer") and the layers of the page, each with a square box to tick. "Templates" opens your saved templates. "Backup" names the note of the one backup and its day and time; a tap on "Restore" adds it as a new note (see "Layer or Template"). Without a backup the row is grey and says "None yet". "Page set-up" shows the values of this page and of new pages. All messages and warnings stand in the band under the title bar, and nothing stands under the last row.

Nothing changes on the note until you tap Draw, except when you add a page from a saved template (see "Templates"). The picture shows each change at once, as a plan. Nothing moves when you take another tool. On a Manta the whole working page is on the screen and does not scroll, held upright or sideways, and so it is on an A5 X held sideways. On a Nomad, and on an A5 X held upright, what does not fit under the message band scrolls: swipe beside the picture or over the rows, since the pen or a finger on the picture draws, drags and taps as usual. The title bar and the band stay in place. Other pages scroll too when they do not fit, which happens sooner held sideways. Turning the Supernote lays the open page out again and keeps your plan and your selection.

Tap a panel to select it: the panel is shaded. Tap it again to unselect it. You can select any number of panels, and the band says how many, such as "2 panels selected".
## Help

Tap the round "?" at the right end of the band to open "Comic Panels Help". It shows every icon of the toolbar with its name, and then explains the plugin in short numbered steps with small pictures: starting a page, adding and moving lines, merging and taking borders off, the settings, clearing, the layers, and Draw and Undo. ‹ comes back with your plan, your selection and your settings as they were. A line button that was waiting for the pen is put down. The help never opens by itself, and the "?" is gone while Draw runs.

## A new page

A page with no panels opens with one panel ready to cut: the area inside the margins. The picture shows it in grey, already selected, and dotted lines from one page side to the other mark the margins, with or without panels. Tap inside it to unselect it, and tap again to select it. The dotted lines are only on the screen, and so is the thin frame at the edge of the page. Draw puts neither on the note.

A page has no panels when no lines on the ticked layers close off an area, so scribbles and stray lines do not matter. An area less than 24 px wide or high does not count. A page whose template is ruled, dotted or a grid also counts as a page with no panels.

## Adding and moving lines

"Vertical line" and "Horizontal line" add a line that cuts panels in two. Tap one: its button turns black. Then put the pen on the picture where the line should go. A grey dashed line shows at the pen at once, across the panels it will cut: every selected panel it can cross, or every panel it crosses when none is selected. The band says which: "The line cuts the 3 selected panels." or "It cuts every panel it crosses. To cut one, tap it before the button." Keep the pen down and move it to put the line somewhere else; with nothing selected only the height of a level line, or the side of an upright one, matters, not where the pen is along it. On a page with no closed panel the line cuts the area inside the margins. With Snap on, the grey line shows where Snap will put it, and turns solid black once it has snapped. Lift the pen and the cut is worked out, once, where the grey line was. A quick tap works too. A pen lifted outside the picture adds nothing. The button is then off again and the new line is selected. To stop without adding a line, tap the black button again. A line that cannot go there is not added: the band says why, and the button stays black. With several panels selected, or with none selected, a panel that the line crosses but cannot cut, such as one it would enter through a slanted side, is left as it was. The other panels are cut, and the band says how many panels were left and why. The line is refused only when it can cut none of them, and then the band says the line crosses no panel, or cannot go there.

"Snap" helps you put a line in a good place. It is on while its button, the magnet, is black. A line that comes near one of these places goes exactly there. The first is a gap in another row or column, however far off: the new gap lies in line with it, from 64 px (about 3 mm on the screen) away. The others are the middle, the thirds and the quarters of the panel, from at most 24 px away, and less where two of them lie close together. An outer border that you move takes the margin, and the outer border or a gap of another panel, from 40 px, also when its panel has a slanted side. The place where the line stood when you began to drag pulls from 12 px only, so you can move a line a little. A single border of a gap is no place. A slanted line snaps too. Its middle grip puts it on the slanted gap of another row or column, carried on in a straight line, from 64 px. Any grip puts an end of the line, or of one of its pieces over several rows, in line with a gap above or below it that leans like it (within 3°), or on the end of another gap or a corner of a panel, from 24 px, so that the two run on as one straight line; the band then says "One end is in line with a gap or a corner." A dragged end also takes the middle, thirds and quarters of its side, from at most 24 px, and so does the middle grip when either end reaches one; the slant then stays. The thin line is slanted when the gap it shows is slanted. An upright or level line finds the whole gap of a panel with a slanted side too. Of two places in reach, the one the line is nearest to wins, measured against how far each one reaches. The band says where the line is, such as "The line is in the middle." or "The line is in line with another gap." While a line is selected with Snap on, short marks on the picture show the parts and gaps it can go to. A corner or the end of a gap takes a line without a mark: the border there shows it. An end you drag to within 3° of straight, 15°, 30°, 45° or the angle of another slanted border makes the line exactly straight or puts it at that angle. The band then gives the angle, and a straight line is at 0°. You see that a line snapped while the pen is still down: the grey dashed line turns solid black. A thin black line across the whole page then shows what it lines up with: the middle of the gap, the margin, the outer border of another panel, or the fraction itself. An end at a round angle turns solid black with no thin line. Both go when you lift the pen and the line is planned. Where a line cannot be cut at a place Snap would choose, such as one that would leave a panel narrower than 24 px, it stays grey and goes where the pen is. Tap the magnet to turn Snap off, and tap it again to turn it on.

Tap a line to select it. It can be a line you planned, or a border that is already on the page. A tap in its gap or within 24 px of it counts. The selected line is dashed and has three round points. The selected one is large and black, the other two are small open circles; a tap or a drag on a point selects it, and a line you tap starts with its middle:

- Drag the middle grip to move the line.
- Drag an end grip to slant it.

A border can have more panels on one side than on the other, such as two panels above one. It moves and slants for all of them, also with only one selected, and the gaps that end at it get longer or shorter, each at its own place on a slanted border. The two sides must end at the same places. A "Gaps" pick changes its gap. "Merge" with it selected takes the whole border off. It cannot be slanted while a side beside it is slanted: it can still be moved.

Lines that line up are held as one, such as a cut over several rows of panels, straight or slanted, made in one go or one by one. In line means the same slant within 1 degree, the middle of each gap within 8 px of one straight line, and both with a gap or both at the outside of the panels. Each row keeps its own gap width. A tap on any piece, or in the space between two rows, holds the whole line: every piece is dashed, with one middle grip and one grip at each outer end. The middle grip, the − and + and the end grips change every piece: an end grip turns the whole line between its two outer ends. With panels selected, a tap on a piece beside one of them holds only the pieces beside them; to move one row alone, select its panels first. A tap on a piece beside none of the selected panels holds the whole line, as if nothing were selected. This is the same however the cut was made: one line across several rows, a line that was cut across later, a Grid, a Layout, or cuts made one by one. A panel between two pieces that is not cut there ends the line, and so does a cut between them that is out of line. A Border width, Border colour or Gaps pick changes every piece held, each gap at its own middle, and is refused whole when one piece cannot take it. A thin strip between two borders is a gap, not a panel, and its sides stay. It is one step, so one Undo takes it all back. When one piece cannot follow, nothing moves and the band says why. "Merge" with such a line selected takes off every piece.

While you drag a grip, the old place of the line looks like what is around it, grey beside a selected panel and white elsewhere, and a grey dashed line shows the new place, and one for every border that goes along. With Snap on, the grey line shows where Snap will put the line, solid black once it has snapped: an end grip's at the angle Snap turns it to, the middle grip's at the place, for a border on the page too. Nothing is worked out until you lift the pen; the grey line stays until the line is in its new place. A move that cannot be done takes the grey line away and says why. A planned line that is moved keeps cutting the panels it cut, and only those. A selected panel it did not cut plays no part in the move, also when the line now reaches it. The move is refused only when the line could no longer cut one of the panels it cuts, or when something you did after drawing the line would no longer fit, such as a panel you cut that would get too narrow; the band then names it and says how to get out: move the line less far, or use Undo. When a move or a slant closes a gap again that you cut, the border of the template is there as it was. Under "Line", the row "Selected" says where the selected point lies, in pixels from the left or top edge of the page. Its − and + move that point by 1 px: the middle moves the whole line, with the lines in line with it, and an end moves alone while the other stays, so the angle comes along. The row "Angle" turns the line to the next whole degree: a selected end moves and the other stays, and with the middle selected the line turns about its middle. A label beside the line gives the same number and the angle, and changes while you drag. The − and + never snap, so use them, or turn Snap off, for a slant of less than 3°. Dotted lines on the picture show the page margins.

An outer border, one with no panel across it, moves and slants like any other. It has the same three grips, and its − and + work. A straight one let go within 24 px of the edge of the page goes to the edge; a slanted one does not, since the edge is straight. A side at the edge can be dragged back. Tap in the panel within 32 px of the edge: a dashed line shows just inside the edge, with the round middle grip only. Drag the grip into the panel, and a straight border lies where you lift, as wide and as dark as the panel's other sides, with the two sides at its ends stopping at it. With Snap on it goes to the margin, to its old place or in line with a gap or an outer border. The sides on that edge go along as they do for any other move. A line in the margin that was cut when the side went out stays cut. The sides at its ends get longer or shorter to reach the new line. It cannot be slanted while a side at its end is slanted too: it can still be moved, and the band says why. A border of the page beside a panel without four straight sides, such as an L shape, cannot be selected when there is no gap between them, and the page says so. Across a gap, the side of the four-sided panel is held on its own.

A tap in a panel selects or unselects that panel, and the line is then no longer selected.

## Grid and Layout

"Grid" splits every selected panel into equal panels. Tap it, and the two rows under the gaps change to Columns, how many panels from left to right, and Rows, how many from top to bottom. Each goes from 1 to 6 with − and +. Each tap changes the lines on the picture at once. The new panels stay selected, so the next tap changes the same Grid. At 1 by 1 the split is gone again.

Grid is off when a selected panel does not have four level and upright sides. "Vertical line" and "Horizontal line" still work on a panel with a slanted side. While the area inside the margins is selected, "Outer border" draws the four lines round it.

"Layout" opens a grid of small pictures, one for each layout of a whole page. An upright note has 42 layouts and a landscape note 36 others, however the tablet is held. They stand by their number of rows, "1 row" to "4 rows", and "Tall and large" for those with a tall or a large panel. Plain grids are not among them, since "Grid" makes those. Each picture has the shape of the note page and shows your margins, gaps, border width and colour. A tap on one plans it and goes back. The layout in use has a thick black frame. Layout can always be used, whatever is selected. On a page with panels, a pick replaces every panel of the page: it plans Start again and then the layout as one press, and one Undo brings back the old panels, the ticks under Panel layers and the selection. The band above the pictures says "A layout replaces every panel on this page." With "Layer", the panels of the template stay in the background of the note, and the band says that too. Another layout, picked right after, replaces the first.

## Merging and taking borders off

These are the buttons that merge and take borders off:

- "Select all" selects every panel on the page, the planned ones too, in one press. "Deselect all" is a button of its own, right of it: it can be used while a panel or a line is selected, and one press unselects them all. "Select all" is grey only when every panel is already selected, so with some panels selected both can be pressed. Neither button plans anything, so Undo does not count them. On a page with no panel it selects the area inside the margins, as a tap does.
- "Merge" makes one panel of the selected panels. It is on when two or more of them touch across one gap. The gap may be slanted: merging the two halves of a slanted cut gives back the panel as it was before the cut.
- With a line selected, "Merge" takes it off the page, and the panels beside the line become one again. A planned line that another line ends on cannot be taken off until that other line is. An outer border has no panel beyond it, so Merge leaves it and says so. Drag it to the edge of the page to take it off.
- "Border off" is one switch for each selected panel: it takes all the borders off, and a tap while it is black puts all four back. It is black when none of the selected panels has a whole border left, and grey when no panel is selected. A panel that an earlier version left with one to three sides gets all four back that way. A border that two panels share, with no gap between them, stays when you take off the borders of one panel, and the page says so. The drawing inside the panels stays.
- A panel without a border keeps its exact shape. The picture shows it as a thin grey dashed outline with short dashes and no grips, only along the panel. A selected line is drawn with wide black dashes and round grips. The grey line under the pen runs across whole panels. A tap inside the outline selects the panel, two neighbours each by their own tap. A slanted side stays slanted, and new margins do not change the shape. A pick on "Gaps" changes it only when you planned the line or "Grid" between two such panels and have both selected. Border off brings the borders back on the same corners; a side at the page edge gets none. A line or "Grid" in the outline draws the borders again and cuts, as one Undo step. "Undo", "Redo" and "Start again" treat the shape like the rest of the plan. A shape that a panel with borders now covers is dropped.
- The shape is still kept after "Draw" with "Layer", and after closing and opening the plugin or the note. "Draw" then puts one tiny white mark in the top left corner of the page, which holds the corners and border widths. "Start again" takes it away. After "Draw" as "Template" there is no mark: the shape is kept inside the picture that becomes the page's background. Choosing another template for the page takes the shape away with the picture, and a copy of the page or the note takes it along. After a Draw that only takes borders off, the Supernote's undo may need two taps.
- Where no shape is kept, such as on a page made with "Template", on a page drawn by an earlier version, or after the mark was erased, the plugin finds the empty place from what is on the page: it lies inside the margins, one gap (the "Gaps" value of the moment) from the borders of the panels round it, and two empty places side by side count as one. A tap selects it, a line, "Grid" and "Layout" work in it, and a pick on "Border width" or "Border colour" gives it all four borders. The gap between two panels is too narrow to be one. A place beside a slanted border cannot be used this way. "Select all" and a line with no panel selected leave empty places out, and "Merge" and "Clear drawing" are off while one is selected.
- "Undo" takes back the last thing you planned, and "Redo" brings it back, one press at a time. Redo is grey once you plan something new.

The plugin takes its own old borders away. With "Template" none of this white is drawn: the whole old background is replaced. With "Layer" it lays no white inside a panel, so your drawing is never hidden there, and an old border of the template or of your own drawing stays in sight (see "White gaps and the panel layer on top"). The rest of this paragraph tells how the white works where it is drawn. When one of its own borders runs on past the panel, only the part along the panel goes. A border of the page's template or of your own drawing gets a white mark, a white straight line over the part that must go. The white reaches about 1 px past the old border on each side, so your drawing runs up to the new border. A white mark drawn by version 0.0.39 or earlier keeps its width: "Start again" and "Draw" make it anew. On the picture both show in white.

## Border width, Border colour and Gaps

These settings follow what you have selected. They show the values of the selected line or panels, and a change goes to those lines at once. The value you pick is also used for the lines you add next.

- With panels selected, a new Border width or Border colour changes the four sides of those panels and nothing else. A side that a selected panel shares with a panel that is not selected, with no gap between them, is one line: it changes too, and the band says so. Across a gap, the other panel keeps its side as it was. Undo takes the change back on its own.
- With a line selected, planned or on the page, a new Border width or Border colour changes the two borders of its gap and nothing else.
- With nothing selected, a change goes to every planned line.
- With panels selected, a Gaps pick changes every gap of that direction beside or between them, also between panels that are already on the page. Each gap stays around its own middle, so the panel on each side gives or takes half, also one that is not selected. The margins and borders with no gap stay, and of a longer line only the part beside the selected panels changes. One Undo takes it all back; when one of the gaps cannot change, none does and the band says why. When a gap beside a selected panel stays as it was, because no pick reaches it, the band says "Some gaps beside the selected panels stay as they are." That is a gap beside a panel of an unusual shape, between two borders that lean differently, or wider than 104 px. The row shows the gap those panels have. It shows "Mixed" when gaps you planned differ, and when gaps read from the page differ by more than 4 px: − and + are then off, and you type the number.
- "Same as template" is offered only with nothing selected, or with only the area inside the margins selected.

- "Border width" (the row "Width") sets how wide the new borders are. It offers the Supernote's pen sizes 0.3 to 2.0, and "Same as template" last. The next paragraph explains that choice.
- "Border colour" (the row "Colour") has three squares: black, dark grey and light grey. Tap a square to pick that colour; a black frame marks the picked one. It starts on black. When a merge joins its new lines with a border this plugin drew, the joined line keeps the colour of that border.
- "Gaps" sets the space between panels, in two rows. "Horizontal" is the gap between panels stacked on top of each other, which runs from left to right, and "Vertical" is the gap between panels next to each other. Each is any whole number from 12 to 96 px and starts at 48. − and + change it by 1 px and are off at the limit. You can also tap the number and type it: it counts when you tap "done", close the keyboard or leave the page. A number beyond a limit becomes the limit, and an empty field gives the old number back. A gap is measured between the middles of the two lines. A gap narrower than the width of its lines plus 4 px is refused, because the two lines would touch.

With "Same as template", a split draws its new lines as wide as the panel's template border. Lines that run up and down take the width of the left and right borders. Lines that run across take the width of the top and bottom borders. Where two borders differ, the thinner one counts. Some panels have no template border, for example a panel the plugin drew. Their lines take the width of the plugin's own lines along the panel, at least 4 px, or else 6 px. The band then says so, for example "No template border found here: new lines are 6 px." Merge keeps its usual widths.

The plugin remembers the values for new pages: "Layer" or "Template", "Border width", "Border colour", both gaps and the four margins. Only three things change them: the arrow button "→", a change under "New pages" and "Reset to defaults", all on Page set-up. What you pick on the working page, or under "This page", stays on this page: a page where nothing was drawn starts with the values for new pages again at the next opening, also for "Layer" or "Template". "Snap" is remembered as you left it. All of this survives a restart of the Supernote, in a small file in the plugin's own folder, which is not part of your notes. A page that already has panels shows its own numbers instead when it opens: the four margins, both gaps and the border width most sides have, and the colour of the plugin's own borders. It shows "Layer" when the plugin's border lines lie on a layer of the page. What the page cannot show is the value for new pages. A choice you make while the page is still being measured wins.

## Start again

"Start again" plans an empty page. Every line and white mark this plugin drew on the page is planned to go, on every layer. Anything you had planned before is dropped. The area inside the margins is then selected as one panel, as on a new page.

Your own drawing and the template stay on the page, but they no longer count as panels: all ticks under Panel layers go off. They stay off for that page only, while the plugin runs. Once you Draw a Start again with no new panels after it, the page has no ticks of its own any more: the next time you open the plugin, it starts with the usual ticks and looks for your straight lines again. When you drew new panels after Start again, your ticks stay, so the old template does not come back into the plan.

## Draw on layer

"Draw on layer" is the layer the new borders and white marks go on. It is in the second row under the picture, beside "Panel layers", so you see where Draw will draw before you tap Draw. It starts on the layer called "Panels", or on a new layer of that name, which Draw makes.

Tap the row to open the page "Layer". It lists the page's layers, top layer first, with a ✓ on the chosen one. A tap on a layer picks it and goes back.

The last line is "+ New layer". A tap on it picks a new layer and shows a box with its name, which you can change. ‹ goes back. When you type the name of a layer the page already has, Draw uses that layer. With no name in the box, Draw is off and the band says "Give the new layer a name." A page has room for three extra layers. When all are used, "+ New layer" is grey and the page says why, so pick an existing layer.

The next time you open the plugin it looks for the layer called "Panels" again, so pick a layer with another name again.

## Page set-up

"Page set-up" holds what you choose once for a page. It is the last row under the picture, and it shows the margins, such as "Margins 120 px". Tap it to open the page. ‹ comes back with your plan as it was.

The page is one table with two columns, in the sections "Margins", "Gaps", "Borders" and "Draw panels in". "This page" shows what the working page uses now: the margins, both gaps, the border width, the border colour, and "Layer" or "Template". "New pages" shows the values the next empty page starts with. Between the columns runs an open strip with an upright line. On it, halfway down, stand the arrow button "→", which uses all values of this page for new pages, and under it "←", which gives this page all values of new pages.

- The margins are the space between each edge of the page and the new panels on a page with no panels. Top, Left, Bottom and Right are each any whole number from 0 to 600 px, as long as the area inside still has room for a panel, and start at 120. Each has − and + for 1 px steps, and a tap on the number opens the keyboard. The margins of "This page" are set here. Its other values are set on the working page, so here they are only shown.
- "This page" takes its numbers from the panels on the page. They are measured again when you change the ticks under Panel layers and when nothing is planned any more, and never while something is planned. A value you set for this page stays. A margin is not taken when a panel lies further out and has no straight border there, such as a top row that runs to the page edge, is slanted at the top or is an L. A border width that is not in the list is shown in pixels, such as "8 px", and new lines on this page take it. An area you selected does not move when numbers arrive late: they wait until it is not selected.
- Every value under "New pages" can be set here. It is kept at once. On a page with panels or a plan it changes nothing there: no line, no selection, and Undo has nothing new.
- On an empty page with nothing planned a change under "New pages" changes "This page" too, unless you set that value for this page. A change for this page, here or on the working page, never changes "New pages".
- "→" measures the panels as the picture shows them, planned changes included, shows the result under "This page" and copies the whole column to "New pages", so a Grid on the next empty page has the same margins and gaps. A width that is not in the list goes to new pages as the nearest width of the list, the thinner of two, and the band names it. A value that the page does not show, or that is outside the limits, is copied as "This page" shows it, and the band names it. It changes no line and no panel. The button is grey when both columns are the same and nothing is planned.
- "←" gives this page every value of new pages, and they count as set by you. No line and no panel changes, drawn or planned: the values count for what you add or change after that. When planned panels lie inside the margins, such as a layout, the margins stay as they are, and the band says so. Nothing for new pages changes. The button is grey when both columns are the same.
- "Reset to defaults", under the column "New pages", sets that column to the values the plugin starts with: margins of 120 px, gaps of 48 px, the starting border width, black, and "Template". It changes nothing else, also not on an empty page. "Snap" stays as you left it. It is grey when the column already holds them.

## Layer or Template

The row "Draw panels in", the first under the picture, chooses between two ways. It starts on the choice for new pages, which is "Template" until you change it under "New pages" or with "→".

"Layer" draws the lines on the layer under "Draw on layer" and moves that layer above the others. See "White gaps and the panel layer on top".

You can hold the Supernote the other way from the note, sideways for an upright note or upright for a landscape note. The Supernote then shows the page larger and would put new lines on it smaller than planned, so Draw makes them that much larger beforehand and only moves them into place. When that does not work, Draw asks the Supernote for the full size instead. This was tried on a Manta, with "Layer" and with "Template", on upright and landscape notes.

"Template" paints a new picture of the panels, exactly as the plugin shows them, and makes it the page's background, where the eraser leaves them. The old background goes completely, also ruled lines and a printed title in it. No line, white, sticker or layer is put on the page: only the lines of this plugin and your straight lines that are panel borders leave it, once they are in the picture. A border of the old background keeps its place, width and colour; only a border that is not straight keeps its own ink.

It is the open page that gets the new background. The page itself stays, with everything on it: your drawing on its layers, its headings and links, and its key words. No page is added or removed. To get a new page with these panels, save them under Templates and tap the saved template. The Supernote's undo cannot bring the old background back. A Draw with only a planned clear changes no background when nothing would go into it: no line of this plugin stays on the page and no straight line of yours is a panel border. Such a Draw only removes what you chose to clear.

To do this the plugin adds to the end of the note file: the new picture and a new description of the page. It changes nothing that is already in the file. Right before it writes, it copies the note file to its own folder, where the Supernote does not show it. There is one such backup, of the note whose background Draw last changed, and the next one overwrites it. When the copy cannot be made, for example because there is no room, nothing is written into the note. When what was written does not read back right, the plugin cuts it off again. Only after the Supernote has shown the new background does the plugin delete lines from the page: its own lines and your straight lines that are panel borders, which are now in the background. When a delete fails, the panels are there twice, in the background and as lines on the same place.

While there is a backup, the row "Backup" under the picture names the note it is of and the day and time, such as "My comic, 31 Dec, 17:05". A tap on it, at "Restore", puts the backup beside that note as a new note, named like it with " backup" and a number when that name is taken, and the band says the name. It writes over no file, changes no note, does not open the new note and keeps the backup. There is one backup only, so it holds the note as it was before the last Draw that changed a background, without what was written in it later.

A panel layer that such a Draw leaves empty is removed: a layer it took this plugin's lines off, or the layer "Panels". Main Layer, the Background Layer and a hidden layer stay, and so does any layer the plugin is not sure about. A stroke you partly erased stays where it is, and you can still erase it.

The plugin can change the background for every note file in which it can follow the way to the page's background; another version of the file does not stop it. When it cannot, the band says to choose "Layer" or Templates, the row "Draw panels in" says why, and Draw is off with "Template". You can save the page as a template (see "Templates" below) and set it on the page with the Supernote's own page template setting.

The new background holds every side of every panel and nothing else of the old one. A straight line of your own is a panel border when it splits a panel, when a side of a panel lies on it, when it is part of a frame you drew on open page, or when a white mark already covers it: Draw with "Template" then takes the line off the page. On a page with only such lines, Draw is on with "Template" chosen, also with nothing planned. The rest of your drawing stays on its layers, also a straight line of a sketch inside a panel. A border you took off is not painted; its shape is kept inside the new background picture, so nothing of this plugin stays on a layer. On a page that still holds the tiny white mark of an earlier version, Draw is on with "Template" and moves the shape into the picture. With "Template", the band says before Draw that the panels replace the background and that the Supernote's undo cannot take this back.

The screen closes after this Draw too. When the background did not change, a dialog over the note says so (see "Draw"). The details are in the device log.

Background Layer starts ticked under Panel layers, and so does every layer that holds lines this plugin drew. When you have hidden the Background Layer in the Supernote's layer list, it starts unticked, so its borders are not used. Tick it under Panel layers to use it all the same, until the page is opened again. When the page shows no panel without it, the band says that the Background Layer is hidden. A layer also starts ticked when you split a panel on it with a straight line of your own: the line is at least 4 px wide, not white, and runs from one border to another. Freehand strokes, thin guide lines, underlines and lines that stop inside a panel tick nothing. Any other layer starts unticked: tick it when your own panel borders are on it. Your ticks stay while the plugin runs. A layer that holds lines this plugin drew is ticked again each time you open the plugin, except on a page where you used Start again. When you tick the template or a layer yourself, the layers with such a line of yours are ticked too. A layer you untick is not ticked again for your straight lines. A hidden Background Layer does not stop Draw with "Template". The new background stays out of sight until you show that layer, so the band says "The Background Layer is hidden. Show it to see the panels."

With nothing ticked, the page asks you to tick a layer and nothing can be selected, except after Start again. The same happens when the template or the lines on the page cannot be read, and the page says so. When you change the ticks, the numbers of planned clears are counted again.

## Templates

The row "Templates", under the picture, opens the saved templates: the pictures in `MyStyle/Comic Panels`, newest first, one screenful at a time with "Previous" and "Next". The first tile is "New".

"New" opens the page "New Template". The name starts as a free one, such as "Template 1", and you can type your own. A character a file name cannot hold is taken out while you type. The ticks say what goes into the picture: the page's template and the panels start ticked, and each layer of the page can be ticked too. The panels are this plugin's lines and white marks, planned ones too. Planned clears count as they would after Draw, for a ticked layer. After Start again the page's template starts unticked. When the page's template already draws the panels, unticking "Panels" cannot take them out, and the page says so. A picture at the bottom shows the result, and is made again after each tick. "Save" keeps it and the band says its name. A name that is taken gets a number, so nothing is written over. Saving saves the note and changes nothing on it, and your plan stays. A hidden layer that holds panel lines stops the save, since the lines might be missing from the picture.

A tap on a saved template asks "Add a page with this template after this one?". After a yes, a new page with that template follows the open page, and the open page and your plan stay as they are. The plugin never removes a page. This is the second thing that changes the note, besides Draw. The Supernote's undo cannot take it back.

Hold a tile to tick several. The bar turns black with "Cancel", "Rename" (with one ticked), "Delete" and "Select All". "Delete" asks first. Only pictures in `MyStyle/Comic Panels` are renamed or deleted. A page that already uses a template keeps its own copy.

## Clear drawing

"Clear drawing" removes your own drawing from the selected panels. The button is the eraser in a panel, at the right of the second row of the toolbar. It is on when a panel is selected and something is ticked under Panel layers.

It opens the page "Clear Drawing", which lists the layers with drawing inside the selected panels, such as "34 inside, 2 across the border". The layer with the most drawing starts ticked. Change the ticks to the layers you want cleared. Strokes that cross the border are kept unless you set "Across the border" to "Remove too". A stroke you partly erased with the Supernote's eraser always stays, and the page says how many do. On the layers ticked under Panel layers, ruled lines and shapes stay, because they are the panels' edges. The page says how many. The band at the top says how many items Draw will remove with these choices.

Nothing is removed on this page. ‹ goes back to the working page and plans the clear. The panel then shows how many items will go, such as "3 to clear". Draw removes them.

Clear never removes this plugin's own lines or white marks, white strokes, pictures, text boxes, headings or links. Before it deletes, Draw saves the note, reads the page again and checks that each panel still holds the number of items the working page showed. If a number differs, nothing is deleted or drawn, and the working page shows the new counts. Make a copy of the note first. The Supernote's undo cannot take such a Draw back, and the band says so before Draw.

With "Layer" on a page whose template holds panel borders, Draw first asks: "This page's template has panels on it. Replace it with a plain white background? Ruled lines or other things on it go too, and undo cannot bring it back." "Replace" lays the panels on the layer and then makes the background plain white, the way "Template" changes a background (the note is backed up first). "Keep" leaves the template. When the background could not be changed, the panels are on the page, the old template is still under them, and a dialog says so. The question is not asked when the Background Layer is hidden or the note file cannot take a new background.

## White gaps and the panel layer on top

With "Layer" chosen, every Draw that changes something takes the lines this plugin drew off the panel layer and lays every border of every panel again, one line for each side, also the borders you did not change, such as the ones of the page's template or your own straight lines. It draws each new line over the old border, with the same place and width and the nearest of black, dark grey and light grey, and never deletes your own lines. A straight border that several panels share, with no gap between them, is one line. When the panel layer also holds your drawing, the lines that are already right stay, so that the Supernote's undo can still take the Draw back. No such line runs over a gap, also not where the page's template has ink across it. It also covers the gaps between the panels and the margin with white lines, and moves the panel layer above the other layers. Drawing on the layers under it that runs past or across a border is then hidden. You do not have to plan anything for this: when a page has borders that are not on the panel layer yet, Draw is on and the band says "Draw puts every border of this page on Panels.", with the name of your panel layer.

The borders of a panel you took off get no line. A panel of another shape, such as an L, gets one line for each of its sides. Draw lays no white inside a panel. An old border of the template, or a straight line of your own, then stays in sight: the picture shows it, and the band says before Draw that it is in the page's template or on which layer your line is. To be rid of a border of the template, hide the Background Layer in the Supernote's own layer list: the panel layer holds every border, so the page keeps its panels. The rest of the template is then hidden too. A line of your own you erase. The band and the picture leave out what lies on a hidden layer. A merged panel then has a line across it on the note until you do. The plugin takes no template and no line of yours away. When the plugin next opens the page, only the panel layer is ticked, so the merged panel opens as one panel; tick the other layers yourself when you want them. White marks that an earlier version laid inside a panel are taken away by the next Draw. "Start again" takes all of it away and shows the page's own panels as they are. A panel that runs to the page edge stays open there. A panel without a border stays open, and so does an empty place inside the margins that you can still select.

The white and the move happen only when the layer under "Draw on layer" holds nothing but lines of this plugin, or when Draw makes the layer. A layer that also holds your drawing gets the borders as before, and the band says so before Draw.

Draw is also on with nothing planned when a panel has a border that is not yet a line on that layer, or when the layer holds borders of this plugin and no white yet or lies under another layer. So a page whose panels are only in the template can be given its lines and white with one Draw. When such a Draw finds that the page needs no white, the screen closes like after any Draw.

When you move or remove a border later, Draw takes away the white that no longer fits and draws new white. The Supernote's undo can still take such a Draw back. "Start again" takes all the white away. With "Template" chosen no white is drawn. When Draw could not move the layer up, move it to the top yourself in the Supernote's layer list.

## Undo

"Undo", the bent arrow at the left of the third row of the toolbar, takes back the last thing you planned. "Redo", right of it, brings that back. That can be a line you added or moved, a Grid, a layout, a merge, a removal, a new width, colour or gap, a clear, or a Start again. It also brings back the panels you had selected and the Panel layers you had ticked before it.

## Draw

"Draw", at the right of the title bar, puts the plan on the note. What follows about lines is for "Layer"; "Template" is described above. It is on when something is planned. With "Template" it is also on with nothing planned, when the ticked layers hold lines this plugin drew and a template is to be made. It removes the planned clears, puts in the white marks and the new borders, and takes away the old borders of this plugin that the changes replace. If an old line has moved since the page was read, Draw changes nothing; open the plugin again.

The plugin's screen closes after every Draw, however it ends, also when something went wrong, so you see your page at once. What you have to know is said in the band before you tap Draw: why the Supernote's undo cannot take this Draw back, that "Template" will replace the background, and that an old border stays in sight. Such a warning has a black triangle with "!" at its left and is bold. It stands on the first line of the band, in place of hints such as "Tap Draw to put them on the note." and the count of selected panels. An answer to your last tap stands under it. A warning stays as long as Draw would still do what it says; while Draw runs, the band shows only the progress. When Draw did not do what the band said, the Supernote's own dialog shows over the note after the screen has closed: the background did not change, lines stayed on the page, nothing changed, only a part was done, the new lines may be on another layer, the panel layer did not move, or Draw failed. After Draw has put the new lines in and saved the note, it reads the page and checks where they lie. Lines that seem off are read once more after a moment. When both reads show them more than 4 px off, they stay and the device log has the numbers; "Layer" then does not move the panel layer up, and no dialog says that the lines lie off. "Close" leaves you on the note, and "Open again" opens Comic Panels on the open page. When the dialog cannot be shown, the band says the same words once, the next time you open the plugin on that page. The other words about what Draw did go to the device log only.

With "Layer", a Draw that moves the panel layer above the other layers adds one more undo step: tap once more to move it back down.

With "Layer" and nothing planned to clear, you can take a Draw back with the Supernote's own undo. Draw puts the new lines on the page as one sticker. One tap on undo takes the new lines away. When Draw also took old lines away, a second tap brings them back. A Draw that only takes lines away puts in no sticker, and one tap on undo brings them back. Draw takes old lines away in this way only when the lasso holds exactly those lines.

After the sticker, Draw checks which layer the new lines landed on. When they are on another layer than the one you chose, a dialog says so and the device log names the layer they are on. Take them away with the Supernote's undo and draw again. Draw takes nothing away to repair it, and "Template" makes no template from them.

Some Draws cannot be taken back with the Supernote's undo. The band says why before Draw. That happens when a clear is planned, when old lines are on another layer or on more than one, when the chosen layer also holds your drawing and it lies among the old lines, or when the chosen layer is new and has to be made in the note file. It also happens when the Supernote refuses a step, which cannot be known before Draw. Draw then takes an old line away only after the new lines are found on the note.

"Cancel" at the left of the title bar closes the plugin and leaves the note as it was. While Draw runs, the title says "Drawing…" and the band shows the step and how far it is. "Cancel" and "Draw" are then grey and do nothing.

## Which panels can be changed

A line and a Grid work on a panel with four straight sides. Merge and Border off also work on a panel of another shape, such as an L. A side may be slanted, whoever drew it: this plugin, the page's template, or you with a straight line on a ticked layer. The slanted side is taken away or covered in white like any other border. It is then drawn again in one piece for each new panel.

These panels are left as they were, and the page says why:

- a line or a Grid on a panel with more than four sides, such as an L shape;
- a panel too small for the split;
- a panel with a border that is curved or ragged, or whose width changes along the way;
- two panels to merge that do not touch across one gap.

Clear drawing works on every panel.

A line counts as a panel border from 4 px wide. This holds for the template and for straight lines on the ticked layers, so a thin sketch line is not a border. Lines of the template shorter than 48 px are not borders either. A straight line of 4 px or more that runs across the whole page cuts it into two panels.

A slanted border of the template is found at any angle when it is straight, at least 144 px long and at least 5 px wide. One of 4 px is found only in places. These two limits do not hold for a straight line you drew yourself.

## Limits

- Notes only, and one page at a time. A PDF is not drawn on.
- Notes with real-time recognition have no layers, so the plugin cannot work in them.
- It was tried on a Manta only. For the A5 X and the Nomad the pages were only checked on a computer.
- Draw with "Template" writes into the note file itself. It was tried on a Manta, on upright and landscape notes. What cloud sync does with such a file has not been tried.
- A background that "Template" changed cannot be brought back with the Supernote's undo.
- "Clear drawing" does not clear a stroke you partly erased with the eraser.
- The first read of a page's template takes under a second when the plugin's native code loads, and about 25 seconds when it does not. Later reads are instant.

## Install

Get Comic Panels from InkHub on the Supernote, or download `ComicPanels.snplg` from the [releases page](https://github.com/edankert/supernote-comic-panels/releases) and install it yourself:

1. Copy `ComicPanels.snplg` to the `MyStyle` folder on the Supernote.
2. On the Supernote: Settings → Apps → Plugins → Select Plugin Package, and pick the file.

## Build

The source is at https://github.com/edankert/supernote-comic-panels. Needs Node 18 or newer, the JDK (21) and the Android SDK (`~/Library/Android/sdk`). `npm ci` once, then:

- `npm test` runs the unit tests. The limits are 60 s for `npm test`, 20 s for one test file and 3 minutes for `npm run both-ways`; a run that goes over prints a line that starts with "TIME LIMIT" and passes all the same. A slow file is made quicker by doing less double work, or split with `testing/inParts.ts`. `cd android && ./gradlew :app:testDebugUnitTest` runs the Kotlin test.
- `npm run build:plugin` writes `build/outputs/ComicPanels.snplg`. It builds the native module under `android/` and stops when gradle fails. `FULL_NPK=1 npm run build:plugin` builds the full native package.
- `npm run install:device` raises the last number of the version, builds the package and copies it to a Supernote connected by USB.

## Licence

MIT. See `LICENSE`. Copyright (c) 2026 Edwin Dankert.

Developed using an LLM.
