---
type: "[[task]]"
id: TASK-0132
title: "Draw always closes the screen"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]", "[[TASK-0133-The-Band-Shows-A-Warning-Sign]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw always closes the screen

After this task, the plugin's screen closes after every Draw, also when something went wrong. The user sees their page at once.

## How it is in 0.0.42
The screen closes only after a Draw that one undo takes back and that went right in every step (`closesAfterDrawPlan` in `src/plan.ts`). After any other Draw, and after every Draw with "Template", it stays open with a text.

## The rule, from Drawing Guides and Tone Fill
- The screen closes after every draw, however it ends (supernote-perspective-guides TASK-0149, supernote-tone-fill TASK-0104).
- What can be known beforehand is said before Draw. What went wrong is written to the device log only.
- The progress bar shows full for a moment first, as now.

## What changes
- Draw with "Layer on top" and with "Template" both close the screen at the end, also when Draw changed nothing because the page had changed, and when a step throws.
- Every text that showed after a Draw goes to the device log. What the user has to know beforehand stands in the band before Draw: that undo cannot take this Draw back and why, that "Template" adds a page after this one and the open page stays, and that an old border stays in sight.
- "Close" as the word at the left of the title bar goes, since no page is left open after a Draw. A tap on a saved template and the pages of the templates stay as they are.
- No safety step of Draw changes: only what is shown after it.

## Definition of Done
- [~] Failing screen tests first: the screen closes after a Draw that undo cannot take back, after one that failed, after one that threw, and after "Template" with and without a new page. The log holds the text. The screen tests exist and pass, but were written after the code.
- [x] A test: each reason known beforehand for which undo will not work shows in the band before Draw.
- [x] README, help, a step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it, and the sentences for `CLAUDE.md` are written here.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner sees the screen close after every Draw on the Supernote.

## Outcome, 2026-12-28
The plugin's screen now closes after every Draw, also when Draw changed nothing or a step threw, and the band says beforehand what cannot be undone. Built and tested in node, not yet seen on a Supernote.

- **Where.** `closeAfterDraw` in `App.tsx` writes the texts to the device log and closes; `foreseenNoUndo` in `src/drawWhite.ts` and `noUndoWarning` in `src/plan.ts` say the reason before Draw. `closesAfterDrawPlan` is gone. No safety step of Draw changed.
- **Tests.** In `screen.test.tsx` and `help.test.tsx`, and `layerOnTop.test.ts` for every reason and its text; the screen test shows one of the reasons, planned clears, in the band. They were written after the code, not before it, so the first box stays open. With the close switched off by hand, 12 screen tests failed.
- **Readings chosen.** A refused step, a lasso that holds other lines than planned and a stroke that cannot be read are not knowable before Draw, so the band does not name them. A warning also stands beside a message about the last tap. "Close" at the left of the title bar stays only after a saved template added a page.
- **What the user no longer sees.** A "Template" Draw that could not remove the page it added says which page to keep in the device log only, as the note asks.

Sentences for `CLAUDE.md`, written there on 2026-12-28: "The screen closes after every Draw, however it ends; what Draw did goes to the device log. The band says before Draw why the Supernote's undo cannot take it back, that "Template" adds a page after this one, and that an old border stays in sight." In the description of the title bar, "Cancel at the left (Close after a Draw that changed the note)" becomes "Cancel at the left (Close after a saved template added a page)". Every sentence that says what "the page says" after a Draw now means the device log.

## Seen on the Supernote, 2026-12-28, 0.0.43
The screen closed after both Draws with "Layer on top". It also closed after a Draw with "Template" that added a page (copy B, 16:27). And it closed after a Draw with a planned clear (16:47); the drawings were gone from the page. "Add an empty page" was not tried.
