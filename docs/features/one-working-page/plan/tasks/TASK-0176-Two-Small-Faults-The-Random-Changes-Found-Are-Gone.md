---
type: "[[task]]"
id: TASK-0176
title: "Two small faults the random changes found are gone"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["ISS-0007, ISS-0008 and ISS-0009, for release 1.0.0"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[ISS-0007-A-Short-Thick-Piece-When-A-Side-Goes-To-The-Page-Edge]]", "[[ISS-0008-A-Tap-In-The-Margin-May-Or-May-Not-Find-A-Panel]]", "[[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Two small faults the random changes found are gone

## What is seen
- A side moved to the page edge can draw a short piece of border 32 px thick, on a page where two lines lie over each other (seed 75, [[ISS-0007-A-Short-Thick-Piece-When-A-Side-Goes-To-The-Page-Edge]]).
- A tap in the margin sometimes selects a panel and sometimes does not, after borders went to the page edge (seed 42, [[ISS-0008-A-Tap-In-The-Margin-May-Or-May-Not-Find-A-Panel]]).
- Moving a line of a Grid of 2 by 4 took 3.6 to 4.5 s on the Supernote with 0.0.51 ([[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]]).

## Done when
- [x] The smallest page that shows each of the first two faults is a failing test, and then passes. Both tests are in `__tests__/edgeSide.test.ts`: a side dragged to the edge past a line that leaves a side at its end, and a space that two sides at the edge close off. Each failed before its fix.
- [x] Seeds 75 and 42 run again in `__tests__/both-ways/partHolds.both.ts` with no difference. Seed 75 is now in the loop and seed 42 is compared again.
- [x] The move of the third fault is replayed with node's JIT turned off, as `npm run speed:tablet` does, and the figure stands here: moving the upright cut shows after 39 to 56 ms on the Mac, about 0.6 to 0.8 s on the tablet (15 times as long); moving the level cut after 87 ms, about 1.3 s. Median of 5 runs, the scene "Empty page: a cut of a Grid of 2 by 4 moved" in `__tests__/speed/tabletTimes.speed.ts`. No change was made for speed.
- [x] No other plan changes: the tests of plans pass unchanged and both-ways finds no difference. 300 of 300 plans compared (9588 comparisons), 0 with a difference.
- [x] `npm test`, `npx tsc --noEmit` and eslint pass. 4122 of 4122 tests, 161 files; tsc no errors; eslint on `App.tsx src __tests__ testing` no errors, 5 warnings in lines this task did not change. `npm test` took 62 s and both-ways 576 s, over their limits of 60 and 180 s, while other jobs loaded the Mac (load 25 and 100 on 12 cores).

## Outcome

A side dragged to the page edge no longer draws a short thick piece of border. The fault came from one of three places where the side's width is measured: it fell on a line that leaves the side there, so the side seemed 32 px thick. A side that seems that thick is now measured again at more places.

A tap in the margin now finds a space that sides at the page edge closed off, every time. The plugin's quick way of working took any space that touches the page edge for the open space round the panels. It now asks the slower, exact way when a planned line reaches the edge. Such a tap can take longer than before. A space closed off only by new lines that stay away from the edge, against a line already on the page that runs to the edge, is not covered by this check and was not tried.

Moving a line of a Grid of 2 by 4 takes about 0.6 to 1.3 s on the tablet by the replay, not the 3.6 to 4.5 s that 0.0.51 logged. What the replayed time is made of (Mac, JIT off): working out the change takes 24 to 63 ms, of which cutting the panels is 3 to 28 ms and the rest is not named by the log parts; then the screen's rows take 15 to 25 ms, mostly the Width, Colour and Gap values (7 to 20 ms) and whether the line can be slanted (5 ms). Why the tablet was so much slower on 0.0.51 is not known: the replay does not show the 1.1 s of measuring that the log showed. Nothing was tried on a Supernote.

