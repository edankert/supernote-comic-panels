---
type: "[[task]]"
id: TASK-0220
title: "A gap pick changes exactly the gaps it should"
status: done
phase: "[[PHASE-0002]]"
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["A search for faults in TASK-0218 and TASK-0219 by a helper, 2027-01-01, before the release of 1.1.0"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0218-A-Gap-Change-Works-On-The-Selected-Panels]]", "[[REL-0002-v1.1.0]]"]
tests: []
---

# A gap pick changes exactly the gaps it should

## What this gives
"−" and "+" of a gap always take the next step, and a pick changes every gap beside the selected panels and no other one.

## What happens now
A helper ran about 13,000 random gap picks and 400 pairs of Draws on the Mac with the code of 1.0.15. No pick damaged a page (no overlap, no panel lost or too small, no half pick), and no Draw lost drawing or an undo that worked before. It found these smaller faults. None was seen on a Supernote.

1. **"−" gets stuck between borders of an odd and an even width**, such as 6 and 9 px: 24, 23, 23, 23. `onPixels` rounds each side by itself, so the real gap is half a pixel off the number shown, and `changeGaps` sees nothing to change. The same number picked again can also add a step that changes nothing.
2. **A Grid gets uneven columns** when first some panels get a gap and then all of them another: with 5 columns, 40 for the first panel and then 96 for all gives 282, 236, 260, 259 and 259 px. One pick of 96 for all gives 259 or 260 px. The Grid is worked out again, but the earlier pick keeps its old line. In two random cases the second pick was refused where one direct pick worked.
3. **A gap that no selected panel touches changes too** when the upright cuts of two rows lie more than 12 px apart, but at most about the gap and 12 px more. `gapPieces` uses `levelRun`, which joins both borders. 22 cases in about 9,600 picks.
4. **Places without borders in a row that is not selected move along** with a planned line across both rows. Gaps marked `empty` are left out when the code decides that all gaps of a line are selected.
5. **Two planned panels without borders, both selected, take no new gap**, and nothing says so. Before TASK-0218 they did.
6. **Some gaps stay and nothing says so**: beside a panel known only by its ink, between two borders that lean differently, and wider than 104 px.
7. **A gap pick after a Layout can select every panel of the Layout**, so the next pick changes gaps the user did not choose. Older than TASK-0218 (the `layout` branch of `selectionAfter`).
8. **Planned gaps of 20 and 24 px show as "20"**, although planned gaps are exact. The 4 px of room is meant for gaps read from a page.

## Done when
- [x] Each of the eight has a test that fails on the code of 1.1.0 and passes after the repair, or is written down here as meant that way.
- [x] The random picks of the helper, made smaller, run in `npm test` within its time limits.
- [x] No pick takes longer on the tablet than before (`npm run speed:tablet`).
- [x] The owner has tried it on the Manta. All three gap tests passed, 2027-01-01 with 1.1.1, and the task may close. The log has 15 gap picks, shown after 122 to 258 ms, the middle one 195 ms.

## What was built
The tests are in `__tests__/gapPicks.test.ts` under "TASK-0220", and each failed on the code of 1.1.0.

1. A straight gap in whole pixels places both its borders together (`bothSides` in `src/outlineBorder.ts`). A pick, also with a line held, compares with the number shown.
2. A pick first takes out what earlier picks did to the same gaps (`withoutGapPicks` in `src/outlineSettings.ts`).
3. A gap that ends level only together with one no selected panel touches is refused with "This line cannot be moved on its own."
4. Places without borders count when the plugin decides whether all gaps of a planned line are selected.
5. The same change gives two selected planned panels without borders the new gap.
6. The band says "Some gaps beside the selected panels stay as they are." (a new text, since none fitted), and the number still counts for new lines.
7. The selection stays. Only a new or another Layout selects its panels.
8. Planned gaps that differ show "Mixed"; between slanted borders 1 px may differ. The 4 px are for gaps read from the page.

Kept as it is: a gap wider than 104 px is not reached. The same 104 px decides which two borders form a gap at all, for holding a line and for Snap. Without it, two borders at the ends of a large empty space would count as one gap, and a pick would close that space.

Not repaired: where the borders on both sides of one gap line have different widths, a gap can still be a fraction of a pixel off the number. The row shows the number rounded.

The random picks are `testing/randomGapPicks.ts`, 300 plans in `npm test` (about 6 s). A run of 5,000 more on 2027-01-01 found nothing. A gap pick takes as long on the tablet as before: `npm run speed:tablet` gave 360 and 430 ms before, 380 and 420 ms after on the owner's page, and a pick with panels selected costs the same once the "Gaps" rows are counted.

## Handoff (2027-01-01, 13:46)
- **Done:** the repairs are committed (a0a24d7). On the Mac `npm test` gave 4898 passed and 0 failed in 77 s (limit 60 s, ISS-0011), `npm run both-ways` 300 of 300, tsc clean. 
- **State of the tablet:** `MyStyle` holds 1.1.1 (versionCode 77, 1,254,198 bytes, sha256 1c8ff837…, md5 5770e547…, the same on the tablet), put there on 2027-01-01 after that install was agreed. The owner installs it from there. 1.1.0 was on InkHub before that.
- **Tested, all three good** (2027-01-01): "−" on a gap between borders of 0.5 and 0.7; a gap for one panel of a Grid and then for all; the sentence "Some gaps beside the selected panels stay as they are." This task and FEAT-0017 are done. Publishing 1.1.1 needs its own yes.
- **Set aside:** gaps wider than 104 px stay out of reach, see "What was built".
- **Waiting for an answer:** may the sessions of the other plugins be told about REF-0021 (how to write a listing) in `supernote-plugins-common`? That note and its index line are not committed, like the other changes there.

## Notes
The helper's tests are `__tests__/fz*.test.ts` in its copy of the repository in the scratchpad (`rv15`), with the old code beside it (`rv15old`). One thing it could not settle by running: the rule that leaves out the larger sticker (24 px, TASK-0219) rests on three stickers of an upright note held sideways, and none of a landscape note held upright with white past the page edge.
