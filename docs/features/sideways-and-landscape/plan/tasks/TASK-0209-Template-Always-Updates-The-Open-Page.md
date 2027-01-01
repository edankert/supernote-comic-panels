---
type: "[[task]]"
id: TASK-0209
title: "Template always updates the open page"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2026-12-31"
source: ["Chat, 2026-12-31, about the choice \"Add an empty page\""]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Template always updates the open page

Draw with "Template" would always give the open page its new background, and the choice "Add an empty page" would go from Page set-up.

Asked 2026-12-31: is "Add an empty page" still worth having beside "Update this page"? Saving a template and using it from then on gives the same.

## What the choice still gives
- **A new page with these panels in one Draw,** with no file in `MyStyle`. A saved template does the same in a few taps more: Templates, New, Save, tap it, yes. New Template takes planned panels too, so the open page need not change.
- **A way out when "Update this page" is refused,** which is only when the plugin cannot follow the note file to the page's background. "Layer" and a saved template are left then.

## Decided for 1.0.6
Decided 2026-12-31: the choice goes in 1.0.6.

1. The row Page goes from Page set-up, and Draw with "Template" always updates the open page.
2. When that is refused, the band and Page set-up name "Layer" and Templates.
3. A tap on a saved template still adds a page, as now.
4. The code only "Add an empty page" uses goes together with the old planner, before publishing (TASK-0199, step 6).

## Definition of Done
- [x] The choice is made. Evidence: the decision above.
- [x] No text, help step or README line names "Add an empty page" any more. Evidence: `rg "Add an empty" src App.tsx README.md` finds only comments about the run code listed under "Left unused" below.
- [x] Tests: "Template" always updates the open page; a refusal names the two ways left. Evidence: `__tests__/screen.test.tsx` ("always updates the open page", "whose background cannot be changed"), `__tests__/template.test.ts` ("a refusal names the two ways left"); `npx jest` 189 suites, 4475 tests passed.
- [x] Page set-up on the three models, upright and sideways. Evidence: the screen tests at all six window sizes pass; pictures of the upright Manta and Nomad were looked at. Nothing was tried on a tablet.
- [x] The owner sees it on the Manta (2027-01-01, 1.0.11, steps 11 and 13: passed; the log says "This page now has the panels as its background").

## Outcome
The row Page is gone from Page set-up, and Draw with "Template" gives the open page its panels as its background. Where the note file does not let the plugin change the background, Draw is off with "Template", the band says so and names "Layer" and Templates, and Page set-up says why in a row "Template" that stands there only then (or while the page is still being checked). The sentences that named "Update this page" (the layout message, the backup row, the report line, the help step and the README) no longer do. A tap on a saved template adds a page as before; `src/templates-run.ts` is unchanged.

In the band the two sentences read: "This page's background cannot be changed. Draw is off. Choose "Layer", or save the page under Templates." The first one names no way, so the ways stand there once.

### Left unused, for the clean-up (TASK-0199, step 6)
- `PageChoice` value `'add'` (`src/template.ts`) and the `add` branch of `src/template-run.ts`, with the steps and comments that only it uses and their tests in `__tests__/templateRun.test.ts`.
- The `add` variants of the report line in `src/template.ts` (`templateReportLine`).
- Still used, so not to be removed: `unfinishedRunText` and `takeUnfinishedRun` read a `run.json` mark with `how: 'add'` left by an earlier version, and `forgetPageTicks` handles `'add'` for a page added from a saved template.
- `CLAUDE.md` still describes the row Page and "Add an empty page"; it was not edited in this task.

## Handoff (2026-12-31, 16:33)
- **Done:** TASK-0207, TASK-0208 and TASK-0209 are built and committed for 1.0.6. `npx jest`: 189 suites, 4475 tests passed, 75 s. tsc is clean, and `npm run build:plugin` succeeds. `npm run both-ways` ran before TASK-0209: 300 of 300 plans, no differences.
- **Installed:** 1.0.6 is in `MyStyle` on the Manta since 2026-12-31 16:57, approved on card 3c96c91e74ad. The package has the same sha256 on the Mac and the tablet (1c719437…).
- **Waiting for:** The owner's walk of 1.0.6: slanted snapping by the middle and by the ends, which pieces are selected, the grey of a slanted panel, the settings column, Page set-up. Still open from 1.0.5: a first Draw with "Template" on a copy of a note, Draw on the landscape note held both ways, and Backup.
- **Before publishing:** the unused `'add'` code goes with the old planner (TASK-0199, step 6), and `CLAUDE.md` is brought up to date.
- **Set aside:** no second `both-ways` run, since TASK-0209 changes nothing the planners work out.
- **Decided:** the choice goes in 1.0.6.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Install 1.0.6 on the Manta, with TASK-0207, TASK-0208 and TASK-0209 in it?
> Decided: install 1.0.6.
