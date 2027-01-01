---
type: "[[task]]"
id: TASK-0098
title: "The working page has a toolbar of icons, and two full-width rows under the picture"
status: done
phase:
owner: agent:claude
created: 2026-12-24
updated: 2026-12-30
source: ["Handwritten on a page, 2026-12-24, after trying version 0.0.32", "Card 0c3222b9656d, 2026-12-24, answered in TASK-0092, Decision record"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "L"
due: ""
depends: ["[[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]"]
blocks: []
related: ["[[TASK-0099-A-Help-Page-Names-Every-Icon]]", "[[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]]", "[[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]]", "[[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The working page has a toolbar of icons, and two full-width rows under the picture

After this task, every tool is a square icon button in three short rows at the top of the right column, and only "Draw on layer" and "Page set-up" stand under the picture. It needs [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]] first, and [[TASK-0099-A-Help-Page-Names-Every-Icon]] comes after it.

> [!note] Required — 2026-12-24, handwritten on a page after trying version 0.0.32
> - A toolbar of icons in logical groups, for a horizontal and a vertical line, Merge, Remove, Snap, Undo, Clear, Start again, Grid and Layout.
> - Every tool for the selected panels or lines stands on the right.
> - The buttons under the picture go to the top of the right column.
> - The layer to draw on and Page set-up take the full width under the picture. Each shows a summary of what is chosen and opens a page.

> [!note] Decided — 2026-12-24, card 0c3222b9656d; the record is in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Decision record"
> 1. Place of the tools: the top of the right column, in three short rows. Adding has Horizontal, Vertical, Grid and Layout; selection has Select all, Merge and Remove; page has Snap, Undo, Clear and Start again. The settings of the selection come below. The picture keeps its width and gains the height of the two rows that were under it.
> 2. What a button shows: only its icon, on a square of 57. All buttons then fit in two rows. The round "?" opens the help page with the name of each icon.
> 3. How the layer is chosen: a drop-down at the right of the row "Draw on layer" was picked, with doubt between that and a page. The condition beside it: every plugin chooses a layer in the same way, so this one follows what the others do. "Page set-up" opens its page.

## What the user sees

### The toolbar
Three rows of square buttons of 57 with 8 between them, and a line under the last row. A button shows only its icon. A tool that is on is black with a white icon. A tool that cannot be used now is grey and stays in its place.

| Row | Button | Icon (a proposal) | Can be used | Black |
| --- | --- | --- | --- | --- |
| Adding | Horizontal line | A box with a level line across it | As now | While it waits for the pen |
| Adding | Vertical line | A box with an upright line through it | As now | While it waits for the pen |
| Adding | Grid | A box cut in 3 by 3 | As now | While Columns and Rows are in use |
| Adding | Layout | A box with one wide panel over two narrow ones | As now | Never; it opens the Layout page |
| Selection | Select all, or Deselect all | A dashed box with a ✓, or with a × | As now | Never |
| Selection | Merge | Two boxes with an arrow from each to the other | As now | Never |
| Selection | Remove | A bin | As now | Never |
| Page | Snap | A magnet | As now | While Snap is on |
| Page | Undo | An arrow that bends back to the left | As now | Never |
| Page | Clear drawing | An eraser on a line | As now | Never; it opens the Clear page |
| Page | Start again | An empty page with a folded corner | As now | Never |

"As now" means the condition in the code of 0.0.33, unchanged.

### Under the toolbar: what applies to the selection
From the top: Border width, Border colour, Gaps, then three number rows. All of them are always there, so the page does not jump.
- **The number rows** show the two ends and the angle of the selected line. While Grid is in use they show Columns and Rows, and "Outer border" when it is offered, as today. With neither, they show the names of a level line with "–" for each number, and are grey.
- **Border width, Border colour and Gaps** are grey only when a pick could do nothing: while the page is read, while Draw runs, after a Draw that changed the note, and on a page without layers. With nothing selected they can be used, because a pick then changes every planned line and the lines added next. That rule stays ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], assumptions 5 and 10).

### Under the picture: two rows over the full width
Each row runs from margin to margin, is at least 70 high, shows what is chosen and ›, and opens a page from a tap anywhere on it.
- **Draw on layer** shows the name of the layer, such as "Panels". For a layer that Draw will make, it shows the name that layer will get. It opens the page "Layer".
- **Page set-up** shows one line with what is chosen there: the margins, the ticked Panel layers and Draw as. For example: "Margins 120 px. Panel layers: Background Layer, Panels. Draw as Template." When the four margins differ, the line gives all four.
- **The warnings of Draw as "Template"** stand directly under the Page set-up row, over the full width. The room for them is always there.

The two button rows of [[TASK-0094-The-Space-Under-The-Picture-Has-Two-Rows-And-The-Layer-To-Draw-On]] are gone, and so is the Page set-up box in the column.

### The page "Layer"
A white bar with ‹ and the title "Layer". The layers of the page stand top first, with a round ✓ on the chosen one. A tap on a layer picks it and goes back. The last line is "+ New layer". A tap on it picks it, stays on the page and shows a box with the name, which starts as "Panels" or the next free name. On a page with no free layer, "+ New layer" is grey and a sentence says why.

## How the other plugins pick a layer
Read in their code on 2026-12-24, working copies:

| Plugin | How the layer is picked | Where in the code |
| --- | --- | --- |
| Drawing Guides 1.2.39 | A row "Layer" with the name and › opens the page "Layer": round ✓, "+ New layer" last, a box for the name. The same on its perspective and its composition screen | `src/PerspectiveScreen.tsx` (`onLayerPage`), `src/composition/CompositionScreen.tsx` (`subPage === 'layer'`) |
| Tone Fill 1.0.24 | The same page | `App.tsx` (`subPage === 'layer'`) |
| Figure Guides 0.1.23 | The same page; with no free layer "+ New layer" is left out | `App.tsx` (`subPage === 'layer'`) |
| Layer Tools 0.1.15 | A drop-down in the row; "+ New layer" is its last line, and a "Name" row shows under it while that is picked | `src/ui.tsx` (`LayerDropDown`) |

**The choice: a row that opens the page "Layer".** Decided 2026-12-24: every plugin chooses a layer in the same way, and this one follows the others. Three of the four do it this way, and Drawing Guides, which leads the new look, is one of them. Where they differ in detail, this plugin follows Drawing Guides. So the drop-down of 0.0.32 goes, although the card's option 1 named a drop-down: the condition added to the pick overrules it.

Layer Tools is then the only one that differs. That is for its own session, and REF-0008, "Where the repos disagree", still calls the question open.

## The icons
- They are drawn from thin views, each one line from a point to a point. No icon font, no picture file, no package, and no shape copied from another product.
- The lines of all icons are data in one new file, `src/toolIcons.ts`, with no React in it. Give a line the shape the shared help page reads: `{a: {x, y}, b: {x, y}, tone: 'ink'}`. Then [[TASK-0099-A-Help-Page-Names-Every-Icon]] draws the same icons from the same data.
- Use at most 14 lines for one icon. A curve is a few short lines. Every line is a view, and the opening of the page must not get slower ([[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]).
- Each button keeps its words as `accessibilityLabel`. "Snap on" and "Snap off" become "Snap", with `selected` in the state.

## Sizes, by calculation
| | 1024 x 1365 | 1404 x 1872 |
| --- | --- | --- |
| Bar and band | 0 to 119 | 0 to 119 |
| Picture | 616 x 821, from 131 to 952 | 996 x 1328, from 131 to 1459 |
| Column | 332 wide; its content is about 750 high | 332 wide; the same |
| Two rows of about 93 | 960 to 1146 | 1467 to 1653 |
| Warnings, four lines | to 1258 | to 1765 |
| Left for a higher band | 107 | 107 |

The column's estimate: toolbar 208, Border width 108, Border colour 116, Gaps 136, the three number rows 180. The rows under the picture start below the lower one of the picture and the column. In 0.0.32 the picture was 597 x 796 and 978 x 1304.

## Files it touches
- New: `src/toolIcons.ts` (the lines), `src/ToolBar.tsx` (the buttons), `src/LayerPage.tsx` (the page "Layer"), and `__tests__/toolIcons.test.ts`.
- `src/Tools.tsx`: only the number rows stay.
- `App.tsx`: the column, the two rows, `selectionRow` and `actionRow` go, the page `'layer'`, the size of the picture.
- `src/MainLayout.tsx`: the place of the column, and `OpenBox` where nothing uses it any more.
- `src/plan.ts`: `pageSetupSummary`, the names of the buttons, and the sentence "Give the new layer a name." for an empty name. `layerDropDownChoices` goes when nothing uses it. `layerChoiceOf` takes the typed name; what it returns to Draw keeps its shape, and `resolveLayerChoice` already handles a name the page has.
- Tests: `__tests__/screen.test.tsx`, `__tests__/mainLayout.test.tsx`, `__tests__/plan.test.ts`, `__tests__/screenWords.test.ts`.

## What must not change
- Draw's steps and safety rules, every device call in `src/supernote.ts`, `src/clear.ts`, and the planning rules in `src/edits.ts`, `src/requests.ts`, `src/layouts.ts`, `src/cutOutlines.ts`, `src/shapes.ts` and `src/selectAll.ts`.
- What each button does, when it can be used, and which taps are one step for Undo.
- Which layer is chosen when the plugin opens (`defaultLayerChoice`).
- The bytes of the shared files, `src/PanelPicker.tsx` and `src/DropDown.tsx` included.
- The names of the taps in the device log.

## Definition of Done
- [x] Failing tests come first in `__tests__/screen.test.tsx`: the three rows with their buttons in the order of the table, the two rows under the picture, and the page "Layer". The new tests ran against the old code first: 12 failed.
- [x] At 1024 x 1365 and at 1404 x 1872: nothing is cut off, nothing overlaps, every toolbar button is 57 x 57, and every other tap target is at least 46 high. `__tests__/screen.test.tsx`: "at %i x %i every page is whole…" for both windows, and "has three rows of square buttons of 57…".
- [x] The picture, every button, every settings row and both rows under the picture stand at the same place in each of these states: nothing selected, a panel selected, Grid in use, a line button black, a line selected, Draw as "Template" with its warnings, and the page being read. `__tests__/screen.test.tsx`: "the picture, every button, every settings row, both rows under the picture and the message stand at one place in every state…".
- [x] Snap and a line button that waits for the pen are black with a white icon. A button that cannot be used has an opacity of 0.4, takes no tap and keeps its place. `__tests__/screen.test.tsx`: "Snap and a line button that waits for the pen are black with a white icon…".
- [x] Every button of the table does what its worded button did. The existing tests for those buttons pass with only the way they find the button changed. The existing tests find the buttons by their name and pass. "Snap on" and "Snap off" are now "Snap" with its state.
- [x] The page "Layer" lists the layers top first, with ✓ on the one Draw will use. Picking a layer goes back and the row shows it. "+ New layer" with a typed name makes Draw create that layer. An empty name turns Draw off and the band says "Give the new layer a name." With no free layer the sentence shows. `__tests__/screen.test.tsx`: six tests in "the Draw on layer row and the page "Layer"".
- [x] Page set-up shows the margins, the ticked layers and Draw as, and changes at once with each of them. `__tests__/screen.test.tsx`: "names the margins, the ticked Panel layers and Draw as, and changes at once with each of them".
- [x] Each icon has at most 14 lines, all inside its button, and no two icons are the same (`__tests__/toolIcons.test.ts`). The icons were also looked at in a rendered picture, not on e-ink.
- [~] `__tests__/openingRender.test.tsx` passes. When the build is on the tablet, the `CPTIME open` line is compared with the last one in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]. The test passes; the comparison on the tablet is open. Moved to TST-0012 step 12: the tests on the computer pass (`__tests__/openingRender.test.tsx`); nobody has seen this on the Supernote yet.
- [x] The `cmp` line of [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]] prints nothing. Run on 2026-12-24: no output.
- [x] The README, [[FEAT-0009-One-Working-Page-For-Every-Panel-Change]] ("What the user sees" and the assumptions on the selection row), the steps of [[TST-0010-One-Working-Page-On-Device]] that name a moved button (at least 8, 17, 18, 19, 24, 26 and 27), and a change note say the new places. Evidence: the README, the feature, the check and [[CHG-20261224-The-Tools-Are-A-Toolbar-Of-Icons]].
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh` pass. Evidence: run on 2026-12-24 after all three tasks; 62 suites, 1825 passed, 0 failed.

## Steps
- [x] Write the failing tests.
- [x] The icons and the toolbar; then take the worded buttons out.
- [x] The rows of the column, always in place.
- [x] The two rows under the picture and the page "Layer".
- [x] README, FEAT-0009, TST-0010, change note. Set [[TASK-0094-The-Space-Under-The-Picture-Has-Two-Rows-And-The-Layer-To-Draw-On]] to `superseded` by this task. Write the sentences of `CLAUDE.md` that have to change under "Outcome"; do not edit that file.

## Outcome
Built on 2026-12-24, installed on the Supernote as version 0.0.34 on 2026-12-24; nobody has seen it there yet. The working page has the icon toolbar at the top of the right column, the settings and number rows under it, and "Draw on layer" and "Page set-up" as two rows over the full width under the picture. "Draw on layer" opens the page "Layer". What Draw does to the note did not change.

`npm test` ran 60 suites with 1714 passed and 0 failed. `npx tsc --noEmit` printed nothing.

### Sizes
The layout test measures the places at 1024 x 1365. At 1404 x 1872 it checks that nothing is cut off, that nothing overlaps and that every tap target is high enough; the places in that column are calculated.

| | 1024 x 1365 | 1404 x 1872 |
| --- | --- | --- |
| Title bar, then the band with one line | 0 to 72, then to 119 | the same |
| Picture | 616 x 821, from 131 to 952 | 996 x 1328, from 131 to 1459 |
| Column | 332 wide | 332 wide |
| Toolbar | 141 to 328 | the same |
| Border width, Border colour, Gaps | from 339, 446 and 561 | the same |
| Number rows | 706 to 866 | the same |
| The two rows, 93 each | 961 to 1147 | about 1467 to 1653 |

### Choices made while building
- **Four icons differ from the proposal in the table above,** because the brief of the task described them differently. Grid is a frame cut in four, Remove is a frame crossed out, Merge is two frames with a dashed line between them, and Select all is a solid frame with a tick. Deselect all is four loose corners with a small cross.
- **The lines of the icons are 3 thick,** so they show on e-ink. No icon has more than 14.
- **Both rows under the picture are 93 high.** The value stands under the name and may take two lines.
- **An empty name for a new layer turns Draw off also when nothing is planned.** The row then shows "+ New layer".
- **A typed name that the page already has means that layer.** Draw makes no second one.
- **"Draw on layer" is grey while the layers are read,** and on a page without layers.
- **Border width, Border colour and Gaps take no tap while the page is read.** Before, a pick made then was kept.
- **The room for the warnings goes after a Draw that changed the note,** because no warning can show then and the message in the band is longer.

### Not done here
- The time to open the page is not compared with the last one in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]. That needs the build on the tablet.

### Sentences of `CLAUDE.md` that have to change
1. "the picture of the note page on the left with two rows directly under it (Select all or Deselect all, Merge and Remove; then Clear drawing, Undo and the Draw on layer drop-down, which chooses the layer Draw draws on), one column on the right" becomes: "the picture of the note page on the left; one column on the right with a toolbar of square buttons that show only an icon (Horizontal line, Vertical line, Grid, Layout; Select all or Deselect all, Merge, Remove; Snap, Undo, Clear drawing, Start again) and under it Border width, Border colour, Gaps and the number rows, which are always there; and under both, over the full width, the rows Draw on layer and Page set-up". The end of that sentence, about the message line and Draw, changes as [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]] says.
2. "Five pages open from it and go back to it: Page set-up (…)" becomes: "Six pages open from it and go back to it: Layer (`src/LayerPage.tsx`, the layer Draw draws on, with + New layer and its name), Page set-up (…)". The rest of the list stays.
3. "`src/MainLayout.tsx` places the picture and the column." becomes: "`src/MainLayout.tsx` places the picture and the column, and holds `OpenRow`, a row under the picture that opens a page."
4. "In the column, `src/Tools.tsx` is the tool buttons and the numbers of the selected line" becomes: "In the column, `src/ToolBar.tsx` is the toolbar, `src/toolIcons.ts` the lines of its icons (data only, at most 14 lines each), `src/Tools.tsx` the numbers of the selected line or of Grid".

## Decided by the owner
See the two notes at the top. In short: three groups at the top of the right column, icons only, 57 square, the settings of the selection under them, the layer and Page set-up over the full width under the picture, and the layer picked as in the other plugins.

## Assumptions the owner can overrule
1. **The layer opens a page and is no drop-down any more,** because three of the four other plugins do that. It costs one tap more than in 0.0.32.
2. **A new layer can get a name of its own,** because the other plugins offer that. Until now it was always "Panels" or the next free name. The next opening looks for a layer called "Panels", as before, so a layer with another name has to be picked again.
3. **Three rows of buttons.** The question described three rows, and the answer on the icons spoke of two. The required groups need three.
4. **"The picture keeps its width"** cannot hold exactly. The shared margin of 30 leaves 616 at a window of 1024. That is wider than the 597 of 0.0.32 and narrower than the 644 of 0.0.20.
5. **The drawings of the icons** are a proposal. He judges on the tablet whether he can tell them apart.
6. **Select all and Deselect all stay one button** with two icons, as in [[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]].
7. **The settings can be used with nothing selected,** because they then change every planned line. The handwritten note puts what applies to the selection on the right; it does not require these settings to be off.
8. **The warnings of "Template" stand under the Page set-up row,** not in the band, because they are about a setting of that page. The band would push the page down by up to four lines.

## Notes
- Impact: this replaces the two rows of [[TASK-0094-The-Space-Under-The-Picture-Has-Two-Rows-And-The-Layer-To-Draw-On]], and moves the buttons that [[TASK-0077-Selection-Buttons-Sit-Directly-Under-The-Picture]], [[TASK-0091-One-Button-Selects-Or-Unselects-Every-Panel]] and [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] placed. No `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. Risk scan: no dependency, variable or path changes. The one thing to watch is the time to draw the page, because the icons add up to about 150 small views; the Definition of Done measures it.
- [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]] edits `App.tsx` too. Two implementers must not edit it in one working tree at the same time.

## Handoff (2026-12-24, stopped for the owner)
**Done:** The icon toolbar, the two rows under the picture and the page "Layer" are built, and TASK-0094 is marked as replaced by this task. It is installed on the Supernote as version 0.0.34 (12:18 on 2026-12-24). After all three tasks, `npm test` gave 62 suites with 1825 passed and 0 failed, `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` reported nothing, and every shared file was `cmp`-identical with its source. Nothing is committed; the work is in the working tree.

**Next:** The owner has not seen this on the tablet, so this task stays `doing`. Version 0.0.35 (installed at 14:15 on 2026-12-24) replaced 0.0.34 before he tried it. One box in the Definition of Done is open: the `CPTIME open` line of 0.0.35 has to be compared with the last one in TASK-0092, after he has opened the plugin with the Supernote on USB.

The decisions on card 0c3222b9656d, 2026-12-24, as recorded in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Decision record":

> - The tools stand in three short rows at the top of the right column, for adding, selection and page, with the settings of the selection below. The picture keeps its width and gains the height of the two old rows.
> - Every button is a square of 57 with only an icon. The help page names the icons.
> - Two rows stand under the picture. A drop-down for the layer was picked, on the condition that the layer is chosen as in the other plugins.

## Next Actions
- The owner tries 0.0.35 and walks [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]].
