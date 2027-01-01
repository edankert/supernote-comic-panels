---
type: "[[task]]"
id: TASK-0097
title: "Every page takes the shared title bar, message band and sizes"
status: done
phase:
owner: agent:claude
created: 2026-12-24
updated: 2026-12-30
source: ["Handwritten on a page, 2026-12-24, after trying version 0.0.32", "Cockpit card 459911c9d164 in supernote-perspective-guides, 2026-12-23"]
parent: "[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "L"
due: ""
depends: []
blocks: []
related: ["[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0099-A-Help-Page-Names-Every-Icon]]", "[[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# Every page takes the shared title bar, message band and sizes

After this task, all pages of the plugin have the title bar, the messages and the sizes that the owner's other plugins took over from Supernote's own Sticker plugin. This is the first of three tasks; [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] and [[TASK-0099-A-Help-Page-Names-Every-Icon]] follow it in that order.

> [!note] Requested — 2026-12-24, handwritten on a page after trying version 0.0.32
> - The new rules for the layout apply to this plugin.
> - The pages get the right widgets.
> - "Panel layers" most likely gets the whole width.

## What the user sees
- **The working page** has a black bar: "Cancel" at the left, "Comic Panels" in the middle, "Draw" at the right. The ✕ and the wide Draw button at the foot are gone.
- **All messages stand in one white band under the bar,** with a thin line under it. During a Draw the band shows the step at the left and the progress squares at the right. Nothing is left at the foot of the page.
- **During a Draw** the title says "Drawing…", and "Cancel" and "Draw" are grey and take no tap.
- **Page Set-Up, Panel Layers, Layout, Template and Clear Drawing** have a white bar with a black ‹ and nothing at the right.
- **Text, lines and margins** have the shared sizes. Lines are 1 thick, the margin is 30, and what cannot be used now has an opacity of 0.4.
- **The list of Panel layers** uses the full width: each row is one layer, its name can run up to the tick box, and the box is square, 25, black with a white ✓ when ticked. A tap anywhere on the row ticks it.
- **The "Panel layers" row on Page Set-Up** opens from a tap anywhere on it, and shows the ticked layers with ›.

The tools in the column and the two button rows under the picture stay where they are in this task. The next task moves them.

## The rules
Read `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`: the list at the top and "Matching Supernote's own plugin (2026-12-23)", rules 1 to 14. The measured sizes are in `REF-0018-Supernotes-Own-Sticker-Plugin.md` there. The rules are not repeated here; the table says what they mean for this plugin.

| Rule | In this plugin |
| --- | --- |
| 1, 2, 6: title, bars, ‹ | `TitleBar` of `src/Look.tsx` on all six pages |
| 3: margin 30 | `MAIN_EDGE` becomes 30; the pages with 28 or 16 take `MARGIN` |
| 4: lines of 1, dotted between lines of a list | `SettingRow` and `DropDown` bring it; the styles in `App.tsx` and `src/*.tsx` with a `borderWidth` of 2 follow |
| 5: frame of 4 | The picked layout on "Layout" gets the frame; the colour squares have it already |
| 7: nothing to tap under 46 | Checked by the layout test |
| 8: text of 21, 19 or 18, 16 | Every `fontSize` in `App.tsx` and `src/*.tsx` |
| 9: capitals | Titles: "Comic Panels", "Page Set-Up", "Panel Layers", "Layout", "Template", "Clear Drawing". Names of rows and sentences keep a capital on the first word only |
| 10: closes by itself | As now: Draw closes the plugin when all went well |
| 11: dialog before a deletion | Not used, see "Assumptions" |
| 13: square tick boxes | `TickBox` on Panel Layers and on Clear Drawing, whose own box of 36 goes. "Layout" picks one, so it keeps the round ✓ |
| 14: black, white and grey | Opacity 0.3 becomes 0.4 for what cannot be used. The grey of a selected panel on the picture stays 0.3 |

## The shared files
Copy these and edit none of them. The source is the working copy of `../supernote-perspective-guides` (Drawing Guides), where most of this is not committed yet.

| File | Source | sha256 on 2026-12-24 starts with |
| --- | --- | --- |
| `src/Look.tsx` (new) | Drawing Guides | 8cdbe1cb |
| `__tests__/look.test.tsx` (new) | Drawing Guides | 95c12ff7 |
| `src/PanelPicker.tsx` | Drawing Guides | 1b3cc950 |
| `src/DropDown.tsx` | Drawing Guides | bfd53c35 |
| `__tests__/dropDown.test.tsx` | Drawing Guides | ce727acb |
| `src/geometry.ts` | unchanged here | 0af5d79f |

- **Check each copy** from the root of this repo: `for f in src/Look.tsx src/PanelPicker.tsx src/DropDown.tsx src/geometry.ts src/panels.ts src/pixels.ts __tests__/look.test.tsx __tests__/dropDown.test.tsx; do cmp $f ../supernote-perspective-guides/$f; done` prints nothing.
- **When a hash of the source differs from the table,** its session has changed the file since. Take the present file, run the tests, and write the new hash here.
- **`src/geometry.ts` is not copied and not edited.** On 2026-12-24 it was the same file here, in Drawing Guides, in Tone Fill and in Composition Guides, and the new `PanelPicker.tsx` needs nothing that it lacks. Figure Guides has another file of that name; it does not count.
- **Composition Guides falls behind.** `CLAUDE.md` names it as the repo to compare `PanelPicker.tsx`, `DropDown.tsx` and its test with. Its part of the plugins moved into Drawing Guides on 2026-12-22, so from now on the comparison is with Drawing Guides. `cmp` with Composition Guides will show a difference for those three files.
- **No check is left out.** One check in `look.test.tsx` reads `src/PanelPicker.tsx`. A plugin without that file leaves the check out; this plugin has the file.
- **What changes for the callers:** `SettingRow` has no `bold` any more (a name with a sentence under it is bold) and a new `controlWidth`. `TitleBar` takes `leave` and `action` in place of `onClose`. `compactFooter` is gone.

## Files it touches
- Copied: the five in the table.
- `App.tsx`: the bar, the band, the foot, the Panel Layers list, the styles and the picture's size (`FOOTER_HEIGHT`, `PICTURE_TOP`, `FOOT_AND_ROWS_HEIGHT`).
- `src/PageSetUp.tsx`, `src/TemplatePage.tsx`, `src/LayoutPage.tsx`, `src/ClearPage.tsx`, `src/MainLayout.tsx`, `src/Tools.tsx`, `src/GapsRow.tsx`, `src/ColourSquares.tsx`, `src/MarginsGrid.tsx`: sizes, lines, margins and ticks.
- `src/plan.ts` and `src/template.ts`: titles, and the words "Cancel", "Close" and "Drawing…". Texts only.
- Tests: `__tests__/screen.test.tsx`, `__tests__/mainLayout.test.tsx`, `__tests__/listWindow.test.tsx` (the line is 1 now). `__tests__/titleBar.test.tsx` tests the old bar and goes; `look.test.tsx` covers the new one.

## What must not change
- Draw's steps and safety rules, every device call in `src/supernote.ts`, `src/clear.ts`, `src/template-run.ts`, and the rules that plan (`src/edits.ts`, `src/requests.ts`, `src/layouts.ts`, `src/cutOutlines.ts`, `src/shapes.ts`).
- When Draw can be used (`canDraw`), and what each tap plans.
- The bytes of the shared files.
- No other plugin is named outside `docs/` (the owner, 2026-12-12), and this plugin gets no new dependency.

## Definition of Done
- [x] Failing tests come first in `__tests__/screen.test.tsx`: "Cancel" and "Draw" in the bar of the working page, the band with the message, nothing at the foot, and ‹ on a white bar on the five other pages. Evidence: 12 tests with TASK-0097 in their name failed before the change of the pages and pass after it.
- [x] "Cancel" leaves the note unchanged. While Draw runs, neither word takes a tap, a second tap on "Draw" in the same moment starts nothing, and the title says "Drawing…". Evidence: "Cancel leaves with the note unchanged" and "while Draw runs the title says so …".
- [x] After a Draw that changed the note and left the page open, the word at the left is "Close"; the next opening shows "Cancel". Evidence: the test of that name, one for "Template", and three where nothing changed and the word stays "Cancel".
- [x] Every message that stood at the foot stands in the band and is never cut off. While Draw runs the band shows the step and the squares. Evidence: "a long message is whole …": the band has no limit on its lines.
- [x] Panel Layers: a layer name of 40 characters stands on one line at 1024 wide, with a square box of 25 at the right margin; a tap on the name ticks it. Evidence: "the ticked layers are a list over the full width …".
- [x] At 1024 x 1365 and at 1404 x 1872, for every page: nothing is cut off, nothing overlaps, and every tap target is at least 46 high. Evidence: "at 1024 x 1365 every page is whole …" and the same at 1404 x 1872. The test works the places out by calculation; nobody has looked at a tablet yet.
- [x] By calculation the picture is 616 x 821 at 1024 x 1365 and 996 x 1328 at 1404 x 1872 (597 x 796 and 978 x 1304 in 0.0.32). The layout test states what it is, and the picture keeps its size in every state. Evidence: the same two tests, and "stand at one place in every state".
- [x] No `fontSize` outside the sizes of rule 8 is left in `App.tsx` and `src/*.tsx`, except in marks such as − + › ✓ and in the shared files. Evidence: `__tests__/sizes.test.ts`, which also checks the lines of 1 and the opacity of 0.4.
- [x] The `cmp` line above prints nothing. `src/panels.ts` and `src/pixels.ts` were not edited. Evidence: run on 2026-12-24 after the last change; it printed nothing. All hashes were those of the table.
- [x] The README, the steps of [[TST-0010-One-Working-Page-On-Device]] that name ✕, the message line or the Draw button, and a change note say the new places. Evidence: the README, TST-0010 and [[CHG-20261224-Every-Page-Has-The-New-Title-Bar-And-Message-Band]].
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh` pass. Evidence: 1673 tests in 59 suites pass, and the other three report no error.

## Steps
- [x] Check the hashes, copy the shared files, and make the plugin compile again.
- [x] Write the failing tests.
- [x] Working page: bar, band, no foot, margin, size of the picture.
- [x] The five other pages.
- [x] README, TST-0010, change note. Write the sentences of `CLAUDE.md` that have to change under "Outcome"; do not edit that file.

## Outcome
Built on 2026-12-24, installed on the Supernote as version 0.0.34 on 2026-12-24; nobody has seen it there yet. All six pages have the shared title bar, every message stands in a white band under the bar, and nothing is left at the foot of the working page.

### Sizes, by calculation
| | 1024 x 1365 | 1404 x 1872 |
| --- | --- | --- |
| Title bar | 0 to 72 | 0 to 72 |
| Band, with a message of one line | 72 to 119 | 72 to 119 |
| Picture | 616 x 821, from 30 to 646 and from 131 to 952 | 996 x 1328, from 30 to 1026 and from 131 to 1459 |
| Column | 332 wide, from 662 to 994 | 332 wide, from 1042 to 1374 |
| The two rows under the picture | 953 to 1098 | 1459 to 1604 |
| Room for five lines of warnings | to 1236 | to 1742 |
| Left for a higher band | 129 | 130 |

In the column at 1024: tools from 141, Border width from 480, Border colour from 587, Gaps from 702, Page set-up from 837 to 952.

### Choices made while building
- **The words on the tool buttons are 19, not 21.** At 21, "Vertical line" and "Horizontal line" do not fit next to each other in the column of 332. [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] replaces these words with icons.
- **On Page Set-Up and Panel Layers the band shows only while "Working it out…" is true,** as on the shared Panel layers page. The rows move down by 47 for that moment. Clear Drawing always has the band, because it always has something to say.
- **The explanations on Clear Drawing and the notes on Template stay under the rows.** They do not change with what is going on. The band of Clear Drawing holds the count, the hint to tick a layer, "Reading the page…" and errors.
- **The frame at the edge of the page and the dashed rectangle are 1 thick too,** and so are the panels in the small layout pictures.
- **Names of rows and buttons keep a capital on the first word only:** the row "Page set-up" opens the page "Page Set-Up".
- **The word stays "Cancel" after a Draw that found an old line moved.** That Draw changed nothing, although it also asks to open the plugin again.
- **`src/template.ts` was not changed:** its title "Template" already was right.

### Sentences of `CLAUDE.md` that have to change
1. "The plugin has one working page, in `App.tsx`: … one column on the right, and the message line and Draw at the foot." The end becomes: "one column on the right. The black title bar has Cancel at the left (Close after a Draw that changed the note) and Draw at the right, and the white band under it holds every message; nothing stands at the foot."
2. "`src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are shared with Composition Guides and must stay byte-identical (`cmp`)." It becomes: "`src/Look.tsx`, `__tests__/look.test.tsx`, `src/panels.ts`, `src/PanelPicker.tsx`, `src/pixels.ts`, `src/geometry.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are shared with Drawing Guides (`../supernote-perspective-guides`) and must stay byte-identical (`cmp`). `src/Look.tsx` holds the title bar, the band, the ticks and the sizes; `__tests__/sizes.test.ts` checks that the pages use only those sizes."

## Decided
- **The look, for all plugins** (2026-12-23, card 459911c9d164): like Supernote's own plugin, and in every plugin before its release.
- **Build it here now.** REF-0008 says to copy `src/Look.tsx` only after the owner has seen it on the tablet in Drawing Guides, and the last checks there are still open. The note of 2026-12-24 asks for the new layout rules and the right widgets, and is the go-ahead for this plugin. The look was also seen in Tone Fill 1.0.23, and its bold row names were approved (its FEAT-0015).

## Assumptions the owner can overrule
1. **The full width for "Panel layers"** is read as the list of layers that opens from the row. In case the row on Page Set-Up was meant, that row takes a tap over its full width too. The note does not say which.
2. **"Close" shows only after a Draw that changed the note.** When Draw stopped without changing anything, the plan is still there, so the word stays "Cancel".
3. **The Supernote's own dialog (rule 11) is not used.** Nothing is deleted on Clear Drawing: it only plans, Undo takes it back, and Draw does the work.
4. **A long message makes the band higher and moves the page down.** This is the shared rule. The sentences shown while planning fit on one line; the long ones come after a refusal or a Draw. The picture's size leaves room for three more lines.
5. **The warnings of Draw as "Template" stay under the picture,** where they are now. They belong to one setting and are not the state of the page.

## Notes
- [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]] and other open tasks edit `App.tsx` too. Two implementers must not edit it in one working tree at the same time.
- The files for one ScrollView are two: `ListWindow` in `src/PanelPicker.tsx`, used by today's pages, and `src/ListWindow.tsx`, which comes with the help page in [[TASK-0099-A-Help-Page-Names-Every-Icon]].
- Impact: no `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. It moves the message line and Draw that [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]] placed at the foot. Risk scan: no trigger applies (no dependency, variable, path or long step).

## Handoff (2026-12-24, stopped for the owner)

**Update 2026-12-27, stopped for the owner:** The owner tried 0.0.35 and wrote 15 comments by hand; they are on [[REF-0004-Owners-15-Comments-On-Version-0-0-35]] with the page pictures. None of them is about the title bar, the message band or the sizes of this task; they are about the toolbar, the selection, Remove, the template and the first Draw onto a new layer. The request was to read and review them and then to suggest how to mend them. The review went out in the chat and was accepted the same day. The comments are planned as [[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]] and the tasks after it; nothing of them is built. This task stays `doing` until he has walked [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]; he has not said that he did.
**Done:** The shared title bar, message band and sizes are on every page, and the README, TST-0010 and the change note say the new places. It is installed on the Supernote as version 0.0.34 (12:18 on 2026-12-24). After all three tasks, `npm test` gave 62 suites with 1825 passed and 0 failed, `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` reported nothing, and every shared file was `cmp`-identical with its source. Nothing is committed; the work is in the working tree.

**Next:** The owner has not seen this on the tablet, so this task stays `doing`. Version 0.0.35 (installed at 14:15 on 2026-12-24) replaced 0.0.34 before he tried it. What is left is his try and walk, then the status.

Decided on card 0c3222b9656d, 2026-12-24, as recorded in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Decision record". Each line is the option chosen, and the last one ends with a condition that was added.

> - The tools stand at the top of the right column, in three short rows: adding (Horizontal, Vertical, Grid, Layout), selection (Select all, Merge, Remove) and page (Snap, Undo, Clear, Start again). Under them come the settings of the selection. The picture stays as wide as it is and gains the height of the two rows that stand under it now.
> - The buttons are squares of 57 with only an icon, so two rows hold them all. The help page behind the round "?" gives the name of each icon.
> - Two rows, with the layer as a drop-down: "Draw on layer" keeps its drop-down at the right, which takes one tap less than a page, and "Page set-up" opens its page. Added: the choice between the first two options was not certain. Picking a layer must work the same in all plugins, so this follows what the other plugins do.

### Handoff (2026-12-27, second session, stopped for the owner's choices on the icons)
**Done:** Nothing is built. Other applications' icons were looked up, and a sheet of new icons and two toolbar layouts was drawn: `inbox/2026-12-27-icon-proposals.png`. Four choices about it wait in the cockpit, card 6dd918f32ffe. A planner is filing his comments on 0.0.35 as tasks and moves the snapshot's focus to the first one to build.

**Next:** When the planner is done, build the functional tasks in its order, starting with the two small ones (Select all and Deselect all as two buttons; no template name when no template is saved). They do not need the icon choices. This task stays `doing` until the owner has walked [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]].

**Set aside:** Two rows of six buttons, because an icon that stands alone needs a square of 57 (REF-0008, rule 7) and six do not fit in the column of 332.

**Decided 2026-12-27:** the review is accepted. Changes to functions and screens come first in this project. Saving templates and drawing on a new layer are tried in the probe project at the same time. The icons may be redesigned, and their layout is not settled. Requested too: look at what other applications use for each of these icons, and propose new icons and a new order.

## Next Actions
- The owner tries 0.0.35 and walks [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]].

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> 4 questions
> → Accept:
> 1. What does Remove do to a selected panel, since the gap it leaves cannot be filled? Decided: Remove goes, most likely.
> 2. What does a new line cut when no panel is selected? Decided: every panel it crosses. New lines, moves and the settings share one rule: they act on the selected panels, or on all when none is selected. A tap on a panel first limits the cut to that one. While a line button is on, the band says what will be cut.
> 3. What does the toolbar become, with other icons and other groups? Decided: this was settled before.
> 4. After a restart the tablet's log was empty again (the fourth time), so the template that was not saved and the left-over line cannot be explained. Does the plugin get its own log? Decided: no log file. A fault is reported at once, with USB connected, or the message on the page is passed on.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-27 (user:owner)
> 4 questions
> → Accept:
> 1. Which layout does the toolbar get? Decided: layout 1, icons, five across, in four rows: add and Snap; selection; borders; undo and start again. Each side of a panel has a border button of its own, as in a spreadsheet. New are a bin that removes the selected line, and Redo. The toolbar gets 65 higher, which fits beside the picture.
> 2. Which pair for Select all and Deselect all? Decided: B, three panels, all grey for all and struck through for none. It is closer to the page picture but looks more like the Layout icon.
> 3. Which icon for Clear drawing? Decided: B, an eraser in a panel. It is simpler and looks like the framed eraser in the Supernote's sidebar.
> 4. Which magnet for Snap? Decided: A, a magnet that pulls a line, with its poles down, black tips and a dashed line under it.
