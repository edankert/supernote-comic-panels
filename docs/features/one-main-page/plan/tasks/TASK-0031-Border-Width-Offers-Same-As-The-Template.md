---
type: "[[task]]"
id: TASK-0031
title: "Border width offers Same as the template"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, answering two open questions, the second being open question 4 of FEAT-0004"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: ["[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]"]
blocks: []
related: ["[[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]", "[[TASK-0015-Border-Width-Picks-From-A-Drop-Down]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Border width offers Same as the template

The Border width drop-down gets one more choice, "Same as template". With it, the new lines of a split are as wide as the template border of the panel being split, so on the owner's Sketchbook template a split panel's new borders match its old ones. When no template border of that panel is measured to the pixel, the lines take a fallback width stated below, and the Split page says so.

> [!note] Decided — 2026-12-20, answering two open questions
> Both answers are yes, the first one only when it causes no new problems. The panel lines must work the same way in the other plugins, and that may not rest on the `userData`, as Layer Tools has shown.

**How the answer is read.** The main session asked two questions in this order: whether a page with a ruled, dotted or grid template counts as having no panels ([[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]), and whether to add the Border width choice "Same as the template" ([[FEAT-0004-One-Main-Page-With-Split-And-Merge]], open question 4). The first yes, with its condition, answers the first question; the second yes answers this one. The sentence about the other plugins and the userData is about which lines count as panel borders, so it belongs to ISS-0003. This is the planner's reading; the owner can correct it.

## What changes on the screen
- **The Border width drop-down** lists "Same as template" after the widths 0.2 to 2.0. Picking it shows "Same as template" in the box. The row's name stays; its description may change, and stays at most 85 characters.
- **A split** (Grid, Layout and Cut where I tap) draws its new black lines as wide as the panel's template border, on whole pixels, by the rule `linePixels` holds (confirmed on page 19, [[TASK-0026-Merge-Lines-Line-Up-With-The-Borders-They-Meet]]).
- **The Split page** says which width it uses when it falls back, in its message line, such as "No template border found here: new lines are 6 px." The exact text is fixed in a test.
- **Merge** is unchanged: its closing lines across a template border already take that border's width (`continuation`, TASK-0026). Its other new lines keep the width they have today.
- The choice is remembered like any other width while the plugin runs.

## Which width a line takes
Assumptions, which the owner can overrule:
1. **An upright new line takes the width of the panel's left or right template border; a level new line takes the width of its top or bottom border.** These are the borders it runs beside. When both are measured to the pixel and differ (the owner's Sketchbook has 8 px and 9 px borders), the line takes the thinner one.
2. **When neither border of that direction is measured to the pixel**, the line takes the other direction's measured width of the same panel.
3. **When no side of the panel is a template border measured to the pixel**, such as a panel this plugin drew, a panel of the user's own lines, or the empty page: the line takes the width of this plugin's own lines along the panel's sides when there are any (their `thickness`), and otherwise 0.5 (6 px), the start value of Border width (`DEFAULT_BORDER_WIDTH`).
4. "Measured to the pixel" means `exact` from `trueBorder` in `src/edits.ts`, read from the template's pixels in `src/inkPixels.ts`. A border measured only on the 4 px cells is never used, because it can be up to 4 px too wide.

## Does the shared drop-down take this choice as is?
Yes, read on 2026-12-20. `DropDown` in `src/DropDown.tsx` is generic over its value type and finds the chosen entry with `===`. A value type of `number | 'template'` (or any other value that is never a width) works with no change to the file. Two things to watch:
- The box shows its label on one line and shrinks it when it does not fit (`numberOfLines={1}`, `flexShrink: 1`, `minWidth: 160`, font size 22). "Same as template" is about 16 characters, so it may be cut short in the box if the row leaves the control little room. Check it on the screen test's layout and on the tablet; if it is cut, use a shorter label such as "As template" rather than changing the shared file.
- `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` must stay byte-identical with supernote-composition-guides (and with the copies in supernote-layer-tools, supernote-perspective-guides and supernote-tone-fill, which are the same today). This task does not edit them.

## Steps
1. `src/plan.ts`: add the choice to `BORDER_WIDTH_CHOICES` with a value that is never a width, and its label. Keep `BORDER_WIDTHS` as it is for the widths. Update the row's description if it names the widths. Tests in `__tests__/plan.test.ts`.
2. `App.tsx`: the Border width state and `widthMemory` hold either a width or the new choice. Pass it to the plans as a new field of `LineOptions` in `src/edits.ts` (for example `matchTemplate: true`), keeping `units` as the fallback width.
3. `src/edits.ts`: in `panelFrame`, `splitLines` and `cutLines`, when the field is set, choose each new black line's width by "Which width a line takes" and place it with `linePixels`. The ends still reach the old border's outer edge. The white marks at the gaps follow the rule of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], which depends on the black line's width; check the overshoot stays inside a line as thin as 3 px.
4. The Split page's preview and the main page's picture show the planned lines at their real width (they already draw each line's own width; check it).
5. The message line of the Split page states the fallback width when assumption 3 applies.
6. Add a step to [[TST-0006-One-Main-Page-On-Device]]: pick "Same as template", split a panel of the Sketchbook template with a grid of 2 by 2, Draw, and look at the new lines beside the old borders.

## Definition of Done
- [x] The Border width drop-down lists "Same as template" (or the shorter label chosen), and a screen test picks it, reads it in the box, and checks the next opening shows it again. (`__tests__/screen.test.tsx`, "the Border width drop-down": the list ends with "Same as template"; the new test picks it, reads it in the box, opens the plugin again and finds it shown and ticked. The test renderer does not lay text out, so whether the label is cut short in the box is left to the tablet.)
- [x] Unit tests: on a template with 8 px and 9 px borders at odd and even pixel positions, a Grid 2 by 2 split with the choice gives upright lines as wide as the left and right borders and level lines as wide as the top and bottom borders, on whole pixels, with the thinner width where the two differ. (`__tests__/whiteMarks.test.ts`, "Border width "Same as template"": three templates with 8 and 9 px borders starting on odd and even pixels give upright/level widths 8/8, 8/9 and 9/8 px, in pen units px x 96, with every line end on a whole number. A Cut where I tap test gives the cut the upright borders' width.)
- [x] Unit tests for each fallback: a panel with only cell-measured borders, a panel of this plugin's own 3 px lines, and the empty page; each gives the width stated in "Which width a line takes", and the Split page's message states it. (`__tests__/whiteMarks.test.ts`: cell-measured borders give 6 px. `__tests__/edits.test.ts`, "Border width "Same as template" on a panel with no template border measured to the pixel": own 3 px lines give 3 px, a panel of the user's own lines gives 6 px, the empty page gives 6 px, each with `fallbackPx`. `__tests__/plan.test.ts` fixes the text "No template border found here: new lines are 6 px."; the screen test reads it on the Split page.)
- [x] The white marks of such a split pass the tests of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] (no border stub, no white past a black line). (`__tests__/whiteMarks.test.ts`: for each of the three templates, the marks over all four borders of a Grid 2 by 2 leave no border pixel dark between the lines, notch no border that stays, and put no white past a line.)
- [x] `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are unchanged; `cmp` finds the six shared files identical with supernote-composition-guides. (2026-12-20: `cmp` silent for all six.)
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass. (2026-12-20: 24 suites, 533 passed, 0 failed; tsc exit 0; eslint exit 0.)
- [~] On the Supernote: the new step of [[TST-0006-One-Main-Page-On-Device]] has a result, and the owner judges whether the new lines match the old borders. Moved to TST-0010 step 96: the tests on the computer pass (`__tests__/selectionTools.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
Built on 2026-12-20; the tablet check is still open.

- **What the person sees.** The Border width list ends with "Same as template". With it, a split's new lines are as wide as the panel's template border, read to the pixel: upright lines take the left and right borders' width, level lines the top and bottom borders', the thinner where they differ. When the panel has no border read to the pixel, the Split page's message line says "No template border found here: new lines are N px."
- **How.** `templateWidths` in `src/edits.ts` picks the two widths from the measured frame's `exact` sides, by the rules of "Which width a line takes". `planSplitOne` passes them to `splitLines` and `cutLines`, each of which now draws upright and level lines at their own width; the lines a cut meets along the sides take the other direction's width. `gapTooNarrow` checks each gap against the width of the lines on either side of it, after the border is measured. `planSplit` returns `fallbackPx` for the first panel; `src/SplitPage.tsx` shows `templateFallbackLine` from `src/plan.ts` in its message line, after a refusal or cut message.
- **Readings chosen.** The choice's value is the string `'template'` (`SAME_AS_TEMPLATE`), and its label "Same as template" was kept, since the screen test cannot tell whether it is cut short. When the choice is on, `units` is 0.5 (576 pen units), so Merge's lines, which this task leaves alone, are 6 px wide. The message names the first selected panel's fallback only. A panel of the user's own lines (cells only, no lines of this plugin) counts as "no template border measured to the pixel" and gets 6 px.
- **Step 4.** The Split page's preview and the main page's picture already draw each line at its own `widthPx`; nothing changed there.
- **Not done.** The tablet box: TST-0006 step 11c is written and has no result yet.

## Notes
- Build after [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]: both change how a split places its lines and marks in `src/edits.ts`, and the mark rule depends on the black line's width.
- A merge's closing lines already continue a template border at its width; this task does not change Merge.
- Other plugins are named only in notes under `docs/`.
- Impact: no `REQ-*` or `ADR-*` exists. [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] lists the Border width row with widths only; this task adds the choice there when it lands. No phase gate applies.
- Risk scan: no trigger applies. No new package, path, setting or environment variable; the template's pixels are already read (TASK-0026).

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
