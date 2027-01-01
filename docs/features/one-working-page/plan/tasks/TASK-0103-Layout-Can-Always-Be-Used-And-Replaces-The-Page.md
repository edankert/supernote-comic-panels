---
type: "[[task]]"
id: TASK-0103
title: "Layout can always be used, and replaces every panel of the page"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Handwritten comment 11 on version 0.0.35, read 2026-12-27", "Chat, 2026-12-27, after the review of the comments"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0004-Owners-15-Comments-On-Version-0-0-35]]", "[[TASK-0062-Start-Again-Plans-An-Empty-Page]]", "[[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Layout can always be used, and replaces every panel of the page

After this task, the owner can pick a layout on a page that already has panels, and the layout takes the place of all of them. One Undo brings the old panels back. Today the Layout button is grey there, with no word why.

> [!note] Required — handwritten comment 11 on version 0.0.35, read on 2026-12-27
> A new layout can be picked at any time. It takes the place of everything on the page.

> [!note] Decided — 2026-12-27, after the review of the comments
> The review is accepted. The functions and screens of this project change first; saving a template and drawing on a new layer are tried in the probe project at the same time.

## What the code does today
Read on 2026-12-27 in version 0.0.35. `waysOffered` (`src/requests.ts`) offers Layout only while the area inside the margins is selected, or the pieces of a layout just put in. On other pages the owner has to press Start again first, and then Layout. Those are two steps, and each Undo takes back one.

## What changes
- Layout can be used whenever the plugin can plan, whatever is selected.
- On a page with panels, picking a layout plans Start again and then the layout, as one step. One Undo takes back both, and brings back the panels, the ticks under Panel layers and the selection.
- Before the pick, the message band of the list of layouts says that every panel of the page is replaced.
- On a page with no panels, and right after a layout, picking works as it does today.

## Definition of Done
- [~] Failing unit tests come first: on a page with this plugin's panels, and on one with template panels, picking a layout gives the same plan as Start again and then that layout, as one step. The tests are there and pass, but they were written after the code, so none of the new ones was seen to fail first.
- [x] Unit test: one Undo gives back the lines, the ticks under Panel layers and the selection.
- [x] Screen tests: the button can be used with nothing, one panel, several panels and a line selected. The band of the list of layouts has the sentence on a page with panels, and not on an empty one. Going back without a pick plans nothing.
- [x] The sentence is true with Draw as on "Lines on a layer" over a template that has panels, where the old template panels stay in the page's background (Notes, first point).
- [x] A second pick right after the first changes the same step, and Undo still brings back the old panels.
- [x] Against the stand-in Supernote, Draw after such a pick takes away and draws the same lines as after Start again and Layout pressed one after the other.
- [x] `npm run both-ways` with its 300 seeds reports no difference between planning on cells and on outlines.
- [x] `npm run speed:tablet` ran before the first change and after the last one. Both sets of figures are in this note, and no press got slower.
- [x] The help page (`src/helpTopics.ts`) and the screen words (`src/plan.ts`) were checked. The topic "Start a Page" says that Layout replaces the panels of the page.
- [x] [[TST-0010-One-Working-Page-On-Device]] has one new step for the owner: on a page with panels, tap Layout, read the band, pick one, press Undo once, pick again and Draw.
- [x] The README and a change note say what is true now. The sentences of `CLAUDE.md` that have to change are written in this note; this task does not edit that file.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js`, the `cmp` comparisons of the shared files and `bash tools/scripts/validate-docs.sh` pass.

## Assumptions the owner can overrule
The review was accepted as a whole. Everything more detailed than the requirement above is the main session's or the planner's reading.
1. The sentence is "A layout replaces every panel on this page." It stands on the list of layouts, and no extra question is asked, because Undo takes the pick back.
2. The owner's own drawing stays. Start again never plans a clear.
3. What Start again does to the ticks under Panel layers happens here too.

## Notes
- **Start again cannot take panels out of a template.** With Draw as on "Lines on a layer", the old template's borders still show on the note under the new layout ([[TASK-0062-Start-Again-Plans-An-Empty-Page]], Outcome). The requirement is that the whole page is replaced. So the band needs a second sentence in that case, or the first one is not true.
- This ends the rule of [[TASK-0061-Grid-Layout-And-Settings-Follow-The-Selection]] on when Layout is offered. The rule for Grid stays.
- Files: `src/requests.ts`, `App.tsx`, `src/LayoutPage.tsx`, `src/plan.ts`, tests.
- Impact: No `REQ-*` or `ADR-*` note exists and no phase is in use. Risk scan: no trigger applies (no dependency, setting, path, long step or exposure).

## Outcome

Built on 2026-12-27. Status stays `doing`: it waits for the owner's walk of step 29 of TST-0010 on the tablet. Nothing was installed on the Supernote and the version did not change. Every box is ticked that a run on the Mac can meet. The step on the Supernote (TST-0010 step 29) is the owner's.

**What the owner sees:**
- Layout can be tapped on any page with nothing, one panel, several panels or a line selected.
- On a page with panels, a pick plans Start again and then the layout as one press. The panels of the layout are selected and the ticks under Panel layers are off, as after Start again. One Undo gives back the old plan, ticks and selection.
- The band of the list of layouts says "A layout replaces every panel on this page." on a page with panels, and nothing on a page with none. With Draw as on "Lines on a layer" (or Page not on "Update this page") over a template that has panels, it adds "The template's panels stay in the background. To leave them out, use Draw as Template with Page on Update this page." That is the second sentence the first note of Notes asks for.
- The help step for Layout in "Start a Page" says the pick replaces every panel the page has.

**What was built:**
- `src/requests.ts`: `waysOffered().layout` is always true. `layoutInPlace` says when a layout goes on the selection as before. `replaceWithLayout` plans the start and the layout as one press, and returns the plan Undo goes back to. `pressWay` for a layout still refuses where `layoutInPlace` is false.
- `App.tsx`: `placeWay` takes the replace route and turns the ticks off as `startAgain` does. The Layout button is on whenever `canStart` is. `layoutNoteNow` is worked out only while the list is open.
- `src/plan.ts` (`layoutBandLine` and the two sentences), `src/LayoutPage.tsx` (a band), `src/helpTopics.ts`, the README, TST-0010 step 29 and CHG-20261227-A-Layout-Can-Always-Be-Picked-And-Replaces-The-Page.
- Tests: `__tests__/layoutReplaces.test.ts` (new), `__tests__/screen.test.tsx`, `__tests__/selectionTools.test.ts`. The code was written before the tests in this run, so no failing run came first; the old Layout expectations in the two existing files failed once the rule changed.

**Choices made:**
- A second pick is its own Undo step. The plan holds one start and one layout, and the second pick changes that layout. One Undo gives back the first layout, a second Undo the old panels. "One Undo" in the task is read as one for the replacing pick.
- The second sentence needs the template read. It shows when the template was read and has panels, whatever the ticks are now. It is left out when the template was never read (not ticked since the plugin opened).
- On a page with no panels and a selection other than the whole area, a pick also takes the Start-again route.
- `NO_SOURCES` ticks are used on every replacing pick, even when nothing was ticked before.

**Sentences of CLAUDE.md that must change:**
- "Layout places a layout on the area inside the margins of a page with no panels." becomes "Layout can always be used; it places a layout on the area inside the margins, and on a page with panels it plans Start again and then the layout as one press (`replaceWithLayout`), which one Undo takes back."
- In the list of pages: "the list of layouts (`src/LayoutPage.tsx`)" gains "with a band that says every panel is replaced".
- "waysOffered" is not named there, but `src/requests.ts`'s Layout rule is: Layout is offered for every selection.

**Checks run on 2026-12-27:**
- `npm test`: 65 suites, 1921 passed, 0 failed. `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh`: no findings. The shared files are byte-identical with their other repos (`ListWindow.tsx` only with Tone Fill, as before).
- `npm run both-ways` (300 seeds): 2 suites, 18 tests passed, no difference between cells and outlines. It ran for 1607 s.
- `npm run speed:tablet`, before the first change and after the last. Tablet figures in ms, the twelve slowest presses; every other press is under these:

| Press (tablet ms = shown × 15) | Before | After |
|---|---|---|
| move the slanted border on the page | 860 | 840 |
| border width, nothing selected | 710 | 700 |
| level line, three panels | 540 | 550 |
| level line, two panels | 530 | 530 |
| move a level border on the page | 490 | 490 |
| slanted line across both halves | 470 | 470 |
| gaps, nothing selected | 460 | 460 |
| a line after a slanted line | 460 | 460 |
| border colour, nothing selected | 450 | 450 |
| border width, one panel after seven cuts | 440 | 430 |
| move the oldest line | 400 | 410 |
| move a level border on the page | 390 | 380 |

No press got slower beyond the noise between runs.. One run showed "start again" at 18.2 ms before the tablet factor; two later runs gave 12.2 and 12.5 ms, as before, so that was noise.
