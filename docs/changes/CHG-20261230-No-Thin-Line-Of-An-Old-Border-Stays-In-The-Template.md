---
type: "[[change]]"
id: CHG-20261230-No-Thin-Line-Of-An-Old-Border-Stays-In-The-Template
title: "The template no longer keeps a thin line of an old border"
status: merged
owner: user:owner
created: 2026-12-30
updated: 2026-12-30
source: ["TASK-0172, for release 1.0.0"]
commit: ""
pr: ""
impacts: ["src/template-run.ts"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]]"]
---

# The template no longer keeps a thin line of an old border

## Summary
After a Draw with "Template", no thin grey line should stay where an old border was. With 0.0.56 one such line was still left, under a border that had been drawn again. The white is now wider in the picture the template is made from.

## What changed
- The white over an old border is 1 px wider on each side in the small note of one page that the template picture is made from. The page itself, and the picture in the plugin, keep their widths.
- When that small note cannot be used and the whole note is copied instead, the widths stay as before.
- This adds to [[CHG-20261229-White-Covers-The-Soft-Edge-Of-Old-Borders]].

## Tested
Unit tests on made-up pixels. Not seen on a Supernote.
