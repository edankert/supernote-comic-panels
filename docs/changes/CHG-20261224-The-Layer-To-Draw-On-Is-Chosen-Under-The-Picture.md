---
type: "[[change]]"
id: CHG-20261224-The-Layer-To-Draw-On-Is-Chosen-Under-The-Picture
title: "The buttons under the picture are two rows, and the layer to draw on is chosen there"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["The owner, 2026-12-23, card 63e46206c967"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0094-The-Space-Under-The-Picture-Has-Two-Rows-And-The-Layer-To-Draw-On]]", "[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The buttons under the picture are two rows, and the layer to draw on is chosen there

## Summary
Under the picture there are now two rows. The first is for the selection: Select all (Deselect all), Merge and Remove. The second holds Clear drawing, Undo and a drop-down "Draw on layer" that always shows the layer Draw will draw on. The text on the buttons is 22 again; the fifth button had cut it to 16. The Layer row has left Page set-up, so the layer is chosen in one place.

## Impact
- **The rows (`App.tsx`).** Row 1 has three equal buttons. Row 2 shares its width 5 to 2 to 8 between Clear drawing, Undo and the layer control. Every button is 52 tall, the height of the drop-down's control. Nothing about what the buttons do has changed.
- **The layer control.** It is the shared `DropDown`, unchanged, with the words "Draw on layer" in small type above it. It offers what the Layer row offered and sets the same `layerPick`; what Draw receives is the same. The list opens upward over the picture when it does not fit under the control, and downward over the message line when it does.
- **The picture is a little smaller.** The two rows (146 units) and the room kept for five lines of warnings (148) need more than the space under the picture had. At a window of 1024 x 1365 the picture goes from 644 x 859 to 597 x 796. At 1404 x 1872 it goes from 1024 x 1365 to 978 x 1304. The rows are as wide as the picture. The column on the right, the message line and Draw keep their places. The size is worked out from the window, so nothing moves when the selection changes.
- **Page set-up (`src/PageSetUp.tsx`, `src/plan.ts`).** It has Margins, Panel layers and Draw as. Its summary on the working page shows only what Draw makes, such as "Template", since `pageSetupSummary` takes one argument. `ROW_NAMES.layer` is now "Draw on layer".
- **Tests.** `__tests__/screen.test.tsx` checks the two rows and what is in each, the control and its list, the layer Draw receives, Page set-up without a Layer row, and the layout at 1024 x 1365 and 1404 x 1872 with nothing cut off or overlapping.

## Verification
- See [[TASK-0094-The-Space-Under-The-Picture-Has-Two-Rows-And-The-Layer-To-Draw-On]], "Outcome", for the counts.
- On the tablet: [[TST-0010-One-Working-Page-On-Device]], steps 8, 19, 24, 26 and 27. Nobody has seen this on a Supernote yet.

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
