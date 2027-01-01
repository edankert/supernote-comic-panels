---
type: "[[change]]"
id: CHG-20261219-Own-Panels-Are-Redrawn
title: "Panels this plugin drew are redrawn, not covered with white marks"
status: merged
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Cockpit card 3c062a377c4a, question 1, 2026-12-19"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]", "[[CHG-20261219-One-Main-Page-With-Split-And-Merge]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
---

# Panels this plugin drew are redrawn, not covered with white marks

## Summary
When you split or merge a panel that this plugin drew, Draw now takes the old border lines off the note and draws the new panels whole, so no old line lies under the new ones. Panels that come from the template, and lines you drew yourself, still get white marks over their borders. Version 0.0.9 has this and is in `MyStyle` on the Supernote, replacing 0.0.8, which was never walked. This is a separate note from [[CHG-20261219-One-Main-Page-With-Split-And-Merge]] because it reverses one rule that note states: that Split and Merge delete nothing.

## Impact
No screen changed: the main page and the Split page look as before. What differs is what they plan and what Draw does.
- **What the user sees.** A planned line that Draw will take away shows as gone on the main page and in the Split page's preview. The panel finder no longer counts it as a border, so a tap picks the new panel.
- **Split.** The old four lines of an own panel are taken away and each new panel is drawn whole, with no white mark on those sides.
- **Merge.** The facing lines of own panels are taken away and the merged outline is drawn in black, also for an L shape. White marks are used only where the old border is not this plugin's, or where the outline cannot be drawn as plain lines.
- **Draw.** It finds each old line again by tag and ends. If one is not where the plan saw it, it stops before anything changes. Then it inserts the new lines, reloads, and reads the page up to four times, 400 ms apart, until every new line is found. Only then does it delete the old lines, by the numbers of that read. If the new lines are never found, nothing old is deleted and the page says the old lines were left under the new ones.
- **What is never deleted.** Only elements with this plugin's tag, black, not white marks. A line of the user's in the same place stays, and so do template borders.
- **Undo last change** brings the planned lines back, as before. Draw's deletion cannot be undone, and still empties the note's undo list.
- **Where the code is.** `src/edits.ts` (`ownSides`, `removes`), `src/plan.ts` (`ownPageLines`, `wallsForTicks`), `src/supernote.ts` (`drawPlan`, `findOwnLine`), `src/PlannedLines.tsx`. The six shared files are unchanged.
- **Documents.** `CLAUDE.md`, the README and FEAT-0004 state the new rule. [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]] and [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]] say that Draw deletes this plugin's own lines again.

## Checks run on 2026-12-19
- `npm test`: 17 suites, 339 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- `cmp` finds the six shared files identical with supernote-composition-guides.
- `npm run install:device` copied version 0.0.9 to `MyStyle`. Nothing has been walked on the tablet.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner selects the 0.0.9 package and walks [[TST-0006-One-Main-Page-On-Device]], then [[TST-0004-Template-Read-Natively-On-Device]] ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]]).
- [ ] The read-back may need more than four tries on the device, or the delete may shift numbers differently than assumed ([[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]).
- [ ] [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]] is back as `backlog` in the parking lot and needs rewriting before the undo feature is built.
