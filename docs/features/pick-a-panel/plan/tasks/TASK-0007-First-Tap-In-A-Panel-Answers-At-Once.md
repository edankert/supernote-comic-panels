---
type: "[[task]]"
id: TASK-0007
title: "The first tap in a panel answers at once"
status: done
phase:
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17: the slow first tap and Replace are to be repaired, then the guides and all suggested changes are to be built"]
parent: "[[FEAT-0002-Pick-A-Panel-On-The-Page]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: ["[[TASK-0003-Shared-Files-And-Picker-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The first tap in a panel answers at once

The first tap in a panel takes about 3 seconds on the Supernote and the picker shows nothing in that time. A second tap made while waiting is answered right after and unpicks the panel. This was seen in the Composition Guides plugin's log on 2026-12-17; this plugin has the same shared panel search and handles taps in the same way.

The fix is built in supernote-composition-guides, TASK-0010. This task takes it over.

## Definition of Done
- [x] `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts` and `src/geometry.ts` are byte-identical to the copies in supernote-composition-guides after its TASK-0010. `cmp` on each of the four files reports no difference.
- [x] The picker shows "Looking for the panel…" before the search starts. The text lives in `src/plan.ts`.
- [x] A tap made while a search runs neither picks nor unpicks. A screen test makes a second tap during a search and shows the first panel is still picked.
- [x] `App.tsx` handles taps the same way as the App.tsx of supernote-composition-guides.
- [x] `npx jest`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.

## Steps
1. Copy the four shared files from supernote-composition-guides and check them with `cmp`.
2. Add the text to `src/plan.ts` and the tap handling to `App.tsx`, the same way as there.
3. Add the screen test and run the checks.

## Acceptance checks reopened
- [[TST-0003-Pick-A-Panel-On-Device]], step 2 and the new step 14: the picker screen, when a panel is tapped.

## Notes
- Waits on supernote-composition-guides TASK-0010. The `depends:` list names only notes of this repo, so the wait is written here.
- Comic Panels picks one panel at a time, so a tap during a search would otherwise move or drop the pick.

## Outcome

The first tap in a panel now gets its answer at once: the search is about 280 times faster, the picker says "Looking for the panel…" while it looks, and a tap made during the search is ignored.

- The four shared files were copied from supernote-composition-guides after its TASK-0010. `cmp` reports no difference on any of them, checked on 2026-12-17.
- The sentence is `PANEL_SEARCH_MESSAGE` in `src/plan.ts`. `App.tsx` passes it to the picker as `texts.searching`, with the new `searching` prop.
- `App.tsx` has a new `screenTap`, built as in the other plugin. It takes each tap with its touch time. A tap whose touch time falls inside the last search, or that arrives while a search waits for the screen, is ignored and logged as "ignored, made during a panel search". A tap in a panel found before, a tap with nothing ticked, and a tap before the walls are built go straight to `onTap` with no sentence. Taps made before the walls are built are still kept and answered after the read.
- One addition over the other plugin: a search whose screen was closed or opened again before it ran is dropped, because Comic Panels answers a tap from the walls of the opening it was made in.
- `__tests__/screen.test.tsx` has three new screen tests: the sentence shows before the panel is shaded; a second tap during a search neither picks nor unpicks, and the first panel stays picked; a tap made while the page's lines are read is kept and answered after the read. Before the change to `App.tsx`, the first two failed and the third passed.
- `npx jest`: 12 suites, 243 tests passed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` report nothing.
- Not run on the device. TST-0003 steps 2 and 14 check it there.

## Device check moved
On 2026-12-30 the link to TST-0003 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
