---
type: "[[task]]"
id: TASK-0133
title: "The band shows a warning sign"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: "2026-12-28"
source: ["Chat, 2026-12-28, on taking the template away and on a warning in the band"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]", "[[TASK-0132-Draw-Always-Closes-The-Screen]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The band shows a warning sign

After this task, a message that warns looks different from an ordinary one in the white band under the title bar. Today both are the same plain text, so a warning is easy to miss.

## Handoff, 2026-12-28, 15:59
- **Done:** the shared band in Drawing Guides (its TASK-0155), the rule in REF-0008 of supernote-plugins-common, and a message to the sessions of the four other plugins.
- **Built** in this plugin and read by the main session, which closed two gaps: the old-border warning now also shows when the chosen layer holds drawing, and "Undo cannot" no longer stands twice in one warning.
- **Checks,** 15:56: `npm test` 2772 of 2772 in 74 s, over the limit of 60 s with the load of the Mac going to 47 on 12 cores; the run before it took 49 s. tsc, eslint and validate-docs pass. Tone Fill, Figure Guides and Drawing Guides hold the same `src/Look.tsx`.
- **0.0.43 is in `MyStyle` on the Supernote** since 15:58 (card 70a392108eb9), with TASK-0130 to TASK-0133 and the fixes for 0.0.42.
- **Copy A is good** (16:17): all five steps with "Layer on top" passed. Copy B is good too (16:27): steps 6 to 8 passed, and "Template" made the new page.
- **The shared `src/PanelPicker.tsx`** with `warning` is copied from Drawing Guides and in 0.0.44 (card 2942ca4fa4b4).
- **A line of the owner's own as a panel border is good too** (16:32): only at its new place on the new page, and still on Main Layer of the old one (TASK-0130).
- **Clear with "Template" is good** (16:47): the band warned that undo cannot take it back, the screen closed and only the drawing went. The band also said wrongly that a page is added; that is [[TASK-0135-Template-Adds-A-Page-Only-When-The-Panels-Change]].
- **Next:** The owner tries what is left of steps 42 to 48 of [[TST-0010-One-Working-Page-On-Device]] and step 15 of TST-0008. The device log runs; the part for 0.0.43 starts at line 115013 of `try42/log.txt` in the scratchpad. The other box waits for the tests of Tone Fill and Figure Guides, which their own sessions run.

## Which messages warn
Only what the next Draw does and the user may not expect:
- an old border stays in sight;
- the Supernote's undo cannot take this Draw back;
- "Template" adds a page.

A hint such as "Tap Draw to put them on the note" is no warning.

## Decided by the owner, 2026-12-28 (card e3d44d351d4e)
The sign is a black triangle with "!" at the left of a warning, and the text of the warning is bold. Ordinary messages keep their look. One question came with the answer: does the warning stand above or below the status messages?

The place, as answered to the owner:
- The warning stands in the same white band, on the top line, directly under the title bar.
- It takes the place of an ordinary hint, such as "Tap Draw to put them on the note." So the band stays one line high and the picture does not move.
- An answer to a tap, such as why a border cannot move, stands on the line under the warning. The warning never goes away while Draw would still do what it warns of.
- While Draw runs, the band shows only the progress.

## Where the change goes
Required 2026-12-28: the other plugins are told about this warning and get it in the same form. Open was whether it belongs in the common notes or in shared code. It is both:
- **Shared code:** `StatusBand` in `src/Look.tsx` takes `warning`. It is built in Drawing Guides (its TASK-0155) and copied to every plugin with that file. A message without a warning keeps its look.
- **The rule:** what is a warning, when it shows and where, in REF-0008 of supernote-plugins-common.
- **The other plugins:** the session of each one takes the file over and decides from the rule which of its messages warn.

Here: copy `src/Look.tsx` and `__tests__/look.test.tsx` once TASK-0131 and TASK-0132 are built, and give the warnings to `warning`.

## Definition of Done
- [x] The owner's choice is written here before any code changes.
- [x] Failing tests first: a warning shows the sign, an ordinary message does not, and the band stays one line high for a message that fits.
- [x] `src/Look.tsx` is the same in the three repos (`cmp`), and their tests pass. Run on 2026-12-28, 17:57 to 18:06: Tone Fill 1114 of 1114, Figure Guides 3303 of 3303, Drawing Guides 1746 of 1746; the file is the same in all of them and here.
- [x] README, help, a step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it, and the sentences for `CLAUDE.md` are written here.
- [x] The owner sees on the Supernote which message is a warning.

## Outcome, 2026-12-28
A warning in the band now has the black triangle and bold text, and hints give way to it. Built and tested in node, not yet seen on a Supernote.

- **Where.** `App.tsx` builds one warning text and hands it to `StatusBand` as `warning`; `withWarnings` and `NO_UNDO_WARNING` are gone. `src/Look.tsx` and `__tests__/look.test.tsx` are copies from Drawing Guides, the same by `cmp`.
- **The warnings, in the order they stand.** "Undo cannot take this Draw back: it removes drawing." (also "old lines are on another layer", "old lines are on two layers", "a line lies too close", "it makes a new layer"). "Draw adds a page after this one. Undo cannot take it back." "An old border stays: your line on Main Layer. Erase it.", "An old border stays: it is in the template. Set another one.", or "Old borders stay: the template and Main Layer. Change both."
- **Tests.** "a warning in the band (TASK-0133)" in `__tests__/screen.test.tsx`, written before the code and failing then. Older screen tests that read a hint under a warning were changed. The measuring helper of `screen.test.tsx` now counts a view as never lower or narrower than its border, as the triangle is drawn from borders.
- **Readings chosen.** The count "2 panels selected." counts as a hint and gives way. "Working it out…" and what a new line will cut are ordinary messages and stand under the warning, so the band is two lines while they show. The warning of an old border keeps what was last seen while the plan is looked at again, so that it does not blink. When the chosen layer also holds drawing, the old-border warning shows with the line about that layer under it.
- **Not proven.** How wide bold text is on the tablet: the test counts letters and does not know bold. A layer name of about 40 letters makes the old-border warning 93 letters long, which by the count of the tests wraps to a second line.

Sentences for `CLAUDE.md`, written there on 2026-12-28: "A warning (what the next Draw does that the user may not expect: undo cannot take it back, a page is added, an old border stays) goes to `warning` of `StatusBand`, in that order, and shows a black triangle with "!" and bold text. Hints and the count of selected panels give way to it; other messages stand under it. While Draw runs only the progress shows."

## Seen on the Supernote, 2026-12-28, 0.0.43
The owner saw the triangle and the bold text in the band before a merge with "Layer on top", on one line. On copy B the band also warned that "Template" adds a page. The warning of a planned clear was seen at 16:47.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> May Comic Panels 0.0.43 go on the Supernote, in place of 0.0.42? It has the repairs for the faults of 0.0.42, "Layer on top" without white inside a panel, the screen that closes after every Draw, and the warning with the triangle.
> Decided: install 0.0.43.
