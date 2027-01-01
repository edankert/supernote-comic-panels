---
type: "[[change]]"
id: CHG-20261230-Clear-Drawing-Says-How-Many-Partly-Erased-Strokes-Stay
title: "\"Clear drawing\" says how many partly erased strokes stay"
status: merged
owner: user:owner
created: 2026-12-30
updated: 2026-12-30
source: ["TASK-0175, for release 1.0.0"]
commit: ""
pr: ""
impacts: ["src/ClearPage.tsx","src/clear.ts"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0175-Clear-Drawing-Says-When-It-Leaves-Partly-Erased-Strokes]]"]
---

# "Clear drawing" says how many partly erased strokes stay

## Summary
The page "Clear Drawing" now says how many partly erased strokes in the selected panels stay. Before, such a stroke stayed on the page without a word.

## What changed
- The band adds "1 partly erased stroke stays.", and the line "Kept:" names the strokes too.
- When only such strokes are left, the band says that nothing can be cleared and why.
- The Supernote's eraser can leave one stroke as several pieces, and each piece counts as one.

## Tested
Unit and screen tests, at the three window sizes. Not seen on a Supernote.
