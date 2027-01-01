---
type: "[[task]]"
id: TASK-0074
title: "The clean-up cuts partly erased strokes that cross a border"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: unassigned
created: 2026-12-22
updated: 2027-01-01
source: ["Chat, 2026-12-22, on planning FEAT-0010", "Cockpit card e33864f68f26, 2026-12-22, on the round end of a rebuilt stroke (accepted): partly erased strokes that cross a border are rebuilt and cut like any other stroke"]
parent:
origin: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "M"
due: ""
depends: ["[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]","[[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]"]
blocks: ["[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]"]
related: ["[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]","[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]","[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]","[[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]"]
---

# The clean-up cuts partly erased strokes that cross a border

After this task, a press of "Clean up panels" cuts a partly erased stroke at the panel borders like any other stroke. As planned until now, the clean-up leaves such a stroke and counts it (`planCleanUp` in `src/cleanup.ts`, line 587). No page calls that file yet.

## Waits for
The "Clean up panels" button, [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]], which is in the backlog.

## The rules
- A piece that crosses a border is rebuilt and cut at the border's inner edge, or deleted whole when the setting is "Remove".
- A piece wholly outside every panel is deleted, as planned. One wholly inside is left as it is and not rebuilt.
- A piece that cannot be rebuilt is left and counted in the box.
- Only the strokes that cross a border are rebuilt, because rebuilding takes time.

## Definition of Done
- [ ] Tests in `__tests__/cleanup.test.ts`: a piece across one border, across a gap, inside, outside, and one that cannot be rebuilt, under Cut and under Remove.
- [ ] Tests against the stand-in Supernote: new strokes not found leave the pieces, and the box says so.
- [ ] [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] ("Scope", "Rule that changes", "Acceptance"), [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]] and `CLAUDE.md` no longer say that such a stroke is never cut. A change note is written.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged.

## Notes
- Files: `src/cleanup.ts`, `src/supernote.ts`, tests, `CLAUDE.md`.
- A press with no screen shows a cover when it must insert strokes or runs long (TASK-0052). A press that rebuilds does both.
