---
type: "[[task]]"
id: TASK-0086
title: "The line to add follows the pen and is cut when the pen lifts"
status: done
phase:
owner: unassigned
created: 2026-12-23
updated: 2026-12-30
source: ["Chat, 2026-12-23, two messages, after trying version 0.0.17"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0064-Lines-Are-Added-And-Gripped-On-The-Page-Picture]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]", "[[TASK-0078-An-End-Grip-Snaps-The-Line-Back-To-Straight]]", "[[TASK-0081-A-Line-Grid-And-Layout-Work-On-Outlines]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The line to add follows the pen and is cut when the pen lifts

After this task, a line to add shows on the picture the moment the pen touches it, follows the pen while it stays down, and is planned once when the pen lifts. A selected line that is dragged by a grip shows its new place the same way, beside its old place, and is planned once on release.

> [!note] Reported and required — 2026-12-23, after version 0.0.17 was tried on the Supernote
> Nothing shows while the place of a new line is chosen. The line must show as soon as the pen is down and follow it, up and down or left and right. The cut is worked out only when the pen lifts. Working it out is still much too slow.
>
> Moving a line must answer quicker too. During the move a dashed line at the new place is enough, and that needs little calculation.

## Before this task (version 0.0.17)
- **Adding a line shows nothing until the cut is worked out.** With "Vertical line" or "Horizontal line" black, the picture takes the touch as a plain press (`Pressable` in `src/MainPagePicture.tsx`). Nothing happens while the pen is down. At the lift the message line says "Working it out…", and the line shows only when the plan is done: 3 to 10 seconds on the tablet in his log of 0.0.17.
- **Dragging a grip already follows the pen, but every touch event repaints.** While a grip is dragged, `LineGrips` works out the new line with `moveGrip` (arithmetic only) on every touch event and draws the dashed line there again. Nothing is planned during the drag. The dashed line leaves the old place, Snap is not shown, and a pen sends far more touch events than e-ink can paint, so the screen falls behind the pen.
- **The release of a grip already shows "Working it out…" at once.** `moveLine` in `App.tsx` goes through `workThen`, which shows the sentence and keeps the dashed line where the pen left it before the plan is worked out. The log line "move a line, handler 0 ms, plan 2065 ms, derived 875 ms, shown after 3070 ms" starts at the release: 2 seconds to plan the move again (`changeLine`) and almost 1 second for the render after it. The drag itself is not in the log.

## Reading of the request
- **Pen down on the picture with a line button black:** a line shows at the pen at once. It is level for "Horizontal line" and upright for "Vertical line". It runs across the panels it would cut: every selected panel it crosses, or the panel under the pen when none is selected. It is grey and dashed, so it does not look like a planned line (solid) or a selected line (black dashes).
- **Pen moves:** the line follows, up and down for a level line, left and right for an upright one. With nothing selected it runs across the panel the pen is over now. With Snap on it shows at the place it will snap to.
- **Pen lifts:** the line stays, the message line says "Working it out…", and the cut is planned once, at the lift's place, exactly as a tap there is planned today. A quick tap is a pen down and up at one place, so it works as before.
- **Pen lifted outside the picture:** nothing is planned, and the message line says "No panel was found there. Tap inside a panel." A pen lifted where no panel can be cut gets the sentence today's tap gets there.
- **Grips:** while a grip is dragged, a grey dashed line shows the new place and the black dashed line stays at the old place until the release. An end grip shows the slant with Snap's angles (0, 15, 30, 45 degrees). On release the grey line stays, the message line says "Working it out…", and the move is planned once. A move that is refused takes the grey line away, and the message line gives today's sentence.

> [!note] Assumptions the owner can overrule
> - The line shows across the box of each panel it crosses. For a panel with a slanted side, the planned line ends on the slant, a little short of the box.
> - The place shown with Snap on is where the line goes unless the line is refused there. Today a line refused at the snapped place goes to the pen's place instead, and that stays so.
> - When the kept panel outlines cannot say which panel the pen is over or where the line snaps, the line shows across the whole picture at the pen, and the lift decides. This happens on a page that was planned on the cells, and when the outlines of the last press are not measured yet.
> - The middle grip does not show where Snap will put the line. Its snapping targets (the middle and thirds of the panel the line cut, before the cut) are not kept with the outlines: today they are worked out on the cells at the release. The grey line shows where the pen is, and after the release the line lands on the snapped place.
> - The message line does not change while the pen moves. Changing it would repaint the whole page on each move. It says where the line snapped after the lift, as today.
> - When a line button turns black on a page with nothing planned yet, the page measures its panels once right after the button shows (`firstState`), work the first line needs anyway at the lift. A pen put down during that waits for it.

## The change
- `src/lineAtPen.ts` (no device calls) says where the line to add shows for a pen place: the tool, the selection, the kept outlines and Snap. It also says where a dragged grip's line shows. It reads only the kept panels of the last press and the snapping facts from them (`selectedAt`, `snapFacts`, `lineSnapTargets` as `addLine` calls them) and arithmetic on the held line (`moveGrip`, `snapGripAngle`).
- `src/MainPagePicture.tsx`: with a line button black, a layer over the picture takes the pen. Pen down shows the grey line, a move moves it, the lift hands the lift's place to the same handler a tap uses.
- `src/LineGrips.tsx`: the grey line of a pen (`PenLine`) lives in its own small component with its own state. It repaints only when the place it shows changed by at least one screen unit, and at most once every 60 ms while the pen moves; the last place is always painted.
- `App.tsx`: the line buttons warm the kept panels of an empty plan, and a lift outside the picture says why nothing was planned.

## What must not change
- What is planned for a line once its place is known, and the comparison of the two ways of planning.
- Draw, `src/supernote.ts`, `src/clear.ts`, and the files shared with supernote-composition-guides and supernote-plugins-common.

## Definition of Done
- [x] Unit tests of `src/lineAtPen.ts`: where the line shows and how far it runs, with and without a selection, with Snap on and off; the line planned on lift equals the line shown, on random pen places; the fall-back across the whole picture.
- [x] Screen tests: pen down shows the line, moving moves it, the lift plans once at that place, a tap still works, a lift outside plans nothing, and no planning function is called while the pen is down (counted). The same for a grip drag.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` pass; `cmp` finds both sets of shared files unchanged; `bash tools/scripts/validate-docs.sh` passes.
- [x] README describes adding a line with the pen; TST-0010 has a step for it (step 22); a change note says what changed: [[CHG-20261223-The-Line-To-Add-Follows-The-Pen]].
- [~] Installed with the next build, and the owner has tried it on the Supernote (TST-0010). Installed: version 0.0.18 on 2026-12-23 at 10:16, then 0.0.19 at 11:42. Not tried yet. Moved to TST-0010 step 22: the tests on the computer pass (`__tests__/lineAtPen.test.ts`); nobody has seen this on the Supernote yet.

## Notes
- Files: `src/lineAtPen.ts`, `src/MainPagePicture.tsx`, `src/LineGrips.tsx`, the line buttons and the picture handlers in `App.tsx`, `__tests__/lineAtPen.test.ts`, `__tests__/screen.test.tsx`.

## Outcome
A line to add now shows as a grey dashed line the moment the pen touches the picture, follows the pen, and is planned once at the lift. A dragged grip shows its new place as a grey line beside the old black one. Nothing is planned, no walls are painted and no panel is filled while the pen is down; the tests count it.

- **Repaints while the pen moves.** The grey line is painted again only when its place on the screen changed by a screen unit, and at most once every 60 ms (`PEN_PAINT_MS` in `src/LineGrips.tsx`). A move that comes sooner is held, and the latest place is painted when the 60 ms are up. Before, a dragged grip repainted its dashed line on every touch event. The working out of the place runs only for a paint, not for every touch event.
- **What runs while the pen is down.** For a line to add: `lineAtPen`, which looks up the panel under the pen among the kept panels (`selectedAt`, asked again only when the pen leaves that panel's cells) and, with Snap on, the snapping targets of the crossed panels from the kept facts (`lineSnapTargets` with `snapFacts`, kept per set of panels). For a grip: `moveGrip` and `snapGripAngle`, arithmetic on the line. The screen test spies on `addLine`, `addRequest`, `changeLine`, `changeRequest`, `removeHeld` and `planWalls`, and on every painting and fill of walls: all 0 while the pen is down, `addLine` called once after the lift.
- **The release of a grip already showed "Working it out…" at once** (`workThen` in `App.tsx`), so no new sign was needed there. What the release showed was the dashed line at the pen's place; the old place went. Now both show.
- **The line shown equals the line planned.** On 72 random pen places, with and without Snap and a selection, every place where the line was not refused (more than 40 of them) shows the line where `addLine` plans it at the lift, snapped to the same target (`__tests__/lineAtPen.test.ts`).
- **Checks:** 1392 tests passed in 50 suites; `tsc` and `eslint` clean; both sets of shared files identical; `validate-docs` OK.
- **Still open:** the middle grip shows no snapped place (see the assumptions). Version 0.0.19 is on the Supernote and the owner has not reported on it (step 22 of TST-0010).
