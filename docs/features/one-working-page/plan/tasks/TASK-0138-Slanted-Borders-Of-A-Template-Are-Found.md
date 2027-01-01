---
type: "[[task]]"
id: TASK-0138
title: "Slanted borders of a template are found"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Slanted borders of a template are found

After this task, a tap on a panel with a slanted side in the page's template selects that panel with its slant. Today it selects a rectangle, and lines, Grid and Border off then work on the wrong shape.

> [!note] Reported — 2026-12-28
> Diagonal panels need better handling, above all in templates: a tap on one in a template selects a square.

## Cause
The template reader keeps ink only where it runs at least 48 px level or upright (`src/pixels.ts`, `InkCells.kt`). A border of 10 px was lost at every angle tried from 13 to 70 degrees off level. The tests miss it, because `testing/templatePage.ts` paints its slants straight into the walls.

## What changes
- The reader also keeps connected ink that is at least 4 px thick and 48 px long. A trial of this on 2026-12-28 gave the right shapes on a real page, and lines, Grid and Border off were right too.
- The Kotlin reader and the JavaScript reader give the same answer.
- `src/pixels.ts` is shared: it changes in Drawing Guides first and is copied here. The other session is told.

## To watch
- Thick drawing in a template can become a border; a printed circle of 10 px became a panel of its own in the trial.
- Reading took about 125 ms instead of 30 on the Mac. The tablet is not measured.

## Definition of Done
- [x] Failing tests first, on a picture that goes through the reader: slants from 13 to 70 degrees, a slanted gap, grey edges; ruled, grid and dotted pages stay empty.
- [x] Both readers agree on the test pictures.
- [~] The time to open a page on the Supernote is in the log and at most 1 s longer. No opening of the same page before and after is logged. The time is read with TST-0010 step 52.
- [~] The owner selects the slanted panels of a template on the Supernote. Moved to TST-0010 step 52: the tests on the computer pass (`__tests__/slantedTemplate.test.ts`); nobody has seen this on the Supernote yet.

## Outcome
Both readers now find slanted template borders. `src/pixels.ts` came in on 2026-12-28 at 20:37, after Drawing Guides 2.0.0 was published, and is byte-identical in both repos (its TASK-0160 there).

The new rule, built and tested in a private copy: level and upright ink is kept as before; slanted ink is kept where a straight piece runs at least 144 px (`TEMPLATE_SLANT_MIN_LENGTH_PX`), looked at every 3 degrees.

The 144 px differs from "48 px long" under "What changes": a thick round drawing 400 px across holds straight pieces of 126 px, so 48 would close it into a panel. A slanted side shorter than about 140 px is not found.

A slanted border must be about 5 px thick: in whole pixels a 4 px and a 3 px line at 45 degrees are alike, and a 4 px slant is found only in places.

On four template pictures read from the test note, both readers gave the same cells, and the slanted panels of two of them came out with four sides and their slants.

On the Mac the Kotlin walls step took 25 to 38 ms for level panels and 40 to 46 ms for slanted ones; the tablet is not measured. The JavaScript fallback with JIT off took 0.16 to 0.63 s.

`testing/templatePage.ts` can now build a page through the reader (`templatePage(kind, strokes, true)`).

## Handoff
Open: the two steps on the Supernote (step 52 of [[TST-0010-One-Working-Page-On-Device]]).

`supernote-composition-guides` also holds this reader. It was merged into Drawing Guides on 2026-12-22 and gets no new work, so it was left as it is.
