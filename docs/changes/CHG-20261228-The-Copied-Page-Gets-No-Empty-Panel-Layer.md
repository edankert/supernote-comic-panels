---
type: "[[change]]"
id: CHG-20261228-The-Copied-Page-Gets-No-Empty-Panel-Layer
title: "The copied page gets no empty panel layer"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0137-The-Copied-Page-Gets-No-Empty-Panel-Layer; REF-0006"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0137-The-Copied-Page-Gets-No-Empty-Panel-Layer]]"]
---

# The copied page gets no empty panel layer

## Summary
The page that "Template" adds no longer has an empty layer "Panels".

## Impact
- A panel layer that also holds the user's drawing is made, with that drawing. Other empty layers are made as before.

## Verification
- Tests under "TASK-0137" in `__tests__/templateRun.test.ts`.
- Not tried on a Supernote.
