---
type: "[[issue]]"
id: ISS-0003
title: "A comic cannot be started on a page whose template has lines, dots or a grid"
status: fixed
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, on starting a comic on an empty page", "Chat, 2026-12-20, answering two open questions, the first being the one of this issue", "Cockpit, 2026-12-20, on R1 and on panel templates with thin borders (recorded in comic-panels TASK-0021, \"Decision record\")", "Chat, 2026-12-22, on a page with straight lines and no panels", "Chat, 2026-12-22, on what a new page is and which straight lines count"]
reported_by: "user:owner"
question: ""
severity: medium
component: "src/edits.ts (emptyPagePanel, panelAtPoint)"
parent: ""
related: ["[[TASK-0031-Border-Width-Offers-Same-As-The-Template]]", "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]", "[[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]", "[[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A comic cannot be started on a page whose template has lines, dots or a grid

## What is still missing
R1 is built, so thin or short template ink no longer stops a page from being empty. Two further gaps were decided on 2026-12-22:
- **A stray line on a layer: built, not yet checked on the Supernote.** [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]] is the fix. A page counts as new whenever it holds no closed panel, whatever stray lines are on it.
- **A thin line on a layer: built, not yet checked on the Supernote.** A straight line on a ticked layer counts only from 4 px wide ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]).

> [!note] Decided — 2026-12-22
> A page with straight lines but no panels shows the outline too, and panels can be made on it. The same could hold for a page with boxes and lines, because the panels go on another layer.

## The owner's decision, 2026-12-20: R1
R1 was chosen in the cockpit. A ruled, dotted or grid page will count as a page with no panels, and [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] builds the rule in this plugin and in the two other plugins that find panels.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-20 (user:owner)
> 1. Which template lines should count as panel borders, so a ruled, dotted or grid page counts as empty? (ISS-0003) Decided: R1. Template ink counts only where it is at least 4 px thick and 48 px long. Panel templates with borders under 4 px lose their panels. Three plugins change at once.
> 2. Is a panel template with borders under 4 px in use, or are 3 px panels turned into a template with Layer Tools? Decided: no, so R1 is safe on this point.

- **Still to check:** The owner has sent no screenshots of his ruled, dotted and grid pages. TASK-0032 keeps the 4 px and 48 px limits as two named constants and checks them on his real pages on the tablet ([[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]).
- **The other plugins:** supernote-composition-guides TASK-0031 and supernote-perspective-guides TASK-0118 take the same change.

## Problem
On a page with no panels yet, a tap on the picture often answers "No panel was found there", so the user cannot start a comic. It happens whenever the page shows any line inside the margin on a ticked layer. Background Layer and Main Layer start ticked, so a ruled, dotted or grid template is enough. A page that already has panels cannot get a new one in its free space either.

> [!note] Reported — 2026-12-20
> A comic panel cannot be started on an empty page. Required: a review with options.

## Why it happens
`emptyPagePanel` in `src/edits.ts` selects "the page inside the margin" (120 px) only when no wall at all lies inside the margin. A wall is any border of the template or line on a ticked layer. The shared panel finder (`findPanel` in `src/panels.ts`) refuses a space that reaches all four page edges (outcome `whole-page` in the log). So a page with one stray wall inside the margin, and no closed panel, gets neither answer. [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] chose this rule in its open question 2; the owner's report shows it is too strict.

## Repro
1. On a note page with a ruled or dotted template and no panels, open Comic panels.
2. Tap the middle of the picture.
3. The message line says no panel was found there; the log says `whole-page`.

## Expected
The tap selects a panel the user can split into a layout, as FEAT-0004 promises for an empty page.

## Options
- **(a) Select the free rectangle around the tap.** When the tap lands in space that reaches the page edges, select the largest free rectangle around the tap, bounded by the margin and the nearest walls. This works on a page with panels and a free area, and on a page with one stray line. **Found while filing:** on a ruled template the nearest walls are the ruled lines, so the rectangle is the strip between two lines; on a dot grid it is the space between dots. So (a) alone does not fix the page the owner most likely tried.
- **(b) A "Whole page" button in the selection row.** It selects the page inside the margin whatever the template shows. It always works and is easy to explain. It is one more button in a row that already holds four (Split, Merge, Clear drawing, Undo last change), and [[TASK-0019-Run-The-Main-Page-On-The-Supernote]] still has to show that row fits.
- **(c) Keep the rule and make the message say to untick Background Layer.** Least work. The user must know the template is on Background Layer, and must tick it again to find template panels later.
- **(d) Both (a) and (b) (recommended).** A tap finds free space between panels, and the button covers a ruled, dotted or grid page.

Under any option, white marks are never planned over the template's ruled lines; the new panel is drawn over them.

## What the owner's ask of 2026-12-20 settles
Required 2026-12-20: a page with no panels shows its outline instead of a blank picture, and a dashed line marks the area inside the margins, where the panels go. That area is also the one to select. [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] plans it.

- **Settled:** on a page with no panel, the one panel to select is the page inside the four margins. The picture shows it as a dashed rectangle inside the page's outline, and a tap inside it selects it.
- **Not settled:** when a page counts as having no panel. Today a ruled, dotted or grid template, or one stray line inside the margins, makes the page not empty, so neither the dashed rectangle nor the selection appears. The requirement speaks of a page without panels, and this leans towards a new rule: the page counts as empty when the panel finder finds no closed panel on it, whatever lines or dots the template has. That is close to option (b) without its extra button. A page with panels and free space (option (a)) is not touched by the ask.
- [[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]] keeps today's rule until the owner answers, so the dashed rectangle shows exactly where a tap works.

## The owner's answer, 2026-12-20
Asked whether a page with a ruled, dotted or grid template counts as having no panels, under the rule that only this plugin's lines and thick template borders count as panel borders, the first answer was probably yes, with a question about what follows from it. The answer after that:

> [!note] Decided — 2026-12-20, answering two open questions
> Yes to this issue's question, if no unforeseen problems follow. Yes to the other one. The panel lines must work the same way for the other plugins, and those cannot depend on `userData`, as the layers plugin showed.

- The first yes, with its condition, answers this issue's question; the second "yes" answers the Border width choice "Same as the template" ([[TASK-0031-Border-Width-Offers-Same-As-The-Template]]). This is the planner's reading.
- **The constraint.** The rule must work the same in his other plugins that find panels, and must not depend on `userData`. `userData` is a hidden text field on each element of the page; this plugin writes its tag (`cp` and digits) there.
- **What the layers plugin showed.** On 2026-12-20, Layer Tools' "Move" and "Remove" did not list the panel borders and guide lines on a page of the Sketchbook note. Its log showed "page: userData on 0 of 217". A text search of the note on the tablet showed why: the Supernote stores `userData` under the id of the plugin that wrote it, such as `{"xmav25mqxic0dhob":"cp1|7i80rz|p1"}` for Comic Panels, and hands each plugin only its own entry. No call takes another plugin's id. So no plugin can read another plugin's tag (supernote-layer-tools TASK-0004, handoffs of 2026-12-20; supernote-plugins-common REF-0003, "A plugin is handed only its own tags").
- **What that means for the rule the main session proposed.** "Only this plugin's lines count" works in Comic Panels, which reads its own tags. It cannot work in Composition Guides or Perspective Guides: to them a Comic Panels line has no tag. So the rule has to tell panel borders from template rulings by their shape on the page.

## How the shared code uses the tag today
- `wallKind` in the shared `src/panels.ts` makes a line with a `cp` tag a wall and skips a line with any other plugin's tag. Since a plugin sees only its own tags, the `cp` rule only acts in Comic Panels, and the skip only acts on a plugin's own guides. To Composition Guides a Comic Panels line is a plain dark straight line, which is a wall anyway, so panel borders already count the same in every plugin. A guide of another plugin also looks like a plain line, so it is a wall when its layer is ticked (supernote-plugins-common REF-0012, "Walls").
- `wallsAndCrosses` uses the tag only to keep a plugin's own tagged lines out of the crosses (two crossing lines of the user's that are not walls).
- None of this is about templates: template ink is read from the template picture, which has no tags at all. So the template part of the rule can be built by shape alone with no new dependence on `userData`.
- **Draw's safety rule is a different use of the tag and stays.** Draw deletes an old line only when it carries this plugin's tag and lies where the plan saw it. That reads this plugin's own tags, which the Supernote does hand over.

## The designed rule (R1): template ink counts as a panel border only where it is thick and long
- **Template ink.** Read the template picture pixel by pixel (the dark pixels `isInkPixel` in `src/pixels.ts` already finds). A dark pixel counts as a wall only when the dark run through it is at least 4 px across in one direction and at least 48 px long in the other. Two passes over the picture give, for each pixel, the length of its level run and of its upright run; the pixel stays when the shorter is at least 4 and the longer at least 48. The 4 px cells (`CELL`) are then built from the pixels that stay, as today.
- **Lines on ticked layers have their own limit** ([[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]]). A dark straight line on a ticked layer is a wall only from 4 px wide (its `thickness`), also a line of this plugin. A white stroke clears walls, and a freehand stroke is never a wall.
- **Where it runs.** In the template read of each plugin that finds panels: the Kotlin decoder (`InkCells.kt` with `TemplateDecoderModule.kt` under `android/app/src/main/java/com/comicpanels/`) and the JavaScript fallback in `src/pixels.ts` (`inkMapFromRaw`). The test is pure and goes in the shared `src/pixels.ts`. `InkCells.kt` is not byte-identical across the three plugins today, so each copy gets the same change by hand. The template's pixels kept for `trueBorder` (`src/inkPixels.ts`) stay unfiltered.

### What R1 does on each page
| Page | Today | With R1 |
| --- | --- | --- |
| The owner's Sketchbook panel template (borders 8 to 9 px) | Template panels are found. | The same: the borders are 8 to 9 px thick and hundreds of pixels long, so every border pixel stays. Text on the template, if any, is dropped when its strokes are shorter than 48 px. |
| A ruled page (lines 1 to 2 px, often grey) | A tap finds the strip between two lines, or nothing; the empty-page rectangle never shows. | The rulings drop out. The page counts as empty: the dashed rectangle shows and a tap selects the page inside the margins ([[TASK-0027-Empty-Page-Shows-Its-Outline-And-A-Dashed-Panel-Area]]). A grey ruling lighter than the ink threshold is not ink even today. |
| A dotted page | A tap finds a space between dots or nothing. | Each dot is shorter than 48 px, so all dots drop out, even dots 4 to 6 px wide. The page counts as empty. |
| A grid page | A tap finds one grid square. | Thin grid lines drop out and the page counts as empty. A grid with heavier lines every few squares keeps those lines if they are 4 px or thicker: the heavy squares become panels. |
| A blank page | Empty. | The same. |
| A page with this plugin's lines at Border width 0.2 (3 px) | The lines are walls. | The same: they are line elements on a ticked layer, not template ink. |
| Hand-drawn panel borders | A straight line drawn with Smart Straight Line is a wall; a freehand stroke is not. | The same. |

In Composition Guides and Perspective Guides the same pages change the same way, because the rule lives in the shared code and the template read. One difference: on a ruled, dotted or grid page Composition Guides finds a region that reaches all four page edges and today answers with its "whole page" message (`WHOLE_PAGE_MESSAGE`), where it found a strip or square before. Whether it should then treat the page as one panel, as it does with nothing ticked, is its own decision.

### Risks found (the unforeseen problems the answer makes a condition)
1. **A panel template with thin borders loses its panels.** Any template whose panel borders are under 4 px stops showing panels, including printed comic templates with 2 to 3 px borders. This is the main reason R1 is a choice and not a fix.
2. **A template made from layers.** Layer Tools' "Create template" turns layers into a template picture. Panels drawn by this plugin at 0.2 (3 px) and turned into a template that way would stop counting. At 0.3 (4 px) and above they stay.
3. **The 4 px threshold sits on grey edges.** A border drawn 4 px wide can come out 3 dark pixels in the picture when its edges are greyed (smoothed). The threshold must be checked on real templates; 3 px would catch heavy rulings, 5 px would drop 0.3 lines.
4. **Thick rulings and heavy grid lines stay walls.** A template with 4 px rulings or heavy grid lines still splits the page into strips or squares.
5. **Clear covers more.** On a ruled page Clear drawing now offers the whole page inside the margins, where it offered one strip. The count is shown before Draw and checked again, so nothing is removed unseen, but the number will be larger.
6. **Three plugins change at once.** The shared `src/panels.ts` or `src/pixels.ts` must stay byte-identical across Comic Panels, Composition Guides and Perspective Guides, and the three Kotlin decoders are changed by hand. Each repo's tests must run, and each plugin needs a tablet check.
7. **Time.** Two passes over 1920 x 2560 pixels add work to the first template read. In Kotlin that is small; the JavaScript fallback may add about a second on the tablet. The read is cached per template, so it happens once.

### The alternatives
- **R1** above.
- **R2: R1, plus thin template ink still counts unless it repeats evenly.** Rulings, dots and grids repeat at one spacing across the whole page (dozens of times); panel borders do not. Thin ink is dropped only when it forms such a pattern (for example at least 8 repeats with the spacing varying by at most 1 px). Thin panel templates keep their panels. Costs: more code in three plugins, more tests, and a new way to be wrong (a comic template of many equal thin panels, or a ruled page with a few lines missing).
- **R3: no change to which lines count.** Add option (b) above, a "Whole page" button, which works on any template and in every plugin without touching shared code.

**Recommendation: R1**, after two checks. First, measure the line widths and darkness of the ruled, dotted and grid templates the owner uses, from one screenshot each, as was done for page 19. Second, find out whether any panel template with borders under 4 px is in use, or 0.2 panels are turned into a template with Layer Tools. If so, build R2 instead. R1 was chosen on 2026-12-20 (see "the owner's decision" at the top).

## Intake notes
- Sibling search: no sibling found (searched `docs/issues/` for: empty page, no panel, whole-page, margin, template).
- Impact analysis: no `REQ-*` or `ADR-*` exists. [[FEAT-0004-One-Main-Page-With-Split-And-Merge]] states the rule in "An empty page" and in open question 2, and its acceptance has "On an empty page, one tap selects the page inside the margin"; the answer changes those lines. Option (a) may change the shared `src/panels.ts` if it is built inside the finder; built in `src/edits.ts` it does not.
- Risk scan for R1: one trigger applies, a longer first read of the template; [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]] logs its time. The limits may not fit real templates: [[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]].

## Next Actions
- [x] The owner chooses R1, R2 or R3, and answers whether he uses a panel template with borders under 4 px. (2026-12-20: R1; no.)
- [x] Build R1: [[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]], with supernote-composition-guides TASK-0031 and supernote-perspective-guides TASK-0118. (Built, not yet checked on the Supernote.)
- [x] Count a page with no closed panel as new: [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]. (Built, not yet checked on the Supernote.)
- [x] Ignore lines under 4 px on ticked layers: [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]], and the same in supernote-composition-guides and supernote-perspective-guides. (Built, not yet checked on the Supernote.)
- [~] Check the two limits on the owner's ruled, dotted and grid pages on the tablet (the tablet step of TASK-0032). Moved to TST-0010 step 97: the tests on the computer pass (`__tests__/templateWalls.test.ts`); nobody has seen this on the Supernote yet.

## Fix
Fixed on 2026-12-30. Thin template ink and thin lines are no longer panel borders, and a page with no closed panel counts as new ([[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]], [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]], [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]). The real ruled, dotted and grid pages are step 97 of [[TST-0010-One-Working-Page-On-Device]].

## Device check moved
On 2026-12-30 the link to TST-0006 under `tests:` was replaced by [[TST-0010-One-Working-Page-On-Device]]. The old check is retired, and the working page it described is gone.
