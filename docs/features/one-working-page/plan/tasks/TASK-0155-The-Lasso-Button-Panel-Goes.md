---
type: "[[task]]"
id: TASK-0155
title: "The button \"Panel\" in the lasso menu goes"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, in the terminal"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0008-Owners-Remarks-On-0.0.47]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The button "Panel" in the lasso menu goes

Comic Panels no longer puts a button in the lasso menu. The plugin opens from the toolbar only.

> [!note] Decided — 2026-12-29
> The button "Panel" in the lasso menu goes, because it is of little use.

## What changes
- The button "Panel" (id 101) is not registered any more, and an earlier version's button is taken away at the start of the plugin, so that it does not stay in the menu after the update. The id is never used for another button.
- The code that selected the panel around the selection goes, with its tests. A tap on a panel in the picture does the same.
- README and help say nothing about that button any more. The two dialogs of TASK-0151 speak of any plugin's button, and keep doing so.

## Why "Template" still works
The Supernote needs one tap on a plugin's button in the lasso menu only for layers with a picture, text box, heading or link, until TASK-0151 has shown that these go without it too. By the note app's code the button of any plugin does, except one that shows only for pictures alone. The Supernote's own plugin Sticker has such a button, "New Sticker". Someone who has no plugin with a lasso button cannot tap one; for them such a layer keeps the old page.

## Definition of Done
- [x] Failing tests first: no lasso button is registered, and the old one is taken away. (`__tests__/index.test.ts`: 5 failed before the change, all pass after it.)
- [x] README, help and CLAUDE.md are right; `npm test`, tsc and eslint pass. (README and CLAUDE.md are changed and the help never named the button; `npm test` 3454 of 3454, tsc clean, eslint 0 errors.)
- [x] The owner sees no "Panel" in the lasso menu after the update. (0.0.49, 2026-12-29: the owner ran the step; the Supernote's own list for the lasso menu at 12:44 has no button of Comic Panels.)

## Outcome
`index.js` registers only button 100. At its start it calls `unregisterButton(101)` of `sn-plugin-lib` 0.2.5, does not wait for the answer, and logs it (`[ComicPanels] unregisterButton 101: ...`), so a refusal, a throw or no answer does not stop the plugin from opening. The library passes the number and this plugin's id to the Supernote, so button 100 is not named. What the Supernote itself does with the call has not been seen on a device. A press with id 101 that still arrives opens the working page as the toolbar button does, with nothing selected. The reading of the lasso box at the opening and `lassoCentre` are gone; the other lasso calls serve Draw and "Template" and stay. `npm run build:plugin` built the package at version 0.0.47; nothing was installed.
