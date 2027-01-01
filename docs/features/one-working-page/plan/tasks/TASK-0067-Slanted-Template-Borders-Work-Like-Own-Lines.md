---
type: "[[task]]"
id: TASK-0067
title: "Slanted template borders behave like the plugin's own slanted lines"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on TASK-0058, white marks and slanted template borders"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]"]
blocks: ["[[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]"]
related: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Slanted template borders behave like the plugin's own slanted lines

After this task, a panel with a slanted side can be cut and merged whoever drew that side: this plugin, the page's template, or the user on a ticked layer. Today it is refused unless this plugin drew the side ([[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]). The principle, decided 2026-12-22: a template's panels and lines follow the same rules as those on any ticked layer.

This task is rules only. Moving such a border comes with [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]], which builds on it.

## Today
- `fourSidedPanel` in `src/edits.ts` takes a slanted side only from this plugin's lines. Any other slanted side gives the problem 'not-own', and the user reads `SLANTED_NOT_OWN_MESSAGE`: "This panel has a slanted side that Comic Panels did not draw, so it cannot be split or merged."
- White marks (white straight lines over an old border) are laid only along level and upright borders (`markAlong`, `coverStretch`).
- `planRemove` skips a slanted side that is not this plugin's line.

## The rules
- **Finding the side.** A slanted straight line of the user's own gives its ends and width exactly, as this plugin's lines do. A slanted template border is measured from the template's pixels: its middle line, its two ends and its width.
- **When it cannot be measured** as one straight border of even width, the panel is refused with a sentence and nothing is planned. A curved or ragged side is such a case.
- **Cut.** The old slanted border gets one white mark along its slant, over its whole length. The side is then drawn again in one piece per new panel, as for an own side. Nothing is deleted.
- **Merge across a slanted gap.** Each of the two facing borders goes in its own way: a line of this plugin is taken away, any other border gets a white mark. The outline of the joined panel is drawn as today.
- **Remove and Border style** treat the side the same way: Remove covers it, and Border style covers it and draws it again.
- **The ends of the mark.** The Supernote draws a white line with round ends. The mark must clear the old border up to the corner without biting into a border that stays. Where one mark cannot do both, a second short mark clears the wedge, as a slanted cut does today ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]).
- **Order.** White marks go in before the new border lines, as today.
- Draw's safety rules do not change: it deletes only lines with this plugin's tag, never the user's line.
- With Draw as on "Template", the white marks are baked into the new template, so the old border is really gone there ([[FEAT-0007-Panels-Become-The-Page-Template]], Scope).

## Open question for the owner
**Steep slants in a template are not seen at all, and rules in `src/edits.ts` cannot change that.** The template reader keeps only ink that runs at least 48 px level or upright ([[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]). A slanted border has shorter runs the steeper it is, so it drops out before the panel search. The panels on its two sides are then found as one.

Measured on 2026-12-22 with `templateWallPixels` on drawn lines, in whole degrees off level:

| Border width | Still found up to | Lost from |
| --- | --- | --- |
| 4 px | 4° | 5° |
| 8 px | 9° | 10° |
| 12 px | 14° | 15° |

- **It reaches this plugin's own panels too.** Draw as "Template" turns a slanted cut into template ink. A cut at 15°, 30° or 45° (the angles Snap offers) with an 8 px border is not found on the next opening.
- **The choice:** let the template reader keep slanted borders too, or accept that only slight slants work. Keeping them is recommended, because the principle above asks for it.
- **What keeping them costs:** a change to the shared `src/pixels.ts` and to `InkCells.kt`, the same change in supernote-composition-guides and supernote-perspective-guides, and a new check that ruled, dotted and grid pages still count as empty. That is a task of its own, not opened yet.
- This task can be built before the answer. It then works for the user's own slanted lines at any angle, and for template borders within the table.

## Assumptions the owner can overrule
- The whole slanted border is covered and drawn again, not only the part where the new gap opens. The new line then hides small errors in the measured slant. It takes the Border width and Border colour of the page, as an own side does.
- A slanted line of the user's own counts from 4 px wide, like any straight line on a layer ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]). A freehand stroke is still never a border.
- A panel with more than four sides is still refused for a cut.

## Definition of Done
- [x] Unit tests in `__tests__/edits.test.ts`: a panel with a slanted template side, and one with a slanted line of the user's own, each give a four-sided frame. The slanted side's ends lie within 1 px of the drawn ones, and its width is right.
- [x] Unit tests: one line, Grid 2 across and a merge across the slanted gap plan the same border lines as when this plugin drew the side. They plan white marks where that case takes lines away, and nothing of the template or the user is in `removes`.
- [x] Unit tests: a merge with one own and one template border at the gap takes the first away and covers the second. Remove and Border style work on the side too.
- [x] Unit tests: a curved or ragged side is refused with its sentence and plans nothing. The tests that expect a refusal for a slanted line of the user's own now expect the cut.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts` for a white mark along a slant: at 3° and 8° on a template border 8 px wide with grey edges, and at 15°, 30° and 45° on a line of the user's own. No pixel of the old border shows outside the new lines, no border that stays has a notch, and the corners are closed.
- [x] `SLANTED_NOT_OWN_MESSAGE` no longer says that Comic Panels must have drawn the side; its text names what could not be measured.
- [x] The `CPTIME` lines of a split and a merge count slanted white marks.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `src/edits.ts`, `src/plan.ts` (sentences), tests. `src/geometry.ts`, `src/panels.ts` and `src/pixels.ts` are shared and stay as they are; put new geometry in `src/edits.ts`.
- White marks along a slant add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]: they are the hardest to land on the old border's pixels. No other trigger of the risk scan applies.

## Outcome
A panel with a slanted side can now be cut, merged, removed and restyled whoever drew that side: this plugin, the template, or the user with a straight line on a ticked layer. Not yet run on the Supernote.

- **A slanted border of the template or the user is covered, never deleted.** One white mark lies along the slant, and short ones clear what its round ends leave beside a border that stays. The new pieces are drawn over it. Draw uses the same kinds of planned change as before.
- **Move border and To page edge** work on the level and upright sides of such a panel. The slanted side itself still does not move ([[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]]).
- **One line across two panels that share a slanted border** now follows the same rule as for a level or upright one. The old code skipped that check on slanted sides, and that no longer held. The border opens only when the line cuts both panels; otherwise it stays whole.
- **Two faults in the old slanted-side search are fixed.** Lines near 45° could be taken for the wrong side, and lines 9 px or wider were not recognised as a side. Both also hit this plugin's own lines.

### Old border left, and white past it
Measured pixel by pixel on a drawn page, for a grid split, a split into two rows and a merge. The panels had a 48 px gap (slant leaning right) or one shared border (leaning left); 24 px was tested as a shared border, both ways. No old pixel stays uncovered and no border that stays has a notch in any row of this table.

| Slant | Border | Old pixels left | White past the border | Same, beside a corner |
| --- | --- | --- | --- | --- |
| 3° | template, 8 px, grey edges | 0 | 4.5 px | 4.5 px |
| 8° | template, 8 px, grey edges | 0 | 4.3 px | 4.3 px |
| 15° | user, 4 / 6 / 9 / 24 px | 0 | 4.6 / 4.7 / 4.4 / 5.0 px | 4.6 / 4.7 / 4.4 / 7.4 px |
| 30° | user, 4 / 6 / 9 / 24 px | 0 | 5.0 / 4.9 / 4.4 / 4.6 px | 5.0 / 4.9 / 6.3 / 11.5 px |
| 45° | user, 4 / 6 / 9 / 24 px | 0 | 4.4 / 4.1 / 4.7 / 4.3 px | 5.1 / 5.5 / 6.1 / 9.9 px |

The tests cover these five angles only. The check that corners are closed is in the tests at 8° (template) and 45° (user).

### Limits
- A user's level or upright line is still measured on the 4 px cells, so the corner where it meets a slanted line can lie up to 2 px along the slant from the drawn one. The slanted line's own ends are exact. In the template case the corners lie within 1 px.
- The test for the measured template slant is in `__tests__/whiteMarks.test.ts`, because the pages in `__tests__/edits.test.ts` have no template pixels.
- Steep template slants are still not seen; see "Open question for the owner".
- **Found, not fixed: the neighbour can be left open on the Edit page.** Two panels share one border with no gap, and their top or bottom border runs on as one border of the template or the user. Move border (when the panel gets smaller), To page edge and Border style then put white on the neighbour's part of that border as well. It happens beside an upright shared border too, so it is not a fault of the slant. [[TASK-0060-A-Drawn-Border-Moves-Or-Goes-Like-A-Planned-Line]] must fix it ("Defect to fix here").

### Readings chosen
- A side is slanted when it rises more than 4 px from end to end.
- A gap with a slanted border on one side only, not drawn by this plugin, is refused for a merge: "These panels cannot be merged. The gap between them is slanted on one side only."
- Remove leaves a slanted border that two panels share with no gap, and says so, as it does for a level one.
- When two slanted borders in a row are merged and one is not this plugin's, both stay and a black line closes the gap between them.
- A user's line that runs on far past the corner keeps the part outside the panel.

Tests: `npm test` gives 31 suites and 897 tests, all passing (45 new). `npx tsc --noEmit` and eslint are clean, and the six shared files are identical.
