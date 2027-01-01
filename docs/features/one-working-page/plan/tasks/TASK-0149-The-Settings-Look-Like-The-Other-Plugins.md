---
type: "[[task]]"
id: TASK-0149
title: "The settings look like the other plugins"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["The owner, 2026-12-28, on version 0.0.46, see REF-0007"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The settings look like the other plugins

After this task, the settings and rows of the working page have the form the other plugins use. The picture is REF-0007-Options.png, option A.

> [!note] Decided — 2026-12-28, card 6ede4dcef0d0
> Option A. The row for the layer is off while "Template" is chosen. The line below the options goes, because it does not fit there.

## What changes
- **The column:** one row each for Width, Colour and the two gaps, with a bold name at the left and the control at the right. Each gap has a small picture of two panels with an arrow between them. All widths and "Same as template" stay.
- **The numbers:** five equal rows, a bold name, then −, the bold value and +. A number that cannot change is grey, with its buttons. Grid keeps its two rows in the same form.
- **Under the picture:** "Draw panels in" comes first, then "Draw on layer", then "Page set-up". Each has a bold name with a sentence under it. The first has two separate buttons at the right, the others their value and ›.
- **"Draw on layer" is grey and takes no tap while "Template" is chosen.** Its sentence then says that the template uses no layer. It stays on where Draw makes no template and draws lines on the layer after all.
- **No line under the options (assumption about which line the owner means):** both lines between the column and the first row under the picture go; empty space parts them.

## Definition of Done
- [~] Failing tests first: the order and form of the rows, the grey layer row with "Template" and the case where it stays on, no line under the numbers, the picture not smaller than now, sizes from `src/Look.tsx`. Partly written after the code; `__tests__/settingsLook.test.tsx` failed before it.
- [x] README, the help page and a change note are right where a rule or a word on the screen changed, and `npm test`, tsc and eslint pass. (2026-12-29: `npm test` 3350 of 3350 in 51 s, tsc clean, eslint 0 errors; `npm run both-ways` 300 plans, 0 differences, 146 s; CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built.)
- [~] The owner finds the page clear on the Supernote. The work went further: the page was seen on later versions, and the changes required then were built in TASK-0154 and TASK-0167.

## Outcome

Built on 2026-12-28, not installed and not seen on a Supernote.

- The column has one row each for "Width", "Colour" and two "Gap" rows, each gap with a small picture (`GAP_ICONS` in `src/toolIcons.ts`). The number rows are five equal rows; X or Y that cannot move is grey with its buttons. The place Snap took shows on its own row.
- Under the picture the order is "Draw panels in", "Draw on layer", "Page set-up". "Draw on layer" is grey while "Template" is chosen and Draw will make a template. No line lies between the column and the first of these rows.
- "Page set-up" shows the margins only. The ticked Panel layers are no longer named on the working page, as in option A.
- The picture is as large as before: the rows under it take 231 units, against 233.
- The row tests were run failing first (8 of 8 in `__tests__/settingsLook.test.tsx`). The test of the grey layer row and the new order in `__tests__/screen.test.tsx` were written after the code, so the first box stays open.
- The README and the help page are updated. The change note is not written yet, so the second box stays open.

After the independent review: an empty name for a new layer no longer stops a Draw that draws no line. When Draw draws lines before it makes the template, the row "Draw on layer" stays on so the name can be given. A template run that fails can leave those lines on the chosen layer, so "The template uses no layer." describes only a Draw that succeeds.
