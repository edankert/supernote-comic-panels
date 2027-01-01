---
type: "[[test]]"
id: TST-0001
title: "Unit tests"
status: active
owner: user:owner
created: 2026-12-17
updated: 2027-01-01
source: ["Chat, 2026-12-17, the request for a comic panels plugin", "Cockpit card a99d7ab5b8b5, 2026-12-17"]
scope: feature
level: unit
entrypoint: "npm test"
command: "npm test"
last_verified: ""
covers: ["[[FEAT-0001-Comic-Panels-First-Version]]", "[[FEAT-0002-Pick-A-Panel-On-The-Page]]", "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]", "[[FEAT-0016-The-Layout-Page-Shows-Its-Layouts-In-A-Grid]]", "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"]
issues: []
tasks: ["[[TASK-0001-Build-The-First-Version]]", "[[TASK-0003-Shared-Files-And-Picker-Page]]", "[[TASK-0004-Clear-And-Split-From-The-Picked-Panel]]", "[[TASK-0006-Replace-And-Split-Find-Their-New-Lines]]", "[[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]", "[[TASK-0008-Read-The-Template-In-Native-Code]]", "[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]", "[[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]", "[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
---

# Unit tests

## Purpose
The layouts, the split, the layer rules, the tags, the recognition of own panels, the sorting for Clear, the suggested ticks, the refusals and every sentence of the screens behave as the feature note says, checked on the Mac without a Supernote.

## Setup
`npm ci` once in the repo.

## Steps
1. Run `npm test`.

## Expect
Every suite passes: `__tests__/layouts.test.ts` (panel counts, overlaps, gaps, margins, splits), `__tests__/clear.test.ts` (sorting, protection, suggested ticks, the numbers to remove), `__tests__/foundPanel.test.ts` (Clear in a panel the plugin did not draw: its edges, and the panels around it), `__tests__/plan.test.ts` (layers, tags, own panels, old panels, widths, texts, walls and the awake hold) and `__tests__/bumpVersion.test.ts` (the version raise) and `__tests__/installDevice.test.ts` (the version rises only when a build reached the Supernote).

For picking a panel: `__tests__/panels.test.ts` (ticks, walls, crosses, picks), `__tests__/picks.test.ts` (one pick at a time, the walls for the ticked layers), `__tests__/fillInkIslands.test.ts` (ink that closes nothing off, and what Clear then counts as inside), `__tests__/geometry.test.ts` (from a tap to a page point) and `__tests__/screen.test.tsx` (the real screens with a stand-in for the device).

For the main page ([[FEAT-0004-One-Main-Page-With-Split-And-Merge]]): the four ways to split, merge, the empty-page panel, the walls with planned lines and marks, the white mark's width, Undo last change, Draw against the stand-in Supernote, and the main page, Split page and Clear page in `__tests__/screen.test.tsx`.

## Not this check
Nothing here runs on a Supernote. Whether the device accepts the calls is [[TST-0002-Comic-Panels-On-Device]].

## Evidence (fill after running)
- 2026-12-17, after the review: `npx jest` ran 5 suites, 153 tests passed, 0 failed.
- 2026-12-17, `npx jest`, pick a panel, after the review: 11 suites, 236 tests passed, 0 failed.
- 2026-12-22, `npm test`, Grid, Layout and the line settings follow the selection (TASK-0061), the implementer's run: 33 suites, 1045 tests passed, 0 failed (1014 before).
- 2026-12-23, `npm test`, the comparison of planning on cells and on outlines (TASK-0079): 44 suites, 1314 tests passed, 0 failed (42 and 1199 before).
- 2026-12-23, `npm test`, taps and the selection read the kept panel outlines (TASK-0080): 45 suites, 1330 tests passed, 0 failed (44 and 1314 before).
- 2026-12-23, `npm test`, lines, Grids and Layouts paint the walls again only where their lines lie (TASK-0081): 46 suites, 1343 tests passed, 0 failed (45 and 1330 before). `BOTH_WAYS_SEEDS=60 npm run both-ways`: no difference.

- 2026-12-30, `npm test`, release 1.0.0 (TASK-0176): 161 files, 4122 tests passed, 0 failed. `npm run both-ways`: 300 of 300 plans, no difference.

## Unreliable runs seen
- 2026-12-22: the screen test "another margin with lines planned shows it too…" passed or failed depending on whether two short timers ran before its check. It is fixed.
- 2026-12-22: `gaps.test.ts` failed once because its Node process crashed (SIGSEGV inside the garbage collector of Node 24.14.0). Crash reports with the same stack go back to 2026-12-20, and nothing in this repo causes it. Run a suite that "failed to run" with a signal again before believing the failure.
