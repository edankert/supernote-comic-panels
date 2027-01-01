---
type: "[[change]]"
id: CHG-20261228-Draw-Is-On-For-Every-Border-And-Update-This-Page-Keeps-Going
title: "Draw puts every border on top without planning, Start again keeps the panels findable, and a straight line of yours no longer stops Update this page"
status: merged
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["TASK-0126; TASK-0128; TASK-0129; the owner, 2026-12-28, on 0.0.40"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0126-Layer-On-Top-Holds-Every-Border-Of-The-Page]]", "[[TASK-0128-After-Start-Again-The-Page-Opens-With-Its-Panels]]", "[[TASK-0129-A-Straight-Line-Of-The-User-Does-Not-Stop-Update-This-Page]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Draw puts every border on top without planning, Start again keeps the panels findable, and a straight line of yours no longer stops Update this page

## Summary
Three faults of 0.0.40 are fixed: Draw can be tapped with nothing planned, a page cleaned with Start again opens with its panels, and a page with your own straight lines gets its new page with the template.

## Impact
- **Draw is on with nothing planned** when a page has borders that are not on the panel layer. The band says "Draw puts every border of this page on Panels." in place of "Tap a panel to select it. Tap it again to unselect it.". The page no longer draws itself again and again while it waits.
- **After Start again and Draw** with no new panels, the next opening has the usual ticks and looks for your straight lines.
- **Ticking the template or a layer by hand** also ticks the layers with a straight line of yours that splits a panel.
- **Update this page** accepts a straight line whose copy has the box its own points and width give, even when the box of the original is 2 px short.
- **With "Template" chosen** the page answers sooner on a page with your own straight lines: the count of the panels only those lines close off runs after the page shows, and is quicker.
- **A Draw that made no new page** says so in one or two short sentences. The technical reason is only in the device log, which now names every item that differs, at most 20.

## Verification
- `__tests__/drawFromTheApp.test.tsx` (the whole app with the real Draw), screen tests in `__tests__/screen.test.tsx`, and tests in `__tests__/templateRun.test.ts` and `__tests__/template.test.ts`.
- Not seen on a Supernote yet: steps 42 to 44 of [[TST-0010-One-Working-Page-On-Device]].
