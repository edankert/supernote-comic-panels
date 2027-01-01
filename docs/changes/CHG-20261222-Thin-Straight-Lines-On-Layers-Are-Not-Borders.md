---
type: "[[change]]"
id: CHG-20261222-Thin-Straight-Lines-On-Layers-Are-Not-Borders
title: "Straight lines under 4 px on a layer are no longer panel borders"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["Chat, 2026-12-22, see TASK-0054"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]"]
---

# Straight lines under 4 px on a layer are no longer panel borders

## Summary
A dark straight line on a ticked layer now counts as a panel border only when it is at least 4 px wide. A page that holds only thin sketch lines counts as empty and shows the dashed rectangle at the margins. The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screen is named here.
- **Main page.** A thin straight line no longer makes or splits a panel. A line of 4 px or more still does. This also holds for lines this plugin drew: an old page with a 3 px border loses that border, and the plugin no longer takes such a line away.
- **Draw as "Template".** The count of the user's borders that a template would miss leaves thin lines out.
- **Unchanged:** white lines still clear walls at any width, crosses of two thin lines are still found, and Clear drawing still keeps thin straight lines.

## Migration
None.

## Verification
- `npm test` on 2026-12-22: 31 suites, 803 passed, 0 failed. `npx tsc --noEmit` printed nothing.
- `cmp` finds the six files shared with Composition Guides identical.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]], step 11.

## Also in this work
- 63 screen tests in `__tests__/screen.test.tsx` had failed since [[TASK-0048-Draw-As-Template-On-The-Main-Page]] made Draw as start on "Template". They pass again: the stand-in device has `readTemplateFacts`, and the `open` helper picks "Lines on a layer".
- `__tests__/colour.test.ts` no longer fails now and then: it had mocked the installed `sn-plugin-lib` as a virtual module.

## Other repos
The same rule is in supernote-composition-guides (TASK-0032) and supernote-perspective-guides (TASK-0119), with an identical `src/panels.ts`. supernote-plugins-common REF-0012, "Walls", states it (TASK-0001).

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: updated
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner decides whether Clear drawing should remove thin lines ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "Open for the owner").
- [ ] Screen tests for Draw as "Template" ([[TASK-0048-Draw-As-Template-On-The-Main-Page]]).
