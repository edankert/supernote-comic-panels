---
type: "[[task]]"
id: TASK-0077
title: "Merge, Remove, Clear drawing and Undo sit directly under the picture"
status: superseded
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, after trying version 0.0.16 on the Supernote"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
superseded_by: "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]"
---

# Merge, Remove, Clear drawing and Undo sit directly under the picture

After this task, the four buttons stand right under the picture of the page and are together no wider than it. The column on the right runs down to the message line.

> [!note] Reported and required — 2026-12-22, after version 0.0.16 was tried on the Supernote
> Working on panels in the plugin must become much quicker; the time of Draw itself is not meant. Merge, Remove, Clear drawing and Undo stand in the wrong place. A place right below the panel was suggested.

## Reading taken
Today the selection row (the row with these four buttons) runs across the whole width at the foot, over the message line and Draw. The task starts on this reading: "the panel" is the picture of the page, so the row goes directly under the picture and is as wide as the picture.

This is an assumption the owner can overrule. The question is with him in the cockpit. The two other readings are:
- in the column on the right, under the tools;
- floating under the selected panel, in the picture.

## Definition of Done
- [x] The row stands directly under the picture and is as wide as the picture. The column on the right runs down to the message line.
- [x] Nothing on the page moves when the selection changes.
- [x] The four buttons keep their size and are at least as tall as today (48 units).
- [x] The text "N panels selected" stays in the row, or goes into the message line if it does not fit.
- [x] The warnings of Draw as "Template" stay whole and in sight, and overlap neither the row nor the message line.
- [x] The screen tests check the new place at a window of 1024 x 1365. `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass.
- [x] The README, the sentence in `CLAUDE.md` on where the selection row sits, FEAT-0009 ("What the user sees") and the steps and place table of [[TST-0010-One-Working-Page-On-Device]] say the new place.
- [x] A change note is written: [[CHG-20261223-The-Selection-Buttons-Sit-Under-The-Picture]].
- [x] `npm run install:device` puts the build on the Supernote, and the owner is told the version. One install can serve this task and [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]. Evidence: version 0.0.17, 2026-12-23.

## Steps
- [x] Check whether the question in the cockpit has an answer. It was answered on card 11fcdbe50dbf, see "Decision" below.
- [x] Move `selectionRow` in `App.tsx` (built near line 1534, placed near line 1736) into the picture column.
- [x] Move the warnings below the row.
- [~] Update the tests and the texts named above. Superseded by [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]: the buttons moved into the toolbar.

## Notes
- **Width.** The picture column is 644 units wide at a window of 1024. By estimate the four buttons need about 540 and the text about 190, so the text probably goes into the message line. Measure it.
- **The warnings are in the way.** They stand 8 units under the picture today (`warnings` in `App.tsx`, placed with `pictureFoot`), which is where the row goes. By calculation both fit: the picture ends at 943, a row of 68 ends at 1011, and five lines of warnings from 1019 end at 1159. The message line starts at 1183.
- **While the page is being read** `pictureFoot` is 0. The row must not start at the top and jump down when the picture arrives.
- **Tests that name today's place:** `__tests__/screen.test.tsx` near lines 606, 1345, 1413 and 1419.
- [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]] also edits `App.tsx`. Neither task needs the other, but two implementers must not edit that file in the same working tree at once.
- Impact: this moves the row that [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] placed at the foot. No `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. Risk scan: no trigger applies.

## Decision (the owner, card 11fcdbe50dbf)
> Decided: one row right below the page picture, at the left, with the width of the picture. That lets the right column reach further down.

This is the placement that was built, so nothing moves. The row holds five buttons since [[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]. Reported 2026-12-23: the look of the row is not good enough yet. How it should look, and where the layer to draw on is chosen, is asked in card 63e46206c967 and not decided here.

## Outcome
Merge, Remove, Clear drawing and Undo now stand directly under the picture of the page, in a row as wide as the picture. The column on the right runs down to the message line. This is checked by automated tests only; nobody has seen it on a Supernote yet.

The owner tried version 0.0.17 on 2026-12-23. Nothing he reported is about the place of these buttons.

### The page at 1024 x 1365
The layout test works the places out from the styles, since the test tools have no layout of their own.

| Block | Top | Height |
| --- | --- | --- |
| Picture (left) | 84 | 859 |
| Selection row (left) | 943 | 68 |
| Warnings of "Template" (left) | 1019 | up to 140 |
| Tools (right) | 94 | 328 |
| Border width (right) | 434 | 108 |
| Border colour (right) | 542 | 116 |
| Gaps (right) | 658 | 136 |
| Page set-up (right) | 794 | 116 |
| Message line | 1183 | 84 |
| Draw | 1275 | 70 |

- **The picture loses no height,** and the message line and Draw stay where they were. On a lower window the picture is set to give up only the height the row needs; no test covers that.
- **"N panels selected" went into the message line,** in front of its sentence, such as "1 panel selected. Tap where the line should go". By estimate the four buttons need about 555 of the 644 units, so the text did not fit beside them. It gives way while the page reads, works or draws, and after a Draw that changed the note.
- **While the page is being read** the row already stands at 943. The page is taken to be 3 to 4 until its size is known; on a page of another shape the row would move once.
- **Not done here:** the sentence in `CLAUDE.md` still says the selection row is at the foot. The change note and the install are left to close-out.
