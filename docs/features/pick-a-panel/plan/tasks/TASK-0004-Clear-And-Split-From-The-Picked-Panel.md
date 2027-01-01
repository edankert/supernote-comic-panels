---
type: "[[task]]"
id: TASK-0004
title: "Clear and Split from the picked panel"
status: done
phase:
owner: user:owner
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "M"
due: ""
depends: ["[[TASK-0003-Shared-Files-And-Picker-Page]]"]
blocks: ["[[TASK-0005-Run-Pick-A-Panel-On-The-Supernote]]"]
related: []
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Clear and Split from the picked panel

Split and Clear work from the panel the user picked, and from the set of ticked layers. Their safety rules do not change.

## Definition of Done
- [x] Split works only on a picked panel that this plugin drew. For any other panel, the screen says so and nothing changes.
- [x] Split draws the two new panels, then removes the old four lines only after all eight new lines are found on the page. The outer edges do not move.
- [x] Clear lists the layers that hold drawing in the picked panel, with a tick and a count for each. Nothing ticked asks the user to tick a layer, and nothing is deleted.
- [x] Clear recounts before it deletes, and deletes only when the numbers match what the screen showed. Protected items stay: this plugin's borders, white strokes and lines, pictures, text, headings, links, and anything outside the panel.
- [x] Strokes that cross the border stay on Keep, and go on Remove only when the user chooses it.
- [x] Where Clear used one "Panel edges" layer, it uses the set of ticked layers. No "Panel edges" row is left.
- [x] The existing unit tests for Clear and Split still pass. They change only where the panel now comes from the picker.
- [x] `npx jest`, `npx tsc --noEmit` and eslint are clean.

## Steps
1. Change Split to take the picked panel, and refuse panels this plugin did not draw.
2. Change Clear to take the picked panel and the ticked layers.
3. Update the tests and run the checks.

## Notes
Splitting a panel that comes from the template is not in this task. It is in ROADMAP.md.

## Outcome
Split and Clear work from the picked panel. Split refuses a panel this plugin did not draw with the sentence "Comic Panels did not draw this panel, so it cannot split it", and changes nothing. The split code is unchanged: it draws the eight new lines and removes the four old ones only after all eight are found. Clear uses the picked panel's cells as its region, and the ticked layers as the edges: their ruled lines and shapes are kept and counted. The "Panel edges" row and its layer choice are gone. Clear with nothing ticked asks the user to tick a layer, and deletes nothing. The safety rules are unchanged: the recount before delete, the stop when the numbers differ, the protected items, and Keep as the default for crossing strokes. The unit tests for Clear and Split pass; the edits are listed in the change summary (the clear.test.ts and foundPanel.test.ts fixtures and calls that took an edge layer id, and the plan.test.ts rows and wall tests). A review after the first build found these faults, now fixed, each with a test that failed before the fix. Split acted on this plugin's panel even when its layer was unticked and another, larger panel was the shaded one; it now refuses. After a Clear, ‹ went back to the old picture; it now reads the page again. Checks after the review: 236 unit tests pass, tsc and eslint are clean for the plugin's code. Nothing has run on a Supernote yet.

One rule changed on purpose. Before, the borders this plugin drew were always walls for Clear. Now they are walls only when their layer is ticked, like every other line. With that layer unticked, one picked area can cover several drawn panels, and Clear then works in all of it. The shading on the picture shows the area.
