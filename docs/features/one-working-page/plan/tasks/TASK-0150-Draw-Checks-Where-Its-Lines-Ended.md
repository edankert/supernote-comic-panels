---
type: "[[task]]"
id: TASK-0150
title: "Draw checks where its lines ended"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Remarks on version 0.0.46, 2026-12-28, see REF-0007"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw checks where its lines ended

After this task, the lines of a Draw no longer land 20 to 40 px off their place, and Draw says so when they ever do. On the owner's page all lines of one Draw stood 32 px too far right and 34 px too low, and nothing noticed it.

## Cause

This was a fault of Draw, there since Draw places its lines by the lines read back, and the owner's page shows it. The owner did not move the lines with the lasso by hand as far as we can tell.

- Draw puts the new lines on the page and reads them from the selection, to see how far the selection box must move.
- The Supernote gives points back rounded to whole pixels, twice, so two lines of one Draw can differ by 1 or 2 px. Draw allowed 1 px, and one line that differed more threw the whole answer away.
- Draw then placed the box by its middle. The Supernote's box is not centred on the lines, so this put everything 20 to 40 px off. The device log of 2026-12-28 has two such Draws: in one, the mark that belongs at (2, 2) was read at (32, 42); in the other the box went to about 34 px below where the other Draws put it.
- The same log shows that the Supernote still answers with the old selection box right after the box was moved. So a check that reads the selection after the move cannot be trusted.

## What changes

- The shift is worked out from each line that can be read, with 2 px of room. It is the mean of the lines near the middle one, when those are at least half of the planned lines. The log names up to 5 lines that were left out.
- Placing the box by its middle stays only for when fewer than half agree, and the log then says that the lines may lie off.
- After the note is saved, Draw reads the page once and works out the shift the same way. The log has it after every Draw that put lines in.
- More than 4 px off: the lines stay, no template is made with "Template", and the dialog after the screen has closed says that the Supernote's undo takes them away. Draw moves nothing a second time. A read that fails or gives no answer changes nothing.

## Definition of Done
- [x] Failing tests first: a shift from lines with rounding differences, a 7 px mark and one line far off; fewer than half agreeing; after a Draw, lines in place, off, and a page read that fails or never answers.
- [x] README, the help page and a change note are right where a rule or a word on the screen changed, and `npm test`, tsc and eslint pass. (2026-12-29: `npm test` 3350 of 3350 in 51 s, tsc clean, eslint 0 errors; `npm run both-ways` 300 plans, 0 differences, 146 s; CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built.)
- [x] The log of a Draw on the Supernote shows the distance. The log of a Draw with 0.0.54 (2026-12-29) gave the distance, see "Cause" in [[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]].

## Outcome

Built. The other boxes need the change note (close-out) and a Supernote.

- `placement` in `src/plan.ts` holds the new rule; `placementShift` gives its shift, also to `src/rebuild-run.ts`, which no page calls yet.
- `placeSticker` in `src/supernote.ts` moves the box once. The check is on the page read after the save, and uses the same read as the check of the layer.
- The dialog says "The new panel lines are not in their place. Tap undo on this page until they are gone."
- Not measured on a Supernote: that the page read after the save gives the new places of the lines.

Evidence: the tests of `placement` in `__tests__/undo.test.ts` and "Draw checks where its lines ended" in `__tests__/draw.test.ts`, failing before the code. The stand-in there answers with the old box and old places after a move.

After the independent review: the Supernote can give the page's list as it was a moment before. Lines that seem off or are not found are read once more after 400 ms, and Draw says so only when both reads show the same shift within 2 px, more than 4 px off. So when the first read finds no lines and the second shows them off, nothing is said.
