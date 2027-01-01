---
type: "[[feature]]"
id: FEAT-0016
title: "The Layout page shows its layouts in a grid"
status: done
phase: "[[PHASE-0002-Comic-Panels-1-1-Sideways-Landscape-And-Quicker-Changes]]"
owner: user:owner
created: 2026-12-30
updated: 2027-01-01
source: ["Chat, 2026-12-30", "Chat, 2027-01-01"]
goal: "The Layout page shows useful layouts as pictures in a grid, sorted by number of rows, with a set for landscape notes, in the next release after 1.0.0."
requirements: []
tasks: ["[[TASK-0214]]"]
release: ""
acceptance_exception: "The owner tried the Layout page on a Manta with 1.0.10 on 2027-01-01 (TASK-0214); the pictures and the measures of every layout are checked by npm test."
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (fresh context, reviewer 1)", "independent-reviewer (fresh context, reviewer 2)"]
review_date: 2027-01-01
review_verdict: approved
review_round: 2
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
---

# The Layout page shows its layouts in a grid

## Goal
The Layout page shows useful layouts as pictures in a grid, sorted by number of rows, with a set for landscape notes, in the next release after 1.0.0. [[TASK-0214-The-Layout-Page-Shows-Layouts-By-Rows-For-Upright-And-Landscape-Notes]] holds the proposal.

## What was built
[[TASK-0214-The-Layout-Page-Shows-Layouts-By-Rows-For-Upright-And-Landscape-Notes]] built it. Before, the page was a list of twelve rows, of which a Manta showed eight. Decided 2027-01-01:
- An upright note has 42 layouts and a landscape note 36 others (`src/layouts.ts`). None is a plain grid, which "Grid" makes.
- The pictures stand by their number of rows, six in a line, and twelve in a line for an upright note held sideways on a Manta or an A5 X (a Nomad has six there).
- Each picture shows the page's margins, gaps, border width and colour. The layout in use has a thick black frame.

## Acceptance
The criteria are those of TASK-0214, all ticked there with their evidence, the Manta try of 1.0.10 included. Nothing was tried on a Nomad or an A5 X.

## Open question
- Do saved templates belong in the same grid? [[FEAT-0015-A-Saved-Template-Is-Chosen-On-The-Working-Page]] asks for choosing one on the working page.

## Review
**Round 1, 2027-01-01: changes requested.** Two reviewers, each with a fresh context, read commit a2308ee. The sets, the planner's cuts, the choice of the set, the tap, Undo and the frame hold.

| Refuted claim | What was done |
|---|---|
| The README says what the page shows now: its title picture said "Twelve page layouts" | `scripts/make-title-picture.js` says "42 page layouts for an upright note, 36 for landscape", and the picture is made again. The new picture was approved |
| Nothing scrolls in the four larger windows: the list keeps 40 units of empty room at its foot that the page did not count, so it was 7 to 13 units too tall in four of eight cases | `layoutTiles` and the test count that room (85254c0). The pictures are up to 7 units narrower |
| A test fails when the pictures stop following the margins or the border width: fixed values passed 747 tests | The screen test changes a margin and a width too; each fixed value fails it (85254c0) |
| Twelve in a line for an upright note held sideways: a Nomad has six | This note says so |

**Round 2, 2027-01-01: approved.** One reviewer with a fresh context read commit 2db6b7d. All four are fixed. The reviewer saw that the longer screen test no longer checked the gaps; that is repaired the same day, and the test fails with fixed gaps. That the pictures are up to 7 units narrower was not checked by the reviewer.

## Verification

- **Full run, 2027-01-01, 11:37:** `npm test`: 4845 passed, 0 failed, in 196 suites (88 s on a busy Mac; the limit of 60 s is not met, TASK-0217). `npx tsc --noEmit` clean. gradle passed earlier the same day; no Kotlin changed since. `npm run both-ways`: 300 of 300 alike, run before the last two small changes.
