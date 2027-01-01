---
type: "[[change]]"
id: CHG-20261224-Every-Page-Has-The-New-Title-Bar-And-Message-Band
title: "Every page has the new title bar, one place for messages and larger rows"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["The owner, 2026-12-24, handwritten on a page after trying version 0.0.32", "The owner, 2026-12-24, card 0c3222b9656d"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# Every page has the new title bar, one place for messages and larger rows

## Summary
Every page of the plugin now looks like the Supernote's own Sticker plugin. On the working page "Cancel" and "Draw" stand in a black bar at the top, and every message stands in a white band right under it.

## Impact
- **Working page:** "Cancel" is at the left of the black bar, "Comic Panels" in the middle and "Draw" at the right. The ✕ and the wide Draw button at the foot are gone.
- **After a Draw that changed the note** and left the page open, the word at the left is "Close".
- **While Draw runs** the title says "Drawing…", "Cancel" and "Draw" are grey and take no tap, and the band shows the step and the progress squares.
- **The other pages** (Page set-up, Panel layers, Layout, Template, Clear drawing) have a white bar with a black ‹.
- **Panel layers** uses the full width. Each row is one layer with a square tick box, and a tap anywhere on the row ticks it.
- **Text, lines and margins** have the sizes the other plugins use.
- What Draw does to the note has not changed.

## Verification
- `__tests__/screen.test.tsx` checks the bar, the band and the layout of every page at 1024 x 1365 and 1404 x 1872; `__tests__/sizes.test.ts` checks the text sizes and lines.
- After this change and the two made with it, `npm test` gave 62 suites with 1825 passed and 0 failed.
- Installed on the Supernote as version 0.0.34 on 2026-12-24. Nobody has seen it on the tablet yet.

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
- [ ] The owner walks TST-0013 on the tablet.
