---
type: "[[risk]]"
id: RISK-0009
title: "Working the plan out again may freeze the page for seconds"
status: closed
owner: user:owner
created: 2026-12-22
updated: 2027-01-01
source: ["Chat, 2026-12-22, on a page without Done and Cancel, new pages, and thin lines that are no borders", "Chat, 2026-12-22, on changes that stay possible after a Draw, and the rules for the other plugins"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]", "[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]]", "[[RISK-0010-Old-And-New-Planning-May-Disagree-About-A-Change]]"]
---

# Working the plan out again may freeze the page for seconds

**Closed on 2027-01-01:** the planner now works on panel outlines (TASK-0199), and the log of a Manta from 1.0.4 on has 106 moves of a line with a middle time of 176 ms and a slowest of 416 ms (TASK-0199, "Tap times in the log"), under the 1000 ms trigger below.

## Description
When a planned line moves, every later change is worked out again ([[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]). Each one needs the walls built and its panels searched, and both run on the JavaScript thread, which also draws the screen and takes taps. On a page with many changes, one move could freeze the page for several seconds.

Two measurements from before any tablet times showed it can be large: a first panel search took about 3 s before it was made faster ([[TASK-0007-First-Tap-In-A-Panel-Answers-At-Once]]), and drawing the strokes into the walls one whole-page grid at a time took 2.4 s.

## What is known
The owner's Supernote has been measured on version 0.0.17: adding or moving a line on his page with a page template took 3 to 10 seconds to show. The table is in [[TASK-0085-A-Press-On-A-Real-Page-Takes-Seconds-On-The-Tablet]], "What the tablet measured".

From now on the Mac measure is `npm run speed:tablet`, which runs with the JIT compiler off, as the tablet has none. The tablet takes about 15 times as long as that measurement (10 to 27 times).

For version 0.0.19, installed on 2026-12-23, the prediction on the owner's page is about 1.1 s until a line shows and 0.4 s of work after it. The aim is 0.3 s. The tablet's log was empty at 11:40, so no times of 0.0.18 are recorded, and the owner has not reported on 0.0.18 or 0.0.19.

The counts and times in the table below are from a Mac with its JIT compiler on, for a plan of lines on a page of 1404 x 1872, each line in a piece the one before made (`__tests__/requests.test.ts`; the walls for the picture are included).

| Requests in the plan | Changed | Wall builds | Panel searches | Time on the Mac |
| --- | --- | --- | --- | --- |
| 1 | the only one | 1 | 0 | 8 ms |
| 5 | first | 9 | 4 | 55 ms |
| 5 | last | 2 | 0 | 11 ms |
| 10 | first | 19 | 9 | 138 ms |
| 10 | last | 2 | 0 | 13 ms |

So each request after the changed one cost about two wall builds and one panel search.

## Mitigation
- [[FEAT-0011-Panel-Changes-Work-On-Outlines-Not-On-Pixels]] is the larger answer: planned changes are worked out on panel outlines, so the walls are no longer built and searched for each one.
- The walls and panels after each request are kept, so only the changes after the moved one are worked out.
- Since [[TASK-0080-Taps-And-The-Selection-Use-Kept-Outlines]], taps read kept panel outlines instead of searching the cells, and a press adds the time of measuring the outlines of the panels it came near (8 to 47 ms on the Mac). The `CPTIME outlines` log line gives that time on the Supernote.
- Since the first run of [[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]], lines, Grids and Layouts paint the walls again only where their lines lie; they are still planned on cells. Moving the oldest of 15 lines takes 19 ms on the Mac instead of 97 ms, and measuring the outlines after a press 8 to 9 ms instead of 26 to 27 ms. A tap's `CPTIME tap time` line names the whole paintings of the walls a line, Grid or Layout still made. The walls kept to start from cost memory: up to 40 copies of about 300 KB each for a page of 1920 by 2560 pixels, besides the walls each step keeps.
- Nothing is worked out while the pen drags; the dashed line follows alone. The work starts when the pen lifts.
- "Working it out…" shows first, and taps made meanwhile are dropped.
- Every run writes its number of changes and its ms to the log (`CPTIME replay`).
- If it is still too slow, the next step is to search only the part of the page round the changed panels.

## Triggers
- A `CPTIME replay` line over 1000 ms on the owner's Supernote.
- The page is reported to hang after a line was moved or + was pressed several times.
