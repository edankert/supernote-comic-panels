---
type: "[[change]]"
id: CHG-20261227-No-Template-Name-Shows-When-The-Template-Is-Not-Saved
title: "No template name shows when the template is not saved"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Handwritten on version 0.0.35, read 2026-12-27, comment 7"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0102-No-Template-Name-Shows-When-The-Template-Is-Not-Saved]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# No template name shows when the template is not saved

## Summary
The Template page asks for a name only while "Save as template" is Yes, and the line under "Draw as" on Page set-up names the template only then. Before, the name stood on both pages also with No, although no file with that name is made in MyStyle.

## Impact
- **The Template page** has the rows Save as template, Name and Page. The Name box stands directly under Save as template and shows only while Save is Yes, also when Save is fixed on Yes because Page is "No change".
- **The summary line** reads "Not saved as a template, this page updated" with No, and "\"Chapter 2 p5\", saved as a template, this page updated" with Yes.
- **A name typed** while Save is Yes is kept when Save goes to No, and is in the box again after Yes.
- **Draw has not changed.** The plugin still uses the name inside its own folder. No sentence after Draw names a template that was not saved (it did not before either).

## Verification
- `__tests__/template.test.ts` (summary for each Save and Page, and the sentences of a good and a failed run with Save No), `__tests__/templatePage.test.tsx` (the Name box present and absent, and the typed name) and `__tests__/screen.test.tsx` (the same through the whole page) cover it. `__tests__/templateRun.test.ts` is unchanged and passes.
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
- [ ] The owner walks the new step 9 of TST-0013 and the corrected steps 1 and 2 of TST-0008 after the next install.
