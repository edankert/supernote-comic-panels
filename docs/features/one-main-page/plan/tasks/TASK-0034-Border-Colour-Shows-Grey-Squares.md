---
type: "[[task]]"
id: TASK-0034
title: "Border colour shows three squares in their own grey, as in the other plugins"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, after using build 0.0.12 on the tablet"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]","[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Border colour shows three squares in their own grey, as in the other plugins

After this task, the Border colour row on the main page shows three squares: black, dark grey and light grey, each filled with its own colour. A tap on a square picks that colour, and a black frame marks the picked square. The drop-down with the words Black, Dark grey and Light grey goes.

> [!note] Required — 2026-12-20, after build 0.0.12 was used on the tablet
> - The gaps, border width, margins and other settings stand beside the page picture on the main page, in a layout still to be proposed.
> - The edge of the page always shows, also on a page with panels.
> - The border colours show as real colours, as the other plugins do it.
> - On the Split page:
>   - "Cut where I tap" gets the name Manual.
>   - It is clearer which cut is the selected one.
>   - Cuts stay when the direction changes between level and upright.
>   - Only the selected cut shows its drag handles. Another way to mark it may be proposed.

This task answers the third point, the real border colours.

## How the other plugins let the user pick a colour
Read on 2026-12-20, read-only:
- **supernote-composition-guides**, Line colour row: four squares, Black, Dark grey, Light grey and White (pen colours 0, 157, 201, 254; squares `#000000`, `#9d9d9d`, `#c9c9c9`, `#ffffff`). Each square is 44 by 44 in a frame with padding 3 and a 3-unit border, white, or black round the picked one. The white square gets a 2-unit black outline so it shows on the white screen. The control is written inline in its `App.tsx` (`LINE_COLOURS` in its `src/plan.ts`).
- **supernote-perspective-guides**, Line colour row: the same squares without White (pen colours 0, 157, 201). Frame padding 4, border 4; each square has a 1-unit black edge. Inline in its `App.tsx`.
- **supernote-layer-tools**, the restyle tool's colour row: `ColourSquares` in its own `src/ui.tsx`, the same look as perspective-guides (44 by 44, 1-unit black edge, frame padding 4 and border 4), plus a word square "Keep". It sets `accessibilityLabel` to the colour's name and `accessibilityState.selected` on the picked square.
- **None of them is a shared file.** The control is not one of the six files kept byte-identical between plugins. So this plugin builds its own copy of the look; nothing has to change in the other plugins. Making the squares one shared file for all four plugins is a possible later step, not part of this task.

## What "actual colours" can be on the Supernote
- The A5 X2 screen is greyscale. A colour square here is a grey square, drawn in the grey that the pen colour shows on the screen.
- The Supernote's pen has only four colours: black 0, dark grey 157, light grey 201 and white 254 (`PEN_COLOR` in `src/supernote.ts`, and the plugin docs' `penColor`). So no plugin can offer more greys than these. This row keeps three squares.
- White stays out, as in [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]: the plugin tells its white marks from its borders by colour.

## What changes
Assumptions; the owner can overrule them:
- **The control:** a local file, for example `src/ColourSquares.tsx`, with the look of perspective-guides and layer-tools: each square 44 by 44 with a 1-unit black edge, in a frame with padding 4 and a 4-unit border, black round the picked square and white round the others. The squares are `#000000`, `#9d9d9d` and `#c9c9c9`, the same greys `PEN_COLOUR_ON_SCREEN` in `src/plan.ts` already uses for planned lines. Each square has the colour's name as `accessibilityLabel`, and the picked one has `accessibilityState.selected`. It imports only `react` and `react-native`.
- **The data:** `BORDER_COLOURS` in `src/plan.ts` gains the square's colour for each entry. `BORDER_COLOUR_CHOICES` goes if nothing else uses it.
- **Everything else stays:** the row starts on Black each time the plugin opens and is kept while it runs. The colour is fixed when a split or merge is planned. The row's name stays Border colour, and its description stays.
- **Width:** three framed squares take 3 x 60 = 180 screen units, so the row fits the current control column (420) and the settings column of [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]] (332).

## Steps
1. Add the square colours to `BORDER_COLOURS` and a unit test that pins the three entries (name, pen colour, square colour).
2. Add the squares control and use it for the Border colour row in `App.tsx`.
3. Replace the drop-down's screen tests with tests of the squares.
4. Update the README and the Border colour step of [[TST-0006-One-Main-Page-On-Device]].

## Definition of Done
- [x] Unit test: `BORDER_COLOURS` is exactly Black 0 `#000000`, Dark grey 157 `#9d9d9d`, Light grey 201 `#c9c9c9`, and each square colour equals `PEN_COLOUR_ON_SCREEN` for its pen colour.
- [x] Screen tests against the stand-in Supernote: the Border colour row shows three squares named Black, Dark grey and Light grey, Black selected at the start; a tap on Light grey selects it and unselects Black; a split planned after that shows its lines in `#c9c9c9`; Draw passes pen colour 201 to the device.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds the shared files identical with supernote-composition-guides (`src/pixels.ts` may differ only while [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] is being built).
- [~] Tablet check: the owner can tell the three squares apart on the e-ink screen and sees which one is picked; a split drawn in light grey shows in light grey on the note. Moved to TST-0010 step 94: the tests on the computer pass (`__tests__/colour.test.ts`); nobody has seen this on the Supernote yet.
- [x] The Outcome of [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]] and the README describe the squares instead of the drop-down.

## Notes
- Impact: this replaces the drop-down of [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]], whose tablet check is still open. That check (grey lines on the note) still applies; its status stays as it is.
- Build this before [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], which moves the row into the settings column.
- Risk scan: no trigger applies. No new package, path, setting or environment variable.

## Outcome
The code, the tests and the texts are done; the tablet check is not.

- **What changes for the owner:** the Border colour row shows three squares, filled with black, dark grey and light grey. A tap on a square picks that colour, and a black frame marks the picked square. The drop-down with the words is gone. The row still starts on Black, is kept while the plugin runs, and the colour is still fixed when a split or merge is planned.
- **Code:** `BORDER_COLOURS` in `src/plan.ts` gained `square` (`#000000`, `#9d9d9d`, `#c9c9c9`); `BORDER_COLOUR_CHOICES` is gone, since only the drop-down used it. New `src/ColourSquares.tsx` (imports only react and react-native): squares 44 by 44 with a 1-unit black edge, in a frame with padding 4 and a 4-unit border, black round the picked square and white round the others; each square has the colour's name as `accessibilityLabel` and the picked one `accessibilityState.selected`. `App.tsx` uses it for the row.
- **Evidence (2026-12-20):** `__tests__/colour.test.ts`: `BORDER_COLOURS` equals exactly Black 0 `#000000`, Dark grey 157 `#9d9d9d`, Light grey 201 `#c9c9c9`, and each `square` equals `PEN_COLOUR_ON_SCREEN` of its pen colour. `__tests__/screen.test.tsx`, "the Border colour row sits under Border width and shows three grey squares…": three squares named Black, Dark grey and Light grey filled with those greys, no drop-down list, Black selected and framed in black; a tap on Light grey selects it and unselects Black; a split planned after that shows `#c9c9c9` lines in the Split page's preview and on the picture, and Draw passes pen colour 201. `npm test`: "Test Suites: 26 passed, 26 total" and "Tests: 559 passed, 559 total", none failed. `npx tsc --noEmit` exits 0. `npx eslint src __tests__ App.tsx index.js` exits 0 with no warning. `cmp` exits 0 for each of the six shared files against supernote-composition-guides (`src/pixels.ts` included).
- **Texts:** the README's Border colour bullet, the Outcome of [[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]], and step and expect 1 and 11b of [[TST-0006-One-Main-Page-On-Device]].
- **Not proven:** whether the three greys can be told apart on the e-ink screen (the tablet box above).

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
