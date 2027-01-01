---
type: "[[test]]"
id: TST-0010
title: "One working page on a Supernote"
status: active
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on reviewing how panels are made and edited: the Edit section does not work and goes, and the Split section becomes the edit section", "Chat, 2026-12-22, on leaving out the main page, since every change is made on the page itself"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
tasks: ["[[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]", "[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]", "[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]", "[[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]", "[[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]", "[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]", "[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0062-Start-Again-Plans-An-Empty-Page]]", "[[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0066-The-Split-And-Edit-Pages-Go]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]", "[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]", "[[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]]", "[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]", "[[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]]", "[[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]]", "[[TASK-0088-A-Border-Width-Pick-On-One-Panel-Changes-Panels-That-Are-Not-Selected]]", "[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]]", "[[TASK-0153-Lines-Held-Together-Also-After-A-Move-And-Beside-Selected-Panels]]", "[[TASK-0154-Templates-And-Messages-On-The-Front-Page]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: one working page"
after: ["[[TST-0004-Template-Read-Natively-On-Device]]"]
---

# One working page on a Supernote

> [!note] Names on the screen in 1.0.0
> Amended on 2026-12-30: the steps were reworded to the screen of 1.0.0, and their numbers are unchanged. "Draw" is the word at the right of the black title bar, and "Cancel" at its left leaves the note as it was. Every message stands in the white band right under that bar. "The toolbar" is the three rows of square icon buttons at the top of the right column: Horizontal line, Vertical line, Grid, Merge, Snap; then Select all, Deselect all, Border off and Clear drawing; then Undo, Redo, Start again and Layout. The buttons show no words; the help page, behind the round "?", names each. Under them are the rows "Width", "Colour" and two rows "Gap", one with a small picture of two panels side by side and one of two panels one above the other. Under the picture and the column stand the rows "Draw panels in", "Templates", "Draw on layer" and "Page set-up".

**Walk version 1.0.0.** Install it from `MyStyle` on the tablet (Settings, Apps, Plugins), then open a copy of a note and tap "Comic panels" in the toolbar.

Work on a COPY of a note, because Draw takes lines away. Install version 1.0.0 first (see above). The copy has five pages: page 1 with scribbles and one straight line but no box; page 2 with a template of comic panels; page 3 with panels this plugin drew; page 4 ruled, with a thin box drawn by hand (under 4 px) on Main Layer; page 5 with two panels side by side and a gap between them that slants about 5°, borders 8 px wide, drawn with "Template". The Supernote is on USB, so the log can be read afterwards (`adb logcat -d -s ReactNativeJS | grep CPTIME`).

## Steps
1. On page 1, open Comic panels. In the toolbar, press Vertical line, then tap a third of the way across.
2. Drag the middle grip to the right, then the top grip, then the bottom grip, watching the picture while the pen is down. Press − and + beside each of the three numbers: the top end, the bottom end and the angle.
3. Select both panels, press "Horizontal line" and tap halfway down. Then select the first line and drag its middle grip left. Drag it on until it almost touches the margin.
4. Press Undo in the toolbar until nothing is planned. Press Grid in the toolbar and set Columns to 3, then 2, and Rows to 2. Change "Width" and both "Gap" rows in the column. Press Vertical line and then the black button again.
5. Draw. Open the plugin again on page 1. Tap a border between two panels, move it, slant it, and Draw. Look closely at the note.
6. Open again. Tap an outer border, drag it near the edge of the page, and Draw. Open again, select the line in a gap between two panels, tap Merge in the toolbar, and Draw.
7. On page 2, select two panels one above the other and put one vertical line through both. Select a third panel and change its "Width". Draw with "Layer" chosen in the row "Draw panels in". Look where the new gap meets the old borders.
8. On page 2, look at the toolbar and say for each icon what you think it does, before you read its name on the help page. Look at the four rows under the picture (Draw panels in, Templates, Draw on layer and Page set-up). Press Start again in the toolbar. Press Undo. Press Start again, press Layout, choose one on the Layout list page, and Draw with "Layer".
9. On a fresh copy of page 2, press Start again, Grid 2 by 2, tap "Template" in the row "Draw panels in" and, under Page set-up, in the row "Page", choose "Add an empty page". Go back with ‹ to the working page and Draw. Look at the new page.
10. On page 3, slant a line through two panels and Draw. Open again, select the two halves of one panel, tap Merge, and Draw.
11. On page 4, open the plugin. Then open Page set-up, the last row under the picture, then Panel layers, tick Main Layer, and go back with ‹ twice.
12. On a panel about 300 px wide, select a line in it and use each of the three grips.
13. After a Draw that cleared nothing, tap the Supernote's undo.
14. On page 5, select the left panel, press "Horizontal line" and tap halfway down. Draw with "Layer". Open again, tap the slanted border beside one of the new panels, and drag its middle grip if it has one.
15. On a fresh copy of page 5, select both panels, tap Merge, and Draw.
16. On a fresh copy of page 2, press Start again, press "Vertical line" and tap halfway across to cut two panels. Draw with "Template" chosen and Page on "Update this page". If the page says the template could not be made, or something unexpected happened, send back the `CPTIME template` lines of the log.
17. On a fresh copy of page 1, check that the magnet in the toolbar is black. Press "Vertical line" and tap just beside the middle of the page. Tap the magnet so it is white, drag the middle grip a little way from the middle and let go. Tap the magnet again and drag it back to just beside the middle.
18. Still on that page, tap a panel, press "Horizontal line", tap, select the new line and press Merge in the toolbar. Then add a vertical line, add a horizontal line that ends on it, select the vertical line and press Merge. On page 3, select a drawn border between two panels, press Merge and Draw.
19. On a fresh copy of page 4, open Page set-up, tick Main Layer under Panel layers, go back, tap "Template", then look to the working page. See that nothing on the page is cut off or overlaps. Take each tool in turn (Grid, a selected line), and read the warnings under the title bar and the longest message the page shows during the walk.
20. On a fresh copy of page 1, with the area inside the margins selected, press Grid, then "Outer border".
21. On a fresh copy of page 1, with Snap on, press "Vertical line" and tap the page. Drag an end grip so the line leans a little (about 2°) and let go. Do the same with a "Horizontal line". Then drag an end grip and let go close to 15°, 30° and 45°. Tap the magnet so it is white, lean a straight line about 2° again and let go.
22. On a fresh copy of page 1, with Snap on, tap one panel, then press "Vertical line". Put the pen down in a panel and, without lifting it, move it slowly left and right, then across into the next panel, then lift it. Tap the same panel again if it is no longer selected, press "Horizontal line", put the pen down, move it up and down past the middle of the panel and lift it there. Then press "Vertical line", put the pen down on the picture, drag it off the picture and lift it there. Select the new line and drag its middle grip and then an end grip slowly, watching the picture before you lift the pen. If you can, send back the `CPTIME pen line` lines of the log.
23. On a fresh copy of page 1, make two columns cut across by one slanted gap, as on your screen of 2026-12-23: press "Vertical line" and tap halfway across, select both panels, press "Horizontal line", tap halfway down and slant the new line with an end grip to about 30°. Select every panel but the top one in the column where the slanted gap is highest. Press "Horizontal line" and tap in the upper part of the other column. Drag the new line's middle grip down a little at a time, past the height where the slanted gap meets the side of the page, and on into the slanted foot of its own panel. Then press Undo until that line is gone, and add it again at the height where the slanted gap meets the side of the page.
24. On a fresh copy of a page that has only Main Layer and none of this plugin's lines, check that the row "Draw on layer" shows "Panels", the name of the layer Draw will make. Tap it: the page Layer has + New layer ticked and "Panels" in the box. Go back, open Page set-up and check that it has no layer row, and that "Layer" is black in the row "Draw panels in". Press Grid, 2 by 2, and Draw. Read the message in the band. Open the Supernote's Layers panel and see which layer holds the new lines. Close the plugin and tap the Supernote's undo twice, looking at the page and at the Layers panel after each tap. Send back the `CPTIME draw`, `CPTIME layer` and `CPTIME landing` lines of the log.
25. On a fresh copy of page 1, make seven cuts as on 2026-12-23: two vertical lines, one line slanted across the page, and four horizontal lines. Select one panel in the middle of the page and set "Width" to 1.0. Press Undo. Select the panel again and set "Colour" to light grey. Tap another panel, add a vertical line in it, select the new line and set "Width" to 1.0. Draw.

26. On a fresh copy of page 2, with nothing selected, press Select all, the first button of the second row of the toolbar, and look at the toolbar. Press Deselect all, the second button of that row. Press "Vertical line" and tap in a panel, then press "Select all" and "Deselect all" again. If you can, send back the `CPTIME tap time: select all` line of the log.
27. On a fresh copy of page 2 with a layer "Sketch" and the layer "Panels", look at the row "Draw on layer". Tap it, pick "Sketch", press Grid 2 by 2 and Draw with "Layer". Open the Supernote's Layers panel and see which layer holds the new lines. Open again, tap "Draw on layer" and then "+ New layer". Type a name of your own, go back with ‹, add a line and Draw. Open again, tap "+ New layer", empty the box and go back.
28. On a fresh copy of page 1, set "Width" to 0.8 (10 px), press Grid 2 by 2 and Draw. Open again, select three of the four panels, press Merge and Draw. Open again, tap the panel that is left, press "Vertical line", tap in that panel and Draw. Zoom in on the note and look closely at three places: the middle, where the corners of the panels meet, the bend of the L-shaped merge, and the T where the new vertical lines meet the border above them. Do the same on another fresh copy with "Width" 0.3 (4 px).

29. On a fresh copy of page 2, which has panels, press Layout and read the band of the list. Go back with ‹ and look at the picture and at Undo. Press Layout again, pick "2 x 2", then press Layout and pick "2 rows". Press Undo once, then Undo again. Pick "2 x 2" once more and Draw with "Layer". Open again, tap "Template" in the row "Draw panels in", with "Update this page" in the row "Page" of Page set-up, press Layout and read the band again.

30. On a fresh copy of a page with two columns, with the left column cut in two by one level gap (use Horizontal line), turn Snap on, tap a panel of the right column and press "Horizontal line". Put the pen in the right column a little beside the upper border of that gap and lift it, then do the same a little beside the lower border. Then tap a panel above or below, press "Vertical line" and do the same beside a vertical border of that panel. Tap the new level line and move it with its middle grip to a place near the upper border of the left gap. Draw.

31. On a fresh copy of page 2, which has panels, tap the right side of a panel at the edge of the panels. It has three grips. Drag the bottom grip 60 px to the left, so the side leans, and look at the picture. Drag its middle grip a little to the right. Press Draw. Open again and look at the note: the old side is gone with no stub, the top and bottom sides reach the new line, and the panel is closed. Tap the leaning side again, drag its top grip and Draw once more. Then do the same on a fresh copy of page 3, whose sides are this plugin's lines. Last, tap the top side of a panel whose left side is slanted: the band says that a side beside it is slanted.
32. On a fresh copy of page 2, which has six panels, with none selected (press Deselect all), press "Horizontal line". Read the band, then put the pen on the picture level with one row of panels, move it up and down across the rows and lift it level with the middle of a row. Then tap one panel, press "Vertical line", read the band, put the pen down and lift it halfway across that panel. Then press "Horizontal line" and add another with none selected. If you can, send back the `CPTIME pen line` lines of the log. (TASK-0106)
33. On a fresh copy of a page with 2 by 3 panels, with none selected (press Deselect all), tap the upright gap of the top row and drag its middle grip to the side; watch the grey lines before you lift. Press Undo, select the two panels of the top row and drag the same gap again. Then do the same with the left outer border of the top row: once with none selected, and after Undo with the two top panels selected. (TASK-0107)

34. On a fresh copy of page 2, which has six panels, tap one panel, press "Border off" and Draw. Open again and tap the empty place: it turns grey. Pick another "Width" and Draw, and look at the note: the place has a border again, one gap from the panels round it. Then do it once more, this time taking the border off, drawing, opening again, tapping the place, putting a Grid of 2 columns in it and drawing. (TASK-0108)

35. If you have a note where version 0.0.37 took one side off a panel and drew it, open a copy of it. Tap inside that panel, press "Border off" and Draw. Press "Border off" again and Draw. (TASK-0119)
36. On a fresh copy of page 2, which has six panels, with none selected (press Deselect all), tap the left side of a panel at the left edge of the panels and drag its middle grip to the edge of the page. Tap close to the left edge inside one of those panels, and drag the grip back to where the border was. Then drag the sides out again, press Draw, close the plugin, open it, and drag them back. Then do the same with a top side, with "Template" chosen. (TASK-0116)
37. On a fresh copy of page 2, which has six panels, tap one panel and press "Border off"; do the same with the panel beside it. Tap each empty place in turn, then pick another value in a "Gap" row. Press "Border off" with one selected. Then, without pressing Draw, put a "Grid" of 2 columns in the other. On page 5, do the first part on a panel beside the slanted gap. (TASK-0117, TASK-0119)

38. On a fresh copy of a page with two columns, with the left column cut in two by one level gap, turn Snap on and press "Horizontal line". Put the pen in the right column and move it slowly up past the borders of the left gap and past the middle of the panel. Lift it where the line is black. Then tap that line, drag its middle grip away and slowly back. Tap the upright gap between the columns, a border already on the page, and drag its middle grip slowly. Drag an end grip of a line until it is straight. Draw. (TASK-0118)

39. On a fresh copy of page 2, open the plugin and, without opening anything, say from the screen what Draw will make of the panels. Tap "Layer" and read the band. Tap "Template" and read the band and the warnings in it. Say whether you would know the difference between the two, and whether the picture is still large enough with the four rows under it. (TASK-0120)

40. On a fresh copy of page 2, which has six panels, open the plugin, tap one panel, press "Border off" and Draw with "Layer". Look at the top left corner of the note. Close the note, open it again and open the plugin. Tap the empty place and press "Border off", then Draw. Then take the border off again, Draw, and tap the Supernote's undo until the border is back. Then press "Start again" and Draw. (TASK-0117)

41. On a fresh copy of page 2, which has six panels, add a layer "Sketch" above the other layers and draw on it across two panels and the gap between them. Open the plugin, pick a new layer or "Panels" under "Draw on layer", add one line and Draw with "Layer". Before turning the page, look at whether the drawing is hidden in the gaps and the margin and whether every border is whole; zoom in on a slanted border and on a corner. Look in the Supernote's layer list. Count the taps of undo until the page is as before, watching each. Then draw a few strokes on "Sketch", erase part of one, move a border and Draw once more. Count the undo taps again, and look at whether the erased part stays erased and every unchanged border lies where it was. Send back the `CPTIME draw` lines of the log. (TASK-0121)

42. On a copy of the page where you split the rows with your own straight lines on Main Layer, open the plugin and count the panels it shows, and read Page set-up. Pick a "Width" on one panel, Draw with "Layer", and zoom in where your drawing meets each border. Untick Main Layer, close, open and look again. Then press "Start again" and Draw, close, open and press "Select all": all the panels are found again. Tick only the template on Page set-up: the panels you split yourself are found too. (TASK-0124, TASK-0125)
43. On a copy of your page with a template of panels and your own straight lines, add a layer "Sketch" and draw across every border on it. Open the plugin, keep "Layer" and Draw without planning anything. Zoom in on every border and corner, then tap undo until the page is as before. Draw again, open the plugin, merge two panels and read the band before Draw; Draw, and look where the old borders were. Do the same with a border you drag, with "Border off" and with a thinner "Width", then "Start again" and Draw. Send back the `CPTIME draw` lines and the number of lines. With nothing planned, Draw is on and the band says "Draw puts every border of this page on Panels." (TASK-0126)
44. On a fresh copy of the same page with drawing across the borders, choose "Template", move one border and Draw. Turn back to the old page and look at the Supernote's layer list and at your drawing where the old border was. Choose "Layer", Draw again and look at the layer list. Also try "Template" with "Update this page" on the page with your own straight lines: a new page with the template follows it. When "Template" is tried on two copies of a page, the copies must differ, so write a different word on each first. (TASK-0127)

45. On a copy of the page where you drew panels with your own straight lines and no layer of the plugin covers them, open Comic Panels and tap "Template". Draw is on with nothing planned. Draw with "Add an empty page". Then tap "Layer" and look whether the page under the message stays where it is. Say whether the new page shows every panel you saw on the picture, and whether opening the page took as long as before. (TASK-0130)

46. On a fresh copy of the page with a template of panels, add a layer "Sketch" and draw across every border and across two panels. Open the plugin, keep "Layer", merge two panels and read the band and the picture before you tap Draw. Draw. Close the note, open it again, open the plugin and count the panels. Then tap undo until the page is as before. Do the same on the page with your own straight lines, and once with "Border off". (TASK-0131)

47. Make a Draw of each kind and watch whether the plugin's screen closes: a plain one, one with a planned clear, one with "Layer" where your drawing shares the chosen layer, one with "Template" and "Update this page", and one with "Template" and "Add an empty page". Before each Draw read the band. (TASK-0132)

48. In steps 46 and 47, look at the band each time it warns. Before that, open a page with nothing planned and read the band. Then plan a clear, tap outside every panel, and choose "Template". (TASK-0133)

49. On a page that "Template" made, with no line of yours that is a panel border, draw a stroke in a panel. Choose "Template", select that panel, plan "Clear drawing" and read the band before Draw. Draw, and look at the page count. Then add a line as well as a clear and read the band again. (TASK-0135)

50. On a copy of a page with its panels in the template, keep "Layer", merge two panels and read the band before Draw. Draw. Hide the Background Layer in the Supernote's own layer list and look at the page. Open the plugin again, merge two other panels and read the band. (TASK-0136)

51. Read the row "Draw panels in", tap "Layer" and "Template" in turn, and read the line under it. Choose "Layer", another "Width", "Colour", gap and margin, and turn Snap off. Close the plugin and open it again, also after a restart of the Supernote. (TASK-0142, TASK-0143)

52. On a page whose template has slanted panels, tap each slanted panel. Add a Horizontal line in one, then a Grid, Undo, and Border off. Then open the plugin on a page with a ruled, a grid and a dotted template. (TASK-0138)

53. Add a level line, then move the left border of that panel, then tap the line. Drag it. Do the same with a slanted line. (TASK-0139)

54. Drag an upright line near the gap of the panel above it, then near a quarter of its panel, and drag an outer border near the margin. Drag a line only a little, about 3 mm. Then move the line that stands in line with the gap above by its middle grip. (TASK-0140)

55. Tap a level, an upright and a slanted line and read the numbers at the right. Drag one and watch the numbers. Tap − and + at X on the upright line and at Y on the level one. (TASK-0141)

56. Cut an upright line over two rows of panels in one go. In two other rows, cut a line in each, one under the other. Draw, open the plugin again, and tap each line in a row and between the rows. Drag the middle grip, then an end grip, then tap − and + at X. Undo once after each. Then select the panels of one row and do it again. (TASK-0147)

57. Do step 56 with a slanted line over two rows. (TASK-0147)

58. With Snap on, drag a slanted line toward the slanted gap of the row above or below, and one of its ends toward a corner of a panel. (TASK-0148)

59. Hide the Background Layer of a page whose template has panels, and open the plugin. Tap the panels, and move a border. (TASK-0145)

60. On a page with its panels in the template, cut a slanted and an upright line with "Layer" and Draw. Look at the top and the bottom of each gap, and look whether the borders lie where the plugin showed them. (TASK-0146, TASK-0150)

61. Look at the settings and at the rows under the picture, with "Layer" and with "Template". Tap "Draw on layer" both times. (TASK-0149)

62. With Snap on, on a page whose template has a slanted panel at the edge of the panels, drag that panel's outer border close to the outer border of another row. (TASK-0153)

63. Tap a line that stands over two or more rows, drag its middle grip and lift the pen. (TASK-0153)

64. With "Select all" pressed, drag a cut slowly and watch its old place. (TASK-0153)

65. Select one panel, then tap a cut over several rows that lies beside no selected panel. (TASK-0153)

66. Draw, open the plugin again, tap one drawn gap between two panels, pick another value in a "Gap" row and drag its middle grip. (TASK-0153)

67. With that line still selected, press Merge. (TASK-0153)

68. On the working page, tap the row "Templates" under "Draw panels in". (TASK-0154)

69. Go back with ‹, tap "Template" and look for the messages. (TASK-0154)

70. Tap "Layer", draw a stroke on a layer of your own, open the plugin, pick that layer under "Draw on layer" and read the sentence under the row. (TASK-0154)

71. Restart the Supernote after the update, lasso a stroke and look at the lasso menu. (TASK-0155)

72. Cut one upright line over two rows of panels in one go. Select one panel beside the top row, tap the line there and drag its middle grip. Undo. Do the same with a line that you cut first and then cut across, and with a "2 x 2" Grid. Then deselect all and tap the line. (TASK-0158)

73. Make a "2 x 4" Grid on a new page. With "Select all" pressed, hold a piece of the upright gap and drag it slowly. Look at its old place, at both ends too. Do the same with a slanted gap, and with only one of the two panels selected. (TASK-0160)

74. On a page with a slanted gap in one row, drag an upright cut of the row under it close to where the slanted gap ends. Do the same with a new "Vertical line". (TASK-0161)

75. On Page set-up tap the number of the Top margin and type 137, then tap − and + at another margin. On the working page type a gap, and with a gap selected tap + a few times quickly, then Undo once. (TASK-0162)

76. On a page whose template has panels, open Page set-up and tap the arrow button "→" on the line between the two columns. Then open the plugin on an empty page and make a Grid with as many columns and rows as the template. Do not Draw. (TASK-0162)

77. In one note set the Left margin to 100, make a Grid and Draw; do the same with 200 in another note. Open the plugin on both pages again, and then on a new empty page. Then move the left border of a page, Draw, and open the plugin again. (TASK-0163)

78. On a page with panels open Page set-up and compare both columns. Change a gap and the border width under "New pages" and go back. Then open the plugin on an empty page. Go back to the first page, tap the arrow button "→" there, and open the empty page again. (TASK-0164)

79. On a new empty page change a margin on Page set-up under "This page", then on the working page change the width, the colour, both gaps and "Layer" or "Template". Open Page set-up again, then close the plugin and open it on the same page. Do nothing else and do not Draw. (TASK-0166)

80. On a page where something differs between the two columns, tap the arrow button "→" on the line between them. Open the plugin on a new empty page. (TASK-0166)

81. With "Template" chosen, open Page set-up, use the row "Page" and read its sentence. Do the same on a page with a digest text. Look at the colour squares too. (TASK-0166)

82. Select both panels beside a line, move the line and let go. Tap away, select both panels again. Do it with a border that is part of the template and with one the plugin drew. (TASK-0165)

83. On the front page look at the − and + of the two gaps and of the rows under them, and at the row "Templates". Then do things that bring a message and a warning, such as choosing "Template" and moving a line. Open Templates and look at the + of "New". (TASK-0167)

84. On a page with four panels under each other, plan one vertical line through all of them. Slant it in the top row, then in the second row, with only the panels of that row selected. Then take hold of the line in the lower rows and move and slant it several times. (TASK-0169)

85. Look closely at the borders above and below the place where a gap was before you moved or slanted the line, with the panels there selected. Draw, and look at the same place on the note. (TASK-0169)

86. Open Page set-up, with "Template" chosen, and the pages Panel layers, Layout, Clear and Templates. (TASK-0170)

87. Look at the buttons above the settings on the front page, black ones and grey ones, then at the help page, and at the arrow button on Page set-up beside − and +. (TASK-0171)

88. On a page made from a template with panels, with "Template" chosen, cut a panel, move a border of the template and merge two panels. Draw, and look closely at the places where the old borders were. (TASK-0172)

89. Tap a number of a gap, so that the keyboard opens, and close it again. Nothing to look at; the log tells whether the plugin hears of the keyboard. (TASK-0168)

90. Cut a full-width panel in two with an upright line. Hold the border between those two panels and the full-width panel under them, and drag it up and down with its middle grip. (TASK-0173)

91. On the same border drag an end grip, so that it slants, then move it with the middle grip, and tap Undo until it is straight again. Draw, open the plugin again and slant it once more. (TASK-0173)
92. Open Page set-up and look at the arrow at the left of its white bar. (TASK-0014, ISS-0001)
93. Open the plugin on an empty page, and on a page with panels. Tap inside the dashed rectangle of the empty page, Draw a Grid and look at the note. (TASK-0027, TASK-0033)
94. Draw one panel with a light grey border and one with a dark grey border, then open the plugin again. (TASK-0029, TASK-0034)
95. Set the two gaps to 20 and 40 px, make a Grid 2 by 2 and Draw. (TASK-0030)
96. On a page with template panels, choose "Same as template" at Width, cut one panel and Draw. (TASK-0031)
97. Open the plugin on a ruled, a dotted and a grid template page, and on a page whose template has comic panels. (TASK-0032)
98. On a page with template panels, slant a line through a panel, then Grid 2 across in one half, and Draw. Tap undo. Draw again, merge the two halves of the slanted cut and Draw. (TASK-0037)
99. Merge two template panels one above the other, and two panels this plugin drew, and Draw. Zoom in on the note. (TASK-0026)
100. Split and merge panels of a template and Draw. Zoom in where the old borders were. (TASK-0021)

## Expect
- Step 73: the old place is grey between two selected panels, up to the borders at both ends, with no white line and no black stub. On the side of a panel that is not selected it is white.
- Step 74: the line turns black under the opening, and the two gaps join there.
- Step 75: a keyboard with numbers opens and does not hide the number. 137 stays. Every number changes by 1 px, and one Undo takes all the quick taps back together.
- Step 76: the message names what it could not measure. The Grid lies on the places of the old borders, and its lines are as wide as they were.
- Step 78: the working page keeps its own values and no line changes. The empty page starts with what you set, and after the button with the numbers of the first page.
- Step 77: each page has its own margin again, and the empty page has the margin of "New pages", not 100 or 200. After the move the Left margin is that of the moved border. The log says after "settings" where they came from.
- Step 79: "New pages" does not change at any of the picks. After opening again, both columns show the values of "New pages", also for "Layer" or "Template".
- Step 80: the arrow button stands halfway down on an upright line between the two columns. Both columns are then the same, and the new empty page starts with them.
- Step 84: each move is taken, and the rows you changed before stay as they are. If one is refused, the sentence says what is in the way and what to do; write it down.
- Step 85: the old border is whole and straight there, with no white in the grey and no step.
- Step 86: nothing stands at the foot of Page set-up, there is a line above Panel layers, and the white strip under the title is one line high on all these pages; on the front page it is two lines high.
- Step 88: the old places are white, with no thin grey line, and the borders that stay are as wide as before. A page that already has such a line keeps it.
- Step 87: every icon shows at once when the plugin opens. Curves are round, the corners slightly rounded. A grey button has one even grey, with no darker dots. The arrow stands in the middle of its button. The help page shows the same icons.
- Step 81: the drop-down stands on Page set-up itself and no other page opens. On the page with the digest text it shows "No change" and says why. The squares may show black until they are drawn again; that is the screen.
- Step 71: there is no button "Panel" of Comic Panels in the menu, and Comic Panels still opens from the toolbar.
- Step 62: the line turns black on the other outer border and lands there.
- Step 63: every piece shows held at once, never one piece first.
- Step 64: the old place is grey like the selected panels, with no white strip.
- Step 65: the whole line is held.
- Step 66: the line moves and keeps the new gap.
- Step 67: the two panels join into one.
- Step 68: the Templates page opens, and ‹ comes back to the working page.
- Step 69: every message stands under the title bar, and nothing stands under the last row.
- Step 70: the sentence says that this layer stays where it is, because your drawing is on it.
- Step 56 and 57: every tap holds the line over both rows, with a grip at each outer end, however it was cut. All pieces move and slant together, and one Undo takes each change back. With one row selected, only its piece changes. Say whether a tap or a move is too slow.
- Step 58: the line turns black, and a thin slanted line shows what it lines up with.
- Step 59: every panel is selected with the shape you see, and no message names a border you cannot see. When only the hidden template has panels, the band says that it is hidden. With "Template" chosen the band says to show the Background Layer, and Draw replaces no page.
- Step 60: no border runs across a gap, and nothing is shifted. The device log says how far the lines lie from their place.
- Step 61: names at the left, controls at the right, and no line between the column and the rows under the picture. With "Template", "Draw on layer" is grey and takes no tap.
- Step 51: the row reads "Draw panels in", nothing is cut off, and the line under it says what the chosen one does. Every setting is as you left it, both times.
- Step 52: the selection follows the slant, the line ends on it, and Grid and Border off follow it. The ruled, grid and dotted templates give no panels. The page opens at most 1 s later than in 0.0.45.
- Step 53: the dashes and the grips lie on the line as it is drawn now, also after the border moved. During the drag only the moving line shows.
- Step 54: the line goes to the whole gap from furthest away, turns black and never stops at a single border of a gap. The small move stays where you let go. The two lines in line move together. Say whether Snap is now snappy enough, or too much.
- Step 55: X, Y, both ends and the angle follow the pen, with the name of the snap place ("gap above", "1/4", "margin"). − and + move the whole line 4 px. For an upright line only X has buttons, for a level line only Y.
- Step 48: a warning has a black triangle with "!" at its left and is bold, on the first line under the title bar; an ordinary message has neither. One warning fits on one line and the picture does not move. The answer to the tap outside stands under the warning. With two warnings, what cannot be undone comes first. Say whether the triangle is easy to see and whether any warning wraps.
- Step 49: with only the clear planned the band says that undo cannot take the Draw back and names no page. Draw removes the stroke and the note keeps its page count. With a line planned too, the band also says that a page is added.
- Step 50: the first time the band says that an old border stays, that it is in the template, and to hide the Background Layer. With that layer hidden the old border is gone from the page and every panel still has its borders. The second time the band says nothing about an old border.
- From TASK-0131 and TASK-0132, in every step: with "Layer" an old border of the template or of your own drawing stays in sight, so where a line below says it is covered in white or that nothing of it shows, that holds with "Template" only. The screen closes after every Draw, so no message after Draw is on the screen.
- Step 46: no drawing inside a panel is hidden. Across the merged panel the old border stays in sight, on the picture and on the note, and the band says where it is: in the page's template, or your line on the named layer. Opened again, the page shows the merged panel as one panel. The gaps and the margin are white. Undo brings the page back.
- Step 47: the screen closes after every Draw. Before the Draws that cannot be undone the band said so and why. Before a "Template" Draw it said that a page is added after this one. Say if any text was too long for the band or unclear, and whether you missed a message after Draw.
- Step 45: no warning says that panels of yours would be missing. The new page has every panel, also those you drew yourself. Opening takes no longer than in 0.0.41.
- Step 44: after the "Template" Draw the panel layer is the lowest layer above the background, your drawing on the old page is whole, also across the old border, and the new page has the panels in its background and no panel lines. After "Layer" the panel layer is on top again. If it stays where it was, say what the band said.
- Step 43: after the first Draw no drawing shows on any border, and every border looks as before (black where the template's was black; no double lines, corners closed). After the changes, the band says before Draw that an old border stays and where it is, no white is laid inside a panel, and after "Start again" the template's own panels show as they were. Undo brings each Draw back.
- Step 42: the page opens with the panels you see, not with four wide ones, and Page set-up lists Main Layer among the ticked layers. No white strip lies along the inside of any border, and no grey edge of an old border shows beside a new one. If either shows, say on which side and send a screenshot. After unticking, Main Layer stays unticked.
- Step 41: the gaps and the margin are white, no border has a notch and no thin strip of drawing shows beside a border. A panel at the page edge stays open there. The panel layer is at the top of the layer list, and the page shows that without being turned. Write down how many taps of undo the Draw took (two or three are expected). After the border is moved no white is left inside a panel, the other borders have not shifted, and the Draw can be undone (two taps), also back to every line that was there. Say if the plugin said that the undo can't take it back, or that lines are missing.
- Step 40: nothing shows in the top left corner. After opening again the empty place has its grey dashed outline where the border was, and "Border off" puts the border back on exactly the old corners. Write down how many taps of undo it took (two are expected). "Start again" and Draw leave no lines of the plugin, and no panel shows a grey outline when the plugin is opened again. Say if the plugin ever said that the undo can't take a Draw back, and on which Draw.
- Step 39: the chosen button is black and the other white. Each tap changes it at once and the band says what Draw will do; with "Template" the warnings appear under the rows. All the rows and four lines of warnings are whole, and nothing covers the toolbar.
- Step 1: the area inside the margins is already selected. The button is black until the tap; then there are two panels and the line has three grips. "Horizontal line" works the same way in step 3.
- Step 2: while the pen is down only a grey dashed line follows it, the black dashed line stays at the old place, and the rest of the picture changes when the pen lifts. The middle grip keeps the slant, each end grip changes it, and each − and + changes its own number: an end by 4 px, the angle by 1°.
- Step 3: the level line runs straight through both panels. The later cut follows the moved line. A move too close to the margin is refused with a sentence and the line stays.
- Step 4: the lines follow each press at once. The picture and the rows never move. The black button adds nothing.
- Step 5: the border can be selected and changed; no old line is left beside it.
- Step 6: the outer border has three grips, like any other. Dragged near the edge, it goes to the edge: the panel runs to the page edge and the two panels are one.
- Step 7: one straight gap through both panels, with no stub of an old border in it.
- Step 8: each icon can be told apart, and you can guess what it does; name the ones you could not. Each can be tapped on its own. The four rows under the picture are whole, their words can be read, and Page set-up shows the margins and the ticked layers. Undo brings back the old view and the ticks. After Draw, the new layout is on the note.
- Step 9: the new page shows only the four new panels, and none of the old ones.
- Step 10: the slanted cut is gone after the merge, with no line left.
- Step 11: the page opens as a new page with only Background Layer ticked. The thin box is not found as a panel, also with Main Layer ticked.
- Step 12: the three grips can be told apart, and each can be hit on its own. If they are crowded or overlap so that the wrong one moves, say so: a Zoom button is added only then.
- Step 13: the last Draw is taken back in one or two taps.
- Step 14: the panel with the slanted template border is cut like any other. Up close, no sliver of the old slanted border shows beside the new lines, and the corners are closed. A border that cannot be moved says why.
- Step 15: the slanted gap is gone and nothing of its two borders shows.
- Step 16: the new template shows only the two new panels on white, with none of the old template's panels, ruling or decoration.
- Step 17: with Snap on (the magnet black) the line lands exactly in the middle and the band says "The line is in the middle." With Snap off it stays where the pen left it.
- Step 18: the panels beside a planned line that Merge took off are one again. The line that another ends on stays, and the band says why. After Draw the removed border is gone from the note.
- Step 19: the picture, the toolbar, the rows "Width", "Colour" and "Gap", the number rows, the four rows under the picture, the band and the title bar with Draw are all there. Nothing is cut off and nothing overlaps. Nothing moves when the tool changes. A long message makes the band higher and is whole; the picture keeps its size. Note any sentence that is cut off.
- Step 20: the border round the area inside the margins is planned.
- Step 21: with Snap on, an end let go within 3° of straight makes the line exactly upright or level, the other end stays where it was, and the band says "The line is at 0°." Near 15°, 30° and 45° the line lands on that angle and the band names it. With Snap off the line stays where the pen left it. Only an end less than 8 px from straight still goes straight.
- Step 22: a grey dashed line shows the moment the pen touches the picture, across the panel under the pen, and follows the pen with no more lag than the screen's own repaint. It moves to the next panel when the pen does. The level line jumps to the middle of the panel when the pen comes near it. On the lift the grey line stays, the band says "Working it out…" at once, and the planned line lands where the grey line was. Lifted off the picture, nothing is added and the band says "No panel was found there. Tap inside a panel." While a grip is dragged, the black dashed line stays at the old place and a grey line shows the new place; an end grip's grey line snaps to straight or 15°, 30° and 45°. The middle grip's grey line shows where the pen is, so with Snap on the line may land a little from it, on the middle or a third. If the grey line shows somewhere else than where the line lands in any other case, say where.
- Step 23: the line moves at each step and cuts only the panel it was added in; nothing changes in the other column. Moved into the slanted foot of its panel it stays where it was, and the band says "The line cannot go there: a horizontal line must run from the left to the right of each panel it cuts." Added again at the height of the slanted corner, it cuts its own panel, and the band says "Split 1 panel; 1 panel was left as it was. A horizontal line cuts a panel only where it runs from its left side to its right side."
- Step 24: the plugin closes, the new lines are on the new layer Panels, and Main Layer is the open layer again. The first tap on undo takes the lines away. What the second tap does with the new, empty layer and with the open layer is not known yet (two taps are expected, because `insertLayer` makes an undo step of its own): write down what you see. If instead the plugin stays open and says that the new lines went onto another layer, or that undo can't take the drawing away, the step fails.
- Step 25: the width changes only on the four sides of the selected panel; every other panel keeps the width it had. Undo brings all four sides back in one press. On the selected vertical line only the two borders of its gap change. After Draw only the selected panel has light grey sides, and only the gap of the new line has wider borders. Send back the `CPTIME` line of the Border width pick: its "plan" time is the figure TASK-0088 compares with 9488 ms.
- Step 26: "Select all" selects every panel in one go, with no wait for each panel, and the band says how many ("12 panels selected."). Select all is then grey and Deselect all is black, and one press of Deselect all unselects every panel and the selected line. Neither button changes places. Neither press plans anything: Undo stays as it was, and the line you planned stays. The log line says "select all" with the time it took; say how long the press felt.
- Step 27: the row shows the layer Draw will use before Draw is tapped, and nothing else is needed to know it. The page Layer lists the layers top first, with a ✓ on the chosen one. A tap on Sketch goes back, and the row shows it at once. Note how long the page takes to open and close. The lines of Draw land on the layer the row showed. The new layer gets the name you typed. With an empty box Draw is grey, and the band says "Give the new layer a name." Page set-up has no layer row.
- Step 28: no black dot stands out at a corner, at the bend of the L or at a T, with the wide border nor with the thin one. Each outer corner of a panel is a little rounded: by about 5 px at 10 px, and hardly to be seen at 4 px. No corner has an opening. If a dot or an opening shows, say where and send a screenshot. A page drawn with version 0.0.34 or earlier keeps its dots until its borders are drawn again.
- Step 29: the Layout button can be tapped with panels on the page, whatever is selected. The band says "A layout replaces every panel on this page." and, with "Layer" chosen over a template that has panels, goes on: "The template's panels stay in the background. To leave them out, choose Template under the picture, with Page on Update this page." Going back with ‹ plans nothing. The pick shows only the new panels on the picture, selected. The second pick changes the first layout. The first Undo gives back the "2 x 2" panels, and the second gives back the old panels, the ticks under Panel layers and the selection. After Draw with "Layer" the old lines of this plugin are gone and the new ones are in; the template's own panels still show behind them. With "Template" chosen and Page on "Update this page" the band has only the first sentence. Say whether the second sentence helped.
- Step 30: with Snap on, the grey line shows on the place where a border of the new gap lies exactly on that border of the left column, and the line planned at the lift lies there. After Draw the two borders look like one line across the page, with no step or gap between them. The band says "The line is in line with a border of another panel." A line put more than 40 px from every border, the middle and the thirds stays where the pen was lifted. With Snap off nothing snaps. Say whether so many places close together made you turn Snap off.
- Step 31: the leaning right side is one line of the same width as before, with round ends that meet the top and bottom sides. Nothing of the old straight side shows; on page 2 the template's old side is covered in white and the new black line lies over where it was. The top and bottom sides end on the new line and do not run past it. The panel is still closed: the picture shows it as one panel, and Draw leaves no gap at the two corners. Moving the leaning side keeps its slant. The page answers as fast as for any other move. On the panel with a slanted left side, the top side has only its middle grip and the band says "A side beside this border is slanted, so this border cannot be slanted." Say whether the corners looked clean, and where not.
- Step 32: with none selected the band says "It cuts every panel it crosses. To cut one, tap it before the button." While the pen is down the grey line runs across every panel of the row it is level with, and moves from row to row with the pen. In a gap between rows it shows across the whole picture and the lift says the line crosses no panel. After the lift one level line cuts the whole row, and nothing is selected afterwards. With one panel tapped the band says "The line cuts the selected panel." and only that panel is cut. With two tapped it says "The line cuts the 2 selected panels."
- Step 33: with none selected, a grey line shows over the upright gap of all three rows while you drag, and after the lift all three gaps have moved by the same amount. With the two top panels selected only the top row's gap moves. The left outer border does the same: all three rows, or only the top one. One Undo takes a whole move back. A border dragged a little is not pulled back to where the others were. Say whether a panel was still selected when you did not expect it, so that only part moved.
- Step 35: the toolbar has three rows, with "Border off" left of "Clear drawing" and no side buttons. The first tap on "Border off" takes away the three sides that are left or brings all four back, whichever the button shows; after the second Draw the panel is as the button says, with clean corners.
- Step 36: a tap close to the edge gives a dashed line just inside the edge with one round grip, and a tap further in the panel still selects the panel. Dragged back, each panel has four borders again, where they were, with clean corners and nothing left in the margin beside them. The sides come back in all three rows, as they went out. It works right after the drag, after opening the plugin again and after a Draw as template. One Undo takes the drag back. Say whether the side was hard to hit, and how long each press felt.
- Step 37: each panel without a border shows as a thin grey dashed outline where its border was, clearly different from a selected line. Each tap selects one of the two panels only. The Gaps pick leaves the outlines where they are. "Border off" puts the border back on exactly the old corners. The Grid draws the outline's borders again and cuts it in two, and one Undo takes both back. On page 5 the slanted side of the outline and of the returned border is slanted as before. Say whether the dashed outline was easy to see and how long each press felt.
- In every step, the page answers within about a second after a move. The `CPTIME replay` lines give the times for [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]].
- Step 38: while the pen is down, the grey dashed line turns solid black the moment it snaps, about 2 mm before the place. A thin line across the whole page lies on the border it lines up with, or runs along the line for a middle or a third. The black line stays still while the pen moves within reach, and turns grey and dashed when the pen leaves. A border already on the page does the same while it is dragged, and lands where the black line was. A straight end turns black with no thin line. Both lines are gone once the plan shows, and nothing of them is on the note. Say whether you notice the snap without looking for it, and whether the screen flickers.
- Step 72: only the piece in the top row is dashed and moves, and the lower piece stays where it was. With nothing selected the whole line is dashed.
- Step 82: the old place of the line is grey like the panels, with no white line, right after the lift and after selecting again.
- Step 83: all − and + stand exactly under each other, in the same letters. "Templates" says "Save this page as a template." The picture and the rows do not move when a second line of text comes or goes. The + is two thin lines, like that of the new sticker option.
- Step 90: both upper panels and the panel below follow, and the upright gap between the two upper panels gets longer or shorter with the border. The page answers within about 2 seconds after the lift.
- Step 91: all three panels stay closed, each with a clean corner on the slanted border. One Undo takes back one drag. After Draw nothing is left where the old border was, and the border can be slanted again.
- Step 92: the arrow is big enough to see and to tap.
- Step 93: both pictures show a thin frame at the page's edge; the empty page also shows a dashed rectangle at the margins, and a tap inside selects it. No dashed line or frame is on the note.
- Step 94: the three colour squares can be told apart, each border shows in its grey on the note, and the grey panels are found again.
- Step 95: the white between the panels is narrower across than down, about as set.
- Step 96: the new borders look as wide as the template's.
- Step 97: each of the first three shows the dashed rectangle and a tap inside selects it; the comic panels are found as before.
- Step 98: the new cut follows the slant and meets it with no gap, undo takes the Draw back, and the merged panel is whole.
- Step 99: each upright line of the merged outline is one straight line with no step of a pixel.
- Step 100: no stub of an old border stays beside a new line, and no white reaches past it.

## Not this check
- How a template is made and the page updated: [[TST-0008-Panels-Become-The-Page-Template-On-Device]].
- The clean-up press: [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]].
