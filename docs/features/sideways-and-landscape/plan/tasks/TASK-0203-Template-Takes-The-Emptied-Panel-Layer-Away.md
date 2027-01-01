---
type: "[[task]]"
id: TASK-0203
title: "A Draw with Template takes the emptied panel layer away"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["The owner, 2026-12-31, on 1.0.4"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]", "[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# A Draw with Template takes the emptied panel layer away

After a Draw with "Template" no empty panel layer stays in the note.

## What was reported
Reported 2026-12-31: the panel layer stays after a Draw with "Template" (1.0.3), and an empty one was left behind after a switch back to "Template" (1.0.4). Required: no empty panel layer stays.

## Why it stayed
[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] left it, since no code here had ever called a layer delete of the library. The call is `PluginFileAPI.deleteLayers(notePath, page, layerIds)`.

## What is built
1. After the plugin's lines are deleted and the note is saved, Draw reads the layers and the items of the open page again. It deletes a layer only when all of this holds: this Draw took this plugin's lines off it, or its name is the plugin's own "Panels"; the fresh read shows nothing at all on it; it is not Main Layer and not the Background Layer; the note and page are still the ones Draw began with.
2. When the read fails or anything is unsure, the layer stays. Drawing is never on a layer that goes.
3. When the layer is the open one, another layer is opened first.
4. It is the last step. When it fails, the Draw still counts as done: no dialog, the answer goes to the device log.
5. The choice under "Draw on layer" still works afterwards: a later Draw with "Layer" makes the layer again.
6. "Layer" with "Replace" keeps its layer, which holds the panels.

## Definition of Done
- [x] Tests for each condition in 1, with the recorded device calls; a layer with one item of any kind stays. Evidence: the last `describe` of `__tests__/templateRun.test.ts` (calls in order, one test for each condition) and the last one of `templateDevice.test.ts` (what the library is given).
- [x] A partly erased stroke, a heading, a picture, a text box and a link each keep the layer. Evidence: one test each, also for a pen stroke, a line of the user's, a star and a kind the plugin does not know.
- [x] A failed or unanswered delete leaves the Draw done and says so in the log only. Evidence: tests "a refused delete" and "a delete with no answer".
- [x] A Draw with "Layer" afterwards works, also when that layer was the one remembered. Evidence: on the layers left, the plugin picks a new "Panels" and the remembered tick is ignored; making that layer is what `draw.test.ts` already covers. Not tried on a tablet.
- [x] `npm test`, tsc and eslint show nothing new. Evidence: see the Outcome.
- [x] Tried on the Manta (passed, 2027-01-01 with 1.0.10, step 11): the layer is gone, the drawing is not.

## Outcome
A Draw with "Template" now takes away a panel layer it leaves empty. The delete call has never run on a Supernote, so only the Mac tests show this.

It is the last step of "Update this page" (`removeEmptied` in `src/template-run.ts`). The device log says the layers before, the answer to `deleteLayers` and the layers after, or why the layers stay.

Choices made while building:
- A hidden layer stays. Whether the Supernote lists the items of a hidden layer is not known.
- One item that does not say its layer keeps every layer.
- When the emptied layer is the open one, Main Layer is opened, or another shown layer. With none, it stays.
- After a delete the note is read again (`reloadFile`), so the open note cannot write the old list of layers back.
- A layer of another name that lost only the user's own border lines stays.

Not proven, to watch on the Manta:
- That `deleteLayers` works on the open note, and what numbers the other layers have afterwards.
- That `getElements` lists every kind of item, such as a heading or a link, under its layer.
- The delete removes the hidden originals that stay on a layer for partly erased strokes, when no visible piece is left there.

Test runs on the Mac, 2026-12-31: `npm test` 4429 of 4429 passed in 70 s. That is over the 60 s limit; the load of the Mac rose from 2.3 to 29.6 during the run and was 50 afterwards. `npm run both-ways` compared 300 plans with 0 differences in 162 s. `npx tsc --noEmit` is clean, eslint reports nothing new on the changed files, and `npm run build:plugin` built the package.

## Still there in 1.0.6, and what is built for 1.0.7
Reported 2026-12-31 on 1.0.6: the panel layer is still left behind.

The device log of the Draw at 17:05 says why. It took the 20 lines of this plugin off layer 1. One item stayed there: the white mark that remembers panels without a border (`cp1|…|s2|1|1920x2560||…`). So the layer was not empty, and `deleteLayers` was not called ("the empty layers stay: none of 1 is shown and empty"). That mark held no shape at all. It only said that this layer holds every border, and after this Draw that is no longer so.

1. **A mark with no shapes goes with the lines.** A Draw with "Template" that leaves no panel without a border deletes this plugin's shape marks with the border lines. Then the layer is empty and goes.
2. **A mark that is needed stays**, with its layer, when a panel without a border is on the page. Decided otherwise on 2026-12-31: the shapes go into the picture and the mark goes too, see [[TASK-0211-Template-Keeps-The-Shape-Of-Panels-Without-A-Border-In-The-Picture]].
3. **A page left behind by 1.0.6** has a layer "Panels" with only such a mark. The next Draw with "Template" on it takes both away.
4. **No new mark** is written by such a Draw.

- [x] Tests for 1 to 4, with the recorded device calls. Evidence: the new tests of the last `describe` in `__tests__/templateRun.test.ts` and "(TASK-0203)" in `__tests__/screen.test.tsx`.
- [x] (2027-01-01 10:00:17: `deleteLayers [1]: ok, 84 ms`; that the layer was gone was seen by the owner.) The log of a Draw on the Manta shows `deleteLayers` answered, and the layers before and after.

Built for 1.0.7: Draw tells the run whether a panel without a border is on the page afterwards. When one is, only the mark that counts stays with the lines gone; a new mark is written after the run only when the shapes changed, so the old one is never deleted before the new one is there. When none is, every shape mark of this plugin goes, and no mark is written. Two limits remain: an outdated mark can stay beside a newer one that overrules it, until the next such Draw; and a page that holds only a mark does not turn Draw on by itself, so item 3 happens at the next Draw that has something to do.

On the Mac on 2026-12-31: `npm test` 4499 of 4499 in 80 s (over the 60 s limit), both-ways 300 of 300 with no difference in 151 s, tsc clean, eslint the same findings as before the change, the plugin builds. Not tried on a tablet.

## Handoff (2026-12-31, 13:35)
- **Done:** the code and its tests are on `main` (740b4db). The main session read the source change too. The package in `build/outputs` holds TASK-0202 and this task, still under version 1.0.4; nothing was installed.
- **Open:** the last box, "Tried on the Manta". The first Draw with "Template" should be on a copy of a note, since `deleteLayers` has never run on a Supernote. Look in the device log for "template: layers before", "deleteLayers" and "template: layers after", and compare the numbers and names of the layers that stay.
- **Waits for the owner (13:40):** which of the mock-ups in [[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]] is built for 1.0.5: dotted margins, marks for the selected line and a label beside the pen, with the five number rows kept or replaced by one. Card 0824377b7dd9 is open. After the answer: build TASK-0204, check it, then ask for the install of 1.0.5.
- **Set aside:** removing the old planner's files now (step 6 of [[TASK-0199-The-Plan-Is-The-Panels-Themselves]]), since it touches the Snap code that TASK-0204 would change. It comes before publishing, with the 60 s limit of `npm test`.
- **Decided:** the empty panel layer is mended too.
