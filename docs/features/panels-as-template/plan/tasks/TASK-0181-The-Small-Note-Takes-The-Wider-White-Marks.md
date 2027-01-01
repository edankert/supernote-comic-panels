---
type: "[[task]]"
id: TASK-0181
title: "The small note takes the wider white marks"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["The owner's test 6 of 1.0.0 and its device log, 2026-12-30"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]]", "[[TASK-0180-A-Page-With-A-Small-Drawing-Gets-Its-Template-Too]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The small note takes the wider white marks

A template made over an old template can still keep a thin line of an old border. Draw makes the white marks 1 px wider on each side for the picture, but then refuses its own wider marks and makes the picture without them.

## What the log shows (test 6 of 1.0.0, 2026-12-30, 08:16:39)
"picture made from a copy of the note: the small note does not hold what the picture keeps: the items differ, or lie in another order: the line on layer 0, number 8: thickness was 1344 and is 1536; box was [767,1288,934,1875] and is [765,1288,935,1874]"

## Cause
`widerMark` in `src/template-run.ts` changes the points and `penWidth` of the mark, but not the fields `thickness` and box that an item read from a page also has. The Supernote works both out anew. `smallNoteDiffers` then compares the old values with the new ones and refuses the small note. Draw falls back to a copy of the whole note, where the marks have their old width. That way also takes about 2 s longer on a large note.

The tests of [[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]] did not see it, since the items of the test device have no such fields, or do not work them out anew.

## Definition of Done
- [x] A failing test first: the test device answers `thickness` and box as the Supernote does, and a slanted white mark over an old template goes into the small note.
- [x] The picture is made from the small note then, with the wider marks. The comparison still refuses a mark with a wrong width or place.
- [x] Say in [[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]] in which cases the wider marks were left out until now.
- [x] `npm test`, tsc and eslint pass.
- [x] The log of the owner's next test 6 says "picture made from a small note". 2026-12-30, 08:37:49, 1.0.0 (versionCode 59): "picture made from a small note".

## Outcome

`widerMark` in `src/template-run.ts` now gives the wider mark the thickness and the box of a line of that width. The comparison of the small note is unchanged.

- The thickness is the width of the line, as the Supernote reads it. The item sent to the small note carries the new thickness too.
- The box of a slanted line cannot be worked out from its points and width: the box on the page lay up to 3 px off that. So the box read from the page is changed by as much as the box of the points changes. In the case of the log this is within 1 px of what the Supernote answered, which the comparison already allows for a straight line.
- That rests on one slanted mark seen on a Manta. If the box of another mark is more than 1 px off, the small note is refused as before and the picture is made from a copy of the note.
- Tests: six in `__tests__/templateRun.test.ts`. The two that make the picture from the small note (the slanted mark of the log and a level one) failed before the change. The four that expect a refusal pass before and after.
- `npm test`: 4247 passed, none failed, 66 s on a busy Mac (over the 60 s limit). tsc and eslint are clean.
