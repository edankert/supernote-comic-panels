---
type: "[[change]]"
id: CHG-20261222-Planned-Changes-Keep-What-Was-Asked
title: "Undo brings back the selection and ticks, and the plan remembers what was asked"
status: merged
owner: user:owner
created: 2026-12-22
updated: 2026-12-22
source: ["The owner, 2026-12-22; his words are quoted in TASK-0058."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]"]
---

# Undo brings back the selection and ticks, and the plan remembers what was asked

## Summary
Undo now also brings back the selected panels and the ticks under Panel layers, and "Working it out…" shows for a moment when a tick or a margin changes while lines are planned. Behind this, the plugin keeps each thing the user asked for and works the lines out again from that list, so that a later task can let an earlier line be moved. No page offers such a move yet. The change is not on the Supernote yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page.** Undo brings back the selection and the ticks under Panel layers as they were before the press. "Working it out…" shows after a change of ticks or margins, or an Undo that brings back other ticks, while lines are planned. Touches made during that moment are dropped.
- **Split, Edit and Clear pages.** They look and work as before.
- **Draw.** It gets the same changes, settings and walls as before.

## Contracts
- A new file, `src/requests.ts`, holds the plan as a list of requests (what the user asked for). `App.tsx` keeps this list in place of the list of finished lines, and the Split, Edit and Clear pages hand over requests.
- A new log line, `CPTIME replay`, gives the number of requests, the first one worked out and the time in ms.
- `src/supernote.ts` is unchanged.

## Limits
- The number shown for a planned clear is not counted again when its panel changes shape. No press can change an earlier panel today. [[TASK-0059-A-Selected-Line-Moves-Slants-And-Shows-Its-Numbers]] has to close this.
- How long working the plan out takes on the Supernote is unknown ([[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]).

## Migration
None.

## Verification
- The implementer's run on 2026-12-22: `npm test` 32 suites, 950 passed, 0 failed (897 before). `npx tsc --noEmit` and eslint were clean.
- `cmp` finds the six files shared with Composition Guides identical.
- The screen tests were run on the old and the new list of planned changes, and all 23 Draws got identical changes, settings and walls.
- Six screen tests changed one tap each, because Undo now brings the selection back.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Tablet check with the owner ([[TST-0010-One-Working-Page-On-Device]]).
