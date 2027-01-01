---
type: "[[task]]"
id: TASK-0020
title: "Panels this plugin drew are redrawn, not covered with white marks"
status: done
phase:
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Cockpit card 3c062a377c4a, question 1, 2026-12-19"]
parent: "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"
effort: "M"
due: ""
depends: ["[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]"]
blocks: ["[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Panels this plugin drew are redrawn, not covered with white marks

When a split or a merge changes a panel whose border this plugin drew, Draw takes the old border lines off the note and draws the new panels whole. White marks stay for template panels, and for a result that cannot be drawn as plain lines. Version 0.0.8 put white marks over every old border, because the owner's answer to the card had not arrived when it was built.

> [!note] Decided — 2026-12-19, question 1 of card 3c062a377c4a
> The old lines of a panel this plugin drew are deleted and its borders drawn again. Panels of a template still get white marks. An L shape is allowed too; white marks are used for an unusual shape only where it cannot be made without them.

The other three decisions on the card match what 0.0.8 does: L shapes allowed, Clear drawing at Draw, all four ways to split.

## Definition of Done
- [x] A side of a panel counts as this plugin's own when a line with this plugin's tag (black, not a white mark) lies along it and ends at the panel's corners, so it borders no other panel. The rule is a pure function with unit tests.
- [x] Split of a panel with own sides: those lines are planned for removal, and the new panels are drawn whole on those sides, with no white mark there. A side that comes from the template or from the user's own line still gets a white mark.
- [x] Merge of panels with own facing sides: those lines are planned for removal and the merged panel's outline is drawn in their place, also when the result is an L shape. White marks are used only where the old border is not this plugin's, or where the outline cannot be drawn as plain lines.
- [x] A planned black line that a later planned change replaces is dropped from the plan, not covered with a planned white mark.
- [x] The picture on the main page and the Split page's preview show a line planned for removal as gone, and the panel finder no longer counts it as a border.
- [x] Draw removes only lines that carry this plugin's tag, found again on the page by tag and place at Draw. It removes them only after the new lines are found on the page (insert, reload, read back, then delete by the numbers of that read). When an old line is not where the plan saw it, Draw stops before anything changes, as for a changed clear count.
- [x] Undo last change brings back the lines planned for removal.
- [x] Stand-in tests cover: a split of an own panel (old four lines gone, new boxes in, no white mark), a split of a template panel (white marks as before), a merge of two own panels into a rectangle and into an L shape, new lines not found (nothing deleted), an old line moved (Draw stops).
- [x] `CLAUDE.md`, the paragraph "The plugin changes drawing the user made", and the feature note's "one way for all panels" rule say the new rule.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass; `cmp` finds the shared files identical.

## Steps
1. The rules in `src/edits.ts` with tests.
2. Draw in `src/supernote.ts` with stand-in tests.
3. The picture and the preview.
4. The notes and `CLAUDE.md`.

## Outcome
Split and Merge now take away this plugin's own border lines and draw the new borders whole. Template borders and the user's own lines keep getting white marks. `npm test`: 17 suites, 339 tests passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean. `cmp` finds the six shared files identical with supernote-composition-guides; none of them changed.

- **Lines to take away.** A planned split or merge may carry `removes`: this plugin's black lines it takes away (`OwnLine` in `src/edits.ts`). A line on the page keeps its tag, its two ends and its place in the read of the opening (`ref`). A planned black line of an earlier change is kept by its ends, and `plannedLines` leaves it out of the plan. `ownPageLines` and `pageLinesFor` in `src/plan.ts` list this plugin's black lines on the ticked layers and build the walls without some of them (`wallsForTicks` gained a `taken` set; the shared `wallsFromEntries` already had one).
- **The own-side rule.** `ownSides` is the pure rule: one of this plugin's black lines lies along the side and ends at the panel's corners, give or take 12 px (`OWN_SIDE_REACH_PX`). `ownSidesOfPanel` also drops a side where a border is still found once the line is gone, such as a template border under it.
- **Split.** `planSplitOne` and `planSplit` take an optional `PlanContext` (the walls without the plan, the changes so far, the page's own lines). An own side is moved onto its line, taken away, and drawn again whole for each new panel, with no white mark.
- **Merge.** `planMerge` takes the same context. This plugin's lines along the facing borders are taken away. The parts outside the shared stretch are drawn again, and every new black line is joined with this plugin's lines in a row with it. So two side-by-side panels become one box of four lines, and an L becomes six lines with no white mark. Four panels around a crossing become one rectangle of four lines. A facing border of the template or of the user's drawing still gets its white mark, and the closing lines are as before.
- **The finder and the picture.** `wallsWithPlan` builds the walls again without the lines taken away. `PlannedLinesView` covers each such line with white (`removed-line`) on the main page and in the Split page's preview; the preview shows the plan as it would be after the split.
- **Draw.** `drawPlan` reads the page once, recounts the clears and finds every old line by tag and ends (`findOwnLine`). It stops with the new outcome `moved` when one is missing. After the insert and the reload, it reads the page up to four times, 400 ms apart (`READ_BACK_TRIES`, `READ_BACK_WAIT_MS`), until every new line is found. Only then does it delete the old lines by their numbers in that read, and reload again. When the new lines are never found, nothing old is deleted: the report says `oldKept: 'not-found'`, the page stays open and says the old lines were left under the new ones. Only elements with this plugin's tag are deleted on this route; a test puts a user's line in the same place as an old one and it stays.
- **Undo** takes back the change, so its lines come back on the picture and as borders.
- **Notes.** `CLAUDE.md` (the paragraph about the drawing the plugin changes) and the feature note's rule, Goal, Merge, Draw and Acceptance now say the new rule; the feature note records the owner's answer as replacing the earlier assumption. The README's main-page section says it too.

Readings chosen:
- A merge does not remove every line of the merged panels. It removes the facing lines and the lines in a row with a new line, which it joins into one. Lines that already form the outline, such as the left side of a two-panel merge, stay on the note.
- A joined line takes the width of the widest old line in it; a line with no old line in it takes the Border width row.
- An own line with a template border or a user's line under it counts as not own. Split keeps it and puts white marks over the border, and Merge takes it away but still puts a white mark there.
- After Draw stops with `moved`, the plan buttons and Draw go off until the plugin is opened again, because the lines read at the opening are out of date.
- A Draw whose old lines stayed (`oldKept` set) does not close the plugin, so its sentence can be read.

Not done here: nothing has run on a Supernote ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]]). An L-shaped panel made only of template borders still cannot be split. A line of this plugin that is slanted is never treated as own.
