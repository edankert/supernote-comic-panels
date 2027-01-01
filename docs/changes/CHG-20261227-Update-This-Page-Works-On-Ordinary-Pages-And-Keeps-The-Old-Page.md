---
type: "[[change]]"
id: CHG-20261227-Update-This-Page-Works-On-Ordinary-Pages-And-Keeps-The-Old-Page
title: "Update this page works on ordinary pages and keeps the old page"
status: merged
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, recorded in supernote-event-probe TASK-0024"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Update this page works on ordinary pages and keeps the old page

## Summary
With Draw as "Template", "Update this page" now also works on a page with headings, links, text boxes and stars. Draw adds the updated copy after the page, and the old page stays in the note until the user deletes it.

## Impact
- **Partly erased strokes** on a layer that goes into the template become part of the background. The working page says before Draw how many there are. On another layer, or after Start again, they still stop the update, and the page says so before Draw.
- **Still refused:** quote and digest texts, key words and pictures. The message says how to set the template by hand.
- **After Draw** the message gives the number of the new page and of the old one.
- **Ticks under Panel layers:** the old page keeps its own. The pages after it have other numbers, so they start afresh.
- **The Layout page** now says that "Update this page" leaves the template's old panels out. It said that they are replaced, and the old page keeps them.
- For now only: [[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]] removes the old page again before the release.

## Verification
- `npm test` on 2026-12-27: 66 suites, 1976 tests, all passed.
- Not installed on the Supernote yet. TST-0008 steps 12 and 13 are for the owner.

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
- [ ] The owner walks steps 12 and 13 of TST-0008 after the next install.
