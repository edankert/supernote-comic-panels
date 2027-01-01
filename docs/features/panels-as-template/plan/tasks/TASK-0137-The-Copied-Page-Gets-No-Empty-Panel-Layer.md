---
type: "[[task]]"
id: TASK-0137
title: "The copied page gets no empty panel layer"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0007-Panels-Become-The-Page-Template]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The copied page gets no empty panel layer

After this task, the page that "Template" adds has no empty layer "Panels". Its panels are in the background, so that layer only takes a place.

> [!note] Reported — 2026-12-28
> The page that "Template" adds still has the panel layer.

## What changes
- A layer whose items all went into the background is not made on the new page. `src/template-run.ts` makes every layer of the old page today.
- A layer that was empty before Draw is not made either when it is the panel layer. Any other empty layer of the user's still is.
- The check that the new page has every layer allows exactly this one difference and no other.

## Definition of Done
- [x] Failing unit tests first: the panel layer is left out; a panel layer that also holds the user's drawing is made with that drawing; other empty layers are made; a new page with another layer missing still fails the check.
- [x] Help page, README and a change note are right, and `npm test`, tsc and eslint pass. (2026-12-28: `npm test` 3075 of 3075, tsc clean, eslint 0 errors.)
- [x] The owner sees no empty layer "Panels" on a page made on the Supernote. 2026-12-30, 1.0.0 (versionCode 58), test 3: passed, everything is there; the log at 08:06 shows 2 layers on the new page, against 3 on the old one.

## Outcome
The added page no longer gets an empty panel layer. This is tested against a stand-in Supernote only.

## Handoff (builder, 2026-12-28)
Code: the list of wanted layers in `src/template-run.ts`.

Open: the owner sees it on the Supernote.
