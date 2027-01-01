---
type: "[[feature]]"
id: FEAT-0007
title: "The page's panels become its template, made from the main page"
status: done
phase: "[[PHASE-0001]]"
owner: user:owner
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, on leaving out the 0.2 border width and starting the plan", "Chat, 2026-12-21, on saving the panels as templates from Comic Panels", "Chat, 2026-12-21, on making the template on the page where the panels are made", "Cockpit card fb039c6274f6, 2026-12-21", "A plan file outside the repo, Part 2"]
goal: "On a Supernote, Draw on the working page can turn the page's panels into the page's template: the open page is replaced by a copy with the panels in its background, or an empty page with them is added. The page can also be saved by name as a template for any note."
requirements: []
issues: ["[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]"]
tasks: ["[[TASK-0046-Rules-For-Making-The-Page-Template]]", "[[TASK-0047-Device-Steps-That-Make-The-Page-Template]]", "[[TASK-0048-Draw-As-Template-On-The-Main-Page]]", "[[TASK-0090-The-Made-Template-Stays-In-The-Plugins-Own-Folder]]", "[[TASK-0095-Draw-As-Template-Starts-On-Update-This-Page]]", "[[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]]", "[[TASK-0102-No-Template-Name-Shows-When-The-Template-Is-Not-Saved]]", "[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]", "[[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]]", "[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]", "[[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]]", "[[TASK-0129-A-Straight-Line-Of-The-User-Does-Not-Stop-Update-This-Page]]", "[[TASK-0130-The-Users-Own-Panel-Lines-Go-Into-The-New-Template]]", "[[TASK-0135-Template-Adds-A-Page-Only-When-The-Panels-Change]]", "[[TASK-0137-The-Copied-Page-Gets-No-Empty-Panel-Layer]]", "[[TASK-0151-The-Drawing-Is-Copied-Without-A-Tap-In-The-Lasso-Menu]]", "[[TASK-0152-The-Picture-Check-Allows-The-Edge-Of-An-Old-Border]]", "[[TASK-0157-Template-Compares-Pages-Without-Long-Waits]]", "[[TASK-0159-The-Picture-Check-Allows-Every-Soft-Edge-Of-The-Old-Template]]", "[[TASK-0180-A-Page-With-A-Small-Drawing-Gets-Its-Template-Too]]", "[[TASK-0181-The-Small-Note-Takes-The-Wider-White-Marks]]", "[[TASK-0182-New-Border-Pieces-Lie-Level-With-The-Border-They-Join]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0008-Panels-Become-The-Page-Template-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: changes-requested
review_response: "Round two asked for two corrected sentences in this note. Both were corrected the same day, and no code was involved. No third review; the feature was accepted as it stands on 2026-12-30 (card 1316dc26fe8d)."
review_round: 2
related: ["[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]", "[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0045-Border-Width-No-Longer-Offers-3-px]]", "[[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]"]
---

# The page's panels become its template, made from the main page

## Goal
After this feature, the panels a user lays out on the main page can become the page's template in the same Draw. The picture of the panels is kept in `MyStyle/Comic Panels`, where the Supernote's own template list offers it for any note, and the open page either gets it as its background or gets a new empty page after it with the same panels. The user then draws ink, tone, sketch and guides on the four drawing layers, and the panel borders cannot be lassoed or erased by accident.

This is the "Template first" way of working that was chosen for [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]], and option (a) of [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]] (a page's panels saved as a Supernote template).

> [!note] Decided — 2026-12-21, cockpit card fb039c6274f6 (in full in [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], "Decision record")
> Way of working: "Template first". The template is made in Comic Panels. Borders under 4 px give a warning; open was how such borders can come about at all, and whether the plugin lets the user make them.

The thin-border question is answered by [[TASK-0045-Border-Width-No-Longer-Offers-3-px]]: Border width no longer offers 0.2 (3 px), so the warning only meets pages drawn with an older build or by hand.

## Scope
Amended on 2026-12-30 to the product as built.
In:
- The row **Draw panels in** on the working page: "Layer" or "Template" ([[TASK-0120-A-Clear-Choice-Between-A-Panel-Layer-And-A-Template]]).
- With "Template", Page set-up has the row **Page**: "Update this page" (the start value) or "Add an empty page". There is no "No change" to choose. Amended on 2026-12-30 after the review: on a page where "Update this page" is refused, Page shows "No change" and still offers "Add an empty page"; only with a hidden Background Layer is "No change" the only one.
- What goes into the picture: the page's present background, the user's straight lines that are panel borders, this plugin's white marks and its border lines. The rest of the user's drawing is left out.
- "Update this page" adds a copy of the page after it, with the new background and one sticker for each layer, checks it and removes the old page. The Supernote's undo cannot take that back, and the band says so before Draw. It is refused on some pages; Draw then only draws the lines. Amended on 2026-12-30 after the review: the band says why before Draw only for what is known then, such as a quote on the page or a hidden Background Layer. A refusal that shows only during Draw (a page next to it that reads the same, a heading or link on a line that goes into the picture) is told by the dialog after Draw.
- "Add an empty page": a new page after the open one, with the new background and nothing on it.
- **Templates**, a row under the picture, opens a page where a page is saved by name in `MyStyle/Comic Panels`, added to the note, renamed or deleted ([[TASK-0122-Save-The-Page-As-A-Template-With-Its-Own-Name]], [[TASK-0154-Templates-And-Messages-On-The-Front-Page]]). Draw never writes to `MyStyle`.
- A Draw that only clears, and changes no panel, adds no page ([[TASK-0135-Template-Adds-A-Page-Only-When-The-Panels-Change]]).

Out:
- Saved layouts that fit inside one panel (ISS-0004 option c).
- Painting white or borders onto drawing layers: each layer stays independent (decided in ISS-0005).
- "Add a copy" of the page: not asked for.

Changed on the way, with the reason:
- The row "Draw as" and the rows "Name" and "Save as template" went. A template is saved only on New Template, so that Draw never writes to `MyStyle` (2026-12-27 and 2026-12-28).

## How it is built
The device steps are the measured ones in supernote-plugins-common `docs/reference/REF-0011-Pictures-As-Page-Templates.md`, sections "A page that exists gets a new background by being replaced" and "Comic Panels plans its own Create template": save the note, copy it to the plugin's folder, empty the other layers in the copy, write the picture with `generateNotePng`, add a page with it, copy the kept layers across, read back and compare counts, and only then remove the old page. They are written fresh in this repo: the rules in a unit-tested file, every device call in `src/supernote.ts`. Layer Tools' "Create template" follows the same steps; its code is the owner's, and the rules on whose code may be used are in [[FEAT-0001-Comic-Panels-First-Version]], "What exists already". No other plugin is named outside `docs/`.

## Open question
**Answered on 2026-12-28.** Partly erased strokes are copied exactly with a sticker, so a page with them is no longer refused ([[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]). The question was whether to refuse such a page, warn of the loss, or first measure another way; the third was done in supernote-event-probe TST-0023.

## Acceptance
Amended on 2026-12-30: saving a template by name replaced "Save as template", and Page shows "No change" only where "Update this page" is refused.
- Saving on New Template writes a picture to `MyStyle/Comic Panels` under the typed name, and the Supernote's template list shows it.
- The picture shows the page's old background, this plugin's border lines and the user's straight panel borders, with the parts under white marks gone, and none of the user's other drawing.
- With "Template" and "Update this page", the open page has the new background afterwards, the user's drawing is on the same layers with the same count of items, and this plugin's lines are gone from the layers.
- With "Add an empty page", a new page follows the open one with the new background and no items; the open page is not replaced.
- Where "Update this page" is refused for something known before Draw, the band says why before Draw. Amended on 2026-12-30 after the review: a refusal known only during Draw (a neighbour page that reads the same, a heading or link on a line that goes into the picture) is told by the dialog after Draw, because the band cannot know it earlier. On a page with key words the band says how many will be lost.
- The band says before Draw that the Supernote's undo cannot take the replacement back.
- When the copy is not proven complete, the old page always stays. The added page is taken away again when it is proven to be the added one, else both stay. A dialog over the note says so. Amended on 2026-12-30 after the review: the earlier words, "both pages stay", said more than the plugin does.

## Verification
Run again on 2026-12-30 before closing, on the code of versionCode 60: npm test 4259 of 4259 passed in 65 s (the limit of 60 s was passed by 5 s; load of the Mac 19 at the end).

On 2026-12-30: `npm test` 4110 of 4110 passed and `npm run both-ways` 300 of 300 passed. The device steps are [[TST-0008-Panels-Become-The-Page-Template-On-Device]]; the owner has reported some of them, and the ledger `docs/releases/ledgers/WORKING-supernote.json` says which. The last tasks were closed on 2026-12-30 with known limits.

## Review

Round 1, 2026-12-30, verdict changes-requested. Two reviewers (claude-opus-5-6, each in a fresh context) read commit 6354d0d, and their two reports are combined here: a claim one of them refuted with evidence is refuted, and a claim one of them held and the other did not check holds. Neither reviewer could try anything on a Supernote.

| Claim | Verdict | What was found, and what was done |
|---|---|---|
| Saving on New Template writes a picture to `MyStyle/Comic Panels` under the typed name. | holds | Checked against the stand-in Supernote of the tests. |
| The Supernote's template list shows the saved picture. | not checked | Needs a Supernote. |
| The picture shows the old background, this plugin's lines and the user's straight panel borders, without the parts under white marks and without other drawing. | holds | Checked against the stand-in. |
| With "Update this page" the page has the new background, the drawing is on the same layers with the same count of items, and the plugin's lines are gone. | holds | One reviewer noted that the user's own straight borders go into the picture and are not copied to the layers. That is meant, and the Scope says it. |
| "Add an empty page" adds a page with the new background and no items, and leaves the open page. | holds | Checked against the stand-in. |
| Where "Update this page" is refused, the band says why before Draw. | refuted | The band knows only the blockers counted when the page is read and the hidden layer. A neighbour page that reads the same and a heading or link on a picture line are refused inside the run (`src/template-run.ts`). Criterion and Scope amended. |
| On a page with key words the band says how many will be lost. | holds |  |
| The band says before Draw that undo cannot take the replacement back. | holds |  |
| When the new page is not proven to be a full copy, both pages stay. | refuted | The run takes the added page away when it is proven to be the added one (`takeNewPageAway`; `__tests__/templateRun.test.ts`, "a count that differs after the copy takes the new page away and keeps the old page"). Criterion amended. |
| A dialog over the note then says so. | holds | The wording of each ending was not checked. |
| The row "Draw panels in" offers "Layer" or "Template". | holds | By reading the code. |
| Page has no "No change". | refuted | On a page where "Update this page" is refused, Page shows "No change" (`__tests__/onlyTheButton.test.tsx`, `src/template.ts`). Scope amended. |
| The Templates page saves, adds, renames and deletes templates. | holds | One reviewer did not check this. |
| Draw never writes to `MyStyle`. | not checked |  |
| A Draw that only clears adds no page. | holds | By reading the code. |
| No page is removed without proof. | holds | Both reviewers broke the last proof before the removal, the exact-lines check of the lasso and the count before a clear, and tests failed each time. |
| Every failure or timeout keeps both pages. | refuted | Same fault as "both pages stay": the proven added page is taken away. Criterion amended. |
| No path deletes an item that is not this plugin's tagged line, except a planned Clear. | refuted | With "Template" the user's straight panel borders go into the picture and are not copied; that is meant and documented. One reviewer also found that Draw can delete a selection it could not read on the open page (`placeSticker`, `src/supernote.ts`): to be mended in TASK-0177. |
| The wider white marks go into the small note only. | holds |  |
| No page check is looser than before. | holds | For the code as it is; it was not compared with an older version. |
| TST-0001 covers the guards of this feature. | holds | For the guards the reviewers broke. A test in `__tests__/templateRun.test.ts` skips items that were never sent: to be mended in TASK-0177. |
| Step 7 of TST-0008 can be walked. | refuted | It named a page that is gone. Rewritten on 2026-12-30. One reviewer did not check it. |

Not settled: one reviewer saw one run of five suites with 30 failures in one suite; the same suites then passed, 505 of 505. The cause is not known. That reviewer also noted that TASK-0172 (no thin line of an old border in an opening) is still open and was not tried on a Supernote.

### Round two

2026-12-30, verdict changes-requested, for two sentences of this note. One reviewer (claude-opus-5-6, fresh context, separate copy) checked only whether the findings of round one were fixed, at commit 18f536a, and took the most important mends away one at a time to see a test fail. Nothing was tried on a Supernote.

- **Fixed:** the criteria on refusals and on the page that stays; the delete of a selection that was not read (three tests of `__tests__/draw.test.ts` fail without the check); the test that skipped items never sent; step 7 of TST-0008, by reading.
- **Not fixed then:** the Acceptance section still said that the Page row has no "No change", and the Scope said that Page shows "No change" and nothing else. "Add an empty page" stays on offer there. Both sentences were corrected after round two, on the same day. No code was involved.

### Accepted by the owner
The review verdict stays changes-requested: no reviewer has approved this feature. The remarks of round two were put right afterwards and nobody reviewed that. It was accepted as it stands: the verdict changes-requested was on the list that was shown. The list was shown first, and card 1316dc26fe8d was answered on 2026-12-30. Decided: the features close with the open points as known limits, and 1.0.0 is released and published on GitHub (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The feature is done on that acceptance.

## Links
- Tasks: [[TASK-0046-Rules-For-Making-The-Page-Template]], [[TASK-0047-Device-Steps-That-Make-The-Page-Template]], [[TASK-0048-Draw-As-Template-On-The-Main-Page]], [[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]], [[TASK-0113-Remove-The-Old-Page-Again-Before-The-Release]], [[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]
- Tests: [[TST-0001-Unit-Tests]], [[TST-0008-Panels-Become-The-Page-Template-On-Device]]
- Risks: [[RISK-0007-Making-The-Template-Replaces-The-Page-And-Empties-Undo]], [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]], [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]
- Repo paths: `App.tsx`, `src/plan.ts`, `src/supernote.ts`, `src/clear.ts` (`protectionOf`, which tells this plugin's lines and white marks from the user's drawing)

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:owner)
> The install of Comic Panels 0.0.44, where a Draw that only clears adds no page and the band speaks of a new page only when panels change.
> Decided: install 0.0.44, after the updated panel picker is copied from Drawing Guides, so that both plugins stay the same, and all tests have run.
