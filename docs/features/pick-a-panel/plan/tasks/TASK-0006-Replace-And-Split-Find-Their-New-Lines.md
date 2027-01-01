---
type: "[[task]]"
id: TASK-0006
title: "Replace and Split find their new lines after the reload"
status: superseded
superseded_by: "[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]"
phase:
owner: user:owner
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17, on the slow first tap, Replace, and the guides"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: ["[[TASK-0004-Clear-And-Split-From-The-Picked-Panel]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0003-Pick-A-Panel-On-Device]]"]
---

# Replace and Split find their new lines after the reload

"Old panels: Replace" and Split very likely never remove the old lines on a Supernote. Both check that the new lines are on the page before they remove old ones. They read the page right after `insertElements`, and the device then still gives the list from before the insert. So they find none of the new lines and keep the old ones. The same fault was proven on the Composition Guides plugin's log on 2026-12-17; this plugin reads its new lines back in the same way.

> Superseded 2026-12-19: [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] removed Replace, Split's deletion and `readNewLines`, the code this task fixed, in [[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]. Its boxes are ticked and its tests went with the code.

## Definition of Done
- [x] In `drawPanels` (`src/supernote.ts`, about line 486) and `splitPanelOnPage` (about line 562), the new lines are inserted, then `reloadFile` is called, then the page is read. The read is tried a few times with a short wait in between, until the new lines are found.
- [x] The old lines are deleted only by the numbers from the read that found the new lines, then the note is reloaded again. When the new lines are never found, nothing is deleted and the screen says the old ones were kept. Split still removes the old four lines only after all eight new lines are found.
- [x] The tests use a stand-in Supernote that behaves as the real one: `getElements` gives the old list until `reloadFile` is called. Against the old code, the Replace and Split tests fail with this stand-in.
- [x] A unit test with two panels shows that Replace and Split remove old lines only in the picked panel, and the other panel's lines stay.
- [x] `npx jest`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.

## Steps
1. Write the stand-in first and see the Replace and Split tests fail.
2. Change both places in `src/supernote.ts`: insert, reload, read with retries, delete by the numbers from that read, reload.
3. Add the two-panel test and run the checks.

## Acceptance checks reopened
- [[TST-0003-Pick-A-Panel-On-Device]], step 5: the old panel's lines are gone after Split, not lying under the new ones.

## Notes
- Evidence from the other plugin, A5 X2, 2026-12-17: 25 ms after a drawing went in, `getElements` gave only the elements of the drawing before it. After `reloadFile`, the next read held the new lines.
- This plugin has no undo feature, so `reloadFile` here empties no undo list that a feature relies on.

## Outcome
- `drawPanels` and `splitPanelOnPage` in `src/supernote.ts` now insert, call `reloadFile`, then read the page through a new helper, `readNewLines`. It reads up to 4 times, 400 ms apart (`READ_BACK_TRIES` and `READ_BACK_WAIT_MS` in `src/plan.ts`), until every new line is found. The old lines are deleted by their numbers in that read, and then the note is reloaded again.
- When the new lines are never found, nothing is deleted. The screen keeps its existing sentence: "The old panels could not be removed, so the new ones are drawn over them." For Split it says the same about the old border.
- New test file `__tests__/newLines.test.ts` has a stand-in Supernote whose `getElements` gives the list from the last `reloadFile`. Against the old code, the Replace test and the Split test failed (the old lines stayed, `old` was `failed`). They pass now.
- The Split test has two panels and splits one: only that panel's four lines go, and the other panel and a line of the user's stay. Replace in this plugin draws a whole-page layout and removes the panels on its layer, as its row says ("Replace removes the panels drawn earlier on this layer"). So its test shows that a panel on another layer and the user's untagged line stay.
- `npx jest`: 12 suites, 240 tests, all passing. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing.
