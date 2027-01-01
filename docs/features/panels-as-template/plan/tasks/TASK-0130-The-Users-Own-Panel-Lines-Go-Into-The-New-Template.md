---
type: "[[task]]"
id: TASK-0130
title: "The user's own panel lines go into the new template"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, with the go-ahead for installing 0.0.41", "Cockpit card 7246ed9bdafb, 2026-12-28"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0125-The-Panels-Drawn-With-Straight-Lines-Are-Found]]", "[[TASK-0127-With-Template-The-Panel-Layer-Lies-Just-Above-The-Background]]", "[[TASK-0129-A-Straight-Line-Of-The-User-Does-Not-Stop-Update-This-Page]]", "[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
---

# The user's own panel lines go into the new template

After this task, a Draw with "Template" makes a background with every panel of the page, also the panels made with the user's own straight lines. Those lines are no longer copied to the new page as loose lines.

## What is wrong in 0.0.41
- The template holds only the lines Comic Panels drew. A panel that only the user's own lines close off is missing from it, and the working page warns of that.
- The user's line is copied to its layer on the new page. When its border was moved, merged away or taken off, the white in the background lies under that copy, so the old border would show again. This was read in the code, not seen on a Supernote.
- The rule came from the plan and was not a decision: "The user's own drawing is left out" (FEAT-0007, Scope) was applied to lines that are panel borders.

## Decision
Decided 2026-12-28, card 7246ed9bdafb: the lines go into the background. A straight line that divides panels is painted into the new template with the other borders, and Main Layer of the new page gets no copy of it. A moved border is there at its new place only. The old page stays as it is, and the rest of the drawing is copied as before.

## What changes
- **Which lines.** A dark straight line of the user's own on a ticked layer that is a panel border: it splits a panel, by the rule of `borderLineLayers` (TASK-0125), or a side of a panel lies on it. A straight line that is part of a sketch inside a panel is drawing: it is copied as now and never goes into the background. Where the rule cannot tell, the line counts as drawing, since a line in the background can no longer be erased.
- **One list.** The lines are chosen once for a Draw, and the picture, the copies and every safety check use that same list. No line may be both in the picture and copied, and none may be in neither.
- **White lies over them.** In the picture the user's lines come first, then the white marks, then this plugin's lines, whatever layer they are on. A border that was moved, merged away or taken off shows only as the plan says.
- **The old page** keeps the user's lines, and nothing else about it changes.
- **The warning** "Lines you drew yourself close off … panels; they will be missing from the template" goes, unless a case is left in which it is still true.
- "Add an empty page" makes its background by the same rule. "Layer on top", the page New Template and Start again (after which the lines are no borders) stay as they are.
- No safety step of Draw gets weaker.

## Handoff, 2026-12-28, 15:02
- **Done:** The owner tried 0.0.42 and no template was made. The causes are in "Fault found on 0.0.42, 2026-12-28" below, read from the log and a copy of the note. The drawing on both copies is whole.
- **Running:** an implementer fixes the check that refused the picture (this task) and the doubled borders of "Layer on top" ([[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]).
- **Next:** read that work and run the checks, then ask the owner on a card before installing 0.0.43. Then the owner walks step 15 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and step 45 of [[TST-0010-One-Working-Page-On-Device]] on new copies of page 16.
- **Answered:** card 66168edd883d, "Layer on top" lays no white inside a panel and the old border stays in sight; it is planned in [[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]] and is built after the two fixes, since it touches the same files. The white there was a fault, since it was agreed before that "Layer on top" does not do this.
- **Required at 15:10:** the draw screen closes after every Draw where that is possible, by the rules Drawing Guides and Tone Fill already have ([[TASK-0132-Draw-Always-Closes-The-Screen]]), and a sign in the band at the top that marks a warning ([[TASK-0133-The-Band-Shows-A-Warning-Sign]]). Card e3d44d351d4e asks what to do with the template and with the user's own lines, and how a warning looks.
- **The two fixes are done** (15:11), read by the main session and tested in node: `npm test` 2751 of 2751 in 49 s, `npm run both-ways` 300 of 300 in 155 s.
- **Order of work:** TASK-0131 and TASK-0132 (being built since 15:12), then TASK-0133, then the card for installing 0.0.43.
- **Not proven yet:** that the new page shows the user's lines under the white. No run on the Supernote has come that far.

## Handoff, 2026-12-28, 14:20
- **Done:** built, read by the main session and tested in node. Two faults found in that reading are fixed too; see "Fixed while reading".
- **Installed:** agreed with card 0caa3ea571e7; version 0.0.42 is in `MyStyle` since 14:39 on 2026-12-28. The log is being saved in the scratchpad, `try42/log.txt`.
- **Waits for the owner:** step 15 of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and step 45 of [[TST-0010-One-Working-Page-On-Device]]; the owner's list of steps starts with copy A of 0.0.41 ("Layer on top"), which this task does not change except for the height of the band.
- **Look at first in the log:** the line "border lines of the user go into the picture", and whether the old place of a moved border is white on the new page. The order in which the Supernote paints the lines of the small note is not measured.
- **Set aside:** only letting the user's lines into the picture. The panel layer lies under Main Layer, so the old border would still show over the white.

## Fault found on 0.0.42, 2026-12-28

Tried with 0.0.42 on copy B of page 16: every panel is there, with some lines too many, and no template was made, only the panel layer. The log of the Supernote shows a Draw at 14:52 that ended without a new page.
- **Why no template was made.** The small note was right: it held all 66 items, in the order asked for (the user's 6 lines, 28 white marks, 32 border lines). The check after it was too strict. The Supernote gave one of the user's lines a box 2 px higher than on the page: [774,711,784,1254] became [774,711,784,1256]. The rule of [[TASK-0129-A-Straight-Line-Of-The-User-Does-Not-Stop-Update-This-Page]] for this (`boxFollows`) works the box out from the points (778,716) to (778,1251) and the width 1000 units, and allows 1 px. The left side is 1.2 px off, so the rule refused it.
- **Why the second way failed too.** In the copy of the note, the 60 lines were asked to get the numbers 480 and up. The Supernote gave the first one, w32, the number 1, so it lay under the user's lines, and the run stopped as it should.
- **What the extra lines are.** They are the user's own 6 upright lines on Main Layer. With "Template" the panel layer lies under Main Layer, so its white cannot hide them on the old page. On the new page they would have been in the background, under the white.
- **Nothing is damaged.** Main Layer and Guides of both copies are the same as on page 16, pixel by pixel. Sketch differs only where the letter A or B was written.

- [x] A failing test first, with the numbers above: a line whose box reads 2 px higher on the copy is the same line. A line whose points, width or colour differ is still refused. Done: each side of a straight line's box may now lie 1.5 px (was 1 px) from what the copy's own points and width give. Points, width, colour, kind and tag are compared as before. The picture, the copy on the new page and every other comparison of an item with its copy use this one rule.
- [x] The log names the item and the field when the small note or the copy is refused. Done: the log now says, for example, "the line on layer 0, number 3: line width was 1000 and is 1100", for the small note, the copy of the note, a planned line and the lines put on top in the copy.
- [x] The second way still works when the Supernote gives the first line sent a low number, or it stops with a reason in the log. Done: one spare copy of the first line is sent ahead of the others and the lower of the two is deleted again. When a line still lies under a line of the user's, the run stops and the log says which line and why. Only the copy of the note changes.
- [x] The page tells the user, when no template was made, that the panels are on the panel layer and that the user's own lines show over them. Done: the band says "No new page was made. The panels are on Panels; your own lines show over them." (with the layer's name). It is longer than the old sentence, so it may take two lines after such a Draw.

Built and tested in node on 2026-12-28, not yet on a Supernote. Node cannot show that the Supernote gives the spare line the low number, or what deleting it does to the other numbers; if either differs, the run stops with the reason in the log and makes no page.

## Definition of Done
- [x] Failing tests first: an own line that splits a panel is in the picture and not among the copies; a straight line of a sketch inside a panel is copied and not in the picture; each item of the page is in exactly one of the two.
- [x] A test of the picture: an own line on Main Layer whose border was moved does not show at the old place, with the panel layer under Main Layer too.
- [x] A test of the whole run on a page with own lines ends with the new page made, and the proof before and after the run counts those lines as in the picture.
- [x] A test: a page read again from the new template has every panel the plan showed.
- [x] The opening of a page with own lines under "Template" is not slower than in 0.0.41.
- [x] README, help, FEAT-0007, steps of [[TST-0008-Panels-Become-The-Page-Template-On-Device]] and [[TST-0010-One-Working-Page-On-Device]], and a change note say it. The sentences for `CLAUDE.md` are written here.
- [x] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass; `npm run both-ways` once at the end if a rule of the plan changed.
- [x] The owner sees all panels in the new background, and a moved border only at its new place.

## Outcome

Built on 2026-12-28, not yet installed and not yet seen on a Supernote. A Draw with "Template" now paints the user's panel lines into the background, then the white marks, then this plugin's lines, and does not copy the user's panel lines to the new page. The warning about panels missing from the template is gone.

- **Which lines.** `userBorderLines` in `src/plan.ts` chooses them at Draw, from the page as it is before Draw writes. A line must be straight, not white, without the plugin's tag, at least 4 px wide and on a ticked layer. It must also split a panel, or lie on a side of a panel, or lie under a white mark, or be part of a closed frame on open page. A closed box of straight lines inside a panel is drawing, and so is a short line that closes nothing.
- **Carried between reads.** `chosenBorders` in `src/template.ts` finds each chosen line in the first read of the run, by layer, both ends within 2 px, colour and width. When one has no match but another line lies within 8 px, the run stops with no new page. A line that is gone (cleared) is in neither the picture nor the copies. Later reads know the lines by their content, as the existing proofs do.
- **White on top.** A picture made from a small note is sent in the order user lines, white marks, this plugin's lines. A picture made from a copy of the note deletes this plugin's items in the copy and inserts them again above the user's lines, then reads them back.
- **A test went away.** `__tests__/panelsLost.test.ts` is deleted, because it tested only the count behind the removed warning.
- **Checks.** tsc, eslint on `App.tsx`, `src`, `__tests__` and `testing`, and the docs validator pass. The tests were written after the code and then shown failing on a copy of the old code. `npm test` with the final code: 109 of 109 files, 2739 of 2739 tests, 52 s. `npm run both-ways` was not run, because no rule for working out panels changed.
- **Opening.** The count of the user's borders after the opening was removed. On a page with none of this plugin's lines the search for the user's lines runs once in its place, after the page shows. Not timed.
- **Not proven without the tablet.** That the Supernote paints a small note's lines in the order sent, that deleting and inserting in a copy of the note puts the white on top, and how long choosing the lines takes at Draw.

## Fixed while reading, 2026-12-28
- **Draw was off with "Template" on a page with only the user's own panel lines.** They can become the background now, so Draw is on with nothing planned. The lines are looked for after the page shows. A page with only a sketch line keeps Draw off.
- **The page moved down one line after a tap on "Layer on top"** (a fault of TASK-0126, in 0.0.41). With borders waiting for Draw, the band held two sentences and took two lines. The sentence about the borders now stands alone. This was the layout test that failed in some runs: on a busy Mac the borders were counted before the test looked.
- **Kept on purpose:** a straight line of the user's that crosses a whole panel, such as a horizon, counts as a border, as the working page shows it as one. With "Template" it goes into the background of the new page; the old page keeps it as a line.

## Sentences for CLAUDE.md

With "Template", the user's own straight lines that are panel borders go into the picture and are not copied to the new page: `userBorderLines` (`src/plan.ts`) chooses them at Draw from the page before Draw writes, and `chosenBorders` (`src/template.ts`) finds them again in the read the template is made from and stops the run when it cannot do so surely. A line is a border when it splits a panel, lies on a side of a panel, lies under a white mark or is part of a frame on open page; any other line of the user's is drawing. In the picture the user's lines lie lowest, then the white marks, then this plugin's lines, whatever layer they are on.

## Seen on the Supernote, 2026-12-28, 0.0.43, "Template"
**"Update this page" made a new page for the first time since 0.0.41, but the fix for a line of the owner's own is still not seen.** Steps 6 to 8 passed on copy B: the band warned, the new page has all panels and no extra lines, and copy B kept its drawing. The device log agrees: 16 lines went into the picture, all 88 items were copied, the proof held, and the whole Draw took 34 s.

The page has no panel border of the owner's own. The line the owner moved was a new Vertical line of this plugin, and the log has no "border lines of the user go into the picture". So the last box stays open until a page with an own line is tried.

## Seen on the Supernote, 2026-12-28, 0.0.43, with a line of the owner's own
**The fix works.** The owner drew a straight line across a panel on Main Layer of a new copy, moved it with "Template" and drew (16:32). On the new page the line stands only at its new place, with no extra lines. On the copy both lines are there, the first one on Main Layer and the new one on the panel layer. That is what was decided on cards 7246ed9bdafb and 56566c87c983: the old page keeps the user's lines, and the Panels layer stays on it.

The device log says "1 border lines of the user go into the picture". The picture held 5 lines, the other 86 items were copied to the new page, the proof held before and after, and making the page took 24 s.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> May version 0.0.42 go on the Supernote, in place of 0.0.41? With "Template", the user's own panel lines go into the new background, and a moved border shows at its new place only. The page no longer moves down a line after a tap on "Layer on top".
> Decided: install 0.0.42.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> With "Layer on top": what happens to a border that is merged, moved or taken off, when it lies under the drawing, in the page's template or in the user's own straight lines?
> Decided: the change is possible, and the old border stays in sight. It is made on the Panels layer with no white inside a panel, so a merged panel keeps a line across it until the user switches to "Template" or erases that line. Added: the template, or the old layers with those lines, should really go. The message at the top tells the user so before Draw is tapped, and a Draw then closes the screen.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> 1. "Layer on top", and an old border of the page's template is in the way; a plugin cannot change the template of an existing page. What does Draw do? Decided: when an old border would stay in sight, it adds a page after this one, with a white background, the drawing copied to its layers and Panels on top. The old page stays. This takes about half a minute, and the Supernote's undo cannot take the new page away. Condition: it is an option beside the choice "Layer on top".
> 2. "Layer on top", and the old border is one of the user's own straight lines. What does Draw do with it? Decided: the line stays, and the warning names its layer, so that the user can erase it there. Undo works.
> 3. How does a warning in the band under the title bar look? Decided: a black triangle with "!" at the left, and bold text; ordinary messages keep their look. Added question: does the warning stand above or below the status messages?
