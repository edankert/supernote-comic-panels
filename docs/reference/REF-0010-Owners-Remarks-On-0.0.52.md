---
type: "[[reference]]"
id: REF-0010
title: "The owner's remarks on 0.0.52, 2026-12-29"
status: active
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner in the chat on 2026-12-29 at 18:01, the device log from 17:40 and a screenshot of 18:02"]
related: ["[[REF-0009-Owners-Remarks-On-0.0.51]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
---

# The owner's remarks on 0.0.52, 2026-12-29

"Template" now replaces the page also with a picture, a text box, a heading and a link on it, and twice on the same page. White lines still stay behind after a line was moved, and Page set-up changes the values for new pages too early.

| Step | Reported | What was found | Task |
|---|---|---|---|
| 1, page 13 with everything | passed | Log: replaced at 17:41 in 36.5 s, the picture check found 0 differing pixels | TASK-0151 |
| 2, "Template" twice | passed | Log: replaced at 17:43 in 17.9 s and at 17:46 in 19.7 s, 0 differing pixels | TASK-0159 |
| 3, dragging | White lines still show after a drag, when the pen is lifted, also once the panel is selected again. Checked only with the panels on both sides selected. | The white marks planned over the old border are painted on top of the grey of the selected panels (`src/MainPagePicture.tsx`: picture, grey, then all planned lines). TASK-0160 changed only what shows while the pen is down. | [[TASK-0165-A-Moved-Line-Leaves-No-White-In-A-Selected-Panel]] |
| 4, slanted opening | passed, and it works as wished | | TASK-0161 |
| 5, This page | A change under "This page" also changes "New pages" at once. That is wrong: only the button "Use for new pages" should copy the values. | As built after card 061a4a634491, where the last set value counted for new pages too. That is now decided otherwise. | [[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]] |
| 5, the button | The button needs another place, since it looks wrong where it is: at least in the column "This page", or between the two columns. A proposal was asked for. | | [[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]] |
| 5, the colours | The border colours look like three blacks, and change when tapped. | The Supernote's screen, not the plugin: the screenshot of Page set-up of 18:07 has the right greys, and a redraw made them appear. Decided: it counts as a matter of the hardware, and nothing changes. | [[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]] |
| 5, the page setting | The option should stand on Page set-up itself. The page called Template is then not needed. | | [[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]] |
| Front page | The + and − of the gaps are not in line with the buttons under them, and their font looks different. | `src/NumberField.tsx` has buttons 48 wide in a row 240 wide, `src/Tools.tsx` 57 wide in a row 206 wide. | [[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]] |
| Front page | The text of "Templates" seems wrong, since the page only lets the user make templates. | The folder with saved templates is empty, so the page shows only "New". | [[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]] |
| Templates page | The + of "New" should look like the one for a new sticker. | Here it is a character of 40; Figure Guides draws the one of the Supernote's sticker page from two lines (`Tile` in its `src/ManageBar.tsx`). | [[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]] |
| Band | The page jumps too often, because text is added at the top. Perhaps the band should always have room for two lines or more. | The band is one line high and grows. | [[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]] |
