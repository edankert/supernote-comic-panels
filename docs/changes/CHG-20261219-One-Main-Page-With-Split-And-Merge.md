---
type: "[[change]]"
id: CHG-20261219-One-Main-Page-With-Split-And-Merge
title: "One main page: select panels, plan splits and merges, draw them all with one Draw"
status: merged
owner: user:owner
created: 2026-12-19
updated: 2026-12-19
source: ["Chat, 2026-12-19, on how the comic panel solution works", "Chat, 2026-12-19, answer to the proposal and its four questions (cockpit card 3c062a377c4a)"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0016-Rules-For-Planned-Splits-And-Merges]]", "[[TASK-0017-Draw-Puts-In-Black-Lines-White-Marks-And-Planned-Clears]]", "[[TASK-0018-Main-Page-Split-Page-And-Clear-Page]]", "[[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]"]
---

# One main page: select panels, plan splits and merges, draw them all with one Draw

## Summary
The plugin now opens on one main page that shows the page with its panels. The user taps panels to select them, plans splits, merges and clears, sees every planned line over the picture, and puts all of it on the note with one Draw, which closes the plugin. Version 0.0.8 has this and was copied to `MyStyle` on 2026-12-19. Nothing has been walked on the tablet yet.

## Impact
- **What the user sees.** From the top: the picture, a row with the count and four buttons (Split, Merge, Clear drawing, Undo last change), Panel layers, Layer, Border width, Gap, a message line and Draw. Any number of panels can be selected. Planned black lines show in black and planned white marks in white. Draw is grey while nothing is planned.
- **Split.** It has its own page with a preview and four ways: Grid, Layout (the twelve layouts), One cut and Cut where I tap. It works on template panels and on panels this plugin drew. Where a new gap meets an old border, a white mark hides the old border. The old border is no longer deleted.
- **Merge.** It puts white over the two facing borders along the shared side and closes the gap at both ends with short black lines. The result may be an L shape, which cannot be split.
- **An empty page.** It counts as one panel inside a 120 px margin. This replaces the screen "Draw a layout".
- **Clear.** It has its own page that lists layers and counts and deletes nothing. Draw runs the planned clears first, recounts each one, and changes nothing when a count differs from what the main page showed.
- **Draw.** It runs the clears, then puts in every black line and white mark with one insert, and closes the plugin. When it stops on a changed page, the page stays open with a sentence. It still empties the note's undo list.
- **What is gone.** The Action row, Next, the "Pick a panel" page, the panel screen, "Draw a layout" as its own screen, "Old panels: Replace" and Split's deletion of the old four lines. The code behind them (`drawPanels`, `splitPanelOnPage`, `readNewLines`, `ownPanels`) is deleted.
- **Where the code is.** Rules in `src/edits.ts`, the sentences in `src/plan.ts`, Draw as `drawPlan` in `src/supernote.ts`, the screens in `App.tsx`, `src/SplitPage.tsx`, `src/ClearPage.tsx` and `src/PlannedLines.tsx`. The six shared files are unchanged.
- **Documents.** `CLAUDE.md` and the README describe the new rules: Split and Merge add lines and remove nothing.

## Checks run on 2026-12-19
- `npm test`: 17 suites, 319 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- `cmp` finds the six shared files identical with supernote-composition-guides.
- `npm run install:device` copied version 0.0.8 to `MyStyle`.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner selects the 0.0.8 package and walks [[TST-0006-One-Main-Page-On-Device]], then [[TST-0004-Template-Read-Natively-On-Device]] ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]]).
- [ ] The device may show a grey edge beside a white mark, or white lines with other ends than assumed ([[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]]).
