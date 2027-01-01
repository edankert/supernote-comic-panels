---
type: "[[change]]"
id: CHG-20261219-Border-Width-Picks-From-A-Drop-Down
title: "Border width picks from a drop-down"
status: merged
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19, about the new drop-down", "Cockpit card d723703dcf71, 2026-12-19"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0001-Comic-Panels-First-Version]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0015-Border-Width-Picks-From-A-Drop-Down]]"]
---

# Border width picks from a drop-down

## Summary
The Border width row now opens a list in place, and the page titled "Border width" is gone. Before, a tap on the row opened a page that held only the list of widths, so choosing one cost a page change there and back. Version 0.0.7 has it and was copied to `MyStyle` on 2026-12-19 at 13:34. The owner has not tried it on the tablet.

## Impact
- **The row.** Border width shows the chosen width in a box with ▾ at the right of the row. The name and the description stay.
- **The list.** A tap opens every width over the page, with a tick on the current one. It opens below the box, or above it when there is no room, and scrolls when it is longer than the screen. A pick sets the width and closes the list. A tap anywhere else closes it and changes nothing.
- **Nothing else on the screen changes.** Layout and Layer keep their own pages.
- **Where the code is.** `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are copies, byte for byte, of the files in supernote-composition-guides (its TASK-0025). The file imports only `react` and `react-native`. `App.tsx` wraps the screen in the drop-down's host, and `src/plan.ts` has `BORDER_WIDTH_CHOICES`.
- **The draw is unchanged.** The width picked is the one the draw uses and the one remembered, as before.

## Checks run on 2026-12-19
- `npx jest`: 16 suites, 289 passed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- `cmp` finds `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` the same in both repos.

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
- [ ] The owner looks at the Border width row and its list on the tablet, in step 17 of TST-0002. TASK-0015 stays `doing` until that step has a result.
