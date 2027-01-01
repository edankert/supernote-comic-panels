---
type: "[[task]]"
id: TASK-0168
title: "The front page scrolls on a smaller Supernote"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, in the chat, after ISS-0010"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]", "[[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The front page scrolls on a smaller Supernote

On a Nomad and on other Supernotes with a smaller screen, held upright, every row of the working page can be reached by scrolling.

> [!note] Reported — 2026-12-29, 18:42
> Required: the page scrolls properly on the Nomad and at the other small sizes. Sideways needs no work on these pages, since the user can turn the tablet upright to change the settings.

## What changes
- **It scrolls only where it does not fit.** When the picture, the column and the rows under them are higher than the window, everything under the message band is one scrolling list with the bar "▼ More below" (`src/ListWindow.tsx`, shared, so it is used as it is). The title bar with Cancel and Draw and the message band stay in place. On an A5 X2 upright nothing changes: the page fits and does not scroll.
- **The pen on the picture never scrolls.** Drawing a line, dragging a grip and tapping work on the picture as they do now, also after the page was scrolled: the places of taps and drags are worked out from where the picture is then. Scrolling is done beside the picture or over the rows.
- **The picture stays usable.** It is as wide as its column allows and is not made smaller to win height.
- **The other pages** (Page set-up, Layer, Panel layers, Layout, Clear, Templates, New Template, Help) are checked at the same sizes: every row can be reached, nothing is cut at the right edge.
- **Sizes to check, upright, in React Native units:** 749 x 998 (Nomad, most likely the A6 X too), 994 x 1325 (A5 X) and 1024 x 1365 (A5 X2), as the source of Supernote's own Sticker plugin has them.
- **Sideways** gets no work and no tests of its own (decided 2026-12-29).

## Definition of Done
- [x] Failing tests first: at 749 x 998 the last row can be reached by scrolling and the title bar and band stay; at 1024 x 1365 there is no scrolling list on the working page and its places are what they were.
- [x] Taps and drags on the picture land on the right place of the page after scrolling, and a drag on the picture does not scroll. How far a test on the Mac can prove the second is said in the Outcome.
- [x] No page has a control past the right edge at the four sizes, and every row can be reached.
- [x] `npm test`, tsc and eslint pass; README and help are right. (2026-12-29, 18:55: 3903 of 3903 in 149 files, 68 s at a load of 12 to 29; tsc clean, eslint 0 errors)

The owner has no Nomad, so it is not tried on one. What nobody has seen on such a Supernote is said in the change note.

## Outcome

On a Supernote with a smaller screen than the A5 X2, everything under the message band is now a list that scrolls when it does not fit. The title bar and the band stay in place. On the A5 X2 and on larger windows nothing changed.

The list is there in a window narrower than 1024 units (`SMALL_WINDOW` in `src/MainLayout.tsx`). A list whose content fits does not move. The rule goes by width and not by height, because at 994 x 1325 the page fits with a short message, while a warning of five lines pushes the rows 20 to 46 units off the screen.

| Window | Picture before | Picture now | The rows under the picture |
|---|---|---|---|
| 749 x 998 | 340 x 453 | 341 x 455 | were 269 units below the screen; now reached by scrolling |
| 994 x 1325 | 585 x 780 | 586 x 782 | fit without scrolling; scroll only under a long message |
| 1024 x 1365 | 615 x 820 | 615 x 820 | fit; no list |

- **Keeping the list still.** A pen or finger on the picture must not scroll. A `View` or `Pressable` that takes the touch does not stop Android's scrolling list unless its grant answers true (read in React Native 0.79.2: the renderer passes that answer on as `blockNativeResponder`, and `Pressability` answers false). The pen layer and the grips of a line now answer true. A new layer `TapLayer` in `src/MainPagePicture.tsx`, only on a page with the list, takes the tap on the picture and answers true.
- **Places after a scroll.** No place of the picture is remembered. A tap uses the place within the picture, the pen works out the corner of the picture at each touch, and a grip uses how far the finger moved.
- **The on-screen keyboard.** On a small window the gap rows and the margins of Page set-up can lie where the keyboard comes up. While the tablet reports a keyboard, the list on the working page and on Page set-up gets as much room at its end as the keyboard is high (`src/KeyboardRoom.tsx`), so the number can be scrolled into sight. The page does not scroll to it by itself. If the Supernote makes the plugin's window smaller for the keyboard, the extra room is only blank space below the last row.
- **Page set-up.** Under 960 units the button "Use for new pages" stands under the two column headings, since the names of the values had no room beside it.
- **Row "Page set-up".** Under 960 units four different margins may take two lines.
- **Help.** The pictures of the buttons are at least 120 wide instead of 160, so each row of them is a row of the toolbar at 749 too. A name of two words takes two lines there.
- **The other pages** were measured at 749 x 998, 994 x 1325 and 1024 x 1365 (and 1404 x 1872, which the tests already used): nothing is cut at the right edge. Templates and New Template were measured at 749 and 994.

Not proven: nobody has seen this on a Nomad or another smaller Supernote. The Mac tests show that the pen layer, the grips and the tap layer answer true and that a place is right when the touch reports another screen position. They cannot show that Android then keeps the list still. The answer comes from JavaScript, so on a busy tablet a fast swipe that starts on the picture could scroll before it arrives. The tests send the keyboard's message themselves; whether the Supernote sends it to a plugin was not seen. From 0.0.56 the log says so: the line "CPTIME keyboard: shown, N high" comes when the plugin hears of the keyboard, on a Manta too. With the keyboard open for a gap on a page with the list, the first tap on a button may only close the keyboard, since the shared `ListWindow` does not pass taps through. A drop-down is placed by measuring its control after scrolling, which the tests cannot answer.

Tests: `__tests__/screen.test.tsx`, the group "the working page on a smaller Supernote (TASK-0168)", and two more sizes in the test of every page. `npm test` as a whole is run once by the main session.
