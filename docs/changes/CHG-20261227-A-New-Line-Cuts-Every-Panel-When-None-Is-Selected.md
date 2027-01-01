---
type: "[[change]]"
id: CHG-20261227-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected
title: "A new line cuts every panel it crosses when none is selected"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comments on version 0.0.35, read 2026-12-27 and reviewed the same day"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A new line cuts every panel it crosses when none is selected

## Summary
With no panel selected, "Vertical line" and "Horizontal line" now cut every panel the line crosses, in one straight line. Before, the line cut only the panel under the pen. With panels selected the line cuts only those, as before.

## Impact
- **The band says which will happen** while the line button is on. With none selected: "Tap where the line should go. The line cuts every panel it crosses. To cut one panel, tap it before you press the button." With one or more: "The line cuts the selected panel." or "The line cuts the 3 selected panels."
- **The grey line at the pen** runs across every panel that will be cut. With none selected only the pen's height (level line) or side (upright line) counts, not where the pen is along the line.
- **A page with no closed panel** and nothing selected: the line cuts the area inside the margins. A pen outside that area crosses no panel.
- **A line that crosses no panel** is refused with "The line crosses no panel, so nothing was cut." The old sentence about tapping inside a panel is gone for lines.
- **Nothing is selected afterwards**, as before. A selected panel the line cannot cut is named in the band, as before.
- Border width, Border colour and Gaps with nothing selected still change only the planned lines.

## Verification
- `__tests__/lineCutsEveryPanel.test.ts` (new, on cells and on outlines), `__tests__/lineAtPen.test.ts`, `__tests__/requests.test.ts` and `__tests__/screen.test.tsx` check the cut, the refusals, the grey line and the band. `npm test` gave 67 suites with 2126 passed and 0 failed on 2026-12-27.
- `npm run both-ways` (300 seeds): 300 seeds, 0 with a difference (a first run found 186; fixed, see the task note).
- `npm run speed:tablet`: a level line with none selected 470 ms and an upright line 590 ms on the owner's page, 90 and 130 ms on the page of six panels; no earlier row got slower.
- Not installed on the Supernote yet.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated (TST-0010 step 32; steps 18, 22, 25, 28 and 30 say to tap the panel first)
- readme: updated
- risks: not-applicable

## Follow-ups
- `CLAUDE.md` still says a line cuts "the panel under the pen when none is selected". Its sentences are listed in the task note, under Outcome.
