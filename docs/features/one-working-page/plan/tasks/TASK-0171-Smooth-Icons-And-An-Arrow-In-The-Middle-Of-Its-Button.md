---
type: "[[task]]"
id: TASK-0171
title: "Smooth icons, and an arrow in the middle of its button"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2027-01-01"
source: ["The owner, 2026-12-29, about 20:32, in the chat, after trying 0.0.54"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0170-Page-Set-Up-Without-A-Message-At-Its-Foot-And-A-Better-Place-For-The-Button]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Smooth icons, and an arrow in the middle of its button

> [!note] Reported — 2026-12-29, about 20:32
> The arrow sits off the middle of its button and is rather small; it may need the font and size of − and +. The icons at the top of the main page look square, the curved ones most, so real curves may be better. The grey ones look as if made of lines with dots at the corners, and the dots do not seem to come from the screen refresh. Required: a review with suggested solutions.

![[toolbar-icons-now-and-new.png]]

## What is wrong
- **The arrow:** it has the font size of − and +, but Roboto, the font of the Supernote, has no arrow. Android takes it from another font. In the symbols font on the tablet the arrow is 6 units high where + is 13, and its middle lies about 4 units lower.
- **The curves:** every curve is made of short straight bars, because the toolbar draws only bars.
- **The dots on grey icons:** They are indeed no refresh fault. An icon is several bars, and each bar is made see-through on its own (`opacity`, 40 %). Where two bars overlap, the grey is darker. The screenshot of 0.0.53 shows these pixels. The corners of the button frames have it too.

## The suggestion
1. **Arrow:** draw it instead of typing it, as wide and heavy as the +, in the exact middle.
2. **Icons:** draw each icon with real curves. The proposal is drawing 2: the corners and the line ends are slightly rounded too, as in the Supernote's own toolbar. Drawing 1 keeps square corners.
3. **Grey buttons:** use one plain grey (`#999999`, the shade it has now) in place of see-through black. The same goes for every other grey button and row of the plugin.

## How
- An icon becomes one picture in place of up to 22 views. Supernote's own Sticker plugin shows its icons as PNG pictures, so that works in a plugin. A line must stay sharp at 1.875 pixels to a unit (Manta, Nomad) and at 1.41 (A5X).
- The help page draws the same icons from the lines in `src/toolIcons.ts`, and `src/HelpPage.tsx` is shared with Drawing Guides. It must show the new icons too, so the change starts there.
- A view that must stay see-through can take `needsOffscreenAlphaCompositing`, so that it is made paler as a whole.

## Also seen, not part of this task
On the screenshot of the note at 20:32, after a Draw with "Template" (0.0.54), a grey line 1 pixel thick is left in some openings, where the soft edge of the old border was. The white mark covers the border but not all of that edge. It needs a task of its own once the cause is known.

## Done when
- [x] The owner has chosen the look of the icons: drawing 2 (card 7297bd6daa1c, 2026-12-29).
- [x] The arrow stands in the middle of its button, to 1 unit, and is as large as +.
- [x] The curves are real curves, on the toolbar and on the help page.
- [x] No grey button has a darker spot where lines meet, checked on the pixels: on the screenshot of 0.0.55 on the Manta (21:09, 2026-12-29) the darkest shade in every grey button, the five number rows and the row Draw on layer is 153 (`#999999`).
- [x] Good at 1024 × 1365, 994 × 1325 and 749 × 998 units.
- [x] The owner sees it on the Supernote. The arrow button and the icons of the help page passed, 2026-12-29 with 0.0.55; the front page was checked on the screenshot of 21:09.

## Outcome
The icons and the arrow are now PNG pictures, on the toolbar and on the help page, and a grey button is plain `#999999`. On the Manta the front page shows them all (screenshot, 21:09).

- `scripts/make-icons.js` makes 30 pictures in `assets/icons` from the shapes of drawing 2, one set for 1.875 pixels to a unit and one for 1.4125. The build refuses such a scale in a file name, so `src/toolPictures.ts` picks the set by `PixelRatio`. All 30 are in the built package under the paths the JavaScript asks for.
- The arrow is 17 by 15 units in a test of its pixels, so it is somewhat wider than the + (13 by 13); it is the shape of the drawing. It is centred to 1 unit.
- The other grey views (rows, − and +, the settings column) keep their 40 % and now take `needsOffscreenAlphaCompositing`. The screenshot of the Manta shows that it works: no pixel in them is darker than 153.
- The gap pictures had a notch at each corner; their bars now have round ends.
- `src/HelpPage.tsx` draws pictures in a figure; it was changed in Drawing Guides first (TASK-0170 there) and copied.

## Handoff
- **Done:** built with drawing 2; 0.0.55 is in `MyStyle` since 20:57 on 2026-12-29. The yes of card 7297bd6daa1c is used up; the next version needs a new one.
- **Finished:** the icons and the arrow are accepted. The 1-pixel grey line in the openings is [[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]].
- **Set aside:** corners rounded by 3.5 units, because the panels then look like pills. File names with the scale 1.875, because the build takes only 1, 1.5, 2, 3 and 4.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> The look of the icons, and the install of 0.0.55. The repair of the arrow and of the grey buttons does not depend on the choice.
> Decided: drawing 2, with real curves and corners that are a little round. Install 0.0.55 after the build and a passing test run.

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> 2 questions
> 1. What happens to the project notes on GitHub, in the present version and in the old ones. Decided: the notes stay public, but without direct quotes. Every quote is rewritten first, and 1.1.1 waits for that. Left open: whether some notes can stay as they are, and whether all public repositories should be handled alike.
> 2. The name in the licence, the README and the author field of the plugin. Decided: the full name stays in these three places, and the first name may stand in such files too. The tested package is published unchanged. The notes do not report decisions as things the owner said or asked.
