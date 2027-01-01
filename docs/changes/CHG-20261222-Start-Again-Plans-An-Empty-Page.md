---
type: "[[change]]"
id: CHG-20261222-Start-Again-Plans-An-Empty-Page
title: "A new button, Start again, plans an empty page in one press"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0062."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0062-Start-Again-Plans-An-Empty-Page]]"]
---

# A new button, Start again, plans an empty page in one press

## Summary
The main page has a new button, "Start again", which plans an empty page inside the margins in one press. Nothing changes on the note until Draw, and Undo takes the press back. The change is not on the Supernote yet: no version was built or installed for it.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, selection row.** "Start again" stands between Clear drawing and Undo last change, and the row's buttons are a little narrower.
- **Main page, after the press.** Every line and white mark this plugin drew is planned to go, on all layers. The template and the user's layers are unticked under Panel layers, and the area inside the margins is selected as one panel.
- **Main page, the same page later.** The ticks are kept for that page only, while the plugin runs.

Changes planned before the press are dropped, and Undo brings them back. Nothing but this plugin's own lines is planned to go. `src/supernote.ts` and Draw's safety rules are unchanged.

## What the user sees at the next opening
This applies after Start again, new panels and Draw.

| Draw as | The next opening |
| --- | --- |
| "Lines on a layer", plugin still running | Only the layers with this plugin's lines are ticked. The new panels are found and the template's old panels are not. The template still shows in the picture. |
| "Lines on a layer", after the Supernote restarted the plugin | Background Layer is ticked again. The template's old panels are found beside, or cut through, the new ones until the user unticks it. |
| "Template" with Page "Update this page" | Background Layer is ticked again, because it now holds the new panels. Until [[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]] is built, the old panels are in the new template too and are found as well. |
| "Template" with Page "No change" or "Add an empty page" | This page opens as with "Lines on a layer". An added page opens with Background Layer ticked, and also holds the old background until TASK-0063. |

## Migration
None.

## Verification
- On 2026-12-22 the implementer's `npm test` ran 33 suites, 1058 passed, 0 failed (1045 before).
- `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- Two existing tests that list the selection row's buttons now include Start again.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]]. It now also checks that the five buttons fit in the row.

## Documentation Coverage (All Types Considered)
- features: updated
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
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
- [ ] [[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]] leaves the old background out of a new template.
- [ ] [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] gives Start again its final place.
