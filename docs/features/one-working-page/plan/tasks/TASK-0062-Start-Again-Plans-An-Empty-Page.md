---
type: "[[task]]"
id: TASK-0062
title: "Start again plans an empty page inside the margins"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, about Done and Cancel, new pages and thin lines", "Chat, 2026-12-22, answering three questions on the plan", "Chat, 2026-12-22, about New panel and what a new page shows"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: ["[[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]"]
blocks: []
related: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Start again plans an empty page inside the margins

After this task, the rules hold "Start again": one press plans an empty page inside the margins, on any page. Nothing changes on the note until Draw, and Undo takes the press back.

## What the press does
1. It plans to take off every line and white mark this plugin drew (`planRemove` with 'all').
2. It turns off the ticks of the template and of the user's layers under Panel layers, so nothing there is read as a panel.
3. It selects the area inside the margins as one panel.

## What to watch
- `planRemoveAll` sees only lines on ticked layers. The lines must be gathered before the ticks go off, and they must stay in the plan although their layer is no longer ticked. Draw must still find them; `drawPlan` gets the ticked layers as `edgeLayers`.
- With nothing ticked, the page today asks the user to tick a layer, and `anyTicked` in `App.tsx` stops the panel search. After Start again, planned lines are the only walls, and that is a normal state.
- The ticks and the selection go into the Undo entry ([[TASK-0058-Planned-Changes-Keep-What-Was-Asked]]).
- When Draw takes lines away on more than one layer, it goes the way that the Supernote's undo cannot take back, as today.

## Assumptions the owner can overrule
- Start again takes this plugin's lines from every layer, ticked or not. "Every line this plugin drew" reads that way.
- The user's own drawing stays on the page. Start again never plans a clear.
- The ticks set by Start again are kept for that page only, while the plugin runs. Kept for all pages, as other ticks are, they would hide the template panels of the next page.
- After the Supernote restarts the plugin, a page drawn with "Lines on a layer" opens with its template ticked again, and the old template's panels are found beside the new ones. Making the new panels the template avoids that ([[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]]).
- Clear drawing stays off while no layer is ticked, because Clear reads the ticked layers.

## Definition of Done
- [x] Unit tests: on a page with this plugin's lines on two layers, one not ticked, the press plans to take off all of them; the ticks are all off; the area inside the margins is selected; a line then cuts it and gives two panels with all their sides.
- [x] Unit tests: on a template page with none of this plugin's lines, the press takes nothing away and the area is selected; Grid on it plans no white mark.
- [x] Unit test: Undo gives back the lines, the ticks and the selection.
- [x] Test against the stand-in Supernote (`__tests__/drawPlan.test.ts`): Draw after Start again takes the old lines away and finds the new ones; when an old line has moved, it changes nothing.
- [x] Screen test: the ticks do not carry over to another page.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Outcome

The main page has a new button, "Start again". One press plans to take off every line and white mark this plugin drew, turns every tick under Panel layers off, and selects the area inside the margins as one panel. Undo gives back the earlier plan, the ticks and the selection. Nothing was tried on the Supernote.

**What was built:**
- `everyOwnLine` in `src/plan.ts` gathers this plugin's lines from every layer. It also takes border lines under 4 px, which count as no border and which "All panels" on the Edit page leaves out. Only lines with this plugin's tag are taken.
- `startsAgain(plan)` in `src/requests.ts` says whether the plan holds a Start again. [[TASK-0063-The-Template-Leaves-The-Old-Background-Out-After-Start-Again]] can ask it.
- `selectionAfter` in `src/requests.ts` gives the area inside the margins after a Start again.
- The ticks of such a page are kept apart in `App.tsx` (`pageTicks`), by note and page number.
- `src/supernote.ts` did not change, so none of Draw's safety rules did.

**What the user sees at the next opening, after Start again, new panels and Draw:**
- **"Lines on a layer", plugin still running:** only the layers with this plugin's lines are ticked. The new panels are found and the template's old panels are not. The template still shows in the picture.
- **"Lines on a layer", after the Supernote restarted the plugin:** Background Layer is ticked again. On a page whose template has panels, those old panels are found beside, or cut through, the new ones. The user must untick Background Layer by hand. Nothing was built for this, as the assumption above says.
- **"Template" with Page "Update this page":** Background Layer is ticked again, because the new panels are now in it. Until TASK-0063 is built the old background is in the new template too, so its old panels are found as well.
- **"Template" with Page "No change" or "Add an empty page":** this page keeps its old template and has the new lines on a layer, so it opens as with "Lines on a layer". An added page opens with Background Layer ticked, and also holds the old background until TASK-0063.

**Choices made here:**
- The ticks are kept from the press on, not from Draw. After Start again and ✕ without Draw, the page therefore opens with the template unticked while the plugin runs, although nothing on the note changed.
- A tick changed by hand after Start again also belongs to that page only.
- Pages are known by their number. When the user adds or removes a page earlier in the note, the kept ticks belong to the wrong page until the plugin restarts.
- Start again is also on with nothing ticked and with a template that could not be read. It is off when the lines on the page could not be read.
- The button stands in the selection row, between Clear drawing and Undo last change, until [[TASK-0065-One-Column-With-Tools-Settings-And-Page-Set-Up]]. The row's buttons became a little narrower to make room. Whether the row fits on the Supernote was not checked.

## Notes
- Files: `src/edits.ts`, the requests file, `App.tsx`, `src/supernote.ts` only if `edgeLayers` needs it, tests.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.
