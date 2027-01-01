---
type: "[[task]]"
id: TASK-0215
title: "Every built-in background is read as itself"
status: done
phase:
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["Step 13 of the walk of 1.0.10, 2027-01-01"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0213-Greys-Stay-Grey-When-A-Number-Field-Is-On-The-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Every built-in background is read as itself

On a landscape note with a plain white background the plugin said "The template picture is not the size of the page, so no panel was found and nothing can be cleared." Nothing could be drawn. Reported 2027-01-01.

## Cause
The plugin keeps the background pictures it has read, so that a page opens quickly. It told them apart by the MD5 number the Supernote gives. Every built-in background has the same number, "0". At 10:01 the plugin read the upright white background (`style_white_a5x2`); at 10:03 it took that picture for the landscape one (`style_h_white_a5x2`), which is wider than high. The log of 10:03:02 shows the name and the number "0", and no new picture was made.

The same mistake makes a page with one built-in background, such as lines, take over the picture of another one of the same size that was read before. The plugin then sees the wrong lines, without any message. Restarting the plugin cleared it, so it went unnoticed.

## Definition of Done
- [x] A background is known by its name, its number and the size of the page. Test in `__tests__/nativeTemplate.test.ts`.
- [x] The same background is still read only once.
- [x] (2027-01-01, 1.0.11, step 13: passed, the message is gone; the log shows four Draws that finished.) On the Manta: open an upright note with a white background, then a landscape one: the page can be used and Draw works, with "Template" and with "Layer", held either way.

## Outcome
`readTemplateInkMap` in `src/supernote.ts` now keeps a picture under the name, the number and the page size. 4804 tests pass (77 s, 192 suites, 2027-01-01). Not on the tablet yet.

Asked 2027-01-01: why the plugin keeps the pictures this way. The answer: the pictures are kept because reading one took 25 s once and takes about half a second now; only the way to tell them apart was wrong.

## Handoff (2027-01-01, 10:08)
- **Done:** the repair and its test.
- **On the tablet:** 1.0.11 (71) is in `MyStyle` since 2027-01-01 10:09, the same file as on the Mac (sha256 26af55b7…). The owner installs it.
- **Next:** the last box above and step 13, then Restore again (TASK-0195).
- **Set aside:** reading the background anew at every opening; it costs the half second each time and the name tells enough.

## Notes
Drawing Guides has the same line in `src/supernote.ts` and `src/composition/supernote.ts`. It is changed there only by that session or after the owner's word.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Is 1.0.11 installed on the Supernote? It repairs the wrong message on a landscape note and the wrong "could not be copied" after Restore.
> Decided: install 1.0.11.
