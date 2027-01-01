---
type: "[[reference]]"
id: REF-0009
title: "The owner's remarks on 0.0.51, 2026-12-29"
status: active
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner's handwritten remarks, read from the Supernote on 2026-12-29, 15:14; a copy of the note, compared on the Mac; the device log from 14:42"]
related: ["[[REF-0008-Owners-Remarks-On-0.0.47]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]"]
---

# The owner's remarks on 0.0.51, 2026-12-29

"Template" kept page 19 although page 20 looks the same, because two grey edge pixels of an old border are missing on page 20. Reported as the main issue: page 19, already made with "Template" before, was kept.

## The remarks

| Remark on page 17 | Cause | Task |
|---|---|---|
| Page 19 stays, although page 20 shows no difference | Below. | [[TASK-0159-The-Picture-Check-Allows-Every-Soft-Edge-Of-The-Old-Template]] |
| White lines still stay behind when a line is selected and dragged | The last 16 page pixels at each end of the old place were not covered, so stubs of the old borders and the white gap between them stayed. On a slanted line, the white painted under the grey also showed as a thin line along the middle. Replayed on the Mac by painting the views pixel by pixel; on an upright or level line no white showed between the white and the grey. | [[TASK-0160-The-Old-Place-Of-A-Dragged-Line-Shows-No-White]] |
| A straight line does not snap to a slanted opening | The places an upright or level line snaps to are straight gaps and borders. The end of a slanted gap is a place for slanted lines only (`slantPlaces` in `src/requests.ts`). | [[TASK-0161-A-Straight-Line-Snaps-To-The-End-Of-A-Slanted-Gap]] |

## Why page 19 was kept

- **What is on the pages.** Page 19 has no drawing. It has a template of eight panels and 40 lines of this plugin: 28 white marks over old borders and 12 new borders. Page 20 has no items, and the same panels as its background. So nothing had to be copied, and no copy was refused.
- **What differs.** The check of the two pictures was done again on the Mac, from the note itself. Two pixels are missing on page 20 and three are new there, all at the round end of a white mark, all grey 191, and all ink of the old template: (932, 717) and (668, 1261) are on page 19 only; (989, 125), (989, 654) and (989, 1247) are on page 20 only.
- **Which of them kept the page.** Only the two missing ones. New ink up to 2 px from a white line was allowed already (`lookDiffers` in `src/template-run.ts`), and all three new pixels lie there.
- **Why TASK-0152 did not allow the two.** It allows only pixels lighter than 215 to be missing. These are 191.
- **How sure this is.** The device log of that Draw is lost: the USB cable was out from 14:18, and the Supernote keeps only the newest part, which starts at 14:42. The comparison on the Mac follows the same rules and finds these pixels and nothing else.

## What else the note and the log show

- The first "Template", on an empty page, worked: the empty page 19 was replaced by the page with eight panels.
- "Template" was not run on page 13, the page with the picture, text box, heading and link. Its background is still plain white. That test is still open.
- Moving a line on a Grid of 2 by 4, after other moves, took 3.6 to 4.5 s ([[ISS-0009-Moving-A-Line-Of-A-Grid-Takes-Four-Seconds]]). The owner did not mention it.
