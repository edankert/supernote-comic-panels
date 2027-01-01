---
type: "[[change]]"
id: CHG-20261227-Select-All-And-Deselect-All-Are-Two-Buttons
title: "Select all and Deselect all are two buttons"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten comments on version 0.0.35, read 2026-12-27, comment 4"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# Select all and Deselect all are two buttons

## Summary
With only some of the panels selected, both Select all and Deselect all can be tapped. Before, one place in the toolbar held one of the two, and with a panel selected it was always Deselect all.

## Impact
- **The second row of the toolbar** is Deselect all, Select all, Merge, Remove. All four are always there.
- **Select all** is grey only while every panel is selected, and **Deselect all** only while nothing is selected.
- What each button does has not changed. Neither plans anything.

## Verification
- `__tests__/screen.test.tsx` checks which of the two can be used in each state. `npm test` gave 63 suites with 1890 passed and 0 failed on 2026-12-27.
- Not installed on the Supernote yet.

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
- [ ] The owner walks the new step of TST-0013 after the next install.
