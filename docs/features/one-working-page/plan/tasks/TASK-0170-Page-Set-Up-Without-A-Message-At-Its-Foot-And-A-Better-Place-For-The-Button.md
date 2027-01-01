---
type: "[[task]]"
id: TASK-0170
title: "Page set-up without a message at its foot, and a better place for the button"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, about 19:23, in the chat, after trying 0.0.53"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]]","[[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]]","[[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Page set-up without a message at its foot, and a better place for the button

> [!note] Reported — 2026-12-29, about 19:23
> - A status message stands at the foot of Page set-up.
> - The button "Use for new pages" looks misplaced. Requested: see how other tools do something like it, and propose a place.
> - Required: a line between the options and the row Panel layers.
> - Required: the band has two lines on the main page only, and one line on the other pages.

## What changes
1. **Nothing stands at the foot of Page set-up.** The text there (`template-notes`: "Draw replaces this page with a copy … cannot take this back", and others) goes. The band of the working page already warns before Draw. A sentence that belongs to the row Page stands in that row; anything else that must be said here goes in the band at the top. No fact may be lost: check that each sentence of `templateNotes` is said on the working page.
2. **A line between the table and the row Panel layers,** as the other lines between rows.
3. **The band is one line high on every page but the working page** (`lines={1}` of `StatusBand`; the shared `src/Look.tsx` does not change): Page set-up, Panel layers, Layer, Layout, Clear, Templates, New Template and Help where they have one. A longer text still makes it higher.
4. **The button "Use for new pages"** gets another place. It is chosen by card.

## What other tools do
- **Google Docs** (Page setup) and **Microsoft Word** (Page Setup) show one set of values, of this document, and have a button "Set as default" at the bottom of the box, under the values. Neither shows the values for new documents beside them (support.google.com/docs/answer/10296604 and Microsoft's page "Change the default settings for new documents", looked up 2026-12-29).
- So the button is the last thing after the values, not a part of the table's head.

## The suggestion for the button
Decided 2026-12-29 (card 7a0e1e1bf043): the button stands between the columns "This page" and "New pages", at half their height. It gets less text: an arrow, or "Use" and an arrow. Something shows that the two columns are distinct.

- **How others do it:** a "dual list" (KDE, PatternFly, Liferay, Salesforce) shows two boxes, each with its own heading, and the buttons between them; Liferay's buttons are always there and grey while they can do nothing (looked up 2026-12-29).
- **Suggested, two boxes:** a thin frame round each column with its heading in it, and "Use →" between them at half the height. With the headings it reads "This page, use, New pages". On a Nomad there is room for the arrow only.
- **Other choice, one line:** no frames; one upright line between the columns, with a button that shows only the arrow on it. It is calmer, but an arrow alone can be read as "next page".
- "→" and not "›", since "›" on this page means that a row opens a page.
- The names of the rows stay left of both boxes. The button does the same as now, and is grey while both columns are the same.

![[page-set-up-two-boxes.png]]

![[page-set-up-one-line.png]]

On a Nomad:

![[page-set-up-two-boxes-nomad.png]]

## Definition of Done
- [x] Failing tests first.
- [x] Works in the windows 1024 × 1365, 994 × 1325 and 749 × 998, and on a page of 1404 × 1872.
- [x] The button stands between the two columns as decided.
- [x] `npm test`, tsc and eslint pass with it; help, README and CLAUDE.md are right.
- [x] The owner sees it on the Supernote. Seen 2026-12-29 21:20: the arrow button and the icons of the help page are right.

## Outcome
All four items are built. For item 4 the drawing with two boxes was built first; the drawing with one line was chosen afterwards and replaced it.

- **Button:** one upright black line stands halfway between the columns, unbroken from the headings to the last row. On it, at half its height, is a button of 52 × 56 that shows only "→", as large as the signs − and +, the same at every width. It is white inside, keeps the name "Use for new pages" for a screen reader, and is grey while both columns are the same (`src/PageTable.tsx`). The help calls it "the arrow button".
- **Checked:** at 749 × 998, 994 × 1325, 1024 × 1365 and 1404 × 1872 the rows of names and values are level, the line is whole and in the middle, the button is centred on it to 2 units, and nothing is cut or lies over another control (`__tests__/screen.test.tsx`, seen failing first). The arrow and the grey are in `__tests__/onlyTheButton.test.tsx`. `npm test` 3913 passed, 150 files, in 91 s, over the 60 s limit on a busy Mac (load 20 at the start, 39 at the end). tsc clean, eslint 0 errors.

- **Foot of Page set-up:** the text under the row Page is gone. Each of its sentences is said on the working page: the replaced page and undo as the warning before Draw, "Checking whether this page can be updated…" and the refusal in the band, and "Draw only draws the lines and makes no template.", "The old background is left out." and the thin borders as notes in the band. The row Page itself now says, in place of what its two choices do, why "Update this page" is not offered (with "Draw only draws the lines and makes no template." when that is so) or that the page is being checked.
- **Line:** a border line above the row Panel layers.
- **Band:** one line on Page set-up, Panel layers, Layout, Clear, Templates and New Template. Layer and Help have no band.
- **Also:** `src/PanelPicker.tsx` was copied byte for byte from Drawing Guides (sha256 712cbecc…, `cmp` clean). No page here shows its picker.

**Tests.** New checks in `__tests__/onlyTheButton.test.tsx` and `__tests__/templatesPages.test.tsx`, seen failing before the change for Page set-up and Clear. Two tests in `__tests__/screen.test.tsx` now expect nothing about Draw on Page set-up. The window sizes are covered by the existing tests at 749 × 998 and 994 × 1325 and the screen tests at 1024 × 1365; nothing here depends on the page's size. `npm test` 3911 passed, 150 files, in 70 s, over the 60 s limit on a busy Mac (load 14 at the start, 100 at the end). tsc clean, eslint 0 errors in the changed files, validate-docs OK.

## Handoff
- **Done:** 0.0.53 was tried by the owner at 19:19 to 19:24 on 2026-12-29. "Template" replaced page 22 in 20.7 s and the picture check found no difference (log). The owner's remarks are here and in [[TASK-0169-A-Slanted-Line-Can-Be-Moved-After-Other-Lines-Were-Moved]].
- **Built and checked at 19:50:** TASK-0169 and items 1 to 3 here, in no version yet. The code of the refusal and the shared files were looked at again after the helper (`cmp` clean).
- **Next:** a helper builds the button with two boxes, the suggestion above; the second drawing was chosen, one line with an arrow, and 0.0.54 may be installed once it is built and the tests pass (card 475967696951). The steps to try are 80, 81 and 84 to 86 of TST-0010. Time `npm test` once on a quiet Mac.
- **Installed:** 0.0.54 is in `MyStyle` since 20:21 on 2026-12-29 (md5 a7a1213f… on the Mac and the tablet). 3913 tests pass. The yes of card 475967696951 is used up; the next version needs a new one.
- **Now:** The owner tries steps 80, 81 and 84 to 86 of TST-0010; read the tablet's log right after.
- **Reported 20:32, after 0.0.54 was tried:** the arrow is too small and not in the middle, the icons are square, grey icons have dots. That is [[TASK-0171-Smooth-Icons-And-An-Arrow-In-The-Middle-Of-Its-Button]]. Nothing was said yet about the other steps.
- **Also open:** the steps 78 to 83 of [[TST-0010-One-Working-Page-On-Device]] that the owner has not spoken about, and the repairs of Figure Guides for the Nomad (its TASK-0181). Drawing Guides is mended and measured; its new `src/PanelPicker.tsx` (sha256 712cbecc…) is copied here in this task.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Where does the button "Use for new pages" stand on Page set-up?
> Decided: between the two columns, at half their height, and at none of the places proposed. The button gets simpler: only an arrow, or "Use" with an arrow. Lines or something else may have to show that the columns are distinct; that is to be researched and proposed.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:owner)
> Which look does the button get, and does version 0.0.54 then go on the tablet? Both drawings are in the note.
> Decided: one upright line that carries only the arrow. Install 0.0.54 once it is built and the tests pass.
