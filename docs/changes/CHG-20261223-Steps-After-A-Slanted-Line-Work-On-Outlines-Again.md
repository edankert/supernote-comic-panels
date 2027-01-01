---
type: "[[change]]"
id: CHG-20261223-Steps-After-A-Slanted-Line-Work-On-Outlines-Again
title: "Steps after a slanted line are worked out on panel outlines again"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23, the tablet log of 0.0.20 (CPTIME lines from 14:50 to 15:01)."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# Steps after a slanted line are worked out on panel outlines again

## Summary
A line added after a slanted line now shows in about 2.2 s on the tablet instead of about 2.9 s, and the work after it drops from about 1.8 s to about 0.3 s (predicted from `npm run speed:tablet`, 15 times its figures). What is planned does not change. Before, one step that had to be worked out on the cells (the page's 4 px grid), such as a slanted line, sent every later step to the cells as well. Now the panel outlines are measured once from that step's walls and kept, and the next step is worked out on outlines again.

## Impact
- **Main page.** Nothing looks different. Each press after a slanted line, a Border width or colour pick, or any other step still worked out on the cells answers sooner.
- **Measuring once.** The step on the cells pays for the measuring, once, in the work after the press shows: its panels near the lines it changed are found on its walls and measured as a split measures them. On the owner's session of 0.0.20 this is 4 panels after the slanted line and 7 after the Border width pick, about 85 ms and 77 ms here, so about 1.3 s and 1.2 s on the tablet. The questions the page asks before it shows (whether the page is new, the selection after a pick) ask the cells while the panels are not measured yet, so the measuring does not hold up the picture.
- **Slower after a Merge.** After a Merge on the page of six rectangles, the work once the press shows grew from 43 to 83 ms here (about 0.6 s more on the tablet), because the panels are measured from the walls and then their sides again for the outlines. The press after it is then worked out on outlines instead of on the cells.
- **Names of panels.** A panel the step on the cells made is named by its piece; a panel whose cells did not change keeps its name. Any other panel asks the cells for its name, as before.
- **Two cases the cells answer.** A tap in a space of 64 cells or fewer that two border lines' ends close off from the gutter is answered on the cells: on the 4 px grid such a space is a panel, between the pixels it is not (TASK-0081, seed 1054). A panel measured after a step on the cells whose name the outlines cannot tell (`unnamed`) is named and selected on the cells (seed 1016).
- **A fix found on the way.** A panel kept unchanged beside a panel a cut on outlines changed is now measured again for the outlines, as a panel beside a removed one already was: whether its border is shared may have changed (seed 1031).
- **Code.** `stateOnWalls` in `src/cutOutlines.ts` builds the kept outlines from a step's walls; `measuredAfter` in `src/requests.ts` calls it when the state after a step is first asked for. `measureCounts().fromCells` counts the panels measured this way, and `npm run speed:tablet` shows it as "measured from the cells".

## Verification
- `npm test`; `__tests__/linesOnOutlines.test.ts` adds a level and an upright line after a slanted line, compares both ways and counts one step on the cells and two panels measured from its walls.
- `npm run both-ways` with its 300 seeds: the comparison of the two ways, with `ALLOWED_DIFFERENCES` empty. The full `npm run both-ways` of 300 seeds on this code passed: 0 seeds with a difference, 18 tests passed, in 2154 s.
- Not yet tried on the Supernote: [[TST-0012-Panel-Outlines-On-Device]].

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner tries a line after a slanted line on the Supernote and reads its CPTIME line.
