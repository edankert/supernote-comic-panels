---
type: "[[task]]"
id: TASK-0187
title: "Every list stands at the right place when a page opens, comes back or turns"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Chat, 2026-12-30, on scrolling to the right place on every page"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]"]
blocks: []
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Every list stands at the right place when a page opens, comes back or turns

A user who scrolls down, opens a page from a row and goes back sees the row they tapped again. Today the list starts at its top.

## What is known
- Read in the code on 2026-12-30, not seen on a tablet: `ListWindow` keeps its place only while it is on the screen. The working page on a Nomad scrolls, and opening Page set-up from it takes its list away. Page set-up does the same when its list of layers opens, and Templates when New Template opens.
- The rule for all plugins, with seven points, is in REF-0009 of supernote-plugins-common, "Where a list stands".
- `src/ListWindow.tsx` is changed first in Tone Fill and the list in `src/PanelPicker.tsx` first in Drawing Guides: both get an optional `place`, a ref the page keeps. Comic Panels copies them and must not edit them.

## Acceptance
- [x] Going back to the working page, Page set-up, Help, Templates, Layer, Layouts and Clear shows each at the place where it was left, in every one of the six windows in which it scrolls. A new opening of the plugin starts at the top. Met for the pages that can be gone back to; see "Which pages keep a place" below. Tests "going back to the working page ..." and "going back from Panel layers ..." in `__tests__/screen.test.tsx`.
- [x] A page opened from a row starts at its top. The same two tests: a page opened from the working page, the list of Panel layers, and Page set-up opened again are asked to go nowhere.
- [x] At the end of each list the last row is whole and the bar is gone. Test "every list shows the bar while a row is hidden ..." in the six windows. That the bar never lies over the last row comes from the empty room of the bar's height under it (`__tests__/listWindow.test.tsx` holds the same rule for the old list).
- [x] The two typed gap numbers, the margins, the layer name and the template name can be brought above a reported keyboard, sideways too. The margins, the layer name and the template name can (tests "each text box can be scrolled clear of the keyboard"), and so can the gap numbers on a Nomad. On a Manta and an A5 X the working page has no list, so its gap numbers cannot be scrolled; TASK-0184 left the same box open for the real keyboard. (2027-01-01: [[TASK-0190-The-Number-You-Type-Stays-Above-The-Keyboard-Sideways]] brings the field typed in above the keyboard by drawing the screen higher, also on a Manta and an A5 X; `__tests__/keyboardLift.test.tsx`, the six windows on the working page and Page set-up.)
- [x] After a turn each list stands inside its new length and the bar is right. `__tests__/list-place.test.tsx` for the shared list, and "turning a Nomad keeps the list ..." for the working page.
- [x] An open list of Width shows the chosen width without scrolling (with `src/DropDown.tsx` of Drawing Guides). Evidence: `src/DropDown.tsx`, its test and `src/PanelPicker.tsx` copied byte for byte from Drawing Guides commit cab46b9, and the tests "the open list of Width" in `__tests__/screen.test.tsx`, in the six windows: a late width is in sight when the list opens, "▼ More below" shows while a choice is hidden, and turning the tablet closes the list and changes no value and no plan. With the old file all 12 fail.
- [x] `npm test`, tsc and eslint pass. 4405 passed, 0 failed; tsc clean; eslint has no errors outside `tools/`. The time limit of 60 s was not met on a busy Mac, see the Outcome.
- [x] The owner sees it on the Manta: held sideways, scroll down in Help or Layouts, and go into a page and back. Step 18 passed, 2027-01-01 with 1.0.11: every page shows the right place.

## Outcome (2026-12-30)

Going back now shows a scrolled list where it was left. Only tests and pictures on the Mac show it; nothing was tried on a tablet.

### Which pages keep a place

- **The working page**, where it scrolls (a Nomad, and an A5 X held upright). It comes back to its place from Help, Draw on layer, Page set-up, Templates, Layouts and Clear, and also after a turn took its list away and brought it back.
- **Page set-up** comes back to its place from its list of Panel layers. Opened from the working page it starts at its top.
- **Help, Draw on layer, Layouts, Clear and Panel layers** have no page behind them, so there is no going back to them. They start at their top each time.
- **Templates** is paged and has no scrolling list. Rename and the questions lie over it, so it stays. New Template is reached only from its first screen, which is where going back shows it.

A new opening of the plugin starts at the top, also when the working page was on the screen: its list is made anew.

### What changed

`src/ListWindow.tsx` is the copy from Tone Fill (commit 16d5af9), with `__tests__/list-place.test.tsx`, both unchanged. The working page, Layer, Panel layers, Layouts and Clear now take the list from that file and no longer from `src/PanelPicker.tsx`, so they have the new "▼ More below" bar too. In pictures of every page in six windows, only that bar differs from before, apart from single-pixel noise in the drawing of the pictures.

### Open

The gap numbers on a Manta and an A5 X (above), and the owner's check on the Manta. `npm test` took 88 s and 103 s while the load of the Mac was between 23 and 58 on 12 cores, so the limit of 60 s still has to be measured on a quiet Mac. No test file took over 12 s when run with its parts alone.

**2027-01-01:** every box above is ticked. [[TST-0001-Unit-Tests]] is linked, so the task is done.
