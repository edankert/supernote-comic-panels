---
type: "[[task]]"
id: TASK-0135
title: "Template adds a page only when the panels change"
status: done
phase:
owner: unassigned
created: "2026-12-28"
updated: "2026-12-28"
source: ["Chat, 2026-12-28, on 0.0.43, before a Draw with only a planned clear"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0133-The-Band-Shows-A-Warning-Sign]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Template adds a page only when the panels change

After this task, the band says "Draw adds a page after this one" only when Draw will try to add one. A Draw that only clears drawing adds no page and does not try to.

## What happened on 0.0.43
"Template" was chosen on a page whose panels are all in its template, and only a clear was planned. Asked then: does "Template" add a page at every Draw? The band said that undo cannot take the Draw back and that it adds a page. The Draw (16:47:10) removed the drawing. Then it worked 4 s on a new page and refused it: "picture keeps 0", "refused at the open page could not be told from the new page". So no page came, and the band was wrong. The rule in `App.tsx` is `addsPage = drawAs === 'template' && !linesOnly && canDraw`: it does not ask whether anything goes into the new background.

## What changes
- With "Template" and "Update this page", when nothing would go into the new background, Draw does the rest of its work (the clear) and makes no template and no page. Nothing goes in when no line and no white mark is planned, no line of this plugin stays on the page, and no straight line of the user's is a panel border.
- The band then says nothing about a page. The warning that undo cannot take the clear back stays.
- One rule decides both, in a file with no device calls, so that the band and Draw cannot disagree. The check in `src/template-run.ts` that refuses a page it cannot tell apart stays as it is.
- "Add an empty page" stays as it is: it adds a page also with the same panels.
- Not changed here: every Draw that changes the panels still adds a page and keeps the old one, as decided on 2026-12-27, until [[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]].

## Definition of Done
- [x] Failing tests first: a page with its panels in the template, "Template", only a clear planned: the band does not name a page, Draw clears and adds no page and starts no template run. With one line planned, with a line of this plugin on the page, and with a border line of the user's, both stay as they are.
- [x] README, help, a step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it where needed. The sentence for `CLAUDE.md` is written here.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner sees on the Supernote that the band names no page before a Draw that only clears.

## Outcome, 2026-12-28
The band no longer names a new page before a Draw that only clears drawing and leaves nothing for a new background, and that Draw starts no template run. The rule is `templateAddsNothing` in `src/template.ts`; the band, the warnings under the rows, the notes on the Template page and `drawTemplate` in `App.tsx` all ask it.

- **Failing first:** the screen test "names no page for a clear alone" failed because the band said "Draw adds a page after this one.", and the rule's test in `__tests__/template.test.ts` failed because the function did not exist. The three screen tests where a page is still added passed before and after.
- **Not yet looked:** until the page has looked for the user's border lines, the band keeps naming the page.
- **The layer Draw draws on** counts with the ticked Panel layers, because the template run takes its lines into the background too.
- **Partly erased strokes** do not count: a clear alone adds no page for them, and they stay on the page as they are. The note's three conditions do not name them.
- **A border line of the user's that the clear itself removes** still counts, so that Draw works as before.
- **Checks:** `npm test` 2777 of 2777 in 49 s, tsc, eslint and validate-docs pass. The main session read the change.

## Handoff, 2026-12-28, 17:13
- **0.0.44 is in `MyStyle` on the Supernote** since 17:12, with this fix and the shared `src/PanelPicker.tsx` of Drawing Guides (approved on card 2942ca4fa4b4). The picker takes `warning` now; no page of this plugin uses that yet.
- **Checks before the install:** `npm test` 2777 of 2777 in 42 s, tsc and eslint; the seven files shared with Drawing Guides are the same by `cmp`.
- **Next:** The owner tries step 49 of [[TST-0010-One-Working-Page-On-Device]]. The device log runs; the part for 0.0.44 starts at line 257296 of `try42/log.txt` in the scratchpad.

## Seen on the Supernote, 2026-12-28, 0.0.44
The three steps passed: before a Draw with only a clear the band names no page; that Draw took the stroke away and the number of pages stayed the same; with a line planned too, the band says that Draw adds a page. The USB cable was off, so no device log of this try was read.

Sentence for `CLAUDE.md`, written there on 2026-12-28 after the one about "Update this page": "A Draw with only planned clears makes no template and adds no page, and the band names none, when no line of this plugin stays on a layer that goes into the background and no straight line of the user's is a panel border (`templateAddsNothing` in `src/template.ts`)."
