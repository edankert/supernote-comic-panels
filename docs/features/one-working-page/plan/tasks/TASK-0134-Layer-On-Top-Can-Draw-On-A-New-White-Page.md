---
type: "[[task]]"
id: TASK-0134
title: "Layer on top can draw on a new white page"
status: cancelled
phase:
owner: agent:claude
created: 2026-12-28
updated: "2026-12-28"
source: ["Card e3d44d351d4e, 2026-12-28"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]", "[[TASK-0132-Draw-Always-Closes-The-Screen]]"]
blocks: []
related: ["[[TASK-0133-The-Band-Shows-A-Warning-Sign]]", "[[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Layer on top can draw on a new white page

**Not built.** Decided 2026-12-28, after the answer below: a warning is enough for now, because somebody who wants the panels on top will probably not use a template with panels. So Draw only warns that an old border stays in sight ([[TASK-0131-Layer-On-Top-Lays-No-White-Inside-A-Panel]]). The plan below is kept for when it is asked for again.

After this task, the user can choose that old borders of the page's template go away with "Layer on top". Draw then adds a page after the open one with a white background, with the drawing copied to it and the panels on top.

## Decided by the owner, 2026-12-28 (card e3d44d351d4e)
- A new page with a white background becomes an option of "Layer on top". Where an old border stays visible, Draw then adds that page after the open one, with the drawing copied to its layers and the panels on top. The old page stays. This costs about half a minute, and undo on the Supernote cannot remove the new page.
- A straight line of the user's own stays, and the warning names its layer, so that it can be erased there. Undo still works. So such a line is copied to the new page like the rest of the drawing.

## What changes
- **A row "Old borders"** stands right under the row Panels while "Layer on top" is chosen, with two choices: "Stay" and "New white page". It starts on "Stay". The choice stays while the plugin runs.
- **"New white page" works only when it is needed:** when the plan leaves a border of the template in sight. Otherwise Draw draws on the open page, as with "Stay". The band says before Draw which of the two happens.
- **The new page** comes right after the open one. It has a white background, every layer of the open page with its name and drawing, and the panel layer on top with every border, the white gaps and the white margin.
- **The open page is not changed at all:** the plan goes only onto the new page. The Supernote then goes to the new page and the screen closes.
- **Safety:** the same checks as "Update this page" ([[TASK-0112-Update-This-Page-Finishes-On-Ordinary-Pages]]). What cannot be copied stops the run before a page is added, and a new page that fails a check is taken away only with the proof those rules ask for.
- Where a page cannot be copied (digests, key words, pictures), "New white page" is grey and the band says why.

## Definition of Done
- [ ] Failing tests first: with "New white page" and an old template border in sight, the run adds one page with the white template, the drawing and the panel layer on top, and leaves the open page as it was; without such a border it draws on the open page.
- [ ] A test: each check that stops "Update this page" stops this run too, with nothing changed on the open page.
- [ ] A test: the new page read again shows the panels of the plan.
- [ ] Screen tests: the row shows only with "Layer on top", and nothing on the page is cut off.
- [ ] README, help, a step in [[TST-0010-One-Working-Page-On-Device]] and a change note say it, and the sentences for `CLAUDE.md` are written here.
- [ ] `npm test`, tsc, eslint and `bash tools/scripts/validate-docs.sh` pass.
- [ ] The owner sees the new page on the Supernote, with all of the drawing and no old border of the template.
