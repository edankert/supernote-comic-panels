---
type: "[[task]]"
id: TASK-0129
title: "A straight line of the user does not stop Update this page"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on 0.0.40"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]", "[[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A straight line of the user does not stop Update this page

After this task, a page with straight lines of the user's own gets its new page with the template. A Draw with "Template" that still fails says so in at most two short sentences.

## What happened
Draw with "Template" ran on 2026-12-28 at 12:57:52, 13:06:11 and 13:08:11. The first and the last stopped at the same check, after about 39 and 50 s, and the added page was taken away. The second was refused at once, after 9 s, because the page before it read the same: the steps had asked for two copies of page 16 next to each other. That rule stays. The check that stopped the other two:

`a copy on the new page differs from its original: the line on layer 0, number 24: box was [774,711,784,1254] and is [774,711,784,1256]`

- The line is one of the user's own upright lines, x 779, 10 px wide. The log names every field that differs, and only the box does. So the points, the width and the colour are the same, and the copy draws the same line.
- The box follows from the points and the width: the line ends at y 1251, half its width is 5, so 1256 is right. The box of the original was 2 px short. The rule allows 1 px.
- Only the first item that differs was logged, so a later one could still stop the run.

## What changes
- A straight line whose points are the same within 1 px, and whose width, colour and every other field are equal, counts as the same line when the box of the copy is what its points and width give, within 1 px, whatever the box of the original says. Nothing else about the check gets looser: the points, the pen strokes and the order stay as strict as now.
- Every comparison of an item with its copy uses this one rule.
- When copies differ, the log names every item that differs, at most 20, so one try shows all of them.
- The band says in at most two short sentences what was drawn, that no new page was made, and that the page is as it was. The technical reason goes to the log only.

## Definition of Done
- [x] Failing tests first with the values of the log: the box of the original 2 px short passes; a copy with another point, width or colour is still refused, and so is a box that does not follow from the copy's points.
- [x] A test of the whole run on a page with six such lines ends with the new page made.
- [x] A test: the message after a refused copy has at most two sentences and no numbers of layers or items.
- [x] README, help, step 44 of [[TST-0010-One-Working-Page-On-Device]] and a change note say it where needed. The sentences for `CLAUDE.md` are written here.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [x] The owner gets the new page on a copy of page 16.

## Outcome, 2026-12-28
A straight line of the user whose box was 2 px short now counts as the same line as its copy, so "Update this page" goes on. A Draw that makes no new page says so in one or two short sentences. Built and tested in node, not yet seen on a Supernote.

- **Fix.** `boxFollows` in `src/template-run.ts` accepts the box of a copied straight line when it is what the copy's own points and width give, within 1 px. `alikeFields` is the one place that compares an item with its copy. `contentDiffers` and `inksDiffer` now name every item that differs, at most 20. `noNewPageLine` in `src/template.ts` writes the short message.
- **Tests.** In `__tests__/templateRun.test.ts`, the six-line whole run, four copies that are still refused (points, width, colour, box), the log with 20 items, and the box 2 px short in both comparisons. In `__tests__/template.test.ts`, three tests of the message.
- **Readings chosen.** The short message covers the endings where no page was made and nothing was left behind. It does not replace the longer text when a page is left or removed unsurely, when the permission is missing, when the template could not be saved, or after an unexpected stop, because those hold warnings about the user's pages. The refusals for two pages that read the same say what to change in one sentence. A panel layer that could not be moved down still adds its own sentence, which makes three. The Templates pages keep the full text with "Stopped at".

**Sentences for `CLAUDE.md`.** After "a straight line may differ by 1 px." add: "The box of a straight line's copy may also be what its own points and width give, since the box of the user's own line can be 2 px short. A Draw that made no new page says so in at most two short sentences; the step that stopped it goes to the device log, which names up to 20 differing items."

## Seen on the Supernote, 2026-12-28, 0.0.43, "Template"
A new page came on a copy that holds 70 straight lines of another plugin (2 px guide lines), all copied and accepted by the proof. No straight line of the owner's own was on that page, so the last box stays open.

## Seen on the Supernote, 2026-12-28, 0.0.43, with a line of the owner's own
"Update this page" made the new page on a copy where a straight line of the owner's own divides a panel (16:32). See [[TASK-0130-The-Users-Own-Panel-Lines-Go-Into-The-New-Template]].
