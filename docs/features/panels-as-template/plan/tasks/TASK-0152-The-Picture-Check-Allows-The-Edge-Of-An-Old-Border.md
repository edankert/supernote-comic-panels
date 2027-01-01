---
type: "[[task]]"
id: TASK-0152
title: "The picture check allows the edge of an old border"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.47, see REF-0008"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0008-Owners-Remarks-On-0.0.47]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The picture check allows the edge of an old border

"Template" must replace the page when the only missing ink is the soft edge of an old template border beside a white line of this plugin. On 2026-12-29 it kept page 8 because of 2 such pixels of 370240, while the copy was complete.

## What changes
- In `compare` (`PageCompare.kt`), ink of the old page may be missing only when both hold: the old page's template picture has ink at that pixel, and the pixel lies within 2 px outside the edge of a white gap line or white mark of this plugin.
- Every other missing pixel still keeps the old page. That includes ink of the drawing right beside a white line.
- When the picture of the old template cannot be made, nothing extra is allowed.

## Definition of Done
- [x] Failing tests first, in Kotlin and in `template-run`: the 2 pixels of 2026-12-29 pass; a drawing's pixel at the same place does not; template ink 3 px from the white does not; no template picture allows nothing.
- [x] `npm test`, tsc, eslint and `./gradlew :app:testDebugUnitTest` pass.
- [x] On the Supernote, "Template" replaces a page like the owner's page 8. Passed, 2026-12-29 with 0.0.52; the log showed the page replaced (TASK-0159).

## Outcome

Built. The old page's ink may now be missing at the soft edge of an old border beside a white line, and in no other place where it could not before.

A pixel of the old page is excused only when all of these hold:

- It is lighter than every pen colour: at least 215 on a scale where white is 255. Black is 0, dark grey 157, light grey 201; the soft edge on page 8 is 227. This is stricter than "What changes" asks.
- The picture of the old page's template has ink at that pixel.
- It lies from 1.5 px inside to 2 px outside the edge of a white gap line or white mark of this plugin. The edge is half the line's width, rounded up. The band starts inside the edge because the two pixels of 2026-12-29 are 5 px from a white line 11 px wide.

Without the template picture nothing extra is excused. The picture is not made when the old page has no white line of this plugin, or after Start again, where the whole old background is excused already.

After the review: a picture of the old template that cannot be read, or that has another size than the page pictures, made the whole comparison fail, so both pages stayed. The pages are now compared without it and nothing extra is excused. The device log gets one line, "template: the picture of the old template is not used:" and the reason; the same line is written when the picture cannot be made. A picture of the old or the new page that is missing, cannot be read or has another size still fails the comparison. The new tests failed first. The Kotlin tests of this comparison pass 16 of 16; the Kotlin reading of the files themselves has no test and was not run on a Supernote.

## Can a stroke of yours go missing unseen?

Yes, in the picture check, when every pixel of the mark lies in the band beside a white line, on template ink, and is excused. An earlier version of this section said a stroke gone altogether is always found because its body has a pen shade. That is wrong: the independent review of [[TASK-0159-The-Picture-Check-Allows-Every-Soft-Edge-Of-The-Old-Template]] found 231 of 5493 marks in a real note with no pixel in a pen's shade. A part of a mark outside the band is still found. For strokes, the check of every stroke's points runs before the picture check and did not change; pictures and text boxes have no points. TASK-0159 says what can go unseen now.

With the rule of this task alone, what can go unseen is very light ink, lighter than any pen, that lies on template ink inside that band of 3.5 px: the faint fringe of a stroke whose dark body is still there, or a very light part of a picture you placed on the page. That the Supernote draws its light grey pen as 201 in a page picture is taken from the existing test, not measured again.

On 2026-12-29 at 10:20, `npm test` passed 3407 of 3407 in 54 s, tsc clean, eslint 0 errors, and the gradle unit tests passed.

## Time

The template picture takes about 0.4 s on the tablet (395 to 536 ms in the logs of 2026-12-29). The comparison reads three pictures in place of two; it took 0.76 s with two, so about 0.25 s more, which is an estimate. Together about 0.7 s on a run of about 70 s.

## Evidence

- The new tests in `PageCompareTest.kt` and "the soft edge of an old border beside a white line" in `__tests__/templateRun.test.ts` failed before the code. `./gradlew :app:testDebugUnitTest` passes, 30 of 30.
- In pictures of the owner's note made on the Mac, both pixels read 227 on the old page and 227 in its template.
- Not done: a run on the Supernote.
