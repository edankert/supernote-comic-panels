---
type: "[[change]]"
id: CHG-20261230-A-Border-Over-A-Panel-Is-Refused-And-Nothing-Unproven-Is-Deleted
title: "A border that would lie over a panel is refused, saved values stay, and Draw deletes nothing unproven"
status: merged
owner: user:owner
created: 2026-12-30
updated: 2026-12-30
source: ["TASK-0177, for release 1.0.0"]
commit: ""
pr: ""
impacts: ["src/edits.ts","src/settings.ts","src/supernote.ts","src/ClearPage.tsx","src/requests.ts","App.tsx"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0177-What-The-Independent-Reviews-Of-1.0.0-Found-Is-Mended]]"]
---

# A border that would lie over a panel is refused, saved values stay, and Draw deletes nothing unproven

## Summary
Moving a border so that one panel would lie over another is now refused with a message. Saved values are no longer written over with the defaults, and Draw deletes nothing that it cannot prove to be what it meant.

## What changed
- The band says "The border cannot go there: it would run into another panel."
- When the settings file cannot be read, the saved values stay.
- When Draw cannot prove what a delete would take, or another page is open, nothing is deleted and the user is told.
- "Clear drawing" counts partly erased strokes also on a layer that holds nothing else.
- After a line cut a page with a stray straight line, "Select all" takes the panel with that line in it too.
- On a small window the picture no longer moves down when a line button is on, unless a warning is longer than one line.

## Tested
4188 unit tests and 300 random plans with no difference. Not tried on a Supernote.
