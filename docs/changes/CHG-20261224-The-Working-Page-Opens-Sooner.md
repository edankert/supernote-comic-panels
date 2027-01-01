---
type: "[[change]]"
id: CHG-20261224-The-Working-Page-Opens-Sooner
title: "The working page shows and answers sooner after the plugin opens"
status: merged
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Coordinator task for TASK-0092, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]", "[[RISK-0012-Opening-Reads-Run-Beside-The-Page-Picture]]", "[[TST-0012-Panel-Outlines-On-Device]]"]
---

# The working page shows and answers sooner after the plugin opens

## Summary
The working page should be ready for its first tap sooner after the plugin opens, with every answer the same. The prediction for the tablet is 0.7 to 1.5 s sooner on a second opening and 1 to 1.5 s sooner on the first opening of a template page; this is not yet measured. The page now renders once per step of the opening instead of once per state, saves the note once instead of four times, lists the page's elements once instead of twice, and starts the page picture right after the save. The template's pixels are decoded from base64 only where a press reads them. The device log says, for each opening, when the page showed and when it became usable. Draw is unchanged.

## Impact
- **Opening the working page (`App.tsx`, `openMain`).** All states set by the button press change in one render, and so do the states of each later step. One `saveNote` follows `readCurrentPage`; the reads after it are told the note is saved. `makePagePicture` starts once `readLayers` says the page can be drawn on, and the page waits for it where it did; a page the opening refuses gets no picture. A failed list of the page is tried once more after the picture, then the page says the strokes could not be read. When the save fails, each read saves for itself, as before. A template read that starts after a Draw saves first.
- **"Update this page" of Draw as Template.** Its read waits until the page is usable. Before, a render in the middle of the opening could start it for the page opened the time before, and its answer was taken for the new page.
- **`src/supernote.ts`, functions the opening calls.** `readLayers`, `readTemplateMap` and `makePagePicture` take `saved`, which skips their save. New `readOwnList` returns this plugin's own lines and the whole list; `readOwnElements` uses it. `readPageElements` takes that list instead of listing again. `makePagePicture` drops a picture that answers after a later opening asked for its own, deleting only its own file. A template whose pixels could not be read is not kept, so the next opening reads it again. The template picture gets its own log line ("panel: generateNoteTemplatePng N ms"). `saveNote`, `listElements` and every function of Draw are unchanged.
- **`src/inkPixels.ts`.** `lazyBase64Bytes` decodes the template's pixels in blocks of 3072 bytes on the first read in each block. Its check reads only the text's length and last two letters. A text whose length is not a multiple of four, or a block that holds a letter that is not base64, is decoded at once, with a line in the device log.
- **`src/plan.ts`.** `OPEN_STARTED_LINE` ("CPTIME open: started") and `usableLine(shownMs, usableMs)` ("CPTIME open: page shown after N ms, usable after M ms").
- **Tests.** `__tests__/screen.test.tsx` records the device calls of an opening and holds their order, the one save, the fallback when it fails, a tap made before the picture arrives, the "Update this page" read and the one render. `__tests__/openingReads.test.ts` holds the saves and lists of the reads themselves, and the pictures of two quick openings. `__tests__/openingRender.test.tsx` counts the draws the Supernote's renderer would make before the first read. `__tests__/inkPixels.test.ts` compares the block decode with the full one.

## Verification
- See [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Outcome", for the test counts and checks.
- On the tablet: [[TST-0012-Panel-Outlines-On-Device]], step 12, and its table "Opening times".

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: new
- changes: new
- snapshot: updated
