---
type: "[[change]]"
id: CHG-20270101-What-Is-New-Since-1.0.0
title: "What is new since 1.0.0: sideways and landscape, a quicker working page, and a new \"Template\""
status: merged
owner: agent:claude
created: 2027-01-01
updated: 2027-01-01
source: ["FEAT-0017", "FEAT-0016"]
commit: ""
pr: ""
impacts: ["App.tsx", "src/", "android/", "README.md"]
platforms: []
issues: ["[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]"]
features: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]", "[[FEAT-0016-The-Layout-Page-Shows-Its-Layouts-In-A-Grid]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261231-Update-This-Page-Changes-The-Background-In-The-Note-File]]", "[[REL-0001-v1.0.0]]"]
---

# What is new since 1.0.0

## Summary
Comic Panels now works with the Supernote held sideways and in landscape notes. Moving and cutting borders shows at once, and "Template" gives the open page a new background instead of replacing the page. All of this is released as version 1.1.0, which is not built or published yet. 1.0.15, the same code with another version number, is on the Manta and is what was tried; 1.0.14 was never published.

## Impact

This project has no surface notes, so the lines name the pages.

- Every page: works held sideways; a list you go back to stands where you left it; the field you type in stays above the keyboard.
- Working page: the panels are shown over your drawing only; a press shows almost at once; slanted lines snap to more places; a page drawn with "Template" opens quickly.
- Working page: "Draw on layer", "Panel layers", "Templates" and "Backup" are rows under the picture.
- Page set-up: one table in sections, with "→", "←" and "Reset to defaults".
- Gaps with panels selected: every gap of that direction beside or between them changes, also between panels that are already on the page, as one step (1.0.15, tried on a Manta held upright).
- Layout: 42 layouts for an upright note and 36 for a landscape note, as pictures in a grid by their number of rows.
- Draw with "Template": the open page gets a new background; no page is added or removed. Undo cannot take it back, and one backup of the note is kept.
- Draw with "Layer": all border lines are laid anew at each Draw; when the template holds panels, Draw asks "Keep" or "Replace". A Draw that changes panels already on the layer takes about 16 s with 1.0.15, measured held upright, against 21 to 35 s before. It was not tried held sideways with 1.0.15.
- Landscape notes, and a tablet held the other way from the note: Draw puts lines and background in their place at full size.
- Draw with "Layer": the band warns when undo cannot take the next Draw back because the user's drawing lies between the old lines on the same layer. A picture, a text box or a circle there gives no warning.
- Gaps: a tapped or typed gap draws the page once, not six or seven times.
- Draw with "Layer": the same warning comes when a stroke cannot be read, and another one when the old lines cannot be selected on their own.
- Opening: a write to the note file that broke off is cut away before the note is saved, also one that a power loss left as zeros.
- Panel layers: a tick keeps the panels saved in the background picture when nothing on the page speaks against them.

## Tested
`npm test` 4886 passed, 0 failed (76 s on a busy Mac, over the 60 s limit); gradle passed; `npm run both-ways` 300 of 300 plans alike; tsc clean. `npx eslint` reports no error outside `tools/`. The owner walked 18 steps with 1.0.10 and 1.0.11 on a Manta and all were good in the end, and four more on a landscape note with 1.0.13. Tests A to D with 1.0.14 were good, A and B also held sideways. With 1.0.15 the gaps and a second Draw with "Layer" were good, held upright. The last four lines under Impact were tried only in part, if at all. Nothing was tried on an A5 X or a Nomad.

Not tried: cloud sync with a note whose background was changed, and a page with very many strokes (the largest tried since 1.0.2 had 140 items). A page that "ends up a little wonky" was seen once and not seen again in 1.0.7 to 1.0.15 (TASK-0207). [[TST-0014-Sideways-And-Landscape-Notes-On-Device]] says which parts of its steps were never reported.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: new
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] [[TASK-0217-The-Old-Planner-Goes-And-Npm-Test-Fits-Its-Time-Limit]], after the release.
