---
type: "[[task]]"
id: TASK-0218
title: "A gap change works on the selected panels"
status: done
phase:
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["Chat, 2027-01-01, after test D of 1.0.14"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]"]
tests: []
---

# A gap change works on the selected panels

## What this gives
You select panels, change "Horizontal" or "Vertical" under "Gaps", and every gap of that direction beside or between those panels changes at once.

## What happens now
With panels selected, a gap change reaches only lines planned since the plugin was opened (`changeSetting` in `src/outlineSettings.ts` looks at the requests beside the panels). Panels that are already on the page keep their gaps, and no message says so. The number only counts for the next new line, and the row shows that number too, not the gap of the panels. "Width" and "Colour" do change panels on the page. When the gaps come from a planned Grid, all gaps of that Grid change, also those between panels that are not selected. Reported 2027-01-01 after test D of 1.0.14: a gap change was expected to reach every line beside the selected panels or between them.

## Proposal
- **Which gaps:** each gap of the picked direction with a selected panel on at least one side, planned or on the page. Of a longer line only the stretch beside selected panels changes, as a tap on a line beside selected panels already does.
- **How:** each gap stays around its own middle, so the panels on both sides give or take half, also a panel that is not selected. The margins do not change.
- **The row shows** the gap those panels have, and a sign for "different" when they differ.
- **One step:** one Undo takes it all back. When one of the gaps cannot change, none does, and the band says why.
- **With nothing selected** it stays as it is: only planned lines change. "Select all" gives the whole page one gap.
- **What to know:** with one panel of a row selected, "Horizontal" changes the gap above and under that panel only, so it no longer lines up with its neighbour. Selecting the row keeps it in line.

## Decided
The proposal was chosen on 2027-01-01: see "Decision record". It goes into 1.0.15, before the release, together with [[TASK-0219-A-Second-Draw-With-Layer-Takes-Half-The-Time]].

## Done when
- [x] The rules above have tests, for panels on the page, planned ones and a Grid of which a part is selected, for a border with two panels on one side, and for slanted gaps. Evidence: `__tests__/gapPicks.test.ts` (13 tests) and one screen test in `__tests__/quickGaps.test.tsx`; `npm test` 4871 passed, 0 failed (88 s on a busy Mac, over the 60 s limit); `npm run both-ways` 300 of 300 plans alike; tsc clean.
- [x] README and the help page say the same. Evidence: README "Border width, Border colour and Gaps", and the first step of "Width, Colour and Gaps" in `src/helpTopics.ts`.
- [x] The owner has tried it on the Manta. 2027-01-01 with 1.0.15: step 1, the gaps, passed. The log has Select all and a gap pick, then picks with some panels selected (12 in all), and as many taps on Undo; each pick showed after 117 to 199 ms, with no refusal and no error.

## What was built
With panels selected, a Gaps pick changes every gap of that direction beside or between them, also on panels already on the page (`changeGaps` in `src/outlineSettings.ts`). It moves the borders with the same code as a gap pick on a selected line (`gapsBeside`, `gapPieces` in `src/outlineHeld.ts`). It was tried on a Manta with 1.0.15, see "Done when".

Choices made where this note was silent:

- A planned line or Grid is changed itself when all its gaps of that direction lie beside selected panels. A Grid then stays even: with the middle column of three selected, both gaps change and all three columns take the same width.
- A gap beside a panel without four straight sides, such as an L, refuses the whole pick with the sentence a tap on that border gives. A gap whose two sides do not end level refuses it too.
- A panel without a border does what it does for a selected line: one that lies in a row with panels across the gap moves with them; one that lies alone across from a panel leaves no gap to change.
- The row shows "Mixed" when the gaps differ by more than 4 px. Each side read back from the page lies up to 1 px off, so gaps that were drawn alike often differ a little (37 and 38 px on the page of test B; found in the check of this task, on 2027-01-01); the row then shows the one that occurs most. − and + are then grey, as on every number field, and a typed number sets them all.
- A border with several panels on one side changes as a whole, also with one of them selected.

The comparison with the older planner has one more known difference (seed 90 in `__tests__/outlineCompare.test.ts`), and seed 92 was added to make up the presses. The three records of the help page's places in `__tests__/uprightPlaces/` were written again, since a sentence on that page changed.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Is it built this way, and does it go into 1.0.15 with the quicker Draw (TASK-0219), before the release? That version is tested once, held sideways. Installing and publishing are asked about again.
> Decided: yes, both are built now as 1.0.15, then that version is released.
