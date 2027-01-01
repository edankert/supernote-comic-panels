---
type: "[[risk]]"
id: RISK-0016
title: "A Supernote update can change the sticker file, which Supernote does not describe"
status: open
owner: user:owner
created: 2026-12-29
updated: 2026-12-31
source: ["Risk scan of TASK-0151, 2026-12-29: the plugin now writes a file in a format it read from the Supernote's own files"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]"]
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
---

# A Supernote update can change the sticker file, which Supernote does not describe

## Description
**Since [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] (2026-12-31) the plugin writes no sticker file.** Nothing is copied to another page, so the byte compare and the sticker files for copies are gone. What is left of this risk: "Layer" reads from the Supernote's own sticker file where its points begin (`stickerInkStart` in `src/sticker-file.ts`). The text below tells how things were before.

"Template" copies strokes to the new page with a sticker file that the plugin writes itself (`src/sticker-file.ts`). Supernote does not describe that format. After an update the Supernote may refuse such a file, read it wrongly, or crash on it.

## Mitigation
- The plugin writes such a file only for the version of the note file it knows, `noteSN_FILE_VER_20260016`. With any other version, the Supernote makes the sticker itself, which needs one tap on a plugin's button in the lasso menu after a restart.
- Every copied stroke is compared with its original byte for byte in the saved note. Any difference, or no answer, keeps the old page. All other checks before a page is removed still run.
- The user's note is only read to make the file; the sticker goes on the new page.
- With the tablet held the other way the file also holds headings, links, pictures, text boxes and pieces of partly erased strokes made larger. Which of their numbers change was measured on copies pasted by hand and read in the note app's code (TASK-0193). A number the app treats another way shows in the compare, and the old page stays. Not every wrong number gets that far: on 2026-12-30 a sticker with a picture whose shown image was smaller than its place crashed the note app. The plugin now writes no sticker where those two sizes differ, and sends the layer by the lasso.

## Triggers
- After an update of the Supernote, "Template" asks for the tap again, or adds a page without replacing the old one.
- The device log names an unknown file version for a layer.
