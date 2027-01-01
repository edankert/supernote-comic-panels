---
type: "[[change]]"
id: CHG-20270101-A-Gap-Pick-Changes-Exactly-The-Gaps-It-Should
title: "A gap pick changes exactly the gaps it should"
status: merged
owner: agent:claude
created: 2027-01-01
updated: 2027-01-01
source: ["TASK-0220-A-Gap-Pick-Changes-Exactly-The-Gaps-It-Should"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0220-A-Gap-Pick-Changes-Exactly-The-Gaps-It-Should]]"]
---

# A gap pick changes exactly the gaps it should

## Summary
For 1.1.1: a pick on "Gaps" reaches the number you choose and changes only gaps beside the selected panels. When a gap beside them cannot be reached, the band now says so. Tested on the Mac, and tried by the owner on a Manta with 1.1.1 on 2027-01-01.

## Impact
- **"−" and "+":** they no longer get stuck between borders of an odd and an even width, and picking the number already shown adds no Undo step.
- **A part, then all:** the result is the same as one pick of all, so the columns of a Grid stay even.
- **Other gaps:** a gap no selected panel touches no longer changes. When a gap can only move together with such a gap, the pick is refused with "This line cannot be moved on its own." Places without borders in a row that is not selected stay.
- **Two planned panels without borders:** when both are selected, the gap between them changes again.
- **Said in the band:** "Some gaps beside the selected panels stay as they are."
- **Selection:** a gap pick after a Layout keeps the same panels selected.
- **"Mixed":** planned gaps that differ by any amount show "Mixed". Gaps read from a page may differ by 4 px, as before.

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
- [ ] The owner tries the gap picks on the Manta.
