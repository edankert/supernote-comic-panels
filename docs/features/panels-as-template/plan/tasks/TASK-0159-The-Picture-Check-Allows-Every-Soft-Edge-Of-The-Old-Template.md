---
type: "[[task]]"
id: TASK-0159
title: "The picture check allows every soft edge of the old template"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, on version 0.0.51, see REF-0009"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0009-Owners-Remarks-On-0.0.51]]", "[[TASK-0152-The-Picture-Check-Allows-The-Edge-Of-An-Old-Border]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# The picture check allows every soft edge of the old template

"Template" must replace the page when the two pictures differ only in soft edge pixels of the old template beside a white line of this plugin. On 2026-12-29 it kept page 19 because of two such pixels, grey 191.

> [!note] Reported — 2026-12-29
> Page 19, made with "Template" before, was kept, although page 20 looks the same.

## What changes
In `compare` (`PageCompare.kt`), beside what is allowed today:
- **A missing pixel is allowed** when the old page shows the old template there and nothing else: its shade in the picture of the old page is the shade in the picture of the old template. It must also lie at the edge of a white line of this plugin, as in TASK-0152 (1.5 px inside to 2 px outside). The template must also have darker ink right beside it, which makes it the soft edge of a border. The rule "lighter than every pen" goes for such a pixel. A pixel in a pen's own shade is never allowed.
- **What TASK-0152 allows stays allowed:** a missing pixel of shade 215 or lighter with ink of the template there, whatever shade that ink has.
- **New pixels need no rule.** New ink up to 2 px from a white line was allowed already (`free` in `lookDiffers`). An earlier version of this note asked for one, because the comparison on the Mac had left that out.
- **Everything else still keeps the old page.** So do ink of the drawing beside a white line, a darker pixel whose shade differs from the template, a pixel in a pen's own shade, ink of the template farther from the white, and every pixel when the template picture cannot be made.

The owner's older rule stays: the safety steps of Draw are not weakened. No other check changes.

## Definition of Done
- [x] Failing tests first, in Kotlin and in `template-run`: the two missing pixels of 2026-12-29 pass (grey 191), and the three new ones pass through `exempt` as before; a stroke's pixel at the same place, darker or lighter than the template, does not; the same pixel 3 px from the white does not; without the template picture no missing pixel is excused. The pixel rule is tested in Kotlin; `template-run` compares no pixels, so its test covers the log line only.
- [x] Random pages: templates with soft edges, moved and merged borders and white marks, drawn on the old page and into the new template. No page without a drawing is kept. A page with a hole of 3 x 3 px in a stroke is kept, unless the hole lies on the 1 px soft edge of an old border beside a white line, in exactly its shade. Replayed on the Mac with the owner's pages 19 and 20 as well (15:33): nothing missing and nothing new is left.
- [x] `npm test`, tsc, eslint and `./gradlew :app:testDebugUnitTest` pass, and an independent review finds no way to lose ink of a drawing. Evidence: 2026-12-29, 17:07: `npm test` 3826 of 3826, tsc clean, eslint 0 errors, the Kotlin tests pass, `npm run both-ways` 300 of 300 plans with 0 differences.
- [x] (2026-12-29, 17:46, version 0.0.52: passed; the log shows the page replaced, 3 new and 2 missing edge pixels allowed, 0 differing) On the Supernote, "Template" replaces a page whose panels came from "Template" and were moved again.

## Outcome

Built. "Template" now lets a missing soft edge pixel of the old template pass beside a white line also when it is darker than 215. Not run on the Supernote.

A missing pixel is excused at the edge of a white gap line or white mark (1.5 px inside to 2 px outside) where the template has ink, when one of two things holds:

- Its shade is 215 or lighter, as TASK-0152 allowed.
- Its shade in the old page is the template's, is no pen's (black, dark grey 157, light grey 201), and the template has darker ink at one of the 8 pixels around it. That darker neighbour is what makes it a soft edge.

Without the template picture none of this applies. No new rule for added pixels: new ink up to 2 px from a white line passes through `exempt` already. So the three new pixels of page 19 never kept it; the two missing ones did. `PageCompare.kt` keeps the shade of every pixel, still one byte each.

The independent review found that the first build let a whole thin mark go unseen: a dash of 201 x 4 px in grey 191, on template ink of the same shade beside a white line, could be gone with 0 pixels counted as missing. The darker neighbour closes that.

## What can still go unseen

Only inside the band beside a white line, and only on template ink:

- A mark lying on the 1 px soft rim of an old border with exactly the rim's shade, unless that is a pen's shade.
- Ink of 215 or lighter, as since TASK-0152.

The point-by-point check of strokes runs before the picture check and did not change. Pictures and text boxes have no points, so for them the picture check is what there is.

The cost of the pen shades: a pixel of a black or grey border body that differs at the edge of white still keeps the page, as before.

## Evidence

- `PageCompareShadeTest.kt`, 9 tests: the five pixels with a black border beside them (made-up coordinates for the white lines); the 201 x 4 px dash at shades 102, 158, 191 and 202, all kept as missing; a darker neighbour at each of the 8 places; a darker shade that is not the template's; a pen's own shade; 3 px from the white; no template picture; 400 random pages without a drawing, none kept; 4000 random pages with a hole in a mark.
- The hole is 3 x 3 px in the new page around one pixel of a mark, not one pixel, because a difference of 1 px is allowed. The marks are drawn in the pen shades and in the soft shades 15 to 207 in steps of 16. Every page is kept except where the pixel is on the soft rim with exactly its shade; the test works that exception out from how it built the template, not from the code under test. Its templates hold only border bodies and rims, so the thin mark case is covered by the dash test, not by the random pages.
- `PageCompareTest.kt`, 22 tests, has a small test with a shade above 127 for each place that asks whether a pixel is ink: the neighbour search, the two ink counts, the left-out background, the template, and `inkAlong`.
- The dash test and the neighbour test failed before the darker neighbour was added. Each of `!= 0` turned into `> 0` in those places now fails a test.
- The random pages are a model of how the two pictures differ, not pictures made by a Supernote. The real pages of 2026-12-29 were not replayed for the darker neighbour here.
- `__tests__/templateRun.test.ts` has one new test for the log line.
- `./gradlew :app:testDebugUnitTest` passes, 48 of 48. The four template and size test files pass, 682 of 682. tsc is clean; eslint on the two changed TypeScript files shows 0 errors and 2 warnings on lines not edited.
- Not run here: the full `npm test`, eslint on the whole repo, the Supernote.
