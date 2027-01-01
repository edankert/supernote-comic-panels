---
type: "[[change]]"
id: CHG-20261228-The-Old-Page-Is-Removed-Again
title: "\"Update this page\" replaces the page again"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0113-Remove-The-Old-Page-Again-Before-The-Release; REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]"]
---

# "Update this page" replaces the page again

## Summary
"Update this page" now removes the old page after checking the copy, so the note keeps its number of pages.

## Impact
- **The check:** the new page must hold every item of the old one, partly erased strokes compared by their outlines. On any doubt both pages stay and a dialog names them.
- **Look:** a picture of the old and of the new page must also agree, pixel by pixel within 1 px. A new native method compares them, so this needs a new build of the Android part.
- **What is allowed to differ:** new ink under the old white gap lines and white marks, and a border of your own that a white mark takes away.
- **Blank and hidden:** a blank picture keeps both pages. Hidden layers are shown while the pictures are made and then hidden again.
- **No answer:** a read before Draw that gives no answer ends Draw with "This page is as it was". A sticker that gives no answer keeps both pages, and the dialog says the new page may hold only a part.
- **Undo:** the Supernote cannot bring the old page back. The band says so before Draw.

## Verification
- `REMOVE_OLD_PAGE_AFTER_UPDATE` in `src/template.ts` is `true`; tests in `__tests__/templateRun.test.ts`.
- The pixel rule has JUnit tests in `android/app/src/test/java/com/comicpanels/PageCompareTest.kt`.
- Not tried on a Supernote. Try it on a copy of a note first.
