---
type: "[[change]]"
id: CHG-20261229-Template-Copies-Pictures-And-Text-Boxes
title: "0.0.51: \"Template\" copies pictures and text boxes without a tap, and finishes on pages where something was moved"
status: merged
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Chat, 2026-12-29, about what \"Template\" copies"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]", "[[CHG-20261229-Faster-Template-Headings-And-Links-Cuts-Per-Panel]]", "[[RISK-0016-The-Sticker-File-Format-Can-Change]]"]
---

# 0.0.51: pictures and text boxes come over, and moved items no longer stop "Template"

## Summary
"Template" now copies pictures and text boxes with the plugin's own sticker file, so they need no tap in the lasso menu after a restart. It also finishes on a page where an item was moved with the lasso; 0.0.50 kept both pages there at every Draw.

## Impact
- **Pictures:** a copy is accepted only with the same stored image, place and size. A picture that was never resized may come out 1 px larger, once.
- **Text boxes:** a copy may differ only in its font size, by less than 1 (72 reads 72.56), and in the number after it. In the note app the font and size looked the same.
- **Order:** the check that items lie over each other as before now reads each layer in the order the Supernote paints it.
- **After a refused copy:** the old page stays, and the next Draw of that page takes the Supernote's own way for that layer.
- **Still by the lasso:** a link on no stroke and a text box of a digest.

## Known limits
- A photo with faint tones that comes out 1 px larger may lose pixels in the comparison of both pages; the old page then stays at every Draw. Not seen on a Supernote.
- On a layer that goes by the lasso, the image data of a picture is not compared.

## Documentation Coverage (All Types Considered)

- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Verification
- 2026-12-29 14:08: `npm test` 3671 of 3671, tsc clean, eslint 0 errors in the plugin's code, the gradle unit tests pass. The independent review says it may be installed; it found no way to lose or change a picture or text box while the old page is removed.
- Measured with Event Probe on 2026-12-29 (its TST-0026). Comic Panels itself has not run this on a Supernote.

## Follow-ups
- [ ] Version 0.0.51 was copied to `MyStyle` on 2026-12-29, approved on card 17f9f6077635. Walk step 22 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]], also with a photo.
