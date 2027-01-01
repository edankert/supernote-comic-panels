---
type: "[[change]]"
id: CHG-20261224-Draw-As-Template-Starts-On-Update-This-Page
title: "Draw as Template starts on Update this page, and the working page says before Draw that the page is replaced"
status: merged
owner: unassigned
created: 2026-12-24
updated: 2026-12-24
source: ["The owner, 2026-12-24, card 542573d0c16b; his answer is quoted in TASK-0095."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0095-Draw-As-Template-Starts-On-Update-This-Page]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
---

# Draw as Template starts on Update this page, and the working page says before Draw that the page is replaced

## Summary
With Draw as "Template", a Draw that nobody changed the choices for now replaces the open page with one that has the panels as its background. Before, Page started on "No change", which fixed "Save as template" on Yes, so a default Draw wrote a file to `MyStyle/Comic Panels` and left the page as it was. "Save as template" still starts on No, so a default Draw now writes nothing to `MyStyle`. The Supernote's undo cannot take the replacement back, and the working page says so before Draw in plain words.

On a page where "Update this page" is not offered (a heading, link, text box, star, key word, picture, partly erased stroke, or an item the plugin cannot copy), Page shows "No change" and Save stays No. Draw then draws only the planned lines and makes no template, as "Lines on a layer" does, and the page says so. A "No change" the user picks by hand still fixes Save on Yes, as before.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Template page, Page.** Starts on "Update this page" at every opening.
- **Working page, under the two rows of buttons, and the Template page, under its rows.** While Page is "Update this page": "Draw replaces this page with a copy that has the panels as its background. The Supernote's undo cannot take this back." It replaces "Cannot be undone: undo cannot bring back the page as it was."
- **The same places on a page where "Update this page" is refused.** "Draw only draws the planned lines and makes no template. To make one, choose Add an empty page, or Save as template Yes, on the Template page." Draw is off there with nothing planned.
- **Page set-up, the template line.** On such a page it reads "No template: Draw only draws the lines".
- **Draw.** On a page where it is offered, Draw waits until the page has been checked ("Checking whether this page can be updated…" in the message line). This read already ran at each opening; Draw now waits for it by default.

## For CLAUDE.md
`CLAUDE.md` is not changed here. Proposed sentence, after "The plugin changes the note only when Draw is tapped on the working page.": "With Draw as "Template", Page starts on "Update this page": Draw replaces the open page with one that has the panels as its background, which the Supernote's undo cannot take back, and the working page says so before Draw. Where "Update this page" is refused, Draw draws only the lines and makes no template."

## Verification
- `__tests__/template.test.ts`: the start values, the refused page settling on "No change" with Save not fixed, a "No change" picked by hand still fixing Save, `makesNoTemplate`, and the two sentences.
- `__tests__/screen.test.tsx`, "TASK-0095": the Template page starts on "Update this page" and Draw runs the update; on a refused page the sentence shows, Draw is off with nothing planned and draws only the lines when something is; "No change" picked by hand fixes Save on Yes and Draw saves the template.
- Not yet tried on the Supernote: steps 1, 5, 6 and 7 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]]. This plugin has never replaced a page on the tablet ([[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]).

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated
