---
type: "[[change]]"
id: CHG-20261222-After-Start-Again-The-New-Template-Leaves-The-Old-Background-Out
title: "After Start again, a new template leaves the old background out"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0063."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
---

# After Start again, a new template leaves the old background out

## Summary
After Start again, "Draw as: Template" now makes a template of the new panels alone: a white page with this plugin's lines and white marks. The old template's panels and its ruled or decorated background are no longer in the new template. **The new steps have never run on a Supernote.** No version was built or installed for this change.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Template page.** It says "The old background is left out." while the plan holds a Start again.
- **The new template, after Draw.** It holds only this plugin's lines and white marks on white.

Without a Start again in the plan, the template steps make the same device calls as before.

## New device calls
They run only after a Start again, and each names the copy of the note, never the user's note: `getNoteTotalPageNum`, `insertNotePage` with `style_white`, `getNoteTotalPageNum`, `insertLayer` for each layer with kept lines, `insertElements` for each such layer, and `getElements` of the white page. `generateNotePng` then makes the picture of the white page. If a step fails, the template is not made, the copy is deleted and nothing goes to `MyStyle`. Lines that Draw had already put on the page stay there.

## Limits
- The old background is left out only while the plan holds the Start again. After a Draw with "Lines on a layer" and a new opening of the plugin, a template includes the old background again.
- When Background Layer is ticked again after Start again, old template borders that the new panels lean on are missing from the new template, and no sentence warns of it.

## Migration
None.

## Verification
- On 2026-12-22 `npm test` ran 33 suites, 1098 passed, 0 failed (1058 before).
- `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- `__tests__/templateCalls.json` holds the device calls of 18 template runs, recorded from the code before this change; the tests compare today's calls with it. Ten tests cover a new step that fails.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]], steps 9 and 16.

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
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
- [ ] The README does not describe "Draw as: Template"; [[TASK-0066-The-Split-And-Edit-Pages-Go]] records it for the README pass.
