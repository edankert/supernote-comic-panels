---
type: "[[task]]"
id: TASK-0073
title: "\"Update this page\" copies partly erased strokes as rebuilt ones"
status: superseded
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, on planning FEAT-0010", "Cockpit card e33864f68f26, 2026-12-22, on the round end of a rebuilt stroke (accepted)"]
parent: "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]"
effort: "M"
due: ""
depends: ["[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]","[[TASK-0048-Draw-As-Template-On-The-Main-Page]]"]
blocks: ["[[TASK-0075-Walk-Partly-Erased-Strokes-On-The-Supernote]]"]
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]","[[TASK-0046-Rules-For-Making-The-Page-Template]]","[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0011-Partly-Erased-Strokes-On-Device]]","[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
superseded_by: "[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]"
---

# "Update this page" copies partly erased strokes as rebuilt ones

After this task, "Update this page" is offered on a page with partly erased strokes, and the new page shows them. Today it is refused, because a copy of such a stroke is stored but not drawn (`updateBlockers` and `updateRefusal` in `src/template.ts`).

**Not needed any more once 0.0.46 is tried (2026-12-28).** [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]] is built and copies partly erased strokes exactly with a sticker. This task is cancelled when the steps of TST-0008 for it pass on the tablet.

## Waits for
The owner's walk of [[TST-0008-Panels-Become-The-Page-Template-On-Device]]. "Draw as: Template" has never run on a Supernote, and this task changes the same steps. The walk checks today's refusal (its step 7, page 4), so it comes first. Its result is recorded in [[TASK-0048-Draw-As-Template-On-The-Main-Page]].

## The rules
- The copy to the new page takes a rebuilt stroke in place of each piece, made by the first part of [[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]. The open page is not changed for it.
- The new page must hold the number of strokes the plan worked out, layer by layer, or the old page stays. One piece can become several strokes, so the count comes from the rebuilt list.
- When one piece cannot be rebuilt, "Update this page" is refused as today, and the sentence says how many. Updating would lose that stroke.
- The other refusals (heading, link, text box, star, key word, picture) stay.

## Definition of Done
- [~] Tests in `__tests__/template.test.ts`: offered when every piece can be rebuilt; refused with the count when one cannot, and when the note file has an unknown layout. Superseded by [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]: the sticker copies the pieces as they are, so nothing is rebuilt.
- [~] Tests in `__tests__/templateRun.test.ts`: the rebuilt strokes go to the right layer in place of the pieces, the count includes them, and a wrong count leaves the old page. Superseded by [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]: the sticker copies the pieces as they are, so nothing is rebuilt.
- [~] `__tests__/templateCalls.json` is unchanged for pages without partly erased strokes. Superseded by [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]: the sticker copies the pieces as they are, so nothing is rebuilt.
- [~] [[FEAT-0007-Panels-Become-The-Page-Template]] ("Acceptance", "Open question") and step 7 of TST-0008 say what is true now. A change note is written. Superseded by [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]: the sticker copies the pieces as they are, so nothing is rebuilt.
- [~] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six files shared with supernote-composition-guides unchanged. Superseded by [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]: the sticker copies the pieces as they are, so nothing is rebuilt.

## Notes
- Files: `src/template.ts`, `src/template-run.ts`, `src/supernote.ts`, `App.tsx` (whether it is offered is worked out when the page opens), tests.
- Reading the note file takes time (0.85 s for 660 KB in the probe). Read it only when the page holds a partly erased stroke.
