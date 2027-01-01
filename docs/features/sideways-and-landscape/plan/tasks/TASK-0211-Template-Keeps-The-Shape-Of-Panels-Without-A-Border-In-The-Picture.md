---
type: "[[task]]"
id: TASK-0211
title: "Template keeps the shape of panels without a border in the picture"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["The owner, 2026-12-31, on 1.0.6"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0203-Template-Takes-The-Emptied-Panel-Layer-Away]]", "[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]", "[[RISK-0015-The-Shape-Mark-Tag-Is-A-Stored-Format]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Template keeps the shape of panels without a border in the picture

After a Draw with "Template" nothing of this plugin is left on a layer, also when a panel has no border. The shape of such a panel is kept inside the picture that Draw makes the page's background.

## What was required
Required 2026-12-31: the panel layer goes away also when some panels have no border. Their shape can be written into the picture (PNG) in the note.

## What was known
- A panel without a border keeps its corners in a white mark, a tiny line in the corner of the page ([[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]] left that mark on its layer). A layer with that mark is not empty, so it stayed.
- A PNG file can hold a text of its own (a `tEXt` block) that no program shows. The Supernote keeps a template's PNG in the note byte for byte. Extra blocks in PNG files from elsewhere were still there (REF-0011 of supernote-plugins-common, "The note keeps the picture's file unchanged"). A text block was never tried on a Supernote.
- Since [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] the plugin writes the PNG into the note itself.

## What is built
1. **Draw with "Template"** puts the shapes of the panels without a border in a text block of the PNG, right after its first block, so that a read needs only the start of the picture. The text has the fields and the check of the mark's tag. With no such panel there is no block. This is done before the MD5 of the picture is taken.
2. **No mark is written any more** by such a Draw, and every old mark goes with the lines. So the emptied panel layer always goes.
3. **The opening** reads the block from the open page's background in the note file and uses its shapes as it uses those of a mark. A block that is missing, damaged or for another page size is ignored, and the place is found from the page as before.
4. **A mark on a layer wins** over the block. "Layer" keeps using the mark, since its panels lie on the layer. A Draw with "Layer" that leaves no panel without a border must not bring back an older shape from the block.
5. **Another template** chosen in the note takes the old picture away, and its shapes with it. A copied page or note takes them along.
6. **A page that still holds a mark** of an earlier version turns Draw on with "Template", also with nothing else planned. That Draw moves the shapes into the picture and takes the mark and the empty layer away.
7. The opening gets no slower: the read runs beside the read of the template.

Only the shapes of panels without a border are kept, as the mark did. Margins, gaps, widths and colours are still measured from the page and stored nowhere.

## Definition of Done
- [x] Tests on the bytes: a PNG with the block is a valid PNG with the same pixels, and the note file gets it unchanged. Evidence: the last `describe` of `__tests__/note-background.test.ts` and "keeps the shapes inside the new background" in `__tests__/templateRun.test.ts`.
- [x] A test from Draw to the next opening: panels without a border come back on their exact corners, with no item of this plugin on the page and the layer deleted. Evidence: in two halves: `__tests__/templateRun.test.ts` (the run deletes the marks and the layer, and the shapes are read back from the note bytes) and `__tests__/screen.test.tsx` (the opening with that text shows the same outline as with a mark).
- [x] Tests for 3 and 4: damaged, missing, other size, a mark next to a block, and "Layer" after "Template". Evidence: the "(TASK-0211)" tests in `__tests__/screen.test.tsx` and the last `describe` of `__tests__/shapeMark.test.ts`.
- [x] `npm test`, `npm run both-ways`, tsc and eslint show nothing new. Evidence: see the Outcome.
- [x] Tried on the Manta (step 11 passed in all three parts, 2027-01-01 with 1.0.10; the drawing, heading, link and text box were still there too): border off, Draw with "Template", open again. The panel is still there and the layer is gone.

## Outcome
A Draw with "Template" now keeps the shape of a panel without a border inside the new background picture, and puts nothing on a layer. Nothing was tried on a tablet, and whether the Supernote keeps a `tEXt` block was not seen there.

The block is put into `template.png` before its MD5 is taken, so the file, the MD5 and the bytes added to the note are one picture. This needed one new device call, `writeBytes` in `FileBytesModule.kt`. The opening reads the block beside its other reads and waits for it at most 2 seconds. A "Layer" Draw on a page with such a block and no panel without a border writes an empty mark, which wins over the block.

A template saved by name is unchanged: its picture shows no border there and keeps no shape, so a page made from it does not bring the panel back.

One limit: if deleting the old marks fails after the background changed, such a mark stays and wins over the block, and the Draw reports that lines were left.

On the Mac on 2026-12-31: `npm test` 4511 of 4511 in 75 s (over the 60 s limit), both-ways 300 of 300 with no difference, tsc clean, no new eslint finding, the plugin and the Kotlin tests build.

## Handoff (2026-12-31, 17:33)
- **Done:** the code and tests are on `main` (6be4cc2), read by the main session. 1.0.7 also holds TASK-0210 (bc1d613, 28eaddf) and the repair of TASK-0203 (ea67dcf). The version is still 1.0.6; nothing was installed.
- **Waits for the owner:** card 3d2b9ba7c87b, install 1.0.7 or wait. Cards 174f3c5e7696 and b3dd606cf656 ask which pages of TASK-0212 are built and what "←" does with drawn panels.
- **Next, after a yes:** `npm run install:device`, compare the sha256, commit the version. Then on a copy of a note: border off, Draw with "Template", open again. Look in the device log for "deleteLayers" and "template: layers after".
- **Not tried on a Supernote:** `writeBytes`, a PNG with a text block, `deleteLayers`.
- **Set aside:** a template saved by name keeps no shape of such panels; offered to the owner. The opening after the Draw of 17:05 took 10.5 s; its cause is not looked into yet. `CLAUDE.md` still says that "Template" leaves the mark on the page.
- **The requirement:** the panel layer goes, also with panels that have no border.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> May version 1.0.7 go on the Supernote? A vertical line snaps to the slanted opening, the panel layer goes after "Template", and the two snap texts are right.
> Decided: install 1.0.7.
