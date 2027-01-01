---
type: "[[task]]"
id: TASK-0115
title: "The comparison run takes minutes instead of half an hour"
status: done
phase:
owner: agent:claude
created: 2026-12-27
updated: 2026-12-27
source: ["Chat, 2026-12-27, on simpler comparison tests that do not hold up the work"]
parent: "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]"
effort: "S"
due: ""
depends: ["[[TASK-0079-A-Test-Compares-Old-And-New-Planning]]"]
blocks: []
related: ["[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]", "[[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The comparison run takes minutes instead of half an hour

`npm run both-ways` works out 300 random plans on cells and on outlines and compares them. It takes about 27 minutes, and every task waits for it at least once. Nothing changes for the user of the plugin. `npm test` gets quicker too: it took about 175 s, because one file, `__tests__/screen.test.tsx`, needed 173 s on one core.

## Why it is slow
- The 300 plans run one after another on one core. The Mac has 12.
- Every plan is worked out a second time, cells against cells, only to show that the comparison itself finds no difference where there is none. That has never found one.

## What changes
- The plans are split into 24 parts, and 8 parts run at the same time, each in its own process. `BOTH_WAYS_JOBS` sets another number, for when several agents work at once.
- Cells against cells runs for every tenth plan instead of every plan.
- All 300 plans stay. Fewer would miss mistakes: single plans far into the list found one each (seeds 1063, 1082, 1148 and 1292; see TASK-0081, TASK-0083 and TASK-0085).
- A difference is printed as soon as its part finds it, not at the end of the run.
- A part whose process crashes is started again, at most twice. Node 24.14.0 sometimes crashes while it frees memory (crash reports of 2026-12-22 to 2026-12-27 on this Mac, all in `ClearStaleLeftTrimmedPointerVisitor`). The run passes only when all 300 plans have reported.
- The two longest files of `npm test` run in parts at the same time: `screen` in three files and `whiteMarks` in two (`testing/inParts.ts`). Every test still runs exactly once.

## Definition of Done
- [x] `npm run both-ways` compares the same 300 plans and the 17 cases of `movedLine.test.ts`, and takes under 5 minutes. Evidence, 2026-12-27: 300 of 300 plans in 162 s, 0 with a difference; the old run on the same code took 1730 s with the same result.
- [x] A difference put in on purpose makes the run fail and is printed. Evidence: with `stateIsNew` in `src/cutOutlines.ts` changed in a copy of the project to answer false every time, 7 of 24 plans differed, each was printed and the run failed.
- [x] A part whose process is killed is run again, and the run fails when a plan has not reported. Evidence: two processes killed once, 24 of 24 plans compared and the run passed; every process killed each time, 0 of 2 plans compared and the run failed.
- [x] `npm test` runs the same tests as before in less time. Evidence: 2126 passed before and after, the 139 tests of `screen` compared by name; 63 s instead of 175 s.
- [x] `npx eslint` on the changed files, `npx tsc --noEmit` and `bash tools/scripts/validate-docs.sh` pass.

## Outcome
- Files: new `scripts/both-ways.js` and `testing/inParts.ts`; new `__tests__/screen2.test.tsx`, `screen3.test.tsx` and `whiteMarks2.test.ts`, which only import the first file; changed `__tests__/both-ways/manyPlans.both.ts`, `__tests__/screen.test.tsx`, `__tests__/whiteMarks.test.ts` and `package.json`.
- One screen test relied on layer ticks that an earlier test left behind (TASK-0056, "after a tick was changed"). It now sets them itself.
- While building, `BOTH_WAYS_SEEDS=24 npm run both-ways` takes about 30 s and shows a mistake that breaks many plans, as in TASK-0106, where 186 of 300 differed. The full run comes once, at the end of a task.
- When several agents run at once, each sets `BOTH_WAYS_JOBS=3`.
- A newer Node may no longer crash. That was not tried.
