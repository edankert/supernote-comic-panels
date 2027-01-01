---
type: "[[change]]"
id: CHG-20261224-A-Help-Page-Names-Every-Icon
title: "A round \"?\" opens a help page that names every icon"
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
related: ["[[TASK-0099-A-Help-Page-Names-Every-Icon]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# A round "?" opens a help page that names every icon

## Summary
A round "?" now stands at the right end of the message band on the working page. It opens "Comic Panels Help", which shows every toolbar icon with its name and explains the plugin in short numbered steps.

## Impact
- **The "?"** is only on the working page, and it is gone while Draw runs.
- **The help page** starts with "The Buttons", the icons in the same rows as the toolbar. Eight more topics follow, from "Start a Page" to "Draw and Undo", most with small pictures.
- **‹ goes back** with the plan, the selection and the settings as they were. A line button that was waiting for the pen is put down.
- The help never opens by itself.

## Verification
- `__tests__/help.test.tsx` and `__tests__/helpTopics.test.ts` check the page and its words.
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
