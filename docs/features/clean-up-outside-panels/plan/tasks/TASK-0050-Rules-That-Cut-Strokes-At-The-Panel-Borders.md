---
type: "[[task]]"
id: TASK-0050
title: "Rules that cut strokes at the panel borders and sort what the clean-up does"
status: done
phase:
owner: unassigned
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, on starting the plan", "Chat, 2026-12-21, on planning the clean-up and cutting marker strokes", "Chat, 2026-12-21, on one button press while sketching, with no screen", "Chat, 2026-12-21, on blanking the page for a while", "A plan file outside the repo, Part 1"]
parent: "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Rules that cut strokes at the panel borders and sort what the clean-up does

After this task, a new unit-tested file `src/cleanup.ts` takes the strokes of a page and the panels found on it, and returns the plan of a clean-up: which strokes are deleted, which are cut into which pieces, which are left alone and why, and the sentences of the message. Nothing changes on screen or on the tablet yet.

## The rules
- **Sorting**: the strokes on the ticked layers are sorted against the panels as Clear sorts them (`whereIs` and `protectionOf` in `src/clear.ts`), with one difference: Clear asks about one panel, the clean-up about all of them. Inside every panel: untouched. Wholly outside every panel: deleted. Across a border: cut, or deleted whole with the "Remove" setting.
- **Never touched**: this plugin's lines and white marks, white strokes, pictures, text, headings, links, and anything `protectionOf` protects today.
- **Partly erased strokes**: a pen stroke whose `points` list is empty while `contoursSrc` is not ([[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]], Mitigation). Deleted when wholly outside, left alone otherwise, and counted.
- **Cutting a pen stroke** at the border's inner edge, as proven in supernote-event-probe (`src/cut.ts`; supernote-plugins-common REF-0004, "Cutting or trimming a stroke"): each end is set back from the border by the pen's reach (half its drawn width past the last point), the last stretch is at least 8 px long, and a stroke that crosses a gap becomes one piece per panel it passes through. Borders may be slanted ([[TASK-0037-Split-And-Merge-Panels-With-Slanted-Sides]]).
- **The reach per pen**: from the measured widths in supernote-plugins-common `docs/reference/REF-0001-Pen-Sizes-And-Pen-Units.md` and REF-0004 (one width unit draws 1/96 px; round ends for the pens, a flat end about half a width past the last point for the marker, penType 11).
- **Marker strokes** are cut the same way and counted, for the message line about uneven ends.
- **Every list of a stroke** that is as long as `points` is cut the same way (`pressures`, `flagDraw`, `markPenDirection`, `recognPoints`, `eraseLineTrailNums` where it applies), and the stroke's `recognizeResult` box is fitted to the new points (REF-0004).
- **The message**: one sentence per thing to say, such as "3 strokes you partly erased were left as they are.", "Marker ends may be uneven where they were cut.", or nothing when there is nothing to say.

## Definition of Done
- [x] Unit tests (`__tests__/cleanup.test.ts`, describe "TASK-0050"): a stroke across an upright border, a slanted border and a gap; a stroke wholly outside; wholly inside; a marker stroke; a partly erased stroke inside-and-across and wholly outside; each protected kind; the reach of each pen type; no piece shorter than its reach; the Remove setting; each message sentence.
- [x] Pixel tests in the style of `__tests__/whiteMarks.test.ts`: a pen stroke cut at a 6 px border leaves no ink pixel on the border.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files unchanged.

## Evidence
- `npx jest __tests__/cleanup.test.ts` (2026-12-21): 35 passed, 0 failed, exit 0, about 4 s.
- The tests can fail: with the reach of a cut end lowered by 2 px in `src/cleanup.ts`, 13 of the 35 failed, among them every pixel test and the "0 to 1 px short" test. With `isPartlyErased` always false, the 4 tests on partly erased strokes failed. Both changes were put back and the 35 passed again.
- `npx jest` (the whole suite, 2026-12-21): 28 suites, 770 tests passed, 0 failed, about 91 s.
- `npx tsc --noEmit`: exit 0. `npx eslint --max-warnings 0 src/cleanup.ts __tests__/cleanup.test.ts`: exit 0. `npx eslint src __tests__ App.tsx index.js`: exit 0.
- `cmp` against the Composition Guides copies: the six shared files are the same.

## Outcome
`src/cleanup.ts` holds the rules; nothing on screen or on the tablet changed. `planCleanUp(reads, panels, settings)` gives, for every element read, "leave" with a reason, "delete" with a reason, or "cut" with its pieces. The first piece takes the stroke's place and each further piece is a new stroke. It also gives the numbers to delete, the counts, and the sentences of the message.

How the rules read the note, where it left a choice:
- A panel is handed in as the outline of its inside: the inner edges of its borders, on the edges between pixels. `insideOfBorders` makes that outline from the middle lines of the borders and their thickness, for a rectangle, a panel with a slanted side or an L shape. `lineMiddle` gives the middle of a line this plugin planned. Finding the panels on the page is left to [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]].
- A stroke counts as inside a panel only when its ink stays inside the inner edge, not within Clear's 12 px. Clear's `whereIs` is used with that stricter edge, so a stroke whose ink touches the border is cut.
- Straight lines and shapes (type 700) are never touched: a user may have drawn the panel borders with Smart Straight Line.
- A stroke that leaves a panel and comes back into the same panel becomes two pieces there, since one piece would carry ink across the gap.
- With no panel on the page, nothing changes and the message says "No panels were found on this page, so nothing was cleaned up."
- A stroke whose points or width cannot be read is left and counted, with the sentence "2 strokes could not be read and were left as they are."
- The pressure pen is counted at its full width. Pen types 1, 10, 15 and 16 have round ends; only the marker (11) has a flat end.
- `contoursSrc` of a cut stroke stays as read, as measured in REF-0004. A list of another length than the points is named in `asRead`, and a new piece gets it as read.
- The sentence for a page that changed between the plan and the change (`PAGE_CHANGED_MESSAGE`) is here for TASK-0052 to show; nothing here uses it.

## Notes
- Learn from supernote-event-probe `src/cut.ts`, `src/cut-read.ts` and `src/cut-eraser.ts`; write fresh, never import. No other plugin is named outside `docs/`.
- Can be built beside [[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]: it needs no tablet.
