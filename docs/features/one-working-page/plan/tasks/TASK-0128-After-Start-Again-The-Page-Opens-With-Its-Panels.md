---
type: "[[task]]"
id: TASK-0128
title: "After Start again the page opens with its panels"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on 0.0.40"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]]", "[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# After Start again the page opens with its panels

After this task, a page that was only cleaned with "Start again" and "Draw" opens with the panels the user sees on it. Ticking the template by hand also finds the panels split by the user's own lines.

## What happened
- "Start again" turns off every tick under Panel layers for that page, and the plugin keeps that while it runs. The owner tapped Start again and Draw at 13:00:56 to take the old lines away. The next opening at 13:01:38 had no tick, so no panel was found.
- At 13:02:25 one tick was put on, the background. The four rows were found, not the seven panels. The six lines that split two of the rows lie on Main Layer, which stayed unticked: the check of [[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]] runs only at an opening without ticks of its own.
- The width of the lines is not the cause. They are 10 px wide.

## What changes
- After a Draw whose plan held Start again and nothing drawn after it, the page has no ticks of its own any more. The next opening uses the usual ticks and looks for the user's lines.
- When new panels were drawn after Start again, the ticks stay the page's own, as today: the old template must not come back into the plan.
- Ticking the template or a layer by hand also ticks the layers with a straight line of the user's that splits a panel. A layer the user unticked by hand stays unticked. Start again unticks nothing "by hand".
- Within the opening, Start again works as today.

## Definition of Done
- [x] Failing screen tests first that repeat the owner's steps on a page of four template rows with six upright lines on Main Layer: Start again, Draw, close, open, Select all gives seven panels; and with ticks of its own, ticking only the background gives seven.
- [x] A test: Start again, a Layout, Draw, close, open keeps the page's own ticks.
- [x] README, help, step 42 of [[TST-0010-One-Working-Page-On-Device]] and a change note say it where needed. The sentences for `CLAUDE.md` are written here.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [~] The owner sees the seven panels after Start again and Draw. Moved to TST-0010 step 42: the tests on the computer pass (`__tests__/screen.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome, 2026-12-28
A page cleaned with "Start again" and "Draw" now opens with the usual ticks, and ticking by hand also ticks the layers of the user's splitting lines. Built and tested in node, not yet seen on a Supernote.

- **Cause and fix.** `App.tsx` kept the empty ticks of the page after the Draw (`pageTicks`), and a page with ticks of its own was never checked for the user's lines. `forgetStartAgainTicks` now drops them after a Draw that held Start again and nothing drawn after it, and `toggleRow` asks for the line check.
- **Tests.** Three screen tests under "Start again (TASK-0062)" in `__tests__/screen.test.tsx`. The two for the fault failed before the fix. The Layout test passed before and after, since it guards behaviour that stays.
- **Readings chosen.** "Nothing drawn after it" means no planned line that is not white. Ticking any layer or the template by hand turns the line check on; unticking does not. After the second opening the layer Panels is ticked too when it holds this plugin's lines.

**A page with "Template" chosen no longer waits seconds.** The log of 0.0.40 shows 3.6 s between finding the panels and answering a tap (usable after 6.5 to 8.6 s, against 2.9 s). The time went to the warning about panels that only the user's own lines close off (`userBorderPanels` in `src/template.ts`), which walked every cell of the page twice, at the opening and at every press. This task makes the user's lines ticked more often, so it would have come back at every press.
- The count now walks stretches of empty cells instead of single cells, and `App.tsx` works it out after the page shows, so no tap waits for it. The last count of the page stands until the new one is there.
- On the Mac, a page built from the log's 54 lines went from 449 to 52 ms. Not measured on the Supernote yet.
- `__tests__/panelsLost.test.ts` compares the count with the old one on 300 random pages.
- `npm test` on the final code: 2718 of 2718, 109 files, 41 s, no limit exceeded.

**Sentences for `CLAUDE.md`.** After "a layer unticked by hand stays unticked while the plugin runs." add: "Ticking the template or a layer by hand also runs that check. After a Draw of a Start again with no new panels, the page has no ticks of its own any more."
