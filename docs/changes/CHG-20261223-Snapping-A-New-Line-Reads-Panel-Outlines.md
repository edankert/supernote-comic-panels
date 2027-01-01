---
type: "[[change]]"
id: CHG-20261223-Snapping-A-New-Line-Reads-Panel-Outlines
title: "Adding a line with Snap on finds its panels and snapping targets on panel outlines"
status: merged
owner: agent:claude
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-22: panels are to be worked on as shapes with sides, not as pixels"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]", "[[CHG-20261223-Lines-On-Template-Panels-Are-Cut-On-Panel-Outlines]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TST-0001-Unit-Tests]]"]
---

# Adding a line with Snap on finds its panels and snapping targets on panel outlines

## Summary
Adding a line on the main page, with Snap on or off, no longer builds the walls of the page with the plan. Its panels, its snapping targets (the middle, the thirds, and the gap of a panel beside it) and the pieces selected after it come from the kept panel outlines. Where the line snaps is the same as before: the comparison of the cells way and the outlines way finds no difference in 60 random plans, where Snap is on in half of the presses. The change is not on the Supernote yet.

On the Mac, adding a line takes 2.0 ms at 1 request and 3.7 ms at 15, against 1.5 and 2.2 before, when the walls had been built for an earlier tap and were kept.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, Vertical line and Horizontal line, the tap that adds the line.** Worked out on outlines when the panels after the last step are kept.
- **Device log.** The ", N lines worked out on the cells" part of a tap's "CPTIME tap time" line also counts a new line whose panels, targets or selected pieces were found on the cells.
- The main page still builds the walls once after each press, to measure the outlines that taps read (TASK-0080).
- Moving a planned line or a border with Snap on, and every tap after a request still worked out on cells, read the cells as before. Draw, Clear's numbers and everything planned are unchanged.

## Contracts
- `src/edits.ts`: new type `SnapFacts`; `lineSnapTargets` takes it as an optional seventh argument and `snapTargets` an optional fifth. Their arithmetic and answers are unchanged.
- `src/cutOutlines.ts`: new `snapFacts` and `keptSpaceAt`.
- `src/requests.ts`: `addLine` finds its panels with `keptPanelsAt`; `selectionAfter` reads `madeOnOutlines` first.
- Draw, `src/supernote.ts`, `src/clear.ts` and the shared files are unchanged. No new dependency.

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
- snapshot: updated

## Follow-ups
- [ ] Install on the Supernote and walk [[TST-0012-Panel-Outlines-On-Device]], part B.
