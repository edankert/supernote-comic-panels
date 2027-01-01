---
type: "[[change]]"
id: CHG-20261220-Version-0-0-10-Layer-Drop-Down-Split-Reset-Margins-Sticker
title: "Version 0.0.10: Layer drop-down, Split page with Reset, four margins, Draw as one sticker, timing log"
status: merged
owner: user:owner
created: 2026-12-20
updated: 2026-12-20
source: ["The owner, 2026-12-20, after walking build 0.0.9 on the tablet: the lines stick out from the panels they split, undo does not work, the Layer selection should be a drop-down; and a second prompt asking for a Reset button, four page margins and no One cut."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]]", "[[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]", "[[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]", "[[CHG-20261219-Own-Panels-Are-Redrawn]]"]
---

# Version 0.0.10: Layer drop-down, Split page with Reset, four margins, Draw as one sticker, timing log

## Summary
The Layer row is now a drop-down, the Split page has a Reset button and no Split button, the empty page has four margins, and a Draw with nothing to clear goes on the page as one sticker so the Supernote's undo takes it away. Version 0.0.10 has all of this and is in `MyStyle` on the Supernote, replacing 0.0.9. Nothing in it has been selected or walked on the tablet yet, so every item below is proven only by unit and stand-in tests.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, Layer row.** The Layer row is a drop-down. A new layer's name can no longer be typed ([[TASK-0022-Layer-Row-Picks-From-A-Drop-Down]]).
- **Split page, leaving it.** There is no Split button. The ‹ button keeps the split the preview shows as one planned change. Reset sits after Grid, Layout and Cut where I tap; it chooses no way, so ‹ then plans nothing ([[TASK-0023-Split-Page-Edits-One-Pending-Split-With-Reset]]).
- **Split page, ways.** One cut and its Position row are removed; a remembered One cut opens as Grid. Grid 1 by 1 on a panel with a border plans no line. The preview now plans every selected panel.
- **Split page, preview.** The picture, outlines, shades and lines sit in one layer the size of the page. This is the likely cause of the stale line that stayed when the grid count dropped; only the tablet can confirm it. A tap with Cut where I tap is measured from the preview.
- **Split page, empty page.** One Margin row became a Margins row: Top and Left on one line, Bottom and Right on the next. Each is a drop-down from 0 to 300 px in steps of 20, starting at 120. Draw and the empty-page clear use the same four values ([[TASK-0024-Four-Page-Margins-Top-Left-Bottom-Right]]).
- **Draw, undo.** A Draw with no planned clear, taking no old line away, writes its lines to one sticker file and places it, so one undo takes the drawing away. Any other Draw goes in by the note's file as before, and the page says undo will not take it away. When an old own line is taken away, the lasso removes it first so undo can bring it back ([[TASK-0010-Panels-Go-On-The-Page-As-One-Sticker]], [[TASK-0011-Replace-And-Split-Take-Old-Lines-Away-With-The-Lasso]]). This route has run only against a stand-in Supernote.
- **Device log.** "CPTIME plan:" has one line per planned line at Draw, and "CPTIME on page:" has one line per element with this plugin's tag when the main page opens. They are step 1 of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], to find why white marks land bigger than planned. Step 2, the fix, waits for the log of 0.0.10.
- **Documents.** The Draw sentence of `CLAUDE.md` was updated to the sticker route.

## Checks run on 2026-12-20
- `npm test`: 19 suites, 413 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` are clean.
- `cmp` finds the six shared files identical with supernote-composition-guides.
- `npm run install:device` copied version 0.0.10 to `MyStyle`.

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
- [ ] The owner selects the 0.0.10 package, opens the plugin on page 16 of the Sketchbook note, and walks [[TST-0006-One-Main-Page-On-Device]] (step 1a, Split page, margins) and [[TST-0005-Undo-A-Drawing-On-Device]] ([[TASK-0019-Run-The-Main-Page-On-The-Supernote]], [[TASK-0012-Run-Undo-Of-A-Drawing-On-The-Supernote]]).
- [ ] Read the CPTIME lines of that walk, then do step 2 of [[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]].
