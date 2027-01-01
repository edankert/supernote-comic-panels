---
type: "[[feature]]"
id: FEAT-0019
title: "A panel has its own background colour"
status: deferred
phase: "[[PHASE-0004-Colours-For-Borders-Gaps-And-Paper]]"
owner: user:owner
created: 2026-12-31
updated: 2027-01-01
source: ["Chat, 2026-12-31"]
goal: "The user selects one or more panels and gives them a background colour of their own, such as grey for a flashback or black for a night scene."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0018-The-Background-Of-A-Template-Takes-Another-Colour]]"]
---

# A panel has its own background colour

## Goal
The user selects one or more panels and gives them a background colour of their own, such as grey for a flashback or black for a night scene.

## Findings
- Decided 2026-12-31: the idea stays in the backlog and is not built yet.
- It comes after [[FEAT-0018-The-Background-Of-A-Template-Takes-Another-Colour]], which gives the whole page one background.
- **With "Template" it is easy to paint,** since the picture is painted panel by panel.
- **With "Layer" it costs much.** The shapes of the coloured panels would be in the template, so every move of such a panel changes the note file, and the Supernote's undo is lost at each of those Draws.
- **Reading the panels back gets harder.** The plugin has to work out the paper colour for each panel, not once for the page. Drawing Guides too.
- **Until then:** a tone plugin can fill a drawn outline with one of the pen's colours. A border that is part of the template cannot be selected with the lasso, so an outline has to be drawn first.

## Open questions
- Can the paper colour of each panel be told apart from the gaps? The trial of the reading for FEAT-0018 should answer this too.
- Is it for "Template" only, or for "Layer" as well?
