---
type: "[[task]]"
id: TASK-0194
title: "Update this page changes the background in the note file"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["The owner, 2026-12-31, after the note file test of Event Probe 0.0.50"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0191-Update-This-Page-Works-However-The-Tablet-Is-Held]]", "[[TASK-0192-Update-This-Page-Is-Quicker]]", "[[RISK-0018-Writing-The-Note-File-Can-Damage-A-Note]]"]
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Update this page changes the background in the note file

With "Template" and "Update this page", Draw now gives the open page its new background in the note file. The page itself stays, with everything on it. No page is added, copied or removed, and the user taps nothing in the lasso menu.

> [!note] Decided — 2026-12-31
> The plugin changes the note file, and the code that copies a page goes. How the copying works is written down for later use, where that is not done yet.

This takes back the decision of 2026-12-30, not to write the note file directly, for the background of a page only. No stroke or other item is written into the note file.

## Why
Copying a page took 229 s on a page of 862 strokes, and a large text box and a picture did not come over right with the tablet held the other way. Changing the background took about 6.5 s in the test, reload included, and left every item alone ([[TASK-0193-Headings-Links-Pictures-Text-Boxes-And-Erased-Strokes-Come-Along-However-The-Tablet-Is-Held]], supernote-event-probe TASK-0037). That page had 11 items, so the two times are no direct comparison.

## Definition of Done
- [x] "Update this page" changes the background in the note file; no code for copying a page to another one is left in the plugin. Evidence: `changeBackground` in `src/template-run.ts`; `src/carry-run.ts` and `GrayPng.kt` are deleted and `src/sticker-file.ts` is down to what "Layer" uses; tests "TASK-0194" in `__tests__/templateRun.test.ts` and `__tests__/templateDevice.test.ts`.
- [x] The old bytes of the note are never changed: the plugin only adds at the end, after a backup, and only when the file is still as long as the one it read and ends as it did. Evidence: `NoteAppendTest.kt` (gradle) and the tests "no backup" and "an app save before the append" in `templateRun.test.ts`.
- [x] A write that breaks off or a check that fails before the reload puts the old file back. Evidence: the tests of a broken-off and a wrong write in `templateRun.test.ts`, of the repair at the next opening in `templateDevice.test.ts`, and of `cut` in `NoteAppendTest.kt`.
- [x] Lines leave the page only after the Supernote has shown the new background, and only this plugin's lines and the user's lines that are panel borders, the same ones that went into the picture. Evidence: the tests of a good run, of a chosen border line, of a blank picture and of a stale reload in `templateRun.test.ts`.
- [x] A note file version the plugin does not know is found when the plugin opens. The band then says before Draw that Draw only draws the lines, and Page set-up says why. Evidence: `readTemplateFacts` calls `noteRefusal` in idle time; `__tests__/note-background.test.ts` and the "Update this page is refused" test in `__tests__/screen.test.tsx`.
- [x] A note of 60 MB is not read whole into JavaScript. Evidence by reading the code, not by a test with a large file: `src/note-background.ts` reads the first bytes, the footer, the page block, the background layer block and the last 64 bytes, each by its address; copying and cutting happen in `NoteAppend.kt`.
- [x] "Layer", "Add an empty page", "Templates" and saving a template by name do what they did; the call lists of the tests show it. Evidence: `__tests__/drawCalls.json` is unchanged and its tests pass. The device calls of "No change", "Add an empty page" (saved and not saved) and a wrong background were recorded once with the code of commit b1a4482 and once with the new code, and are the same call for call (25, 44, 35 and 37 calls).
- [x] No text on a screen, on the help page, in a dialog or in the README still speaks of a copied or replaced page, and key words are no longer said to be lost. Evidence: `src/template.ts`, `src/helpTopics.ts` and `README.md` changed; the text tests pass. The README still says "copy" of the backup, of templates and of an added page.
- [x] The way of copying a page is documented for later use, code included, outside this plugin. Evidence: REF-0020 and `docs/reference/__attachments__/page-copying/` in supernote-plugins-common (its TASK-0009), and the local tag `page-copying-last` here. Checked again on 2026-12-31: the byte code was run on the Mac on copies of 23 real notes of 0.8 to 170 MB; each kept its old bytes and pages, and a write cut short at four places was found each time.
- [~] Tried on the Manta: a page with every kind of item, held both ways; a landscape note; a page with many strokes in a large note; what cloud sync does. (2027-01-01: partly. Done: upright and landscape notes, held both ways (step 13), and a page with a drawing, a heading, a link and a text box (step 11). Not tried: a page with many strokes in a large note, and what cloud sync does. Left out knowingly: the largest page tried since had 140 items, and the release note names both as not tried.)

## How it works
1. As before, Draw first draws the planned lines on the page, and makes the picture from a small note of one page. A failure up to here leaves the lines drawn and no template.
2. Check that the picture holds every line that will leave the page. Without that proof nothing is written.
3. Save the note. Copy the note file to the plugin's folder as `note-backup.bak`, over the last backup, with `note-backup.json` beside it (note, page, date, size). The copy goes to a temporary name first and replaces the old backup only when its size is right. When it fails, nothing is written into the note.
4. Work out the bytes to add: the picture, a new background layer block, a new page block and a new footer (`src/note-background.ts`). Keep the note's path and old length in `run.json`. Check that the open note and page are still the ones Draw began with.
5. Native code adds the bytes, only when the file still has the old length and ends as it was read, and forces them to storage.
6. Read the added bytes back. When they are not right, cut the file back to the old length. That is only done before the reload: afterwards the note app has its own working copy. Then clear the mark in `run.json`.
7. `reloadFile`. The Supernote must name the new picture for this page (one `getNotePageTemplate`). When it does not, nothing is deleted and the dialog says so.
8. Delete the lines that are in the picture, layer by layer, each found in a fresh read and deleted with `deletePageElements`, which keeps the hidden originals of partly erased strokes. The answer of each delete is checked.

A write that was broken off by a crash or an empty battery is cut back at the next opening of the plugin. It is cut only when the file is longer than before and no longer than what was to be added, the old part still ends as it did, the added part begins as sent, and the file does not end in a footer. A file the note app has saved since ends in one and is left alone.

If a delete fails, the page has the panels twice, in the background and as lines on the same place. Nothing is lost then.

## Kept from earlier decisions
> [!note] Decided — 2026-12-31
> Only the checks that are needed stay. The proposed ones were too many; the items on the layers, for instance, are known to stay the same.

So the run has only the checks in the steps above. The picture comparison of the two pages, the count of items per layer before and after, the count after the delete and putting an old background back by a second write are gone. They protected a copy, and nothing is copied.

> [!note] Decided — 2026-12-31
> Each run keeps a backup. One is enough, and the next run overwrites it. It has another file ending or lies in a place of its own, so that the Supernote does not show it.

So one backup stays until the next "Update this page" overwrites it. It is not compared with the note byte for byte.

- The screen closes after every Draw; a dialog speaks only when Draw did not do what the band promised.
- Undo cannot take the new background back, and the band says so before Draw.
- "Layer" stays as it is.
- The time of each part of a run stays in the device log.

## Left out
- Reading the plan straight into the picture without drawing the lines first. It could be quicker, and it is not needed now.
- A panel layer that is empty after the delete stays. No code in this repo has called a layer delete of the library, so none was added.

## The code that goes
`src/carry-run.ts`, most of `src/sticker-file.ts`, and the parts of `src/template-run.ts` and `src/template.ts` that add, compare and remove pages, with their tests and native code nothing else uses. The last commit that holds all of it has the tag `page-copying-last` (030ea27). "Layer" needs `encodeBase64` and `stickerInkStart`; those stay.

## Outcome
Built on 2026-12-31 and tested on the Mac only. Nothing was installed and nothing was tried on a Supernote.

Assumed, not measured:
- A landscape page: the picture must have the size the plugin takes for the page (turned, for a turned page), else the run refuses. Sample notes turned 1090 and 1180 were looked at for the bytes, but no background change was made on any landscape note. After the reload the Supernote must name the new picture, or nothing is deleted.
- That `reloadFile` on a large note behaves as on the small test note, and what cloud sync does with a longer file.

Test groups removed with the code they checked:

| Removed | What it checked |
|---|---|
| `largerCopies.test.ts`, `stickerScale.test.ts`, `GrayPngTest.kt` | Sticker files made 4/3 larger for copied headings, links, pictures and text boxes, and the resized picture image |
| `stickerFile.test.ts`, "TASK-0151" and "TASK-0185" groups | Sticker files written from the saved note for the copy, their byte compare, and the selection box after their insert |
| `templateCompare.test.ts`, `PageCompareShadeTest.kt`, most of `PageCompareTest.kt` | The pixel comparison of the old page with the new page |
| `templateRun.test.ts`, update-copy groups | One sticker per layer, order of layers and items, hidden ink, blank pictures, the last check before the removal of the old page, time limits of the copy calls, key words, the empty panel layer of the copy, landscape and held-the-other-way copies, the reads of points |
| `templateDevice.test.ts`, groups of TASK-0151, TASK-0191 and the look compare | The device calls for a sticker file and for comparing two pages |
| `template.test.ts` | Which layers come back after a copy, and when "Update this page" was refused for an item that could not be copied |
| `drawUnfinished.test.tsx`, TASK-0114 | The band saying how many key words would be lost |

**Added 2027-01-01, after the review of FEAT-0017:** an opening now ends the cut of a broken-off write before it saves the note, with a limit of 10 s after which no cut starts and the file stays as it is. The cut refuses a file whose length changed since the check. A write that left a longer file filled with zeros after our first bytes (a power loss) is cut too, by the same rule in JavaScript and Kotlin; a file that ends in a note footer is never cut. Evidence: `templateDevice.test.tsx`, `drawUnfinished.test.tsx`, `note-background.test.ts`, `NoteAppendTest.kt`. Nothing of this was tried on a Supernote.

## Found on the Manta, 1.0.2, 2026-12-31
**Held upright it worked.** On an upright note of 2.2 MB, Draw with "Update this page" ended "done" at 09:52:01, 9.7 s after its lines were drawn: picture 4.0 s, backup 0.05 s, 168,635 bytes added in 0.4 s, reload and check 2.5 s, lines deleted in 1.0 s.

**Held sideways the same note was refused by a check** at 09:53:37 (reported as an error during the update). The 57 lines were drawn in place and at full size. Then the run stopped before the backup, so nothing was written into the note file. The dialog said "The lines are drawn, but no template was made."

**Cause:** while the tablet is held the other way from the note, `getElements` of the open page gives `thickness`, the box (`recognizeResult`) and the sizes of a text box 4/3 larger. The points and `geometry.penWidth` of a straight line are those of the page. A read of another note file gives everything at page size. Seen in the log: a line 1535 and 1344 (a white mark made wider), pen strokes 800 and 600, a text box 133 and 99, all 197 items. So `smallNoteDiffers` found the small note wrong, and the way out, a copy of the note, was refused for the same reason (`holdsSameItems`).

**Repair:**
- [x] The small note is compared by what the plugin wrote: kind, tag, colour, points and `penWidth`. Thickness and box of a straight line follow from those and are no longer compared. Evidence: `writtenFields` in `src/template-run.ts`, which leaves out thickness and box for every kind of item; the user's border lines are told by the same fields.
- [x] The copy of the note, made with `copyFile`, is matched to the page by kind, layer and number only. Evidence: `pictureFromNoteCopy`; after the deletes in the copy it is compared with its own first read.
- [x] Every width the plugin takes from an item of the open page is the width on the page, however the tablet is held: border lines read at an opening, the walls, "Width" under "This page", white marks. Evidence: `strokeWidthPx` and `readPageElements` in `src/supernote.ts`; `__tests__/heldOtherWayWidths.test.ts`.
- [x] The tests' stand-in for the Supernote gives thickness, box and text box sizes 4/3 larger when held the other way, for upright and landscape notes, and fails with the code of 1.0.2. Evidence: `held` in `__tests__/templateRun.test.ts`. With the old `src`, 5 of the new tests there and 4 in `heldOtherWayWidths.test.ts` fail.

**Also repaired:** a saved template sends a text box to the small note at its own size, and the Clear page places a partly erased stroke that has no outline by its box at page size.

**Not known:** whether the Supernote also gives the place and size of a heading, link or picture, or the outline of a stroke, larger. Nothing changes them. "Add an empty page" still compares thickness and box between two reads of the note; if one of the two is read larger and the other is not, it takes less for proven and leaves the added page.

On 2026-12-31: `npx jest` 4226 passed in 75 s (over the limit of 60 s), `npx tsc --noEmit`, `validate-docs.sh` and `npm run build:plugin` passed. No planning code changed, so `both-ways` was not run. Not tried on a Supernote.

## Handoff
State on 2026-12-31, 10:02: built, tested on the Mac and committed here; nothing is pushed. The repair of the check that failed on 1.0.2 is in 7a7c867. 1.0.3 with it was copied to the Manta after the owner's yes (card ec08b5602289). 1.0.2 was copied to the Manta on 2026-12-31 at 09:26 after the owner's yes (card d73c0b2cbdd6). The owner installs it there and walks the steps; the device log is being recorded.

**Done:** the build of this task and of TASK-0195, the documentation in supernote-plugins-common (its TASK-0009, uncommitted there), a reading of the code that writes the file, and a run of it on copies of 23 real notes. `npx jest`: 4212 passed in 66 s, over the limit of 60 s.

**Next:**
1. Done: the package of 1.0.3 on the tablet is the one built here (same sha256).
2. The walk goes on, first in a copy of a note; an upright note held upright is done. "Update this page" on a page with every kind of item, held both ways; on a landscape note; on a page with many strokes in a large note, with the time; the row "Backup"; cloud sync. Also what is open in TASK-0187 to TASK-0190. Read the device log before any restart.
3. Then the last box here and in TASK-0195, and the close-out of FEAT-0017.

**Set aside:** counting items per layer, comparing page pictures, putting the old background back by a second change, and more than one backup.

**Decided:** the plugin changes the note file, and the code that copies a page goes; how the copying works is written down for later use, where that is not done yet.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> Whether Comic Panels gets a way to put the backup back, since it lies in the plugin's own folder, out of sight for the user and the Supernote.
> Decided: yes, with a row "Backup" on Page set-up that shows the note's name and the time. A tap adds the backup beside the note under a new name, and nothing that exists is changed. Asked with it: whether every note has its own backup, what happens after a change to another note and back, and what happens when the note file is written in between.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> The install of Comic Panels 1.0.2 on the Manta, with the background changed in the note file and the row "Backup". The tests on the Mac pass, but no Supernote has run it yet, so the first try is on a copy of a note.
> Decided: install 1.0.2.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-31 (user:owner)
> The install of Comic Panels 1.0.3 on the Manta. It repairs "Update this page" for a tablet held the other way: line thickness and box sizes are left out of the check that stopped it. The tests on the Mac pass, also with the enlarged sizes.
> Decided: install 1.0.3.
