---
type: "[[risk]]"
id: RISK-0010
title: "Old and new planning may disagree about a change"
status: open
owner: user:owner
created: 2026-12-22
updated: 2026-12-23
source: ["Chat, 2026-12-22: panels are to be worked on as vectors or another high-level model, not as pixels"]
likelihood: high
impact: medium
mitigation: ["[[TASK-0079-A-Test-Compares-Old-And-New-Planning]]", "[[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]"]
related: ["[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
---

# Old and new planning may disagree about a change

## Description
The same tap could plan other lines or white marks than before, because [[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]] works every planned change out in a new way. White marks are white lines that hide part of an old border. The owner could then see a stub of an old border, a border a few pixels off, a panel that cannot be selected, or a refusal where there was none.

The picture shows the plan before Draw, so a wrong line is usually seen in time. A white mark that is a few pixels short is easy to miss until it is on the note ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]).

## Where a difference is likely
- **Merge,** which uses the page's 4 px cells more than any other rule ([[TASK-0083-Merge-Remove-Style-And-Start-Again-Work-On-Outlines]]).
- **The ends of white marks** on template borders, when a border moves or slants ([[TASK-0082-Moving-And-Slanting-A-Border-Work-On-Outlines]]).
- **Rounding.** The old way measures some borders on 4 px cells, and that width goes into the white marks.
- **Loose ink:** a straight line inside a panel that catches a measurement by accident.
- **Pages the outlines cannot describe:** a panel that is not closed, or unknown ink that a change touches.

## Mitigation
- **The comparison test.** [[TASK-0079-A-Test-Compares-Old-And-New-Planning]] comes first. It works every existing case and many random plans out both ways, and fails on a difference. It is in place since 2026-12-23: `__tests__/planBothWays.test.ts` and `__tests__/randomPlans.test.ts` run in `npm test`, and `npm run both-ways` runs 300 more seeds. Breaking a line's place, a sentence or the border under a tap on purpose made it fail.
- **A list for what may differ.** Only a rounding accident that somebody looked at goes on it, with its reason. It is `ALLOWED_DIFFERENCES` in `testing/randomPlans.ts`, and it is empty.
- **One step at a time.** Each kind of change moves over in its own task, with its own install and its own part of [[TST-0012-Panel-Outlines-On-Device]].
- **A fall-back.** Where the outlines cannot tell, that one step uses the old way, and the log counts it.
- **The old way stays in the code** until the new one is confirmed on the tablet ([[TASK-0084-Planning-Stops-Rebuilding-Pixels-And-The-Old-Way-Goes]]).
- **Draw is unchanged.** It still checks the page before it deletes anything.

## Triggers
- The comparison test fails, or its list of allowed differences grows.
- The log counts fall-backs on the owner's ordinary pages.
- The owner sees a border, a gap or a rest of an old border that he did not see before.
