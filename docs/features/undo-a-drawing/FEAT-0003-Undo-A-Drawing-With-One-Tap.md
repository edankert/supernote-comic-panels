---
type: "[[feature]]"
id: FEAT-0003
title: "Undo a drawing with one tap"
status: done
phase: "[[PHASE-0001]]"
owner: user:owner
created: 2026-12-19
updated: 2026-12-30
source: ["Chat, 2026-12-19, on notes for the comic panels and figure guides plugins", "Chat, 2026-12-20, after walking build 0.0.9 on the tablet"]
goal: "After a Draw on the main page, one tap on the Supernote's own undo takes the new lines and white marks away, and the user's earlier strokes can still be undone."
requirements: []
tasks: ["[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]", "[[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: changes-requested
review_response: "Round two found two old links to the retired TST-0005. Both were corrected the same day, and no code was involved. No third review; the feature was accepted as it stands on 2026-12-30 (card 1316dc26fe8d)."
review_round: 2
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Undo a drawing with one tap

## Goal
After a Draw on the main page, one tap on the Supernote's own undo should take the new black lines and white marks away, and one redo should bring them back. Today every Draw greys out the undo button, so the user can undo neither the panels nor their own strokes from before. The owner tried undo on build 0.0.9 on 2026-12-20 and found it missing, so this feature moved out of the parking lot into active work that day.

> [!note] Requested (2026-12-19)
> Matching features, tasks and issues are written for Comic Panels and Figure Guides too. Nothing is repaired yet.

> [!note] Reported (2026-12-20, after walking build 0.0.9 on the tablet)
> - The panels are not drawn exactly: lines run out past the panels that they split.
> - Undo does not work. The sticker route seems not to be used as it should.
> - A drop-down is probably the better control for the layer. For ticking several layers, a better control is to be proposed.

The second point of the 2026-12-20 report is this feature. The other two are [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] and [[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]].

The same feature exists in three sibling plugins: supernote-composition-guides FEAT-0003, supernote-tone-fill FEAT-0009 and supernote-perspective-guides FEAT-0015. This note takes their way over and says where Comic Panels differs.

## Scope
In scope:
- **A Draw goes on the page as one sticker** ([[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]). This covers a Draw with no planned clear, when the old lines it must take away can be lassoed. Other Draws work through the note file, which empties the undo list; the band says before Draw what is known by then. Amended on 2026-12-30: the screen closes after every Draw, so no page says anything afterwards.
- **Old lines go with the lasso** ([[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]). A split or merge of a panel this plugin drew takes this plugin's old border lines away. After this task they go with the lasso before the sticker goes in, so undo can bring them back.

Out of scope:
- **A Draw with planned clears.** It keeps today's route: Clear deletes the user's drawing with `deleteElements` and then `reloadFile`, which empties the undo list. This was open question 1; option (a) is taken as the default on 2026-12-20. The owner can overrule it.
- A separate undo button in the plugin. Decided for the sibling plugins: a button of its own is too much.
- One undo step per line. Decided: undo must not go stroke by stroke.

## How Comic Panels draws today
All of it is in `drawPlan` in `src/supernote.ts` ([[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]], [[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]):
1. It saves the note, reads the page once, recounts every planned clear and finds every old line to take away by its tag and ends.
2. It deletes the planned clears with one `deleteElements`.
3. It inserts all white marks and black lines with one `PluginFileAPI.insertElements`, white marks first so the black lines lie on top. Then it calls `reloadFile`.
4. For this plugin's own lines that a split or merge takes away, it reads the page back until the new lines are found, and deletes the old lines by the numbers of that read (`takeOldLines`), then reloads again.

Every `reloadFile` empties the undo list (supernote-plugins-common REF-0004, "Undo").

## How the sticker way fits Comic Panels
The route was measured with supernote-event-probe on an A5 X2 and is written up in supernote-plugins-common `docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "Undo" and "The sticker file". The working reference is the owner's own supernote-composition-guides `src/supernote.ts` (`writeSticker`, `placeSticker`, `lassoAway`, `drawThroughFile`, `drawGuideLines`) with stand-in tests in its `__tests__/draw.test.ts`.
1. Build the lines and marks with `createElement(700)`, each with this plugin's tag in `userData`, as `drawPlan` does now. **Every element written to the sticker names the main layer, `layerNum` 0.** Otherwise `convertElement2Sticker` answers `{success: true, result: false}`; the note app's sticker writer holds the message "sticker trails must be on main layer".
2. Keep the order: white marks before black lines inside the sticker, so the black lines lie on top.
3. Write them with `convertElement2Sticker` to one fixed file in the plugin's own folder (`PluginManager.getPluginDirPath`). The next Draw writes the same file again.
4. A sticker lands on the open layer, whatever layer its elements name. So when the Layer row's layer is not the open one, open it with `modifyLayers`; a new layer is made first with `insertLayer`.
5. `insertSticker`, then wait until `getLassoRect` answers (about 0.4 s on the probe). Move the box to the lines' place with `resizeLassoRect`, keeping the box's own width and height, because a resize shrinks the lines by about 2 %, pen width too. Then `setLassoBoxState(2)` closes the selection, which adds the undo step.
6. Save the note and open the user's own layer again. Do not call `reloadFile`.
7. Old lines that must go ([[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]) go before step 5: `lassoElements` on their rectangle, `getLassoElements` to check that the lasso holds exactly those lines, then `deleteLassoElements`. That keeps them undoable, as a step of its own.
8. When any step is refused, fall back to today's route, and tell the user that undo will not take this drawing away.

## Acceptance
Amended on 2026-12-30 to match the product.
- On a Supernote, after a Draw that puts its lines in as one sticker, one undo removes every new line and one redo brings them back. A stroke the user drew before the Draw can still be undone. Amended on 2026-12-30: when Draw also moved the panel layer to the top, that move is an undo step of its own, made after the sticker, so the first undo takes back the move and the next removes the lines.
- The lines land on the chosen layer, in the place and at the width of the plan, and the layer that was open before is open again. With "Layer", Draw also moves the panel layer to the top, which is one more undo step, and the first undo takes that back.
- After a Draw that takes old lines of this plugin away with the lasso, the first undo removes the new lines and a second brings the old ones back; a move of the layer to the top comes back before both.
- A lasso never removes a stroke that is not a line this plugin drew. When the old lines cannot be lassoed alone and the chosen layer holds only this plugin's lines, Draw lassoes the whole layer and puts back every line that stays. Otherwise it deletes through the note file.
- A Draw with a planned clear, and a Draw with "Template" that replaces the page, cannot be undone. The band says so before Draw.
- Amended: the screen closes after every Draw ([[TASK-0132-Draw-Always-Closes-The-Screen]]), so it no longer stays open to say that a Draw cannot be undone. When Draw did not do what the band promised, the Supernote's own dialog says so ([[TASK-0144-A-Dialog-Says-When-Draw-Did-Not-Finish]]).
- Amended: with "Layer", Draw lays no white inside a panel ([[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]).

## Verification
Run again on 2026-12-30 before closing, on the code of versionCode 60: npm test 4259 of 4259 passed in 65 s (the limit of 60 s was passed by 5 s; load of the Mac 19 at the end).

On 2026-12-30: `npm test` 4110 of 4110 passed and `npm run both-ways` 300 of 300 passed. Built: the sticker and the lasso ([[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]], [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]). Its separate tablet run ([[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]) was cancelled and its device test (TST-0005) is retired.

What has been seen on a Supernote, as of 2026-12-30:

- With Comic Panels 0.0.43 on 2026-12-28, undo taps brought everything back after a first Draw and after a merge Draw (TASK-0131), and undo worked after a merge (TASK-0126).
- A report of 2026-12-28, that undo switched the layer and took the panels off, is about the test plugin Event Probe 0.0.43 (supernote-event-probe TST-0024, step 23), not about Comic Panels. It shows that a sort of the layers is an undo step of its own there, and that redo brought everything back with that plugin.
- Against it: a report of 2026-12-28 on 0.0.40 says that undo was missing. What that step asked is not recorded.
- Redo has not been reported for Comic Panels. The sections "How Comic Panels draws today" and "Findings" describe the plan as of 2026-12-20.

## Findings
**Where Comic Panels differs from the sibling plugins:**
- **White marks are in the sticker.** The siblings put only black lines in. Here the sticker also holds white straight lines (pen colour 254), and they must stay under the black lines. Whether a sticker keeps the order of its elements, and whether it keeps the white colour, has not been shown on the tablet.
- **The place must be exact.** A white mark that lands a few pixels off leaves part of an old border showing or nibbles a new line ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]). A sticker that is resized shrinks by about 2 %, which on a sticker 1,500 px wide moves a mark at its edge by up to 30 px. So the box is moved, never resized.
- **Split and Merge take two taps to undo fully** when they take old lines away: the first removes the new lines, the second brings the old ones back. This is the only order shown to keep undo. The siblings accepted the same.
- **The user may start from a lasso.** The lasso button "Panel" opens the main page with the lassoed panel selected, so the user's selection can still be open when Draw starts. Close it with `setLassoBoxState(2)` before `insertSticker`; whether that closing is an undo step of its own is a tablet check.
- **A new layer is made through the file.** `insertLayer` here is a `PluginFileAPI` call. Whether the open note can open that layer with `modifyLayers` without a `reloadFile` is not known.

**What the siblings have shown, read 2026-12-20:** supernote-composition-guides built the whole route and tests it against a stand-in Supernote. supernote-tone-fill and supernote-perspective-guides built it too. None of the three tablet checks has been walked: their `TST-*` notes are all `draft`. So the route is still unproven on the tablet, and this feature's device check may be the first walk.

**Impact, 2026-12-20.** No `REQ-*` or `ADR-*` notes exist. Checked: [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] and its tasks. Tensions:
- [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]] also changes `drawPlan` (its log lines). Land its step 1 first, then build TASK-0010 on top; the sticker way uses those log lines to check placement.
- The rule in `CLAUDE.md` that Draw deletes an old line only after the new lines are found on the page must still hold with the lasso; [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]] says how.
- No phase gate applies: the project uses only the parking lot, and this feature has left it.

**Risk scan, 2026-12-19, still true:** ten SDK calls this plugin has not used, one sticker file written in the plugin's own folder on every Draw, about 1 s more per Draw, and a lasso that can catch the user's strokes. All recorded in [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]]. No new package, setting or environment variable.

## Open questions
None. Amended on 2026-12-30: the tablet run that was to answer four questions about the device calls was cancelled, so they were not answered by a run of their own.

## Review

Round 1, 2026-12-30, verdict changes-requested. Two reviewers (claude-opus-5-6, each in a fresh context) read commit 6354d0d, and their two reports are combined here: a claim one of them refuted with evidence is refuted, and a claim one of them held and the other did not check holds. Neither reviewer could try anything on a Supernote.

| Claim | Verdict | What was found, and what was done |
|---|---|---|
| One undo removes every new line, and an earlier stroke of the user can still be undone. | holds | Checked against the stand-in Supernote of the tests only. |
| One redo brings the lines back, and undo works this way on a Supernote. | not checked | See "Verification" for what the owner has seen. |
| The lines land on the chosen layer, in the planned place and width, and the earlier layer is open again. | holds | Against the stand-in. |
| With "Layer", Draw moves the panel layer to the top. | holds | By reading the code. |
| That move is one more undo step. | not checked | One reviewer noted that the move comes after the sticker, so the first undo takes it back, which the criteria did not say. Criteria amended. |
| After a Draw that takes old lines with the lasso, the first undo removes the new lines and the second brings the old ones back. | holds | Against the stand-in, when no layer moves. |
| A lasso never removes a stroke of the user; else the whole layer is lassoed and put back, or the note file is used. | holds |  |
| A Draw with a planned clear or a page replacement cannot be undone. | holds |  |
| The band says before a Draw with a planned clear that it cannot be undone. | not checked |  |
| The screen closes after every Draw, and a dialog says when Draw fell short. | holds |  |
| With "Layer", Draw lays no white inside a panel. | holds |  |
| The Scope's one sticker, the old route and the sentence on the page describe the plugin. | refuted | They were old text: no page stays open after Draw. Scope amended. |
| The Scope's device check TST-0005 and its task are part of this feature. | refuted | TST-0005 is retired and TASK-0012 was cancelled. Removed from the Scope, the links and the open questions. |
| TST-0001 covers this feature. | holds |  |
| TST-0005 covers this feature. | refuted | Retired. The link is removed. |
| No path deletes an item on the open page that is not tagged as this plugin's. | refuted | When `resizeLassoRect` is refused, `placeSticker` (`src/supernote.ts`) deletes what the lasso holds without reading it: to be mended in TASK-0177. One reviewer held the claim, noting that a line with no number is deleted by its place in the list (`takeOldLines`): also TASK-0177. |
| A Clear runs only when the count matches what the page showed. | holds | It compares counts, not which strokes they are. |

Also noted: a Draw that only deletes skips the check that the page is still open (`turnedAway`, `src/supernote.ts`). To be mended in TASK-0177.

### Round two

2026-12-30, verdict changes-requested, for two old links. One reviewer (claude-opus-5-6, fresh context, separate copy) checked only whether the findings of round one were fixed, at commit 18f536a, and took the most important mends away one at a time to see a test fail. Nothing was tried on a Supernote.

- **Fixed:** the Scope; the delete of a selection that was not read; a line with no number, which is now kept; and the check that the page is still open before every delete through the note file. For each, a test of `__tests__/draw.test.ts` fails without the mend.
- **Not fixed then:** `SNAPSHOT.yaml` still named the retired TST-0005 for this feature, and so did step 3 of its plan. Both were corrected after round two, on the same day. No code was involved.

### Accepted by the owner
The review verdict stays changes-requested: no reviewer has approved this feature. The remarks of round two were put right afterwards and nobody reviewed that. The feature was accepted as it stands. The open verdict was on the list shown before the decision. Decided 2026-12-30 on card 1316dc26fe8d: the features are closed, and 1.0.0 is released and put on GitHub, with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). The feature is done on that acceptance.

## Links
- Plan: `plan/PLAN.md`
- Tasks: [[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]], [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]], [[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]
- Test: [[TST-0001-Unit-Tests]]
- Risks: [[RISK-0001-Device-Calls-And-Clearing-Have-Not-Run-On-A-Supernote]], [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]
- Code: `src/supernote.ts` (`drawPlan`, `takeOldLines`), `src/edits.ts` (`plannedLines`), `src/plan.ts` (the reports and their sentences)
