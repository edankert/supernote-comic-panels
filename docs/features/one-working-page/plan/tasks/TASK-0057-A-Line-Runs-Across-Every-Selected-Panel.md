---
type: "[[task]]"
id: TASK-0057
title: "One line on the page cuts every selected panel it crosses"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, about selecting several panels", "Chat, 2026-12-22, about a review of how panels are made and edited", "Chat, 2026-12-22, answering the questions on TASK-0058 and on slanted template borders"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]"]
blocks: ["[[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]]"]
related: ["[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# One line on the page cuts every selected panel it crosses

After this task, the rules can take one line, given by its place on the page, and cut every selected panel it crosses. Today a Manual cut is a share of each panel's own size, so one cut falls at a different place in each selected panel. This task is rules only; the screen comes in [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]].

## What a line is
- **Stored as** two points on the page and a direction: "Vertical" runs up and down, "Horizontal" runs left to right. The rules keep the code's own values, 'sideBySide' for a vertical line and 'stacked' for a horizontal one.
- **Its two ends** are where it meets the outer borders of the first and last selected panel it crosses.
- **In each panel**, the page line is turned into that panel's own cut (`Cut`, two shares) and goes through `planSplit` with way 'tap'. A panel with slanted sides uses the same path as today (`quadSplitLines`).
- **Old borders open up** where the new gap crosses them. `splitLines` and `cutLines` do this for one panel; check that two panels side by side each open their own border and that no white mark or removal is planned twice.
- All of it is one planned change, so one Undo takes it back.

## What it refuses, with a sentence and no change
- The line crosses none of the selected panels.
- It would enter a panel through one side and leave it through the side next to it. A cut runs between opposite sides.
- It would leave a part narrower than 24 px in any panel (`cutProblem`: 'side', 'close').
- A panel it crosses cannot be cut: it has more than four sides, or a slanted side that this plugin did not draw. The refusal for the slanted side ends with [[TASK-0067-Slanted-Template-Borders-Work-Like-Own-Lines]].

## Assumptions the owner can overrule
- When one of the crossed panels refuses, the whole line is refused. Cutting some and leaving others would break the one straight line the user asked for.
- A line may cross a slanted line added earlier: by then each half is its own four-sided panel, and both are cut. Today's rule that a slanted cut cannot be crossed (`cutsProblem`, 'slanted') only holds within one Manual split.

## Definition of Done
- [x] Unit tests in `__tests__/edits.test.ts`: a vertical line across two panels one above the other gives four panels and one straight gap through both, also when the two panels have different widths; the same on template panels with white marks only where the gap opens a border; a panel that is selected but not crossed is untouched; a selected panel beside an unselected one leaves the unselected one alone.
- [x] Unit tests: a slanted line across two panels keeps one slant, and the ends in each panel lie on the page line to within 1 px; a horizontal line across a planned slanted line cuts both halves.
- [x] Unit tests: each refusal above gives its sentence and plans nothing.
- [x] A pixel test in the style of `__tests__/whiteMarks.test.ts` with one line across two template panels: no stub of an old border in the gap and no notch in a border that stays.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `src/edits.ts`, `src/plan.ts` (sentences), tests.
- White marks at new crossings add to [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]. No other trigger of the risk scan applies.

## Outcome
One line, given by its place on the page, now cuts every selected panel it crosses, in one planned change. No page uses it yet; [[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]] does that.

- `planPageLine` in `src/edits.ts` takes the line and the selected panels. It gives one planned split and the line's two ends, or a sentence and no change. It plans only the lines, white marks and removals that Draw already knows.
- **The line keeps its place in every panel.** A Manual cut is made straight when its ends lie less than 8 px apart, and it is rounded to its own panel's corner. Either would break one line into steps, so a cut that belongs to a page line skips both (`exact` on `CutEnds`).
- **The gap of a slanted line** is as wide in a panel with a slanted side as in a rectangle. Manual still measures the two differently.
- **A border two panels share with no gap** is opened once when the line cuts both. When the panel across is not cut, the border stays whole, so that panel stays closed. Split still opens such a border.
- **The refusal of a slanted side this plugin did not draw** comes from one place, `panelToSplit`, for Split and for the line.

Readings chosen: the line runs on past its two points, which only say where it lies. A vertical line must run from the top to the bottom of each panel, so a line so flat that it runs from left to right is refused too. A panel counts as crossed when the line runs through more than 2 cells (8 px) of its inside.

Tests: `npm test` gives 31 suites and 852 tests, all passing (33 new). `npx tsc --noEmit` and eslint are clean, and the six shared files are identical.
