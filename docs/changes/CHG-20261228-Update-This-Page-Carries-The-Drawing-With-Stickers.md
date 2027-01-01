---
type: "[[change]]"
id: CHG-20261228-Update-This-Page-Carries-The-Drawing-With-Stickers
title: "\"Update this page\" copies the drawing with stickers"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers; REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]"]
---

# "Update this page" copies the drawing with stickers

## Summary
"Update this page" now works on a page with partly erased strokes or pictures on a sketching layer, and on a page with key words.

## Impact
- **How:** the drawing goes to the new page in one sticker for each layer. A sticker is the only copy that keeps the ink of a partly erased stroke.
- **Key words:** they cannot be copied. The band says before Draw how many will be lost. A Draw whose count differs, or cannot be read, changes nothing.
- **Panel layers:** a stroke you partly erased there stays on its layer and can still be erased. It no longer becomes part of the background, and Start again no longer stops the update.
- **Short white marks:** a white mark under 32 px over your own border no longer makes a good page fail the comparison.
- **Still refused:** quote and digest texts, and items the plugin cannot copy.

## Verification
- Tests under "TASK-0114" in `__tests__/templateRun.test.ts` and `__tests__/drawUnfinished.test.tsx`, against a stand-in Supernote.
- Not tried on a Supernote.
