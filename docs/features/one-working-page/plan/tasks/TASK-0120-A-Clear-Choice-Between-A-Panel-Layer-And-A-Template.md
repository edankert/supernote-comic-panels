---
type: "[[task]]"
id: TASK-0120
title: "A clear choice between a panel layer and a template"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27, on Border off, the choice between layer and template, and saved templates"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0005-Which-Panels-To-Support-And-What-Stays-Or-Goes]]", "[[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]]", "[[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A clear choice between a panel layer and a template

After this task, the owner sees and sets in one place whether the panels are a layer on top of the drawing or the template under it.

> [!note] Reported — 2026-12-27
> Required since 2026-12-27: Border off stands beside Clear drawing. One clear setting says whether the panels are a layer or a template. A panel layer lies on top, with white over the gaps. With either choice the user can save a real template, of the panels with the background or of the background alone, under a name they type, in MyStyle.

## What there is today
The choice exists, but it is hard to find. It is the row "Draw as", with "Template" and "Lines on a layer", on the page Page set-up. "Lines on a layer" does not say that the layer is on top, and it leaves the gaps open.

## What changes
- A row "Panels" under the picture on the working page has two buttons, "Layer on top" and "Template"; the chosen one is black (decided 2026-12-27). The row "Draw as" on Page set-up goes.
- With the panel layer, Draw does what [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] says. With the template, Draw does what it does today.
- The band says in one sentence what Draw will do with the chosen value. Until [[TASK-0121-The-Panel-Layer-Lies-On-Top-With-White-Gaps]] is built it must not promise white gaps, nor that the layer is on top.
- Rows that mean nothing for the chosen value do not show.
- The help page explains both ways in one topic.

## Definition of Done
- [x] Screen tests: the setting shows its value without opening another page; each value gives the right Draw and hides the rows it does not use.
- [x] The help page (`src/helpTopics.ts`), the screen words (`src/plan.ts`), the README, a change note and one new step in [[TST-0010-One-Working-Page-On-Device]] say what is true now. The sentences of `CLAUDE.md` that must change are written in this note.
- [x] `npm run speed:tablet` ran before the first change and after the last one, and the figures are in this note.
- [x] `npm test`, `npm run both-ways`, `npx tsc --noEmit`, eslint, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Notes
- Impact: this settles the part of [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]] that was left open: both ways are offered. No `REQ-*` or `ADR-*` note exists. Risk scan: no trigger applies.

## Outcome
The working page has a row "Panels" under the picture with "Layer on top" and "Template", and the chosen one is black. The row "Draw as" is gone from Page set-up. A tap on either button shows one line in the band that says what Draw will do, until the next message. Draw's device calls and safety steps are as before. Nothing was tried on a Supernote.

Readings that were chosen:
- "Rows that mean nothing for the chosen value" are the template row on Page set-up and the warnings under the rows. Both show only with "Template". "Draw on layer" stays with both values, because a Draw with "Template" puts its lines on that layer first.
- The band's sentence replaces the hint about the plan while it shows. A reason why "Update this page" is refused is still said after it.
- With "Layer on top" the sentence names the layer under "Draw on layer" and promises neither a layer on top nor white gaps.
- The picture is a little smaller, because the row takes 47 px: 608 x 811 instead of 616 x 821 on a 1024 x 1365 window, and 989 x 1318 instead of 996 x 1328 on 1404 x 1872.

The change note is [[CHG-20261227-The-Row-Panels-Chooses-Layer-Or-Template]]. The new step in [[TST-0010-One-Working-Page-On-Device]] is step 39.

`npm run speed:tablet` ran three times before the first change and three times after the last one, close to each other on the same Mac. The figures are the median of each three, in estimated tablet milliseconds. Over 157 presses the sum went from 25160 to 24170. No press became slower by more than 10 ms and 15 %. These tasks change no planning code, so the difference is the Mac's load. Examples, before and after: first line on a new ruled page 120 and 130; first line in a slanted panel 370 and 340; seven cuts, level line across three panels 560 and 530.

`npm test` had 80 suites and 2515 tests, all passed (before the change: 77 suites, 2462 tests). Two earlier full runs each lost one worker to a segmentation fault (SIGSEGV), once in `deepPoint.test.ts` and once in `dropDown.test.tsx`; neither file is touched and both pass alone. `npm run both-ways` compared 300 of 300 plans with 0 differences. `npx tsc --noEmit` and eslint on `src`, `App.tsx`, `__tests__` and `testing` report nothing. The `cmp` comparisons of the shared files show no difference. `bash tools/scripts/validate-docs.sh` is OK, with a warning about TASK-0068 that these tasks do not touch.

Sentences of `CLAUDE.md` that must change:
- "under it Border width, Border colour, Gaps and the number rows ... and under both, over the full width, the rows Draw on layer and Page set-up" becomes "the row Panels (`src/PanelsRow.tsx`: \"Layer on top\" or \"Template\", the chosen one black) and the rows Draw on layer and Page set-up".
- "Page set-up (`src/PageSetUp.tsx`, with the margins, Panel layers and Draw as)" becomes "with the margins, Panel layers, Templates and, with \"Template\" chosen, the row that opens the Template page".
- "With Draw as \"Template\"" becomes "With \"Template\" chosen in the row Panels", in each place where "Draw as" is written.

Merged into the project folder on 2026-12-27 with [[TASK-0116-A-Side-At-The-Page-Edge-Can-Be-Dragged-Back]], [[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]], [[TASK-0118-Snap-Shows-That-A-Line-Snapped]] and [[TASK-0119-The-Four-Side-Buttons-Go]]: `npm test` 2540 passed in 81 files, `npm run both-ways` 300 of 300 with 0 differences. Installed as 0.0.38; the owner has not tried it yet.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner, card 77462deeb4e9)
> The place of this choice.
> Decided: a row "Panels" under the picture on the working page, with the buttons "Layer on top" and "Template", so that the chosen one is always in sight.
