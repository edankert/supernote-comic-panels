---
type: "[[task]]"
id: TASK-0112
title: "Update this page finishes on ordinary pages and loses no ink"
status: done
phase:
owner: unassigned
created: 2026-12-27
updated: 2026-12-30
source: ["supernote-event-probe TASK-0024, section \"Decided with the owner\", 2026-12-27", "Chat, 2026-12-27, on the template picture without copying the note file"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0095-Draw-As-Template-Starts-On-Update-This-Page]]", "[[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# Update this page finishes on ordinary pages and loses no ink

After this task, "Update this page" works on a page with straight lines, headings, links, text boxes, stars, or partly erased strokes on a Panel layer. Today such a page is refused or the run stops. A plugin cannot change the template of a page, so Comic Panels adds a new page with the picture and copies the drawing to it. What such a copy keeps was measured on a tablet on 2026-12-27 (supernote-plugins-common REF-0011, "What a copy keeps").

> [!note] Decided — 2026-12-27 (supernote-event-probe TASK-0024, "Decided with the owner")
> - The 1 px difference: it was questioned whether this is a fault in the translation of the points. Point 1 below corrects it.
> - Headings, links, text boxes and stars are allowed.
> - Partly erased strokes: on a layer that goes into the template picture they can be used. On any other layer they must not disappear. So either there is a way to handle them, or the user is told that this page cannot be updated automatically and gets a way by hand: the plugin creates the template, and the user sets it on the page.
> - The old page stays beside the new one for now. This is to be turned off before the release.
> - The template picture is made from a small note instead of a copy of the note file.

## What changes
1. **Straight lines.** The Supernote reads the points of a straight line up to 1 px off. The points of a line are corrected before it is written again (REF-0011, "The correction"). A copy may differ from its original by 1 px in the points and box of a straight line. Pen strokes are still compared exactly.
2. **Headings, links, text boxes and stars are copied.** A heading's and a link's own page number names the new page. A link's target is not changed. Quote and digest texts, key words and pictures are still refused.
3. **Partly erased strokes on a Panel layer go into the template picture** and are not copied. The page says before Draw how many become part of the background. On any other layer they still refuse the update.
4. **A refused update says what the user can do by hand:** save the panels as a template and set it on the page with the Supernote's own page template setting.
5. **The old page is kept for now** (`REMOVE_OLD_PAGE_AFTER_UPDATE` in `src/template.ts`, [[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]).

6. **The template picture is made from a small note, without copying the note file** (REF-0011, "The template's picture without copying the note file"). The plugin takes the open page's background alone, makes a note of one page with it in its own folder, puts the items of the picture on it, with straight lines corrected as in point 1, and takes the picture of that page. A page with a partly erased stroke going into the picture still uses the copy of the note file, because a written copy of such a stroke is not drawn. When a step of the small note fails, the run falls back once on the copy. The log names the way used and the time of each step.

## Definition of Done
- [x] Unit tests cover the correction for every position of a 1920 x 2560 and a 1404 x 1872 page.
- [x] Unit tests cover what is copied, what goes into the picture, what is refused and the kept old page.
- [x] Unit tests cover the small note, the fall back on the copy, and the copy for partly erased strokes.
- [~] The sentence with the count of partly erased strokes shows before Draw on the tablet. Since [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]] strokes on a sketching layer are copied, so the sentence counts only those on a panel layer. The sentence is gone: since [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]] partly erased strokes are copied.
- [~] The steps of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] for this task pass on the tablet. Not proven: the steps were not walked as written. Parts of them were seen in real runs. Accepted as a known limit on 2026-12-30, card 1316dc26fe8d.

## Notes

## Left to do in the Comic Panels session
Asked by the Event Probe session on 2026-12-27. The Comic Panels session does it right after [[TASK-0104-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel]] and before TASK-0105, so that no two agents edit `App.tsx` at once.
- [x] `App.tsx`: `const erased = useMemo(() => (facts.items ? erasedInPicture(facts.items, templateLayersNow) : 0), [facts, templateLayersNow]);`, passed as the 6th argument of both `templateNotes` calls (after the background), so the sentence with the count shows. Done 2026-12-27; a new screen test shows the sentence on the working page and on the Template page.
- [x] `App.tsx`: `pictureBackground(plan)` as the 4th argument of `updateBlockers`, with `plan` in that `useMemo`'s list, so a refusal after Start again shows before Draw. Done 2026-12-27, with `background` worked out before the refusal and in its list; the same screen test checks the refusal after Start again.
- [x] `App.tsx`, `forgetPageTicks`: the old page is kept now, so later pages get other numbers. `made` gets `oldPageNumber?: number | null`, and the early return for 'update' holds only when it is not set. The ticks of the old page stay and those of later pages go. Check this against how the ticks work. Done and checked 2026-12-27: the ticks are kept by note and page number, and the new page takes the number after the old one. A new screen test shows that the old page keeps its ticks and the next number starts afresh.
- [x] `__tests__/screen.test.tsx`: the two tests under "Page set-up (TASK-0065)" that force a refusal with a heading and a star use a picture (type 200). Done 2026-12-27; both pass.
- [x] `src/helpTopics.ts` and `README.md`: Draw adds the updated copy after the page and the old page stays. Refused are a quote or digest text, a key word, a picture, and a partly erased stroke on a layer that does not go into the template. The way by hand: Page "No change" with Save as template "Yes", then set the template on the page yourself. Done 2026-12-27.
- [x] `src/plan.ts`, `LAYOUT_TEMPLATE_STAYS_MESSAGE` ([[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]]): it says "Draw as Template with Page on Update this page replaces them". Check that this is still true now that the old page stays. It was no longer true, since the old page keeps its panels. The sentence is now: "The template's panels stay in the background. To leave them out, use Draw as Template with Page on Update this page."
- [x] The sentences of `CLAUDE.md` that say Draw as Template replaces or removes the page are listed in this note. They are, in the paragraph "The plugin changes the note only when Draw is tapped":
  - "Draw replaces the open page with one that has the panels as its background, which the Supernote's undo cannot take back" becomes "Draw adds a copy of the open page after it, with the panels as its background, and keeps the open page (`REMOVE_OLD_PAGE_AFTER_UPDATE` in `src/template.ts`, TASK-0113); the Supernote's undo cannot take that back".
  - "Draw as Template removes a page only with proof" and the sentences on the removal of the old page hold only while that constant is `true`; the removal of a failed new page still needs the proof.
  - "every pen stroke on the new page must draw exactly what its original draws" stays; a straight line may differ by 1 px.
  - "Copying the note for the picture takes about 1 s per 30 MB of note file" holds only when partly erased strokes go into the picture, when the page size is not known or when the small note fails.
  - `src/straightLines.ts` (the correction of a straight line's points) is not named yet.

## Outcome
Points 1 to 6 are built and unit-tested (`src/straightLines.ts`, `src/template.ts`, `src/template-run.ts`, `src/supernote.ts`). Nothing has run on the tablet. `npm test`: 1957 pass, 2 fail; both failures are in `__tests__/screen.test.tsx`, which forces a refusal with a heading and a star that are now allowed.

The edits outside this task's files (`App.tsx`, the help page, the README, two old screen tests) were made in the Comic Panels session on 2026-12-27; see "Left to do in the Comic Panels session".

A page with no size known, a page with a partly erased stroke in the picture, and a run whose small note fails use the copy of the note file. Every other page uses the small note.

A straight line on the page's edge reads 1 px outside the page (the last pixel down reads as the page's height). The correction takes that into account.

## Closed with a known limit, 2026-12-30
The list of open points was shown first. Decided 2026-12-30 (card 1316dc26fe8d): the features are closed and 1.0.0 is released and published on GitHub, with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The task is done on that acceptance. The box marked "[~]" was not tested and is in "Known limits and open points" there.
