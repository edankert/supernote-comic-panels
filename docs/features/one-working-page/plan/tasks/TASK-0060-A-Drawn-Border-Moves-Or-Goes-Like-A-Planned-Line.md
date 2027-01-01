---
type: "[[task]]"
id: TASK-0060
title: "A drawn border can be tapped, moved and removed"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on several panels selected at once", "Chat, 2026-12-22, on what Draw makes final, 3 px borders and the shared rules", "Chat, 2026-12-22, on a full review of how panels are made and edited", "Chat, 2026-12-22, on TASK-0058, white marks and slanted template borders"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]]", "[[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]"]
blocks: []
related: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A drawn border can be tapped, moved and removed

After this task, a border that is already on the page can be selected, moved and removed the way a planned line can, right after Draw and on every later opening. The rules exist ([[TASK-0041-Move-Border-With-The-Panel-Across-Following]] and the tasks beside it): `planMoveBorder` moves a border and the panel across the gap follows, `planRemove` takes borders off, and `planToEdge` runs a side out to the page's edge. This task finds the border under a tap and joins the three.

## The rules
- **Finding it.** A tap within reach of a border, or in the gap between two facing borders, selects that stretch: the gap between the two panels, shown as one line down its middle. An outer border with no panel across is selected alone.
- **Moving it** goes through `planMoveBorder`, with `snapMove`. Its refusals stay, including a panel across that is longer or shorter than the side.
- **Slanting it.** `planMoveBorder` refuses a slanted side and cannot tilt a straight one. When the two panels together have four straight sides, a change of slant, or a move of a slanted gap, is planned as a merge of the two panels and one new line (`planMerge`, then the line of [[TASK-0057-A-Line-Runs-Across-Every-Selected-Panel]]), as one change. It does not matter who drew the facing borders: a line of this plugin is taken away, and any other border gets a white mark ([[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]). Otherwise the end grips are left out and the message line says why.
- **Edge snap.** An outer border moved to within 24 px of the page's edge goes to the edge, by `planToEdge`. This replaces "To page edge" as a change of its own.
- **Removing it.** Remove with a border selected takes that border off: between two panels it is the merge of the two; an outer border goes as in `planRemove`, that side only.
- The Draw safety rules in `CLAUDE.md` stay word for word.

## Decided
- **A border of the template, or of the user's own drawing on a ticked layer, can be tapped, moved and removed too,** by covering it in white (decided 2026-12-22). Borders of a template follow the same rules as borders on any ticked layer.
- With Draw as on "Template", this plugin's lines become the background, so without this nothing could be moved on the next opening. The white marks are then baked into the new template ([[FEAT-0007-Panels-Become-The-Page-Template]], Scope). They stay on a layer only with "Lines on a layer".

## Assumptions the owner can overrule
- One stretch moves at a time. A line drawn through several panels moves whole while it is planned; after Draw, each stretch between two panels moves on its own.
- An outer border with no panel across it can be taken off alone, which leaves the panel open on that side; the panel is then no longer found as a panel.

## Defect to fix here
**The neighbour of a panel can be left open.** Two panels share one border with no gap, and their top or bottom border runs on as one border of the template or of the user's own drawing. Move border (when the panel gets smaller), To page edge and Border style then put white on part of the neighbour's border too. It happens beside an upright shared border as well as a slanted one, so the slant is not the cause. It was found while building [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]] and is fixed here, because this task rebuilds these rules.

## Also to do here
- **Moving the slanted side itself is still refused** (`MOVE_SLANTED_SIDE_MESSAGE` in `src/plan.ts`). This task lifts that refusal, by the slanting rule above.
- **A corner can sit about 2 px off.** A user's level or upright line is measured on the 4 px cells. Where it meets a slanted line of the user's own, the corner can lie up to 2 px along the slant from the drawn one. The slanted line's own ends are exact.

## Definition of Done
- [x] Unit tests in `__tests__/edits.test.ts`: a point on either facing border and one in the gap give the same stretch; a point far inside a panel gives none.
- [x] Unit tests: a move by the grip gives the same change as `planMoveBorder`; an outer border 20 px from the edge gives the change of `planToEdge`, and 30 px does not.
- [x] Unit tests: changing the slant of a gap between two panels this plugin drew takes the old lines away and leaves one slanted gap; a slanted gap moves 40 px and keeps its slant and width; on a template gap both work the same, with white marks over the old borders and nothing deleted; two panels that do not have four straight sides together refuse the slant with its sentence.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts` for a moved slanted gap, once with this plugin's lines and once with template borders: no black pixel of the old borders, closed corners.
- [x] Unit tests: Remove on a gap and on an outer border; a later planned cut follows a moved drawn border.
- [x] Unit tests for the defect below: with two panels that share a border with no gap, and a top or bottom border of the template (and, in a second test, of the user's own drawing) running on across both, Move border (the panel getting smaller), `planToEdge` and `planStyle` on one panel put no white on the neighbour's part of that border. One case has an upright shared border and one a slanted one.
- [x] A `CPTIME` log line per change of this kind, with what it takes away and draws.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Outcome

A border that is on the page can now be held, moved, slanted and removed by the same functions as a planned line. It works for a border of this plugin, of the template and of the user's own drawing on a ticked layer. No page uses it yet: [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] adds the tap, the grips and the buttons. Nothing was tried on the Supernote.

**What TASK-0064 calls, all in `src/requests.ts`:**
- `heldLineAt(plan, point, 24)` gives the line under a tap, planned or on the page, or null. Keep its `ref`, and use `heldLine(plan, ref)` for where it lies now.
- `changeLine(plan, {line: ref, ...})` moves or slants it. In `App.tsx` this is `moveLine`. Keep the `line` of the answer: a border gets another name at its first move. Moved to the page edge, a border is no longer held (`heldLine` gives null), and Undo brings it back.
- `whyNoSlant(plan, ref)` gives '' or the sentence that says why the end grips are left out.
- `removeHeld(plan, ref, options)` takes a held line or border away. After it, log `borderWorkLine(answer)`; `moveLine` does this already for a move.

**Choices made here:**
- A new slant is one request, one Undo and one change on the "Planned:" line. In the plan it is two changes in a row, the merge and then the line, because Draw puts the white marks in before the black lines within one change. The kinds of planned change and Draw's safety rules did not change.
- Move border on the Edit page still refuses a slanted side. The refusal is lifted for a held border.
- The edge snap also works with Snap off, and only when the border moves towards the edge.
- Two panels that share one border with no gap can get a slanted border too.

**Still refused:** the end grips of an outer border, any move of a slanted outer border, a slant when the two panels together do not have four straight sides, and a move when the panel across is longer or shorter. A border on which a cut planned earlier ends counts as the last one.

**Defects fixed:** the neighbour that was left open, the corner about 2 px off (a level or upright line of the user is now measured to the pixel), and one found here: Merge after Move border on a template could plan nothing, because it looked for the facing borders at the end of the stretch instead of its middle.

**Pixels:** for a slanted gap moved 40 px either way and given another slant, no pixel of the old borders is left and all corners are closed. White goes 5 px past an old template border. A new slanted line can stand up to 3 px past the border it ends on, at its corner.

## Notes
- Files: `src/edits.ts`, the requests file, `src/plan.ts` (sentences), tests.
- The Edit page was reported as not working on 2026-12-22, and no cause is on record. The rules under it are used again here. If the walk shows a move or a removal that goes wrong, look in the rule, not only in the screen.
- White marks over moved borders add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]. No other trigger of the risk scan applies.
