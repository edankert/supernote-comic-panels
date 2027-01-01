---
type: "[[change]]"
id: CHG-20261224-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets
title: "Panel corners have no black dot, and are slightly rounded"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Handwritten remark about the corners on a test page, 2026-12-24", "Cockpit card 376e59faa4fb, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0100-A-Border-Ends-On-The-Middle-Of-The-Border-It-Meets]]", "[[TST-0010-One-Working-Page-On-Device]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
---

# Panel corners have no black dot, and are slightly rounded

## Summary
A new border no longer leaves a black dot sticking out where it meets another border. The outer corner of a panel is now slightly rounded, by about 5 px on a 10 px border.

## Impact

- No screen changed: the plugin's pages have the same buttons and texts. What changed is the borders that Draw puts on the note.
- **Corners, the bend of an L-shaped merge and the T where a line meets a border** have nothing sticking out. The Supernote draws a line with round ends, and a new line now ends where its round end reaches the outer edge of the border it meets. When both borders are as wide, that is the middle of the met border.
- **A page drawn with 0.0.34 or earlier keeps its dots** until its borders are drawn again.
- **A white mark** (the white line that covers part of an old border) that stops at a new black line may end up to about 2 px from where it ended before.
- **A much wider line on a thin border** (24 px on 4 px) leaves two small notches beside its round end. The panel stays closed.

## Verification
- After the build, `npm test` gave 63 suites with 1889 passed and 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` reported nothing, and every shared file was `cmp`-identical with its source.
- `npm run both-ways`, 300 seeds, started after the last edit of `src/edits.ts`: 0 differences.
- Installed on the Supernote as version 0.0.35 at 14:15 on 2026-12-24. The owner has not seen a corner on the tablet yet.

## Documentation Coverage (All Types Considered)
- features: not-applicable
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
- [ ] The owner draws a page of panels with 0.0.35 and walks step 28 of TST-0010.
