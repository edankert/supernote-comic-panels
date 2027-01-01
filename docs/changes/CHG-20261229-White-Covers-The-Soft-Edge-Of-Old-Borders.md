---
type: "[[change]]"
id: CHG-20261229-White-Covers-The-Soft-Edge-Of-Old-Borders
title: "No thin grey line stays where an old border was (0.0.56)"
status: merged
owner: user:owner
created: 2026-12-29
updated: 2026-12-29
source: ["The screenshot of 2026-12-29, 20:32, after a Draw with Template"]
commit: ""
pr: ""
impacts: ["src/edits.ts", "App.tsx"]
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0172-No-Thin-Line-Of-An-Old-Border-Stays-In-An-Opening]]"]
---

# No thin grey line stays where an old border was (0.0.56)

## Summary
The white over an old border now covers the soft edge of that border too. Before, a grey line 1 pixel thick could stay when the borders of the template fade out over 2 to 3 pixels.

## What changed
- **White over a border** is 1 pixel wider when its width would be even, and up to 2 pixels wider over a slanted border. This holds for a cut, a moved border, Merge, Border off and a Border width pick.
- **The log** has a line when the plugin hears that the keyboard is open.

## Tested
3948 unit tests on made-up pixels, and 300 random plans worked out in both ways without a difference. Not yet seen on a Supernote.
