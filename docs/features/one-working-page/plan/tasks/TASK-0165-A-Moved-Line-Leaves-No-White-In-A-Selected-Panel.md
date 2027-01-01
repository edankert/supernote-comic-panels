---
type: "[[task]]"
id: TASK-0165
title: "A moved line leaves no white in a selected panel"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, on version 0.0.52, see REF-0010"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0010-Owners-Remarks-On-0.0.52]]", "[[TASK-0160-The-Old-Place-Of-A-Dragged-Line-Shows-No-White]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A moved line leaves no white in a selected panel

After a line was moved, the place where it was looks like the panel around it, also when that panel is selected and grey.

> [!note] Reported — 2026-12-29
> White lines still show after a line was dragged and the pen lifted, also once the panel is selected again. Checked only with the panels on both sides selected.

## The cause, read in the code
`src/MainPagePicture.tsx` paints the picture of the page, then the grey of the selected panels, then every planned line. The white marks over the old border and the white over lines taken away (`gone`) therefore lie on the grey. TASK-0160 only changed what shows while the pen is down.

## What changes
- **White under the grey.** What a plan paints in white goes under the grey, and black and grey border lines, kept outlines and labels stay above it. A gap that is still a gap stays white, since no grey lies there.
- **No rest of the old border.** The screenshot of 18:02 shows a hairline of the old border beside the white, on both sides, since the picture is shown at half size and the white mark ends 1 page pixel past the border. On the picture only, the white covers that soft edge too. The lines sent to the Supernote do not change.
- **While dragging** the old place (`OldPlace`) and the planned white give the same picture as after the lift.

## Definition of Done
- [x] Failing tests first, on painted pixels (`testing/screenPixels.ts`): a border of the template moved, let go, with both panels selected, one, and none, and selected again; the same for a line of this plugin taken away; upright, level and slanted. Evidence: `__tests__/movedNoWhite.test.tsx`, 32 cases, 24 failed before the change (white in grey panels, and the hairline beside a border the user drew).
- [x] No white is left inside a selected panel and no grey in a gap; borders stay whole. Evidence: the same 32 cases pass: inside a selected panel every pixel of the old border is grey, outside it none is grey, and no rest of the old border shows. Borders that stay are covered by the existing `__tests__/oldPlacePixels.test.tsx`, which now stacks the picture as the app does.
- [x] What Draw sends is unchanged. Evidence: only `src/PlannedLines.tsx`, `src/MainPagePicture.tsx` and the picture part of `App.tsx` changed; no file that plans or sends lines did.
- [x] Two faults in the picture that the review of 2026-12-29 found, each with a failing test first: a grey border that a later white mark touches shows too dark in a selected panel (110 instead of 157), and where borders of two colours meet, the one planned first can lie on top. Evidence: `__tests__/borderUnderMark.test.tsx`, level, upright, slanted and a mark along one side showed 110 instead of 157 before the change and 157 after; the two colour-order cases pass.
- [x] `npm test`, tsc and eslint pass. (2026-12-29, 18:55: 3903 of 3903 in 149 files, 68 s at a load of 12 to 29; tsc clean, eslint 0 errors)
- [~] The owner sees it on the Supernote. Moved to TST-0010 step 82: the tests on the computer pass (`__tests__/movedNoWhite.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome

After a line is moved, its old place now looks like the panel around it, also when that panel is selected and grey.

The picture is now stacked as: the page, what the plan paints white, the grey of the selected panels, then the black and grey border lines, kept outlines and labels. A border line that a later white mark crosses is painted with the white, under the grey, so the mark still covers it. What no later mark covers of it is painted again above the grey, in the order of the plan with the other borders, so it keeps its colour and where two colours meet the later one lies on top. A mark that crosses a border at a slant is cut out across the whole width of the border. A white mark shows 3 page pixels wider to each side on the picture (not longer), which hides the soft edge of the old border. The lines sent to the Supernote did not change.

Selecting the panels again after the move was not tested on its own: it gives the same shades as the "both selected" case. `npm test` as a whole is run once by the main session.

## Handoff

2026-12-29, 18:58. Decided on card 181c3874a0c1: install 0.0.53. It is in `MyStyle` since 19:00 (md5 543b51469681ae2c18e2adcc1d73131f on the Mac and the tablet). Waiting for what the owner sees with it.

- **Done:** TASK-0165, TASK-0166, TASK-0167 and TASK-0168 are built, reviewed and tested on the Mac (3903 of 3903). The last open box of TASK-0165, TASK-0166 and TASK-0167 is the owner seeing it on the Supernote. No Supernote smaller than the A5 X2 was tried.
- **Next:** The owner tries steps 78 to 83 of TST-0010; read the tablet log after it. The next version needs a new yes.
- **Set aside:** filling the colour squares of Page set-up a moment later, so that the greys show. It counts as a limit of the hardware. These pages are not adapted to a tablet held sideways.
- **Decisions:** the button stands between the columns and only it changes the values for new pages (18:06). The band has two lines in every plugin. Tone Fill has it, Figure Guides has not answered yet.
- **Asked of the other plugins' sessions at 19:01:** check and mend their pages for a Nomad and an A5X. The checklist is in REF-0009 of supernote-plugins-common. Figure Guides answered by reading its code: a Name field that the keyboard may cover and names under tiles that are cut, both on a Nomad, to be mended in its TASK-0181 not before late on 2026-12-29. Drawing Guides found that its composition page does not scroll, so that on a Nomad the picture to pick a panel on is only about 64 x 85 units; it is mending that, in the shared `src/PanelPicker.tsx` too (copy it here when it is final, this plugin shows no page with it). Layer Tools is checked by measuring in tests: two small faults, mended in its TASK-0055, in no build yet. It points out that 96 pen units for one page pixel was measured on the A5 X2 only. All four have answered and the owner has the overview; Tone Fill was measured in tests with no fault (its TASK-0113). Still to come: the repairs of Drawing Guides and Figure Guides.
- **Rule since 19:08:** every new or changed page and function works on the Manta, the A5X and the Nomad; written in REF-0009 and REF-0019 of supernote-plugins-common and in the CLAUDE.md of the five plugins.
- **Later:** time `npm test` on a quiet Mac (68 s now, the limit is 60 s).

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Does version 0.0.53 go on the connected Supernote? It has the changes after the remarks on 0.0.52, and scrolling for smaller Supernotes.
> Decided: install 0.0.53.
