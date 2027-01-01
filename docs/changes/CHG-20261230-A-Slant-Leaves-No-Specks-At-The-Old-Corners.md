---
type: "[[change]]"
id: CHG-20261230-A-Slant-Leaves-No-Specks-At-The-Old-Corners
title: "Slanting a border leaves no specks at the old corners"
status: merged
owner: user:owner
created: 2026-12-30
updated: 2026-12-30
source: ["TASK-0174, for release 1.0.0"]
commit: ""
pr: ""
impacts: ["src/edits.ts"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0174-A-Slant-Leaves-No-Specks-At-The-Old-Corners]]"]
---

# Slanting a border leaves no specks at the old corners

## Summary
After a border is slanted, no dots of 1 or 2 pixels should stay at its old corners. They showed beside borders that were straight lines the user drew.

## What changed
- The second white mark beside a slanted line is now laid over the user's own straight lines too, not only over borders of the template.
- That mark may move by less than 1 px to take one more speck.

## Tested
Unit tests on made-up pixels, level and upright, for the user's lines and a template. Not seen on a Supernote.
