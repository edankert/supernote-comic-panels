---
type: "[[task]]"
id: TASK-0076
title: "The working page answers a tap quickly"
status: superseded
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, after trying version 0.0.16 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]", "[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
superseded_by: "[[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]"
---

# The working page answers a tap quickly

After this task, the plugin's own pages react clearly faster when the owner taps them, and the plugin opens faster. What is planned and what is drawn stay exactly the same.

> [!note] Reported — 2026-12-22, after trying version 0.0.16 on the Supernote
> The panel pages are too slow and must become much faster; drawing into the note is not meant. The buttons Merge, Remove, Clear and Undo stand in the wrong place, and right below the picture may be better.

## Reading taken
"The panel pages" means every tap on the plugin's own pages, and opening the plugin. The taps are: selecting a panel, adding a line, moving a line, Grid, Layout, Merge, Remove, Undo, and a pick in the column. Draw into the note is not part of it, as the report says.

## Out of scope
- Draw, its steps and its safety rules.
- Any change to what a tap plans, or to the lines and white marks that Draw puts on the note.

## Findings
Measured on 2026-12-22 on the Mac with the real functions: a page with 10 panels of this plugin, 400 of the user's pen strokes, and plans of 1, 5 and 15 requests. The Supernote runs this code roughly 10 to 20 times slower. The repaint of the e-ink screen and the device calls could not be measured here.

Causes, largest first:
1. **Moving or removing an older planned line works every later request out again.** At 15 requests that is 322 ms on the Mac, so 3 to 6 s on the Supernote; moving the newest line takes 11 ms. Each step builds the walls (the 4 px cells that mark border ink) from nothing and paints every planned line again (`workOut` and `wallsAfter` in `src/requests.ts`). Half the time is `applyPageStrokes` in `src/pixels.ts`, which paints a straight line in 2 px steps. A quarter is flood fills that find the panels again (`findPanelOf`, `panelAtPoint`).
2. **Every tap on the picture first looks for a border under the finger.** `heldLineAt` and `borderUnder` take 14 to 40 ms on the Mac, so 0.15 to 0.8 s on the Supernote. More than half is a flood fill of the open space beside the tap, and the answer "no panel here" is never remembered.
3. **Holding a border of the page tries a whole merge to learn whether its ends may slant.** `whyNoSlant` with `heldLine` takes 65 to 73 ms, so 0.7 to 1.3 s on the Supernote, on every such tap and Undo.
4. **The column works its values out again on every change of the selection.** `settingsShown` takes 2 to 9 ms (27 ms with four pieces of a grid selected) and `canMerge` 3 to 10 ms.
5. **Most taps repaint the page twice, and letting go of a grip three times.** The extra repaints show "Looking for the panel…" or a working message first, also when the answer is already known.
6. **Opening the plugin** needs about 50 ms of calculation. Its time is in the device calls, which run one after another: `getElements` three times and a save about four times.

Not a cause: the number of the user's strokes (0, 200, 400 and 600 gave the same tap times), and dragging a grip (only the dashed line repaints).

Fixes chosen for the first build, none of which changes what is planned or drawn:
- **F1.** Paint a level or upright border line or white mark into the walls as one rectangle. It goes in a function of this repo that hands every other stroke to `applyPageStrokes`, so the shared `src/pixels.ts` stays as it is. A test compares the cells with those of `applyPageStrokes` on random strokes. Tried in a copy: the replay at 15 requests went from 309 to 145 ms with the same cells.
- **F2.** Remember, for one set of walls, the spaces a tap found to be no panel. It goes in this repo's code, not in the shared `src/panels.ts`. Tried in a copy: `borderUnder` from 15 to 7 ms.
- **F4.** Work out whether a held border may slant when it is needed, not on every selection, as far as the grips look the same.
- **F5.** Keep the column's values for one plan and selection.
- **F6.** Leave out the "Looking for the panel…" repaint when the answer is already known.
- **The log lines** of the Definition of Done, so the Supernote reports the handler, the plan and the render of each tap, and each device read at opening.

Left for after the Supernote's own numbers: keeping the panels whose cells did not change between steps of a replay (F3, about half of what is left, medium risk), and fewer device reads at opening (F7), because a save before a read is part of what keeps Draw safe.

## Measurements on the Mac
`npm run speed` runs the two measurements; `npm test` leaves them out. `__tests__/speed/tapTimes.speed.ts` times each kind of tap with the real functions on the page of the Findings (10 panels of this plugin, 400 pen strokes; `testing/tapPage.ts` builds it), with plans of 1, 5 and 15 requests. Each tap starts on a plan worked out afresh, so nothing kept from an earlier run of the same tap helps it. "handler" is the work of the tap itself, with the plan worked out; "derived" is what the main page works out in the render after it (the selection, the selected line, the column's values). Times are medians of 5 runs, in ms. `__tests__/speed/renders.speed.tsx` drives the real working page with a stand-in for the device and counts the App renders and the commits (screen updates of the test renderer) of each tap.

### Before the change (2026-12-22)
```text
tap                                  req  handler  derived    total  (ms, median of 5)
open (calculation only)                0     11.4      1.4     12.8
layout                                 0      4.0     20.4     24.5
select a panel                         1      3.4      4.1      7.6
select a second panel                  1      3.4      9.8     13.2
tap outside every panel                1      7.2      0.0      7.3
select a border of the page            1     22.0     67.5     89.5
select the newest planned line         1     15.0      0.0     15.1
add a line                             1     14.5      1.5     16.0
move the newest line                   1      3.5      1.5      5.0
move the oldest line                   1      3.5      1.5      5.0
remove the oldest line                 1      0.0      0.0      0.0
grid 2 by 2                            1      7.4     10.3     17.8
merge                                  1      4.9      1.4      6.3
remove a panel                         1      4.5      1.4      5.9
undo                                   1      0.0      3.1      3.1
border width, nothing selected         1      3.6      1.5      5.1
border colour, one panel selected      1      6.7      0.3      7.0
select a panel                         5      3.7      9.2     12.9
select a second panel                  5      3.6     23.6     27.2
tap outside every panel                5      7.5      0.0      7.5
select a border of the page            5     20.1     57.6     77.7
select the newest planned line         5     13.7      0.1     13.8
add a line                             5     34.0      1.9     35.9
move the newest line                   5      8.3      1.9     10.2
move the oldest line                   5     61.7      1.9     63.6
remove the oldest line                 5     44.6     15.3     59.9
grid 2 by 2                            5     11.5     16.5     28.0
merge                                  5     10.8      1.9     12.6
remove a panel                         5     20.4      1.9     22.3
undo                                   5      0.0      4.0      4.0
border width, nothing selected         5     65.1      1.9     67.0
border colour, one panel selected      5     15.7      0.7     16.5
select a panel                        15     14.2     12.5     26.6
select a second panel                 15      8.1     16.8     24.9
tap outside every panel               15      5.1      0.1      5.2
select a border of the page           15     30.2     84.5    114.8
select the newest planned line        15     26.7      0.1     26.8
add a line                            15     37.2      2.4     39.6
move the newest line                  15     18.4      2.3     20.7
move the oldest line                  15    271.4      2.5    274.0
remove the oldest line                15    222.4      0.0    222.4
grid 2 by 2                           15     26.2     25.9     52.1
merge                                 15     23.0      2.4     25.3
remove a panel                        15     38.7      3.3     42.0
undo                                  15      0.0      4.9      4.9
border width, nothing selected        15    274.3      2.3    276.7
border colour, one panel selected     15    216.5      1.5    217.9
```

```text
tap                              renders commits      ms
open                                   4       5     222
select a panel                         2       2      50
select a second panel                  2       2      63
merge                                  1       1      64
undo                                   1       1      58
unselect a panel                       1       1      47
unselect the other panel               1       1      41
tap outside every panel                2       2      42
select a border of the page            2       2     168
select a panel, a border held          1       1      39
press Vertical line                    1       1      41
add the line                           2       2     659
let go of the middle grip              2       5      54
select a panel, a line held            2       2      66
press Grid                             1       1      35
press Columns +                        2       2     102
pick Dark grey                         2       2      89
remove                                 1       1      46
undo                                   1       1      40
```

The five rows below were added to the render count after the change. Their "before" numbers come from the same measurement run on a copy of the files as they were before the change (2026-12-23).

```text
tap                              renders commits      ms
tap outside, a new plan                2       2      37
the same tap outside again             2       2      36
select a border, a new plan            2       2     123
select a panel, a border held          2       2      36
select the same border again           2       2     108
```

### After the change (2026-12-23)
The times are medians, and they move by about 10 to 15 % from one run to the next.

```text
tap                                  req  handler  derived    total  (ms, median of 5)
open (calculation only)                0      1.4      1.5      2.8
layout                                 0      1.3     19.5     20.8
select a panel                         1      3.4      2.7      6.2
select a second panel                  1      2.3      7.3      9.5
tap outside every panel                1      3.8      0.0      3.8
select a border of the page            1      9.8     15.5     25.3
select the newest planned line         1      7.3      0.0      7.3
add a line                             1      6.1      1.5      7.6
move the newest line                   1      1.2      1.5      2.7
move the oldest line                   1      1.2      1.5      2.7
remove the oldest line                 1      0.0      0.0      0.0
grid 2 by 2                            1      3.3      7.8     11.2
merge                                  1      3.5      1.4      4.9
remove a panel                         1      3.2      1.4      4.6
undo                                   1      0.0      0.3      0.3
border width, nothing selected         1      1.2      1.5      2.8
border colour, one panel selected      1      4.5      0.3      4.9
select a panel                         5      3.8      8.3     12.1
select a second panel                  5      2.4     12.3     14.6
tap outside every panel                5      3.0      0.0      3.0
select a border of the page            5      8.1     16.6     24.7
select the newest planned line         5      8.3      0.1      8.4
add a line                             5     11.5      1.9     13.3
move the newest line                   5      2.0      1.9      3.8
move the oldest line                   5     25.9      2.0     27.8
remove the oldest line                 5     16.8     12.7     29.5
grid 2 by 2                            5      4.4      9.8     14.1
merge                                  5      4.4      1.9      6.3
remove a panel                         5      4.5      1.8      6.4
undo                                   5      0.0      0.4      0.4
border width, nothing selected         5     26.1      1.9     28.0
border colour, one panel selected      5      6.0      0.7      6.6
select a panel                        15      7.9      8.5     16.4
select a second panel                 15      5.0     11.0     16.1
tap outside every panel               15      2.7      0.1      2.8
select a border of the page           15     14.5     29.1     43.6
select the newest planned line        15     11.2      0.1     11.3
add a line                            15     16.3      2.3     18.6
move the newest line                  15      3.0      2.4      5.4
move the oldest line                  15    103.1      2.5    105.6
remove the oldest line                15     74.5      0.0     74.5
grid 2 by 2                           15      5.8     17.4     23.2
merge                                 15      5.6      2.4      8.0
remove a panel                        15      6.7      2.4      9.1
undo                                  15      0.0      0.4      0.4
border width, nothing selected        15    100.8      2.4    103.2
border colour, one panel selected     15     79.6      1.6     81.2
```

```text
tap                              renders commits      ms
open                                   4       5      81
select a panel                         2       2      42
select a second panel                  2       2      50
merge                                  1       1      48
undo                                   1       1      39
unselect a panel                       1       1      36
unselect the other panel               1       1      35
tap outside every panel                2       2      37
select a border of the page            2       2      62
select a panel, a border held          1       1      38
press Vertical line                    1       1      34
add the line                           2       2      50
let go of the middle grip              2       5      48
select a panel, a line held            2       2      51
press Grid                             1       1      32
press Columns +                        2       2      66
pick Dark grey                         2       2      48
remove                                 1       1      44
undo                                   1       1      36
tap outside, a new plan                2       2      35
the same tap outside again             1       1      32
select a border, a new plan            2       2      53
select a panel, a border held          1       1      39
select the same border again           1       1      35
```

### After each fix, at 15 requests
Each column is the total time in ms after the fixes named above it, measured with `npm run speed`. F4 and F5 were measured together, and F6 changes the renders, not the times.

| Tap | Before | F1 | F1, F2 | F1, F2, F4, F5 |
| --- | --- | --- | --- | --- |
| select a panel | 26.6 | 22.8 | 14.1 | 16.4 |
| select a border of the page | 114.8 | 99.2 | 37.9 | 43.6 |
| tap outside every panel | 5.2 | 5.4 | 2.3 | 2.8 |
| move the oldest line | 274.0 | 116.5 | 105.4 | 105.6 |
| border width, nothing selected | 276.7 | 116.4 | 133.4 | 103.2 |
| border colour, one panel selected | 217.9 | 86.5 | 84.3 | 81.2 |
| undo | 4.9 | 4.8 | 4.8 | 0.4 |
| opening the plugin (calculation only, no requests) | 12.8 | 3.0 | 3.1 | 2.8 |

## Definition of Done
- [x] Each kind of tap listed above, and opening the plugin, is measured on the Mac before and after the change. The test or script that measures stays in the repo, and both sets of numbers are in this note. Evidence: `npm run speed` (`__tests__/speed/`), tables under "Measurements on the Mac".
- [x] Every tap writes one `CPTIME` line to the device log, with three times in ms: the handler, the working out of the plan, and the render. Evidence: `tapTimeLine` in `src/plan.ts` and `src/tapClock.ts`; `__tests__/tapLog.test.tsx` drives the working page and finds one line per tap.
- [x] All existing tests pass, unchanged in what they assert. Only the tests of the selection row's place may change, and only through [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]. Evidence: `npm test` on 2026-12-23, 42 suites and 1199 tests passed; no existing test file was edited.
- [x] `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean, and `cmp` finds the six files shared with supernote-composition-guides identical. Evidence: run on 2026-12-23; `cmp` also finds the five files shared with supernote-plugins-common identical.
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. Evidence: version 0.0.17, 2026-12-23.
- [x] The `CPTIME` times from the tablet are in [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]. [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]] holds the times of version 0.0.17.
- [x] A change note says what became faster. Evidence: [[CHG-20261223-Taps-On-The-Working-Page-Answer-Faster]].
- [~] The pages are found quick enough on the tablet. Superseded by [[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]. Reported 2026-12-23: clearly faster, but not that it is quick enough.

## Steps
- [x] Write the measurement and record the "before" numbers, before any other code changes. Evidence: `npm run speed`, numbers under "Before the change".
- [x] Add the log line per tap. Evidence: "CPTIME tap time", "CPTIME open" (see Outcome).
- [x] Remove the causes named under Findings, the largest first, and measure after each. Evidence: F1, F2, F4, F5 and F6 are in; the numbers after each are under "After each fix, at 15 requests".
- [x] Install, and read the log with `adb logcat -d -s ReactNativeJS | grep CPTIME`. Installed as 0.0.17; the times are in TASK-0085.


## Notes
- The change of model continues in [[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]: there the panels are kept as outlines, and planning no longer works on pixels. This task stays as it is, and the first step of that feature starts on its finished code.
- The Mac is much faster than the Supernote, so its numbers only compare before with after. The render time in the log does not include the refresh of the e-ink screen.
- `CPTIME replay` (`replayLine` in `src/plan.ts`, called in `App.tsx`) already times the working out of the plan. RISK-0009 has Mac times for plans of 1, 5 and 10 requests.
- `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts` are among the six shared files. A change there must also go into supernote-composition-guides, so prefer a cause outside them.
- [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]] also edits `App.tsx`. Neither task needs the other, but two implementers must not edit that file in the same working tree at once.
- Impact: no `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. Risk scan: the runtime risk is RISK-0009; no other trigger applies.

## Outcome
Taps on the working page now take half to a third of the time they took on the Mac, and nothing that is planned or drawn changed. It is not on the Supernote yet, so the tablet's own times are still missing.

What each fix changed:
- **F1, quicker walls.** A level or upright piece of a line is now painted into the walls (the 4 px cells that mark border ink) as one rectangle, not in 2 px steps. The new `pageStrokeWalls` in `src/fastWalls.ts` does this and gives the same cells as `applyPageStrokes`. `wallsWithPlan` in `src/edits.ts` and `wallsForTicks` in `src/plan.ts` use it. Moving the oldest of 15 lines went from 274 to 117 ms.
- **F2, open spaces remembered.** When a tap finds no panel because the empty space there reaches every edge of the page, that space is now kept with its walls. The next tap in it, and the look for a border near it, need no flood fill. This is `findPanel` and `answerIsKnown` in the new `src/openSpaces.ts`, used by `src/edits.ts`. Selecting a border went from 99 to 38 ms.
- **F4, the slant answer kept.** Whether a held border may slant is still worked out when the border is selected, because the end grips show only when it may. The answer is now kept with the plan (`slantPair` in `src/requests.ts`), so later renders, Undo back to the plan and the slant itself do not try the merge again. A refused slant gives the same sentence at once, which `__tests__/keptAnswers.test.ts` shows.
- **F5, the column's values kept.** `heldLines`, the border under a tap, `borderHeld` and `settingsShown` in `src/requests.ts` keep their answers with the plan object; `canMerge` in `src/edits.ts` keeps its answer with the walls and the panels' cells. Undo went from 4.9 to 0.4 ms.
- **F6, one repaint less.** "Looking for the panel…" is now left out when every answer the tap needs was found before, including an open space. Tapping the same place outside the panels again, or the same border again, now renders once instead of twice. "Working it out…" still shows on every change that works the plan out, since each of them does real work.

The new log lines (`src/plan.ts`, written by `App.tsx`):
- One line per tap, such as "CPTIME tap time: move a line, handler 2 ms, plan 140 ms, derived 30 ms, shown after 190 ms, 2 renders, 15 steps worked out". "derived" is what the renders after the tap worked out; "steps worked out" counts the requests the replay worked out.
- One line per device read while the plugin opens, such as "CPTIME open: readLayers 120 ms", and one line when the page first answers a tap, such as "CPTIME open: usable after 1450 ms". The reads are timed in `App.tsx`; `src/supernote.ts` did not change.

Tests added: `__tests__/fastWalls.test.ts` (the cells of 2,400 random pages, compared one by one), `__tests__/openSpaces.test.ts`, `__tests__/keptAnswers.test.ts` and `__tests__/tapLog.test.tsx`, 29 tests in all.

Reported 2026-12-23 on version 0.0.17: the pages are still slow; the times the tablet measured are in [[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]]. A move of an older line still works every later request out again (F3), which is the largest cost left: 105 ms at 15 requests on the Mac.
