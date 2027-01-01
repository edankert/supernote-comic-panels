---
type: "[[change]]"
id: CHG-20261222-A-Page-With-No-Closed-Panel-Opens-As-One-Panel
title: "A page with no closed panel opens as one selected panel"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0056."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]"]
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]"]
---

# A page with no closed panel opens as one selected panel

## Summary
A page with scribbles or stray lines but no closed panel now opens with the area inside the margins selected as one panel. You can split it straight away. The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screen is named here.
- **Main page, new page.** When the ticked layers hold no closed panel, the dashed area inside the margins shows and is already selected, also on a blank page.
- **Main page, taps on a new page.** A tap on a stray line or inside a tiny loop selects or unselects that area instead of finding no panel.
- **Main page, Panel layers.** A layer with lines this plugin drew is ticked at every opening, also when you changed ticks earlier. You can untick it until you open the plugin again.
- **Log.** Opening writes one line such as `CPTIME new page: yes, 6 ms`.

## Migration
None.

## Verification
- `npm test` on 2026-12-22: 31 suites, 819 passed, 0 failed (809 before), run by the implementer.
- The implementer's run of `npx tsc --noEmit` and eslint reported nothing, and `cmp` found the six files shared with Composition Guides identical.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: updated
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [x] A tap on a new page skips "Looking for the panel…" ([[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]).
