---
type: "[[task]]"
id: TASK-0099
title: "A help page behind a round \"?\" names every icon"
status: done
phase:
owner: agent:claude
created: 2026-12-24
updated: 2026-12-30
source: ["Card 0c3222b9656d, 2026-12-24, answered in TASK-0092, Decision record", "Card aff6f16b367d in supernote-perspective-guides, 2026-12-23"]
parent: "[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "M"
due: ""
depends: ["[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]"]
blocks: []
related: ["[[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]", "[[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
---

# A help page behind a round "?" names every icon

After this task, a round "?" at the right end of the message band opens "Comic Panels Help", which shows each toolbar icon with its name and explains the plugin in short steps. It is the last of three tasks, because it draws the icons that [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]] makes.

> [!note] Decided (2026-12-24, card 0c3222b9656d; the record is in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Decision record")
> The buttons of the toolbar show an icon and no word. They are squares of 57 and take two rows. Each icon has its name on the help page that the round "?" opens.

> [!note] Decided for all plugins (2026-12-23, card aff6f16b367d)
> The "?" has one fixed place in every plugin: at the right end of the status bar, below the action button.

## What the user sees
- **The "?"** stands at the right end of the band on the working page, under "Draw". It is gone while Draw runs. The other pages have none.
- **The page "Comic Panels Help"** has a white bar with ‹. ‹ goes back, with the plan, the selection and the settings as they were.
- **The topics,** each with a bold name, at most five numbered steps of one sentence of at most 20 words, and pictures drawn from lines:

| Topic | What it says |
| --- | --- |
| The Buttons | Every icon of the toolbar with its name under it, in the order and groups of the toolbar, Deselect all too |
| Start a Page | A new page opens as one selected panel; cut it with lines, Grid or Layout |
| Add a Line | Tap the button, put the pen on the picture, lift it where the line should go; Snap |
| Move or Slant a Line | Tap a line, drag the middle grip or an end grip, or use − and + |
| Select, Merge and Remove | What a tap selects, joining panels, taking a line or borders off |
| Width, Colour and Gaps | They change what is selected; with nothing selected, every planned line |
| Clear Drawing | It plans; Draw removes the drawing |
| Panel Layers and Draw on Layer | Which lines count as panels, and where Draw puts the new ones |
| Draw and Undo | Nothing changes on the note before Draw; the Undo button and the Supernote's own undo |

The implementer writes the sentences and checks each one against what the plugin does.

## The shared files
| File | Source | sha256 on 2026-12-24 starts with |
| --- | --- | --- |
| `src/HelpPage.tsx` (new) | `../supernote-perspective-guides` (Drawing Guides) | c9012f45 |
| `src/ListWindow.tsx` (new) | `../supernote-tone-fill` (Tone Fill) | 88b1a56d |

- **They go together** with `src/Look.tsx` (from [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]) and `src/geometry.ts`, which is already here and is not edited.
- **`src/ListWindow.tsx` comes from Tone Fill on purpose.** The one in Drawing Guides names another plugin in its opening comment, and this repo names other plugins only under `docs/`. Tone Fill's copy differs from it in that comment and nowhere else. This is the one deliberate difference with Drawing Guides.
- **Check:** `cmp src/HelpPage.tsx ../supernote-perspective-guides/src/HelpPage.tsx` and `cmp src/ListWindow.tsx ../supernote-tone-fill/src/ListWindow.tsx` print nothing, and `diff src/ListWindow.tsx ../supernote-perspective-guides/src/ListWindow.tsx` shows only the comment. When a hash differs from the table, take the present file and write the new hash here.

## Files it touches
- Copied: the two in the table.
- New: `src/helpTopics.ts` with this plugin's topics (an example is the file of that name in Drawing Guides), `__tests__/help.test.tsx` and `__tests__/helpTopics.test.ts`.
- `App.tsx`: `onHelp` on the band, and the page `'help'`. `src/plan.ts`: the title.

## What must not change
- Draw's steps and safety rules, `src/supernote.ts`, `src/clear.ts`, the planning rules, and the bytes of the shared files.
- The opening of the plugin: no topic and no picture is worked out before "?" is tapped the first time.

## Definition of Done
- [x] Failing tests come first: "?" opens the page, ‹ comes back with the plan, the selection and the settings unchanged, and there is no "?" while Draw runs. Evidence: `__tests__/help.test.tsx`; before the page existed its suite could not load, and the two layout tests in `__tests__/screen.test.tsx` failed. After ‹ the whole working page is compared with what it was before.
- [x] A test goes through the buttons of `src/ToolBar.tsx` and finds each name, with its icon, on the help page. A button added later without help fails the test. Evidence: "names every button of the toolbar, with the lines of its own icon"; it reads the buttons from the toolbar on the screen.
- [x] A test checks that every word in quotes in the topics stands on a screen of the plugin, that no topic has more than five steps, and that no step has more than 20 words. Evidence: `__tests__/help.test.tsx` opens the other pages and collects their words; `__tests__/helpTopics.test.ts` counts steps and words.
- [x] A test counts the calls of `helpTopics` from the moment `App.tsx` loads: none before the first tap on "?". Evidence: the first test of `__tests__/help.test.tsx`.
- [x] In `__tests__/screen.test.tsx`, at 1024 x 1365 and at 1404 x 1872: nothing on the help page is cut off or overlaps, no name under an icon breaks inside a word, and the "?" takes taps on an area at least 46 high and 57 wide. Evidence: "at %i x %i every page is whole…". The places are worked out by calculation; nobody has looked at a tablet yet.
- [x] The three checks of the shared files above hold, and the `cmp` line of [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]] prints nothing. Evidence: run on 2026-12-24 after the last change; the hashes were those of the table.
- [x] The README names the help page, a change note is written, and the steps of [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]] match what was built. Evidence: the README, [[CHG-20261224-A-Help-Page-Names-Every-Icon]] and TST-0013.
- [x] `npm test`, `npx tsc --noEmit`, `npx eslint src __tests__ testing App.tsx index.js` and `bash tools/scripts/validate-docs.sh` pass. Evidence: run on 2026-12-24 after all three tasks; 62 suites, 1825 passed, 0 failed.

## Steps
- [x] Copy the two files.
- [x] Write the failing tests, then the topics and the page.
- [x] README, change note, [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]. Write the sentences of `CLAUDE.md` that have to change under "Outcome"; do not edit that file.

## Outcome
Built on 2026-12-24, installed on the Supernote as version 0.0.34 on 2026-12-24; nobody has seen it there yet. A round "?" stands at the right end of the band on the working page. It opens "Comic Panels Help", which names all twelve icons of the toolbar and explains the plugin in nine topics.

### Sizes, by calculation
The picture, the column and the band keep their sizes: 616 x 821, 332 wide and 47 high at 1024 x 1365, and 996 x 1328, 332 and 47 at 1404 x 1872. The "?" takes taps on an area of 88 x 46 at the right end of the band. The text of the band has 58 less width because of it, so a long message can take a line more.

### Choices made while building
- **The rows of icons are the rows of the toolbar.** Four icons stand in a row at both window sizes, because the width of an icon's picture follows the window: 226 at 1024 and 321 at 1404. "Deselect all" stands after "Select all".
- **Each icon stands in a thin grey frame of 55,** which shows the button around it.
- **A line button that waits for the pen is put down when "?" is tapped,** as for the other pages that open from the working page. The plan, the selection and the settings stay.
- **"?" can be tapped while the page is still being read.** The reading goes on behind the help page.
- **The last two topics have no pictures.**
- **`__tests__/sizes.test.ts` leaves the two copied files out,** as it does the other shared files.

### Sentences of `CLAUDE.md` that have to change
1. "Six pages open from it and go back to it: Layer (…)" (the wording of [[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]) becomes "Seven pages open from it and go back to it: the help page \"Comic Panels Help\" (`src/HelpPage.tsx`, opened by the round \"?\" at the right end of the band, with its words and pictures in `src/helpTopics.ts`, which are worked out at the first tap on \"?\"), Layer (…)". The rest of the list stays.
2. After the sentence on the files shared with Drawing Guides (the wording of [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]) comes: "`src/HelpPage.tsx` is shared with Drawing Guides too, and `src/ListWindow.tsx` with Tone Fill (`../supernote-tone-fill`); both must stay byte-identical (`cmp`)."
3. New, after the sentence on `src/toolIcons.ts`: "A button added to the toolbar shows on the help page by itself; a changed rule or screen word needs its sentence in `src/helpTopics.ts` checked."

## Decided by the owner
The icon names are on the help page, and the "?" stands at the right of the band (the two decisions above). REF-0008 in supernote-plugins-common has the rest of the rule: one page for a plugin, short topics, and no tour that opens by itself.

## Assumptions the owner can overrule
1. **The list of topics** and their order.
2. **The title "Comic Panels Help",** after "Tone Fill Help".
3. **Only the working page has the "?".** The shared rule asks for it on every main screen, and this plugin has one.

## Notes
- **The width of a picture is the width of the text under it** in `HelpPage.tsx`. So an icon of 57 needs a wider picture around it, about 150, or "Horizontal line" breaks.
- Impact: no `REQ-*` or `ADR-*` note exists and no phase is in use, so nothing conflicts. Risk scan: no trigger applies.

## Handoff (2026-12-24, stopped for the owner)
**Done:** The round "?" and the page "Comic Panels Help" are built, and the README, TST-0013 and the change note describe them. It is installed on the Supernote as version 0.0.34 (12:18 on 2026-12-24). After all three tasks, `npm test` gave 62 suites with 1825 passed and 0 failed, `npx tsc --noEmit` and `npx eslint src __tests__ testing App.tsx index.js` reported nothing, and every shared file was `cmp`-identical with its source. Nothing is committed; the work is in the working tree.

**Next:** The owner has not seen this on the tablet, so this task stays `doing`. Version 0.0.35 (installed at 14:15 on 2026-12-24) replaced 0.0.34 before he tried it. What is left is his try and walk, then the status.

Decided on card 0c3222b9656d, 2026-12-24, as recorded in [[TASK-0092-The-Working-Page-Is-Usable-About-4-s-After-The-Plugin-Opens]], "Decision record":

> - **The buttons stand at the top of the right column,** in three short rows: adding (Horizontal, Vertical, Grid, Layout), selection (Select all, Merge, Remove), page (Snap, Undo, Clear, Start again). Under them come the settings of the selection. The picture stays as wide as it is and gains the height of the two rows that stood under it.
> - **Icons without words:** squares of 57, which take two rows. Their names are on the help page behind the round "?".
> - **Two rows, with the layer in a drop-down:** the row "Draw on layer" has its drop-down at the right, which takes one tap less than a page. "Page set-up" opens its page. This was picked with doubt between options 1 and 2. The condition: a layer is chosen in the same way in every plugin, so this one follows what the others do.

## Next Actions
- The owner tries 0.0.35 and walks [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]].
