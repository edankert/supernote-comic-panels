---
type: "[[feature]]"
id: FEAT-0009
title: "One working page: every panel change is made on the picture"
status: done
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on a full review of how panels are made and edited", "Chat, 2026-12-22, on a page with only scribbles", "Chat, 2026-12-22, on a grip in the middle of a line", "Chat, 2026-12-22, on the position and angle of the selected line", "Chat, 2026-12-22, on several panels selected at once", "Chat, 2026-12-22, on when a setting applies", "Chat, 2026-12-22, on the split screen that jumps", "Chat, 2026-12-22, on the place of the layer rows", "Chat, 2026-12-22, on the words horizontal and vertical", "Chat, 2026-12-22, on a page with straight lines but no panels", "Chat, 2026-12-22, on New panel, and what a new page starts with", "Chat, 2026-12-22, on whether a main page is needed", "Chat, 2026-12-22, on Done and Cancel, new pages, ticked layers and thin lines", "Chat, 2026-12-22, on what Draw makes final, 3 px borders and the shared rules", "Chat, 2026-12-22, on TASK-0058, white marks and slanted template borders", "Chat, 2026-12-22, on speed, and the place of the selection buttons"]
goal: "On a Supernote, the user makes and changes comic panels on one page: the picture of the whole note page stays in one place on the left, lines are added, moved and removed on it, and Draw puts the plan on the note."
requirements: []
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[ISS-0006-A-Line-Was-Left-Over-After-A-Draw]]"]
tasks: ["[[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]", "[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]", "[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]", "[[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]", "[[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]", "[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]", "[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]", "[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]", "[[TASK-0062-Start-Again-Plans-An-Empty-Page]]", "[[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0066-The-Split-And-Edit-Pages-Go]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]", "[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]", "[[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]]", "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]", "[[TASK-0087-A-Moved-Line-Is-Refused-Because-Of-A-Selected-Panel-It-Never-Cut]]", "[[TASK-0088-A-Border-Width-Pick-On-One-Panel-Changes-Panels-That-Are-Not-Selected]]", "[[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]]", "[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]", "[[TASK-0094-The-Space-Under-The-Picture-Has-Two-Rows-And-The-Layer-To-Draw-On]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0100-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets]]", "[[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]]", "[[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]]", "[[TASK-0104-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel]]", "[[TASK-0105-An-Outer-Border-Can-Be-Slanted-And-A-Slanted-One-Moved]]", "[[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]]", "[[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]]", "[[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]]", "[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]", "[[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]]", "[[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]]", "[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]", "[[TASK-0118-Snap-Shows-That-A-Line-Snapped]]", "[[TASK-0119-The-Four-Side-Buttons-Go]]", "[[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]]", "[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]]", "[[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]]", "[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]", "[[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]]", "[[TASK-0128-After-Start-Again-The-Page-Opens-With-Its-Panels]]", "[[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]", "[[TASK-0132-Draw-Always-Closes-The-Screen]]", "[[TASK-0133-The-Band-Shows-A-Warning-Sign]]", "[[TASK-0134-Layer-On-Top-Can-Draw-On-A-New-White-Page]]", "[[TASK-0136-The-Warning-Says-To-Hide-The-Background-Layer]]", "[[TASK-0138-Slanted-Borders-Of-A-Template-Are-Found]]", "[[TASK-0139-A-Selected-Line-Follows-The-Panels-As-They-Are-Now]]", "[[TASK-0140-Snap-Takes-The-Whole-Gap-First-And-Knows-More-Places]]", "[[TASK-0141-The-Numbers-Show-X-And-Y-And-Move-The-Whole-Line]]", "[[TASK-0142-The-Row-Panels-Says-What-It-Is-For]]", "[[TASK-0144-A-Dialog-Says-When-Draw-Did-Not-Finish]]", "[[TASK-0145-A-Hidden-Template-Is-Not-Used-For-Panels]]", "[[TASK-0146-No-Border-Runs-Over-A-New-Gap]]", "[[TASK-0147-Lines-In-Line-Are-Held-As-One]]", "[[TASK-0148-Slanted-Lines-Snap]]", "[[TASK-0149-The-Settings-Look-Like-The-Other-Plugins]]", "[[TASK-0150-Draw-Checks-Where-Its-Lines-Ended]]", "[[TASK-0153-Lines-Held-Together-Also-After-A-Move-And-Beside-Selected-Panels]]", "[[TASK-0154-Templates-And-Messages-On-The-Front-Page]]", "[[TASK-0155-The-Lasso-Button-Panel-Goes]]", "[[TASK-0156-Draw-Stops-When-Another-Page-Is-Open-After-An-Interruption]]", "[[TASK-0158-A-Cut-Made-In-One-Go-Is-Held-Per-Selected-Panel]]", "[[TASK-0160-The-Old-Place-Of-A-Dragged-Line-Shows-No-White]]", "[[TASK-0161-A-Straight-Line-Snaps-To-The-End-Of-A-Slanted-Gap]]", "[[TASK-0162-Margins-And-Gaps-Are-Set-To-The-Pixel]]", "[[TASK-0163-The-Settings-Are-Kept-With-The-Page-And-The-Note]]", "[[TASK-0164-Page-Set-Up-Shows-This-Page-And-New-Pages]]", "[[TASK-0165-A-Moved-Line-Leaves-No-White-In-A-Selected-Panel]]", "[[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]]", "[[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]]", "[[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]", "[[TASK-0169-A-Slanted-Line-Can-Be-Moved-After-Other-Lines-Were-Moved]]", "[[TASK-0170-Page-Set-Up-Without-A-Message-At-Its-Foot-And-A-Better-Place-For-The-Button]]", "[[TASK-0171-Smooth-Icons-And-An-Arrow-In-The-Middle-Of-Its-Button]]", "[[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]]", "[[TASK-0173-A-Border-Moves-With-Several-Panels-On-One-Side]]", "[[TASK-0174-A-Slant-Leaves-No-Specks-At-The-Old-Corners]]", "[[TASK-0175-Clear-Drawing-Says-When-It-Leaves-Partly-Erased-Strokes]]", "[[TASK-0176-Two-Small-Faults-The-Random-Changes-Found-Are-Gone]]", "[[TASK-0177-What-The-Independent-Reviews-Of-1.0.0-Found-Is-Mended]]", "[[TASK-0178-What-Can-Be-Prepared-For-Publishing-Is-Ready]]", "[[TASK-0179-A-Public-Copy-Without-The-Owners-Name-Is-Made-By-A-Script]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: approved
review_round: 2
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]", "[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]"]
---

# One working page: every panel change is made on the picture

## Goal
After this feature, the plugin has one working page. The picture of the whole note page stays on the left, and every change to panels is made on it: adding a line, moving it, slanting it, taking it off. The Split page and the Edit page go. The owner settled the design in a review on 2026-12-22.

> [!note] Reported — 2026-12-22
> Making and editing panels has many problems, and the Edit section does not work at all. Required: a full review. The Edit section goes, the split section takes its place, and some of its functions move there.

> [!note] On the main page — 2026-12-22
> A separate main page is not needed once every change is made on the picture of the page.

## What the user sees
Rewritten on 2026-12-30 to the product as built.
- **One page.** The picture on the left, a column on the right, and rows under both over the full width. The black title bar has Cancel and Draw, and the white band under it holds every message. In a window narrower than 1024 units everything under the band scrolls ([[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]).
- **Toolbar,** square buttons that show only an icon: Horizontal line, Vertical line, Grid, Merge, Snap; Select all, Deselect all, Border off, Clear drawing; Undo, Redo, Start again, Layout.
- **A tap only selects:** a panel, a line or a place with no border.
- **Adding a line.** Press "Vertical line" or "Horizontal line". A grey dashed line follows the pen, turns black when Snap takes it, and is added where the pen lifts. It cuts every selected panel it crosses, or every panel it crosses when none is selected.
- **A selected line has round grips.** The middle one moves it; the ends change its slant. A readout shows the numbers, each with − and +.
- **Lines in line are held as one,** and a border with several panels on one side moves too.
- **Every change is planned and shown at once.** Undo and Redo step through the changes, and the note changes only at Draw (and when a saved template is added as a page).
- **Grid and Layout** put lines in; Layout on a page with panels replaces them.
- **Merge and Border off** take borders away. A place without a border can still be selected and cut.
- **Settings** under the toolbar: Width, Colour, the two gaps and five number rows. They are always there, grey when a number cannot change.
- **Under the picture:** "Draw panels in" (Layer or Template), "Templates", "Draw on layer" and "Page set-up", which shows the margins and opens a page with the values of this page and for new pages.
- **A help page** opens from the round "?" in the band.

## Changes planned on 2026-12-27
There were 15 comments on version 0.0.35, and the review of them was approved ([[REF-0004-Owners-15-Comments-On-Version-0-0-35]]). The tasks TASK-0101 and TASK-0103 to TASK-0109 built them. [[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]] was cancelled, and the row "Sides" of TASK-0109 was replaced by Border off.

## Out of scope
- **New panel** (dragging a rectangle): it does not suit an e-ink screen. Accepted cost: a page that already has panels cannot get one more in the free space beside them.
- **Cover gaps:** white painted on the layers was judged the wrong way (decided 2026-12-21). That was not about white marks over an old border, which stay (decided 2026-12-22).
- **To page edge** as a change of its own, and the Change drop-down.
- **A Zoom button.** It is added only if the tablet shows the grips are crowded on small panels.
- Any change to how Draw deletes old lines, to Clear's rules, or to the list pages for layouts, Clear drawing and the template.

## Decided by the owner on 2026-12-22
- **Every planned line stays movable until Draw**, whatever was planned after it ([[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]).
- **Template borders can be moved too,** by covering them in white marks, white straight lines over the old border ([[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]). With Draw as on "Template", the white marks are baked into the new template ([[FEAT-0007-Panels-Become-The-Page-Template]], Scope). So they stay on a layer only with "Lines on a layer".
- **A template's panels and lines behave the same** as other panels and lines on any ticked layer. This holds for slanted borders too ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]).

## Assumptions the owner can overrule
These decide between readings of the design. Each task lists its own smaller ones.

Overtaken by 2026-12-30: assumption 2 by [[TASK-0147-Lines-In-Line-Are-Held-As-One]], 7 and 25 by [[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]] and [[TASK-0105-An-Outer-Border-Can-Be-Slanted-And-A-Slanted-One-Moved]], 30 by [[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]], and 33 by [[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]].
1. **Gaps' names.** "Horizontal" is the space between panels next to each other and "Vertical" the space between panels over each other. So a Vertical line opens the Horizontal gap. The reviewer recommended the names and they were accepted ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
2. **After Draw, one stretch of a line moves at a time,** the part between two panels. A planned line moves whole ([[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]).
3. **A template made after Start again leaves the old background out** ([[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]).
4. **The ticks that Start again turns off** are kept for that page only ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
5. **With nothing selected, a changed setting** applies to every line planned since the last Draw, and to new ones ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
6. **Panels stay selected as their pieces** after a line is added, and the new line is selected ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]], [[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
7. **A line refused by one panel is refused as a whole** ([[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]).
8. **Places are measured from the page's left or top edge** ([[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]).
9. **With Border width "Same as template", one line keeps one width:** it takes the thinnest template border of the panels it cuts ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
10. **A picked value also becomes the setting for new lines,** also when panels were selected ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
11. **With nothing selected, a pick changes** planned lines, Grids, Layouts, Manual cuts and merges. It leaves planned moves, slants and Border style changes as they are. This narrows assumption 5 ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
12. **The colour of a border of the template or of the user's own drawing cannot be told,** so no colour square is framed for it ([[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]).
13. **The ticks are kept from the Start again press, not from Draw,** so after closing without Draw the page still opens with its template unticked while the plugin runs ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
14. **The kept ticks go by page number,** so adding or removing a page earlier in the note makes them apply to the wrong page until the plugin restarts ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
15. **Start again also takes this plugin's border lines under 4 px,** and the Edit page's "All panels", which skipped them, is gone ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
16. **Taking off white marks shows the template borders under them again** ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
17. **With Draw as on "Lines on a layer", a plugin restart ticks Background Layer again,** so the template's old panels are found beside the new ones until the user unticks it ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
18. **The old background is left out only while the plan holds the Start again,** so after a Draw with "Lines on a layer" and a new opening of the plugin the plan is empty and a template made then includes the old background again ([[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]).
19. **When Background Layer is ticked again after Start again, the white picture still leaves the template out,** so old template borders that the new panels lean on are missing from the new template, and no sentence warns of it ([[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]).
20. **For the template picture, the kept lines go on layers of the white page with their own number and name,** as "Update this page" does ([[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]).

21. **After a refused placement the line button stays black** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
22. **While a line button is black the grips are hidden** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
23. **With no panel selected, adding a line leaves no panel selected** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
24. **"Remove line" takes the whole planned line and refuses when another line ends on it** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
25. **An outer border can move but not slant** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
26. **A border between two L-shaped panels cannot be selected, and the page says why** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
27. **A tap inside an L-shaped panel near its border selects the panel** ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
28. **Each press of − or + on Columns and Rows is one Undo step** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
29. **Layout opens a list page** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
30. **"Outer border" shows with Grid only while the area inside the margins is selected** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
31. **Grid is off on a panel with a slanted side** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
32. **Snap always shows** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
33. **Remove is off when only the area inside the margins is selected** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
34. **A clear whose panel is not found after a change of ticks keeps its number, and Draw still checks it** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
35. **The device log also says vertical and horizontal now** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]).
36. **The message line holds three lines, so a longer sentence after Draw is cut off** ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]). This no longer holds: since [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]] the band grows with its message.
37. **The buttons of the selection stand in the toolbar, not under the picture.** Decided 2026-12-24: they move to the top of the right column. Before that they stood under the picture ([[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]). The smaller choices are in [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]], "Assumptions the owner can overrule" and "Outcome".

## Impact on other work
No `REQ-*` or `ADR-*` notes exist, and no phase is in use, so no requirement or phase conflicts. Read: [[FEAT-0004-One-Main-Page-With-Split-And-Merge]], [[FEAT-0005-Change-Panels-After-They-Are-Drawn]], [[FEAT-0007-Panels-Become-The-Page-Template]], [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] and their tasks.

| Task | The rule | Its screen | Status |
| --- | --- | --- | --- |
| [[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]] | Kept: lines both ways in one panel, one dashed selected line. Changed: a handle no longer switches between moving and slanting. | Replaced | superseded by [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] |
| [[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]] | Kept: slanted sides are split and merged. Added: also when the template or the user drew them ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]). | It has none of its own | doing, until its tablet check, now in [[TST-0010-One-Working-Page-On-Device]] |
| [[TASK-0038-Cuts-Snap-And-Show-Their-Position]] | Kept: snapping, 4 px steps. Changed: places are measured on the page, and an angle is added. | Replaced | superseded by [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]] |
| [[TASK-0039-Edit-Page-And-Remove-Takes-Borders-Off]] | Kept: Remove for selected panels, and "all" as part of Start again. | Replaced; the Edit page goes | superseded by [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] |
| [[TASK-0040-Border-Style-Changes-Drawn-Borders]] | Kept: `planStyle`. | Replaced by the width and colour rows | superseded by [[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]] |
| [[TASK-0041-Move-Border-With-The-Panel-Across-Following]] | Kept: `planMoveBorder`. Added: slanted gaps. | Replaced by grips | superseded by [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] |
| [[TASK-0042-To-Page-Edge-Pushes-One-Side-Out]] | Kept: `planToEdge`, now reached by moving a border near the edge. | Dropped | superseded by [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] |
| [[TASK-0043-New-Panel-Drags-A-Rectangle-Anywhere]] | Dropped. | Dropped | cancelled |
| [[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]] | Dropped. | Dropped | cancelled |

What this feature reverses or moves:
- **Lines at any width.** [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] ("An empty page") and [[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]] say a line on a ticked layer is a border at any width. [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]] ends that.
- **Main Layer ticked by default** ([[FEAT-0004-One-Main-Page-With-Split-And-Merge]]). [[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]] ends that in this plugin only.
- **A slanted cut cannot be crossed** ([[TASK-0036-Manual-Cuts-Marked-Selection-And-Both-Directions]]). A later line may cross it ([[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]).
- **"With nothing ticked, the page asks the user to tick a layer"** ([[FEAT-0004-One-Main-Page-With-Split-And-Merge]]). After Start again, nothing ticked is normal ([[TASK-0062-Start-Again-Plans-An-Empty-Page]]).
- **Draw as sits beside Draw** ([[FEAT-0007-Panels-Become-The-Page-Template]]). It moves to Page set-up ([[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]). Its rules do not change.
- **The clean-up settings** ([[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]) go in Page set-up too.
- **Cover gaps as an end-of-page step** was part of the answer in [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]] on 2026-12-21. It was dropped later that day.
- **Shared code.** [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]] changed `src/panels.ts`, which supernote-composition-guides and supernote-perspective-guides share. Both hold the identical file.

## Risk scan
- **Runtime:** working the plan out again blocks the page while it runs: [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]].
- No other trigger applies: no new package, environment variable, file layout, credential or licence.
- White marks at more crossings, and along slanted borders, add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]. The 4 px limit on layers has the same weak spot as the template's in [[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]], except that a line's width is given by the Supernote and not read from a picture.

## Acceptance
The test named after each criterion was looked up on 2026-12-30 by its title; this look-up did not run the tests or check what each asserts beyond that, and all 4122 tests passed that day. A criterion nobody checked on a Supernote stays as written.

- On a page with scribbles and one stray line, the plugin opens with the area inside the margins selected, and "Vertical line" and one tap make two panels. Test: `__tests__/screen.test.tsx`, "opens with the area inside the margins selected, and Vertical line and one tap make two panels" (TASK-0177), and `__tests__/screen.test.tsx`, "a page with only a stray line opens with the area inside the margins selected; a tap on the line unselects it, and a second tap selects it (TASK-0056)", and `__tests__/lineCutsEveryPanel.test.ts`, "the line cuts the area inside the margins, as a tap would select it (%s)".
- With two panels selected, one line cuts both in one straight line. Test: `__tests__/screen.test.tsx`, "Vertical line and a tap plan one line across the two selected panels; the button is then off and the line selected".
- The middle grip moves a slanted line without changing its slant; the readout shows both ends and the angle. Test: `__tests__/edits.test.ts`, "the middle grip moves both ends by the same distance, and the slant stays" and "the readout of a straight and of a slanted line, each way".
- Moving an early line moves every later cut with it, or the move is refused with a sentence and nothing changes. Test: `__tests__/requests.test.ts`, "a line planned earlier moves and every later change follows it (TASK-0058)" and "a refused move leaves the plan as it was, with its sentence"; `__tests__/lineCutsEveryPanel.test.ts`, "keeps cutting the same panels, and a move that takes it off one of them is refused and changes nothing (%s)".
- A border drawn on an earlier opening can be moved, slanted and removed. Test: `__tests__/requests.test.ts`, "a border that is on the page is held, moved and removed (TASK-0060)": "${name}: what is planned after the move follows it, and Remove merges the two panels" and "after Draw the slanted gap is found again, moves 40 px with its slant and its gap, and goes"; `__tests__/runBorder.test.ts`, "%s: a page read again after Draw moves back to where it was".
- A border of the template can be moved, slanted and removed the same way, and a panel with a slanted template border can be cut and merged. How steep that border may be is an open question ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]). Test: `__tests__/requests.test.ts`, the same group on its page "a template": "${name}: another slant leaves one slanted gap, which then moves with its slant and its gap, and becomes straight again" and the Remove case above; `__tests__/whiteMarks.test.ts` splits and merges a slanted template.
- Start again, a Grid and Draw replace the panels on a page; Undo before Draw brings everything back. Test: `__tests__/screen.test.tsx`, "turns every tick off and selects the area inside the margins; Undo gives back the plan, the ticks and the selection" and "Draw after the pick takes away and draws the same lines as Start again and the layout pressed one after the other"; `__tests__/draw.test.ts`, "Start again with lines of this plugin on two layers: the file way takes every line and white mark away, and nothing else".
- The picture and the rows do not jump when the tool changes. Amended on 2026-12-30: the band grows for a longer message on the pages that open from the working page, and in a small window the page scrolls. Test: `__tests__/screen.test.tsx`, "at %i x %i the picture and every row keep their place and size when the tool changes (TASK-0177)" (it counts the width of letters roughly), and `__tests__/screen.test.tsx`, "at %i x %i every page is whole, nothing overlaps, every tap target is at least 46 high, and the other pages have ‹ on a white bar", "a long message is whole: the band has no limit on its lines and grows, and the picture keeps its size" and "the band has the same height with no message, one line, and a warning with a sentence (TASK-0167)".
- No screen text says "side by side", "above and below" or "one above the other". Test: `__tests__/screenWords.test.ts`, "no text in src/plan.ts says \"side by side\", \"above and below\" or \"one above the other\"" and "nor does a text in any other source file".
- The note changes only at Draw, and when a tap on a saved template is answered with yes. Amended on 2026-12-30: Draw's rules changed on purpose. With "Layer" it moves the panel layer to the top, and with "Template" it replaces the page only with proof that the copy is complete. Test: `__tests__/noteOnlyAtDraw.test.tsx`, "a long row of taps on every page, then Cancel, writes nothing to the note but the saves it may", and `__tests__/screen.test.tsx`, "Cancel leaves with the note unchanged" (it counts Draw calls only), "Merge plans white marks and black lines that show over the picture at once; Undo takes them back" and "adds a page from a saved template after the open one; the plan stays and the bar says Close"; `__tests__/templatesPages.test.tsx`, "adds a page on a tap and tells the working page"; `__tests__/templateRun.test.ts`, "%s refused: the old page stays".

## Open for the owner
- **Answered: what a setting changes when nothing is selected.** Decided 2026-12-27, card 8fc446cb6d46: only planned lines. Borders on the page change only when their panels are selected first, which Select all does in one tap. Assumptions 5 and 11 stay.
- **Answered: no log file in MyStyle.** Decided 2026-12-27, card 8fc446cb6d46: no file. After a problem, the tablet is connected by USB before it restarts, so that its own log can be read. [[TASK-0110-The-Plugin-Writes-Its-Log-To-A-File]] is cancelled.
- **Open, not needed for 1.0.0: should Clear drawing also remove thin lines?** `isEdgeLine` in `src/clear.ts` still treats every dark straight line on a ticked layer as an edge of the panel, so Clear keeps thin sketch lines that the panel search now ignores ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]). Changing it would make Clear delete more of the user's drawing, and "Out of scope" above leaves Clear's rules alone.

## Verification
Run again on 2026-12-30 before closing, on the code of versionCode 60: npm test 4259 of 4259 passed in 65 s (the limit of 60 s was passed by 5 s; load of the Mac 19 at the end).

On 2026-12-30: `npm test` 4110 of 4110 passed and `npm run both-ways` 300 of 300 passed. The device steps are [[TST-0010-One-Working-Page-On-Device]]; the owner has reported some of them, and the ledger `docs/releases/ledgers/WORKING-supernote.json` says which. The last tasks were closed on 2026-12-30 with known limits. Clearing half-erased strokes and the "Clean up panels" button wait for a version after 1.0.0 ([[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]], [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]).

The record of the first builds, as written on 2026-12-22:

[[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]] and [[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]] and [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]] are built. On 2026-12-22 the implementer's `npm test` ran 31 suites, 819 passed, 0 failed; `npx tsc --noEmit` printed nothing. [[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]] is built too, as rules that no page uses yet. On 2026-12-22 the implementer's `npm test` ran 31 suites, 852 passed, 0 failed, and `npx tsc --noEmit` and eslint were clean; a second `npm test` at close-out also ran 852 passed, 0 failed. [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]] is built, and the present Split and Edit pages use it. On 2026-12-22 the implementer's `npm test` ran 31 suites, 897 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0058-Planned-Changes-Keep-What-Was-Asked]] is built, and every page hands its changes to it. On 2026-12-22 the implementer's `npm test` ran 32 suites, 950 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]] is built too, as rules for moving a line that no page calls yet. On 2026-12-22 the implementer's `npm test` ran 32 suites, 975 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] is built too: rules for moving, slanting and removing a drawn border that no page calls yet, and three fixes that show on the present pages ([[CHG-20261222-Move-Border-Leaves-The-Neighbour-Closed]]). On 2026-12-22 `npm test` ran 32 suites, 1014 passed, 0 failed, both in the implementer's run and at close-out; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]] is built too: the main page's width, colour and gap rows follow the selected panels, and the rules for Grid and Layout on the selection have no buttons yet ([[CHG-20261222-Line-Settings-Follow-The-Selection]]). On 2026-12-22 the implementer's `npm test` ran 33 suites, 1045 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0062-Start-Again-Plans-An-Empty-Page]] is built too: the main page has a "Start again" button ([[CHG-20261222-Start-Again-Plans-An-Empty-Page]]). On 2026-12-22 the implementer's `npm test` ran 33 suites, 1058 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]] is built too: after Start again, a template is made from white with this plugin's lines and white marks alone ([[CHG-20261222-After-Start-Again-The-New-Template-Leaves-The-Old-Background-Out]]). On 2026-12-22 `npm test` ran 33 suites, 1098 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. Its new device calls have never run on a Supernote. [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] is built too: lines are added, selected, moved, slanted and removed on the main page's picture ([[CHG-20261222-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]). On 2026-12-22 the implementer's `npm test` ran 33 suites, 1135 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] is built too: one working page with a tool column and Page set-up, and no way into the Split or Edit page ([[CHG-20261222-One-Working-Page-With-One-Column]]). On 2026-12-22 the implementer's `npm test` ran 34 suites, 1128 passed, 0 failed; `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. [[TASK-0066-The-Split-And-Edit-Pages-Go]] is built too: the Split and Edit pages and the rules only they used are deleted ([[CHG-20261222-The-Split-And-Edit-Pages-Are-Gone]]). On 2026-12-22, after the implementer, `npm test` ran 34 suites, 1090 passed, 0 failed (1128 before: 40 tests removed with their rules, 36 rewritten, 2 added); `npx tsc --noEmit` and eslint were clean, and the six shared files were identical. `npm run install:device` ran at 14:53 UTC with exit 0 and put version 0.0.16 in `MyStyle` on the Supernote. Nothing has been opened or walked on the tablet.

## Review

Round 1, 2026-12-30, verdict changes-requested. Two reviewers (claude-opus-5-6, each in a fresh context) read commit 6354d0d, and their two reports are combined here: a claim one of them refuted with evidence is refuted, and a claim one of them held and the other did not check holds. Neither reviewer could try anything on a Supernote. The first ten claims are the acceptance criteria in their order.

| Claim | Verdict | What was found, and what was done |
|---|---|---|
| 1. Scribbles and a stray line: the area inside the margins is selected, and "Vertical line" and one tap make two panels. | not checked |  |
| 2. With two panels selected, one line cuts both. | not checked |  |
| 3. The middle grip moves a slanted line without changing its slant, and the readout shows both ends and the angle. | not checked | One reviewer noted that the slant test for a border with several panels covers the move only. |
| 4. Moving an early line moves every later cut, or is refused. | not checked |  |
| 5. A border drawn on an earlier opening can be moved, slanted and removed. | holds | Moving, and straightening a slant, hold for a border with several panels on a side (`__tests__/runBorder.test.ts`, `__tests__/runSlant.test.ts`). Slanting and removing were not checked. |
| 6. A template border can be moved, slanted and removed, and a slanted one cut and merged. | not checked |  |
| 7. Start again, a Grid and Draw replace the panels, and Undo before Draw brings everything back. | holds | Undo after Start again holds. The rest was not checked. |
| 8. The picture and the rows do not jump when the tool changes. | not checked |  |
| 9. No screen text says "side by side", "above and below" or "one above the other". | holds |  |
| 10. The note changes only at Draw and at a saved template answered with yes. | not checked |  |
| A border with several panels on a side moves as one step, or is refused. | refuted | One wide panel above three, the middle one starting lower: a drag of 140 px plans the move with no message, and the panel then lies over the middle one. The other reviewer held the claim for uneven ends; the failing case decides. To be mended in TASK-0177. |
| Such a border can be slanted and given a new gap. | holds | For the shapes tested. |
| Only the arrow button or a change under "New pages" changes the values for new pages. | holds |  |
| What a page shows is never stored in the note. | not checked |  |
| With another page open, Draw writes nothing to the wrong page. | holds | For the five places one reviewer checked. |
| A repeated Draw is safe. | holds | By reading the code. |
| An interrupted Draw is noticed and the user is told. | not checked |  |
| TST-0001 guards the settings write and the check that the page is still open. | holds | With each broken, tests failed. |
| TST-0001 guards the refusal to slant a border into another panel. | refuted | With `runsInto` replaced by false in `planSlantRun`, 176 of 176 tests passed. To be mended in TASK-0177. |
| TST-0001 guards the refusal to slant beside a slanted side. | refuted | With `slantedBeside` replaced by false, 469 of 469 tests passed. To be mended in TASK-0177. |
| TST-0001 guards the level-ends check and the check after a page turn. | holds |  |
| TST-0010 and TST-0012 cover this feature on the Supernote. | not checked | TST-0012 is linked by the tasks of this feature, not by its `tests:`. |
| TST-0013 covers this feature. | refuted | It belongs to FEAT-0012 and is not linked here. Nothing to change in this note. |

Also noted: a middle panel 36 px lower lets a move of 80 px through and leaves a gap of about 4 px; removing `gapMemory=last.gaps` failed no test; `__tests__/sizes.test.ts` reads only the first match on a line. The contradiction in `CLAUDE.md` about borders with several panels on a side is corrected.

### Round two

2026-12-30, verdict approved. One reviewer (claude-opus-5-6, fresh context, separate copy) checked only whether the findings of round one were fixed, at commit 18f536a, and took the most important mends away one at a time to see a test fail. Nothing was tried on a Supernote.

- **Fixed:** a move that would lie over a panel that stays is refused; without the check, 24 tests of `__tests__/runBorder.test.ts` fail. The move of 80 px that left a gap of 4 px is refused too.
- **Fixed:** both refusals of a slant (into another panel, beside a slanted side) now have tests; with either one taken away, 12 tests of `__tests__/runSlant.test.ts` fail.

### Closed
Round two approved the feature. The list was shown first, and card 1316dc26fe8d was answered on 2026-12-30. Decided: the features close with the open points as known limits, and 1.0.0 is released and published on GitHub (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). Device checks that were not walked ship as known limits, listed there.

## Links
- Plan: `plan/PLAN.md`
- Acceptance check: [[TST-0010-One-Working-Page-On-Device]]
- Risk: [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]
- Continued in: [[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]. The page keeps its rules and looks the same, but every planned change is then worked out on panel outlines instead of on pixels.
- Repo paths: `App.tsx`, `src/edits.ts`, `src/plan.ts`, `src/panels.ts`, `src/MainLayout.tsx`, `src/MainPagePicture.tsx`, `src/ToolBar.tsx`, `src/toolIcons.ts`, `src/Tools.tsx`, `src/LayerPage.tsx`, `src/PageSetUp.tsx`, `src/requests.ts`, `src/supernote.ts`

## Follow-ups, not built
Found while [[TASK-0066-The-Split-And-Edit-Pages-Go]] was built, and left as they are.
- Code that had no use before that task: all of `src/cleanup.ts`, which belongs to the clean-up feature ([[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]), and `sameNumbers`, `fromPicked`, `takeStretch`, `poolCells`, `panelLines`, `splitPanel`, `ROW_DESCRIPTION_MAX`, `isPluginTagged`, `showsMoreBelow`, `workOutAll`, `emptyStore`, `PEN_COLOR` and `startTemplateChoices`.
- A comment near line 783 of `src/supernote.ts` still says "Remove on the Edit page".
- The README still says the plugin has not been tested on a Supernote. That stays true for version 0.0.16 until the walk.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> 2 questions
> 1. The name of the row "Panels". Decided: "Draw panels in", with the buttons "Layer" and "Template" and a line below that explains the choice.
> 2. What "Template" does on a page with key words, which the Supernote cannot copy to the new page. Decided: replace the old page, so its key words are lost, and let the band say before Draw how many.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> May cleaning up outside the panels and handling partly erased strokes wait until after 1.0.0, and may 1.0.0 be installed that night?
> Decided: both wait for a later version. Install 1.0.0 that night, once all tests pass.
