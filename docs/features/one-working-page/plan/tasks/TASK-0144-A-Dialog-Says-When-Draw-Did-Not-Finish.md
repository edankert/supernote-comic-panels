---
type: "[[task]]"
id: TASK-0144
title: "A dialog says when Draw did not finish"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["The owner, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A dialog says when Draw did not finish

After this task, the screen closes after every Draw, and when Draw did not do what it promised, a dialog over the note says so. Today that text goes only to the device log, so it looks as if nothing happened.

> [!note] Reported — 2026-12-28
> When both pages stay after "Template", the screen stays open too, and it seems that nothing was done. Required: the screen closes, and after that a dialog, or something similar, gives the warning.

## What changes
- **When it shows (assumption, wider than the case in the report):** both pages stayed after "Template"; Draw changed nothing; Draw did only a part; Draw failed. The report was about the first case. The others look the same to a user: the screen closes and nothing says why.
- **When it does not show:** after a Draw that did what the band promised, also one that undo cannot take back, because the band says that before Draw.
- **How:** the screen closes first, then `NativeUIUtils.showRattaDialog` shows the Supernote's own dialog. It showed over the note without a screen in supernote-event-probe TST-0015; the right button answers `true`, the left `false`, and a tap beside it does nothing (supernote-plugins-common REF-0014). Showing it right after `closePluginView` is not measured yet.
- **The text:** at most three short sentences: what happened, what is on the page now, what to do. When both pages stay, it names both page numbers and says to keep the old page until the user has compared them; a number is named only when a read right before shows it.
- **The buttons:** "Close" at the left and "Open again" at the right, which opens Comic Panels on the open page.
- **When the dialog cannot be shown,** the same text stands as a warning in the band at the next opening of the plugin, once.

## Definition of Done
- [~] Failing tests first: closing comes before the dialog; one dialog for each of the four cases and none after a good Draw; both buttons; a dialog that throws or never answers leaves the plugin usable and gives the warning at the next opening. The tests exist (`__tests__/drawUnfinished.test.tsx`); the page tests came after the code.
- [x] Help page, README and a change note are right, and `npm test`, tsc and eslint pass. (2026-12-28: `npm test` 3075 of 3075, tsc clean, eslint 0 errors.)
- [~] The dialog shows on the Supernote after the screen has closed. Moved to TST-0008 step 19: the tests on the computer pass (`__tests__/drawUnfinished.test.tsx`); nobody has seen this on the Supernote yet.
- [x] The other plugins are told (required 2026-12-28): the rule is in supernote-plugins-common REF-0008, and the sessions of Drawing Guides, Tone Fill, Figure Guides and Layer Tools have a message.
- [~] They are told, and REF-0008 says, whether it works right after the screen has closed. Figure Guides asks (its TASK-0169) that the log also shows whether `showPluginView` works from the dialog's answer, and what `getLassoElements` gives in the screen that opens then. Moved to TST-0008 step 19: the tests on the computer pass (`__tests__/drawUnfinished.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome
A dialog now says when Draw did not finish. The tests pass, but the tests of the working page were written after the code, so the first box stays open.

## Handoff (builder, 2026-12-28)
Code: the texts, `templateUnfinished` and `drawUnfinished` in `src/template.ts`; `askUnfinished` and `showScreen` in `src/supernote.ts`; `tellUnfinished` in `App.tsx`.

To measure on the Supernote: the dialog right after the screen closed, and "Open again" (`showPluginView` after `closePluginView`). If it cannot show the screen, make the right button "OK" and leave the reopening out.

If closing the screen fails or never answers, the dialog still shows after 5 s at the latest.

A Draw that never ended is named once at the next opening, in the band (tests in `__tests__/drawUnfinished.test.tsx`).
