---
type: "[[change]]"
id: CHG-20261223-The-Line-To-Add-Follows-The-Pen
title: "The line to add shows at the pen at once and is cut when the pen lifts"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-23, after trying version 0.0.17; his words are quoted in TASK-0086."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0086-The-Line-To-Add-Follows-The-Pen-And-Is-Cut-When-The-Pen-Lifts]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The line to add shows at the pen at once and is cut when the pen lifts

## Summary
With "Vertical line" or "Horizontal line" black, a grey dashed line now shows the moment the pen touches the picture, follows the pen while it stays down, and is planned once when the pen lifts. Before, nothing showed until the cut was worked out, 3 to 10 seconds after the lift on the tablet. A dragged grip now leaves the black dashed line at the old place and shows the new place as a grey line, painted at most once every 60 ms.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, picture, adding a line.** Pen down shows a grey dashed line across the panels the line would cut: the selected panels it crosses, or the panel under the pen. It follows the pen, moves to the panel the pen is over, and with Snap on sits where Snap will put it. On the lift it stays while the message line says "Working it out…", and the planned line lands where it was. A quick tap works as before. A pen lifted off the picture adds nothing and says "No panel was found there. Tap inside a panel."
- **Main page, picture, dragging a grip.** The black dashed line stays at the old place and a grey dashed line shows the new place. An end grip's grey line shows Snap's angle. The middle grip's grey line shows the pen's place; Snap moves the line on the lift, as before.
- **Main page, line buttons.** On a page with nothing planned, turning a line button black now measures the page's panels once, right after the button shows. The first line needed that work at the lift anyway.
- **Device log.** A new line `CPTIME pen line: N paints in M ms` is written at each lift of the pen while a line is added.

## Verification
- `__tests__/lineAtPen.test.ts`: where the line shows and how far it runs, with Snap on and off and with a selection; the line planned at the lift lies where it showed, on random pen places; no planning, no walls painted and no panel filled while the pen moves.
- `__tests__/screen.test.tsx`: pen down shows the line, moves repaint at most once in 60 ms, the lift plans once and shows "Working it out…" first, a quick tap, a lift off the picture, Snap, and a grip drag with nothing worked out until the lift.
- Not yet tried on the Supernote: step 22 of [[TST-0010-One-Working-Page-On-Device]].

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
- [ ] The owner tries it on the Supernote.
- [ ] The middle grip's grey line could show where Snap puts it once the snapping targets of a planned line or a border are kept with the outlines.
