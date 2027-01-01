---
type: "[[task]]"
id: TASK-0146
title: "No border runs over a new gap"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["The owner, 2026-12-28, on version 0.0.46, see REF-0007"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# No border runs over a new gap

After this task, Draw with "Layer" lays no border across a gap it has just made. On the owner's page the outer border ran across the slanted gap at the top and the bottom.

> [!note] Reported — 2026-12-28
> An extra line shows at the new gap.

## What changes
- `joinRuns` in `src/coverLines.ts` joins two pieces of a border when the template's border runs on between them. Ink that the same Draw covers in white no longer counts.
- A page that already has such a line keeps it until the user erases it or draws the panels again.

## Definition of Done
- [x] Failing tests first: a slanted and an upright cut through a template panel, with the outer border at the top and the bottom; a border with no gap still becomes one line.
- [x] README, the help page and a change note are right where a rule or a word on the screen changed, and `npm test`, tsc and eslint pass. (2026-12-29: `npm test` 3350 of 3350 in 51 s, tsc clean, eslint 0 errors; `npm run both-ways` 300 plans, 0 differences, 146 s; CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built.)
- [~] The owner sees it on the Supernote. Moved to TST-0010 step 60: the tests on the computer pass (`__tests__/coverLines.test.ts`); nobody has seen this on the Supernote yet.

## Outcome

Built. The other boxes need the change note (close-out) and a Supernote.

- `coverLines` in `src/coverLines.ts` gets the panels of the Draw, and template ink outside all of them no longer joins two pieces of a border. `src/drawWhite.ts` passes them in.
- A border with no gap still becomes one line, and so does a border that a straight line of the user's runs along, since no white is laid over that line.
- The owner's page was not replayed for this task. The tests cut an upright and a slanted line through a template panel.

Evidence: the three tests "a new gap through a template panel" in `__tests__/coverLines.test.ts`; the upright and slanted ones failed before the code. `npm test` 3188 of 3188.
