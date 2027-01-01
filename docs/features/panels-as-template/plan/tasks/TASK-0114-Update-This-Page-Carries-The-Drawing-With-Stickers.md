---
type: "[[task]]"
id: TASK-0114
title: "\"Update this page\" carries the drawing over with stickers, half-erased lines included"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["Chat, 2026-12-27: building \"Update this page\" with stickers goes on the backlog of Comic Panels", "supernote-event-probe TST-0023 (Event Probe 0.0.38, A5 X2, 2026-12-27)"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "M"
due: ""
depends: ["[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]"]
blocks: []
related: ["[[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]", "[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# "Update this page" carries the drawing over with stickers, half-erased lines included

After this task, "Update this page" also works on a page with half-erased lines on a sketching layer, and the new page shows them exactly as they were. Today such a page is refused. The new page gets the drawing through stickers that the Supernote makes from a selection, one for each layer. Only the way the drawing is carried over changes. The template stays a picture, made as [[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]] makes it.

## Why stickers
- **Writing the lines directly loses the ink of half-erased ones.** The Supernote keeps two extra fields with such a line, and the object that carries a line between a plugin and the note app has no place for them. This holds for every call that writes lines (supernote-plugins-common REF-0016).
- **The library has no other call that copies.** The Supernote's own Sticker plugin uses the same two calls.
- **It was measured on a tablet.** Ten pages were copied this way on 2026-12-27, and all 577 strokes lay in exactly the same place. By eye, too, all pages looked the same (supernote-event-probe TST-0023; the table and the steps are in supernote-plugins-common REF-0011, "Copying the page with stickers").

## What changes
1. **Each layer that does not go into the template is carried over with one sticker.** On the old page: open the layer, `lassoElements` on the whole page, `getLassoRect`, `saveStickerByLasso` into the plugin's own folder, `setLassoBoxState` 2. On the new page: open the same layer, wait 1 s, `insertSticker`, wait until `getLassoRect` gives the sticker's box, `resizeLassoRect` to the old rectangle, `setLassoBoxState` 2.
2. **The old page's layers are put back** as they were, which one is open and which are hidden, also when the run stops halfway. A hidden layer is made visible only while it is copied.
3. **A refused sticker is tried once more** with a new selection. When it is refused again, the old page stays, the added page is cleaned up as after any failed update, and the page says why. The Supernote refused twice on 2026-12-22 with error 904. The reason was found on 2026-12-29: it needs one tap by the user on a plugin's button in the lasso menu after each restart ([[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]).
4. **A sticker is not sent a second time while the first may still arrive.** The probe waits up to 8 s for the box. A sticker sent while a page loads is dropped, although the call answers success (supernote-plugins-common REF-0004).
5. **Half-erased lines on a sketching layer no longer refuse the update.** On a layer that goes into the template they still become part of the picture.
6. **Pictures no longer refuse the update.** A copied picture is 1 px wider and higher, so the comparison allows that.
7. **The comparison of the two pages fits a sticker's copy.** Items get new numbers in the page, and a heading lists its strokes by those new numbers. Points and outlines are the same. Straight lines do not move, so the copy needs no correction; the picture made from the small note still does.

## Key words, decided by the owner on 2026-12-28 (card 27c1d2676743)
A page with key words is replaced, after a warning: before Draw the band gives the number of key words that are lost with the old page. So a page with key words is no longer refused. Draw goes on only when the page still has the number of key words the band named; otherwise it changes nothing. Everything else on the page keeps the full proof.

## What to know before building
- **Time:** replacing a page took 8 to 9 s with one layer and 18 to 19 s with two, also with 500 strokes. Writing the lines directly took 5 to 7 s with one layer and 9 to 10 s with two, but 22 s with 500 strokes. These times hold the probe's own waits.
- **A half-erased line on the new page cannot be cut exactly later.** The hidden full line stays behind on the old page. [[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]] leaves such a line alone and counts it, so Cut in "Clear drawing" and the clean-up will skip it on an updated page.
- **The copy still names the number of its hidden line,** but on the new page that number belongs to another line. Take a line as the hidden one only when it is marked hidden (REF-0016).
- **Not measured:** more than two layers of drawing, quote and digest texts (they stay refused), and a page updated twice.
- **[[TASK-0073-Update-This-Page-Copies-Rebuilt-Strokes]] solves the same refusal another way:** it redraws each half-erased line, which gives round ends. This task makes it unnecessary once it works on the tablet.
- **Code to start from:** supernote-event-probe `src/pages-run.ts` (`carryByStickers`, `saveLayer`, `placeSticker`) and `src/pages.ts`.

## Reported and decided, 2026-12-28
- Reported: an earlier investigation found that partly erased strokes can be copied; the Event Probe and supernote-plugins-common hold the findings. Expected on the list: this is repaired now.
- Decided: the plugin removes the old page. Required with it: the replacement works so well that it can be relied on every time and causes no serious problem. So this task must leave no doubt about what the new page holds before [[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]] turns the removal on.

## Definition of Done
- [x] Unit tests cover the order of the calls for each layer, a hidden layer, a refused sticker (once and twice), a sticker that never arrives, and the old page's layers put back after each stop.
- [x] Unit tests cover what is offered, what is refused, and what the comparison allows.
- [~] [[TST-0008-Panels-Become-The-Page-Template-On-Device]] has steps for half-erased lines on a sketching layer and for a picture, and they pass on a copy of a note on the tablet. Not proven: the steps were not walked as written. Half-erased pieces and a picture came over in real runs. Accepted as a known limit on 2026-12-30, card 1316dc26fe8d.
- [x] The README, the help page, FEAT-0007, RISK-0006 and RISK-0007 say what is refused now. A change note is written.
- [~] TASK-0073 is cancelled, and FEAT-0010 says why, when the tablet steps pass. TASK-0073 is already `superseded` by this task, decided at the close-out for 1.0.0 on 2026-12-30.

## Seen so far, 2026-12-30
The half-erased box above stays open: the steps of TST-0008 were not walked as written. Two runs show part of it. On 2026-12-29 at 17:41 (0.0.52) a page with a picture, text box, heading, link and 39 pieces of partly erased strokes on Main Layer was replaced with 0 pixels missing and 0 new, and the result was reported as good. On 2026-12-30 at 08:06 (1.0.0, versionCode 58) a page with 10 pieces was replaced, and nothing was reported missing. Nobody reported erasing more of a copied piece afterwards.

## Notes
- Another session works in this project. Tell it before editing a source file.

## Handoff of the main session, 2026-12-28, 19:27
- **Built, 19:37:** TASK-0142 and TASK-0143 (not tried on the Supernote; the sentences of CLAUDE.md are still to be changed).
- **Built, 19:42, half of it still in the private copy:** TASK-0138. The files wait in `try45/A/drawing-guides/` and `try45/A/comic-panels/` in the scratchpad. **No build for the Supernote before `src/pixels.ts` is copied in:** the Android reader is already new and the JavaScript one is not.
- **Built, 19:50:** TASK-0114, 0137, 0113 and 0144, against a stand-in Supernote only. Two reviewers look for a way to lose ink or remove a wrong page.
- **Built, 19:56:** TASK-0139 to 0141 (`npm test` 2928 of 2928); two repairs are going on: a line is pulled back to its own place too strongly, and slanted lines keep their old ends.
- **Running:** the repairs of the review below.
- **Still to write:** the sentences of CLAUDE.md from the builders' reports; TASK-0112, TASK-0073, FEAT-0007, FEAT-0010, RISK-0006, RISK-0007 and TST-0008 still describe the old refusals and a kept old page. Decided: all of these are done in one go.
- **On hold:** `src/pixels.ts` and `InkCells.kt` in Drawing Guides, until its session says that release 2.0.0 is pushed. TASK-0138 is built in a private copy until then.
- **Answered on card 27c1d2676743:** the row is called "Draw panels in", and a page with key words is replaced after a warning with their count.
- **Next:** a separate review of the removal of the old page, then `npm test`, tsc, eslint and one run of `npm run both-ways`, the sentences of CLAUDE.md and the steps for the Supernote, then a card before 0.0.46 is installed.

## Outcome
The drawing now goes to the new page with one sticker for each layer, and a page with key words is replaced after a warning. This is tested against a stand-in Supernote only.

## Handoff (builder, 2026-12-28)
Code: `src/carry-run.ts` (the sticker steps, new), `src/template-run.ts`, `src/template.ts`, `src/supernote.ts`, `App.tsx`.

Open: the steps on the Supernote, and FEAT-0007, RISK-0006, RISK-0007 and TASK-0073, which still tell the old refusals.

To measure: whether `deletePageElements` keeps the ink of partly erased strokes on the new page, and whether a sticker keeps headings and links whole.

## Review of the removal, 2026-12-28, 19:52
Two reviewers tried to lose ink. Each of 204 device calls was made to fail in nine ways, and none of those lost ink or touched a neighbouring page. These gaps were found, each shown on a stand-in Supernote:
1. **The look of the page is never compared.** A blank or half written background passes: panels, the old background and a partly erased stroke on the panel layer are then gone. So does a picture item without its picture, and white ink that ends up under black.
2. **The order of the layers is not kept.** A layer under Main Layer ends up above it, because `insertLayer` puts a new layer on top.
3. **The last save and page check come before the long comparison of strokes,** so ink added meanwhile would be lost.
4. **The user can be told "This page is as it was" when a page was added,** when the page count fails or the page arrives late.
5. **One call that never answers hangs Draw,** and the plugin opened again could start a second run.
6. **When the screen cannot be closed,** no dialog comes and Draw stays off.
7. **The old page's layers can stay changed** when putting them back is refused.
8. **An old warning comes back after a good Draw.**
9. **Good pages are refused** when the page turn takes 2.5 s or layers are added too fast after each other.

No version goes to the Supernote before 1 to 9 are repaired and looked at again. They were repaired by 20:15 (each has a test that failed first); the same two reviewers look again.

## Repairs after the review (builder, 2026-12-28, 20:12)
All nine gaps above are repaired, and so is the eraser mark number that refused good pages. This is tested against a stand-in Supernote and, for the pixel rule, with JUnit on the Mac.

Before the old page goes, a picture of both pages is compared pixel by pixel (`android/app/src/main/java/com/comicpanels/PageCompare.kt`, `lookDiffers` in `src/template-run.ts`). Ink counts as the same when it lies within 1 px.

The page check now runs directly before `removePage`, after one more save.

Every device call of the run has a time limit, and a second run cannot start while one is under way. A file `run.json` in the plugin's folder lets the next opening say that a Draw never ended.

Blind spot: after Start again, ink that lies on the old background's ink is not missed by the picture comparison. The field checks still cover it.

Not repaired: a layer change that the Supernote applies seconds after it answered "refused" can leave another layer open or shown. No ink is lost by it.

To measure on the Supernote: the counts, box and time the log names after `template: look:`, and whether `generateNotePng` of two equal pages differs by no pixel.

### Second look, 20:18
Both reviewers say yes to a try on a copy of a note. None of the nine kinds of failure over 249 device calls lost ink. Left to repair before the install:
1. Good pages are refused where a border of the user's own is replaced (the white mark hides it in the background, as planned), and where a white mark covers a part of a stroke on the old page.
2. Pictures that are blank on both pages count as equal.
3. Drawing on a hidden layer is not compared by picture.
4. The mark of a run and the lock can stay behind after a good run, or when the key word count or the read before Draw never answers.
5. A sticker that is late can land on the old page; "This page is as it was" can still be untrue after a page insert or a layer change that ran out of time.

## Repairs after the second look (builder, 2026-12-28, 20:39)

All nine points of the second look are repaired against a stand-in Supernote; nothing of it is tried on a Supernote.

A border of the user's own that a white mark takes away may now be missing from the new page, and only where the mark and the border both lie. New ink under a white mark is allowed, as under a gap line.

A picture with no ink is a doubt: the old page's picture when the page holds ink, and the template picture when a border of this plugin, or a border of the user's that goes in uncovered, shows less than half its length (`inkAlong`).

Both pictures are made with every layer shown: the old page while its layers are changed for the stickers, the new page before its layers are put back. No extra layer change is left to chance, since the same step puts the layers back.

`run.json` has a 2 s limit and a run that ended never warns while the plugin runs. The key word count, the save and the reads before Draw writes have time limits, and Draw then says nothing changed. A drawing of lines that gives no answer in 300 s frees the screen and says it may have done a part; no other Draw starts until it ends.

After a sticker that gave no answer nothing more is sent, both pages stay, and the dialog says the added page may hold only a part.

The device log of a run now names the ink counts and MD5 of the three pictures, the allowed and refused pixels, the time of each call, the layer order, the answer of `removeNotePage` with the page count after it, when the screen closed and the dialog answered, and whether `run.json` was emptied.

### Last change before the install, 20:45
A partly erased stroke on a ticked panel layer (often Main Layer) still went into the background, because a copy could not be drawn before stickers were used. Now it is copied as drawing like every other stroke and can still be erased. That fits the first point reported on 2026-12-28, that such strokes can be copied. It also closes the last gap the review found: a white mark over a replaced border cut a notch into such a stroke. The refusal of such strokes after Start again and the sentence "becomes part of the background" are no longer needed.

A white mark shorter than 32 px over a border of the user's own must not make a good page fail the comparison either.

**Built (builder, 2026-12-28).** A partly erased stroke stays on its layer, on the new page too, also after Start again. The template picture holds this plugin's lines and your borders only, so no copy of the note is made for such a stroke at Draw.

**Built.** A white mark of any length over your border now counts, both for the ink that may be missing and for the copy of the note, where the white is put over your line.

**Kept.** A template saved by name with a layer ticked still takes that layer's partly erased strokes into the picture, from a copy of the note. You ticked the layer, and a written copy would not show them. With no layer ticked they are left out like all other drawing.

**Proven on the Mac.** Probes P12 and P13 of the review end with the page replaced. The outlines are compared after the panel lines are taken off the new page.

## Handoff, 2026-12-28, 20:48
- **Built:** everything of [[REF-0006-Owners-List-Of-Fixes-2026-12-28]] (TASK-0113, 0114, 0137 to 0144). `npm test` 3075 of 3075, Kotlin 25 of 25, tsc and eslint clean, the comparison of both ways 0 differences. Two reviewers say yes to a try on a copy of a note.
- **Installed:** 0.0.46 is in `MyStyle` since 20:50 (agreed on card c16792d73953). The md5 on the Supernote is the one of the build.
- **Next, with the owner:** steps 16 to 19 of TST-0008 on a copy of a note, and 51 to 55 of TST-0010. Read the line "template: look:" of the log after the first Draw with "Template". Then tell the other plugin sessions what was seen of the dialog, and cancel TASK-0073 when the copy is good.
- **Not proven without a Supernote:** whether pictures of two equal pages differ by nothing, whether the dialog shows after the screen has closed, and how long "Template" takes now.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> May version 0.0.46, with the whole list of 28 December, be installed? All 3075 tests pass; nothing of it has run on a Supernote. New: with "Template", Draw takes the old page away after proof that the copy is complete, and undo cannot bring that page back.
> Decided: install 0.0.46. The first try of "Template" is on a copy of a note. If anything in the copy differs, both pages stay and a dialog tells it.

## Handoff, 2026-12-28, 23:06

- **Done:** The owner tried 0.0.46 and wrote remarks on page 6 of a note. The remarks, the causes found by replaying that page on the Mac and the proposed solutions are in [[REF-0007-Owners-Remarks-On-0.0.46]]. No code was changed and nothing was installed.
- **Still untested here:** "Template" was not used in that note with 0.0.46, since it has no page made after the install at 21:29. Both open boxes of this task still wait for that test. The plugin's log from before 22:09 is lost, because the USB cable was out.
- **Next:** The owner answers card 6ede4dcef0d0 (the look, keeping slanted pieces together, whether the owner moved the lines of the first Draw). Then make the task notes from REF-0007, starting at TASK-0145, build them together as 0.0.47, and ask the owner with a new card before the install.
- **To find out first:** why everything of the first Draw on page 6 lies 32 px right and 34 px down from the template. Draw does not read back where its lines ended up.
- **Probes:** `try46/A` and `try46/B` in the session's scratchpad, with the private copy of the note; they stay out of the repo.
- **Also reported:** the writing on the panel layer was a mistake and may have influenced the result. Options are required for a nicer look of the border colour, the border width and the gaps, and of the x, y and other positions.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> 3 questions

> 1. Which look do the settings and the line numbers in the column get (docs/reference/REF-0007-Options.png)? Decided: option A. Each setting has one row, with the name at the left, the control at the right and a small picture per gap. The numbers stand in five equal rows, each with its value in bold between − and +, as "Number of lines" does in Drawing Guides. No border width goes. Added conditions: the layer choice is off while "Template" is chosen, and the line under the options looks out of place and is still not wanted.
> 2. Does a slanted line cut over several rows of panels stay together after Draw? Decided: yes, its pieces move and slant together. When nothing is selected, the middle grip moves the line as a whole, and an end grip slants it in every row. With the panels of one row selected first, only that row changes.
> 3. Were the lines of the first Draw on page 6 (32 px right and 34 px down from the template) moved by hand with the lasso? Answer: not known, so it is treated as a possible fault of Draw, though a fault is thought unlikely.

## Closed with a known limit, 2026-12-30
The list of open points was shown first. Decided 2026-12-30 (card 1316dc26fe8d): the features are closed and 1.0.0 is released and published on GitHub, with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there. On 2026-12-30 from 09:10 to 09:13, on versionCode 60, "Template" replaced the last page of a note three times in a row. The page held 9 strokes and 4 pieces of a partly erased letter on layer 0. Each run compared 0 pixels missing, removed the old page and took 17.7 to 18.8 s for the template part. Reported afterwards: no step in the borders and nothing else wrong. This shows the half-erased pieces coming over again, not the steps of the check.
