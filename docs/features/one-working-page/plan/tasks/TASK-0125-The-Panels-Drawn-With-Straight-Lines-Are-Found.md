---
type: "[[task]]"
id: TASK-0125
title: "The panels drawn with straight lines are found"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["Chat, 2026-12-28, on 0.0.39"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]", "[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The panels drawn with straight lines are found

After this task, a page whose panels are split by straight lines the user drew opens with those panels. In 0.0.39 the plugin saw four wide panels where the owner's page has seven, until Main Layer is ticked under Panel layers.

## What was seen, 2026-12-28
- The template "a5 Panels - 4 - 4 Rows" has four rows. The owner had split two of them with six upright straight lines on Main Layer: x 779 and 809, 1308 and 1340 in the second row, 596 and 632 in the third. They are black, about 10 px wide, carry no tag of this plugin and run from border to border.
- The opening measured 4 panels. Only the template and layers with this plugin's lines start ticked under Panel layers ([[TASK-0055-Panel-Layers-Start-On-Template-And-Own-Lines]]), so Main Layer was not read.
- The owner then added the same cuts again, a few pixels beside the old ones. Moving the new lines made the old ones show.

## What changes
- A layer also starts ticked when it holds a straight line the user drew that is a border: at least 4 px wide, not white, with no plugin's tag, and running from one border to another so that it splits a panel. Freehand strokes never count, as now.
- Straight lines that split nothing tick no layer: thin guide lines, a line that ends in the middle of a panel, an underline.
- A layer the user unticked stays unticked while the plugin runs, as now.
- The band or the row Panel layers shows which layers are read, as now. Nothing on the page changes at opening.

## Assumption
The report does not say which panels were missed. The six lines on Main Layer are the only borders on the page the plugin did not read, so they are taken to be the ones.

## Definition of Done
- [x] Failing tests first, with the lines of the owner's page: seven panels at opening, not four. Evidence: the screen test "TASK-0125" in `__tests__/screen.test.tsx` failed before the change (it found only Background Layer ticked); Select all counts 7 panels on a page built from the numbers above.
- [x] Tests: 2 px guides, a line that stops inside a panel, freehand strokes, lines of another plugin and a layer unticked by hand tick nothing. Evidence: `__tests__/lineTicks.test.ts` (15 tests) and the screen test (unticked by hand).
- [x] Opening gets no slower than the figures in this note, before and after. Evidence: the "open" rows of `npm run speed:tablet` are the same before and after (they do not include this step); the new step alone took about 1 ms for six lines and about 4 ms for 36 on the Mac with `node --jitless`, so about 15 and 60 ms on the tablet.
- [x] README, help, one step in [[TST-0010-One-Working-Page-On-Device]] and the change note say it. The sentences of `CLAUDE.md` are written here. Evidence: README, the help topic "Panel Layers and Draw on Layer", step 42 of TST-0010, `CHG-20261228-No-White-Strip-And-The-Users-Straight-Lines-Are-Found`.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass. Evidence: see the Outcome of [[TASK-0124-No-White-Strip-Shows-Inside-A-Panel]].
- [x] The owner opens the plugin on such a page and sees seven panels.

## Outcome, 2026-12-28
A page whose panels you split with your own straight lines now opens with those panels.

- **What counts** (`borderLineLayers` in `src/plan.ts`): a straight line, not white, with no plugin's tag, at least 4 px wide, whose two ends meet a border (up to 60 px of overshoot, up to 12 px short) and which has open space on both sides for at least 64 px. A line that ends on another such line counts too.
- **When:** after the layers are read and the template's walls are known. No panel is looked for until then, so the page never shows four panels first.
- **The narrow strips between a pair of lines** (12 to 16 px of open page on the cells) are no panels: Select all leaves them out (`src/selectAll.ts`), as a line with none selected already did. A tap right on a strip still selects it, which was so before when Main Layer was ticked by hand.
- **Unticked by hand:** remembered by layer name while the plugin runs. After "Start again" on a page, its own ticks stay as they are.

Sentence for `CLAUDE.md`: "Panel layers also start ticked for a layer with a straight line of the user's that splits a panel (`borderLineLayers` in `src/plan.ts`); a layer unticked by hand stays unticked while the plugin runs."

## Seen on the Supernote, 2026-12-28, 0.0.44
On a new copy of the page with rows split by the owner's own straight lines, the plugin shows all seven panels at opening, with no setting changed. Passed.
