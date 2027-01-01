---
type: "[[task]]"
id: TASK-0113
title: "Remove the old page again before the release"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27, on leaving the old page in the note for the time being"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: ["[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]"]
blocks: []
related: ["[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Remove the old page again before the release

"Update this page" now leaves the old page in the note beside the new one, and the user deletes it by hand. Before the release, the update should remove the old page again, so that the note has as many pages as before.

## Definition of Done
- [~] On the tablet, a page with partly erased strokes was updated, also with some on the layer that holds the panels, and the new page showed them on their layers. Not proven for the layer that holds the panels: every run with partly erased pieces had them on another layer. Accepted as a known limit on 2026-12-30, card 1316dc26fe8d.
- [x] On the tablet, straight lines, headings, links, text boxes and stars came over to the new page. Straight line, 2026-12-28 ([[TASK-0129-A-Straight-Line-Of-The-User-Does-Not-Stop-Update-This-Page]]); picture, text box, heading and link, 2026-12-29 17:41 on 0.0.52 ([[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]).
- [x] `REMOVE_OLD_PAGE_AFTER_UPDATE` in `src/template.ts` is `true`, and `npm test` passes. (2026-12-28: `npm test` 3075 of 3075, tsc clean, eslint 0 errors.)
- [x] README and the help page say that the page is replaced.

## Seen so far, 2026-12-30
The first box stays open. Pages with partly erased strokes were replaced on 2026-12-29 at 17:41 and on 2026-12-30 at 08:06, but the pieces lay on Main Layer while the panel lines were on another layer. No run had a piece on the layer that holds the panels.

## Decided, 2026-12-28
The plugin removes the old page. This must be made reliable enough to trust that it always works and causes no serious trouble.

Decided 2026-12-28, 19:30: when the template is updated and the page was fully copied, the old page is always removed, after a last check right before the removal.

It is turned on after [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]] and [[TASK-0137-The-Copied-Page-Gets-No-Empty-Panel-Layer]] work on the Supernote. The way there:
1. Decided 2026-12-28, 19:24: all of it is built at once. So the removal is on in the same version as TASK-0114 and TASK-0137.
2. The old page goes only with the full proof of today, stretched to a copy made with stickers. On any doubt the old page stays, the log says why, and a dialog says so after the screen has closed ([[TASK-0144-A-Dialog-Says-When-Draw-Did-Not-Finish]]).
3. The owner tries it first on a copy of a note, never on the only copy: partly erased strokes, two sketching layers, a hidden layer, headings, links, text boxes, a picture, many strokes, a first and a last page.

## Notes
The removal code and its tests are still there. The tests of the removal pass `removeOldPage: true` to `runTemplate`, so they run whatever the constant says.

## Outcome
The removal is on. The old page goes only after the new page is shown to hold the same drawing; on any doubt both pages stay and a dialog says so.

## Handoff (builder, 2026-12-28)
A copy that differs from its original can leave both pages, also where the added page could perhaps be removed. That is chosen to be careful.

Since the review, a pixel comparison of the two pages and a second page check stand before the removal, and any doubt keeps both pages.

Open: the steps on the Supernote, and one clean run of the whole `npm test` after the other builders have finished.

## Closed with a known limit, 2026-12-30
The list was shown first, and card 1316dc26fe8d was answered on 2026-12-30. Decided: the features close with the open points as known limits, and 1.0.0 is released and published on GitHub (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there. On 2026-12-30 from 09:10 to 09:13, on versionCode 60, "Template" replaced the last page of a note three times in a row. The page held 9 strokes and 4 pieces of a partly erased letter on layer 0. Each run compared 0 pixels missing, removed the old page and took 17.7 to 18.8 s for the template part. Reported: all three went well, with no extra tap. The plugin lines were on the layer "Panels" and the pieces on layer 0, so this does not prove the box.
