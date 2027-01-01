---
type: "[[change]]"
id: CHG-20261227-A-Single-Side-Of-A-Panel-Can-Be-Taken-Off-And-Put-Back
title: "A single side of a panel can be taken off and put back"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten remarks on version 0.0.35, read 2026-12-27, comment 10"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A single side of a panel can be taken off and put back

## Summary
The toolbar has four new buttons, Top, Right, Bottom and Left, beside Border off. Each one takes that side of the selected panels off, or puts it back. Before, only all four sides could go at once, and a selected outer border could not be taken off at all.

## Impact
- **Buttons:** black means every selected panel has that side. A tap on a black one takes it off all of them, and a tap on a white one puts it on every panel that lacks it, in the Border width and Border colour of the column. Border off is black while the selected panels have no borders, and a tap then brings all four back.
- **Border width and Border colour:** a pick changes only the sides a panel has. A place with no borders gets all four back.
- **Slanted sides:** after a side button on such a panel the band says it cannot be tapped while a side of it is off, and that Undo puts it back.
- **Drawings:** a straight part of a drawing shorter than a quarter of the page's width does not cut a place or a panel down.
- **No panel selected:** the four buttons are grey. With an outer border selected, the button of its side takes that border off.
- **A panel with one to three sides off** is still found by a tap, now and after the plugin is closed and opened. On an open side it ends one gap from the panel beside it, or at the margin.
- **Unchanged:** the device calls and the safety steps of Draw.
- **Limits:** an L shape leaves the buttons grey. A side shared with no gap stays. Select all, a line with no panel selected, Merge and Clear drawing leave a panel with a side off out. A panel with a slanted side cannot be tapped again while a side of it is off. Moving a planned line after a side was taken off takes about 1.1 s on the tablet, by calculation.

## Verification
- `__tests__/sides.test.ts`, `__tests__/screen.test.tsx` and `__tests__/pressWork.test.ts`; `npm run both-ways` with 300 plans, which now presses these buttons too.
- Not installed on the Supernote yet. The owner walks step 35 of TST-0010 after the next install.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: not-applicable

## Follow-ups
- [ ] The owner walks step 35 of TST-0010 after the next install.
- [ ] The sentences of CLAUDE.md that must change are written in the Outcome of TASK-0109.
