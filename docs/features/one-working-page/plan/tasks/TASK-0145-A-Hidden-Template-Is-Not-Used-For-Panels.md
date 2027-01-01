---
type: "[[task]]"
id: TASK-0145
title: "A hidden template is not used for panels"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["The owner, 2026-12-28, on version 0.0.46, see REF-0007"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# A hidden template is not used for panels

After this task, the plugin finds panels only from what the user can see. On the owner's page it used a template whose layer was hidden, so a panel was cut by a border nobody could see and a border could not be moved.

## What changes
- **A hidden Background Layer is not ticked** when the page opens, also when remembered ticks name it. A user who ticks it by hand under Panel layers gets it.
- **When the hidden template holds the only panels,** the page opens with none, and the band says that the Background Layer is hidden.
- **The lines of a page are painted in the order they were drawn.** `readPageElements` in `src/supernote.ts` sorts by `numInPage`; on the owner's page that is not the drawing order, so the white of the second Draw lay under the borders of the first and an open gap counted as closed. The order of the list the Supernote returns was right there. `src/template-run.ts` sorts the same way and is checked too.

## Definition of Done
- [x] Failing tests first: a hidden template with remembered ticks and without, a hidden template with the only panels, ticking it by hand, and two Draws whose numbers run against the order of the list.
- [x] The replay of the owner's page (scratchpad, not in the repo) gives the slanted panel at a tap in it, and its borders can be moved.
- [x] README, the help page and a change note are right where a rule or a word on the screen changed, and `npm test`, tsc and eslint pass. (2026-12-29: `npm test` 3350 of 3350 in 51 s, tsc clean, eslint 0 errors; `npm run both-ways` 300 plans, 0 differences, 146 s; CHG-20261228-Owners-Remarks-On-0.0.46-Are-Built.)
- [~] The owner sees it on the Supernote. Moved to TST-0010 step 59: the tests on the computer pass (`__tests__/hiddenTemplate.test.tsx`); nobody has seen this on the Supernote yet.

## Outcome

Built. The boxes left open need the change note (close-out) and a Supernote.

- A page opens with "Background Layer" not ticked when the Supernote says that layer is hidden, also when the remembered ticks name it. Ticking it under Panel layers uses it until the page is opened again. Ticking or unticking a layer while it is hidden keeps what was remembered for the template.
- When the template is hidden and the page shows no panel without it, the band says "The Background Layer is hidden, so it is not used. Tick it under Panel layers to use it." This shows whether or not the hidden template holds panels, since it is not read to find out. After Start again it does not show.
- The device log has "layers: Background Layer is hidden", "shown" or "not in the layer list" at each opening. That a Supernote reports "hidden" for this layer has not been seen.
- Lines are painted in the order of the list the Supernote returns. `numInPage` stays on each item and the deletes still use it. The list order was seen right on one page only, so the log names a page where the numbers run against it.
- In `src/template-run.ts` the picture is made in the order of the list too. When the numbers run against the list, the items sent to the small note are numbered anew, because the small note is compared by number.
- Left as it was: `orderDiffers`, the check that the new page of "Update this page" holds the drawing in the old order, still compares by number. On a page where the numbers run against the list it can at worst keep both pages.

With "Template" and "Update this page" and a hidden template, no step of Draw changed. The background is not an item, so the stop for a hidden layer with panel lines does not start. The plugin cannot change whether the background shows. The new page's background is made from the old one, so the hidden template can be in it and show on the new page; whether the Supernote's pictures include a hidden template has not been measured. If the pictures of the old and new page differ, both pages stay. After Start again the old background is left out anyway. The owner may want this decided.

Evidence: `__tests__/hiddenTemplate.test.tsx` (6), `__tests__/drawOrder.test.ts` (3) and one test in `__tests__/templateRun.test.ts`, seen failing before the code; `npm test` 3188 of 3188. The replay read the owner's page with `readPageElements` and the template unticked: a tap at 500,400 selects the slanted panel, and its slanted border moves 30 and 60 px both ways.

After the independent review: while the Background Layer is hidden, "Template" makes no new page, since its background would be made from the hidden template and no Supernote has shown that it stays out. The page offers "No change" only, Draw draws the lines, the row "Draw on layer" is on, and the band says "The Background Layer is hidden. Show it to use "Template"." The template run refuses too (`hiddenTemplateRefused` in `src/template.ts`). Not refused: a template the Supernote names `style_white`, and a picture that starts white after Start again. That a plain white page is named `style_white` has not been seen on a Supernote; ruled or other faint templates cannot be told from white, so they are refused.
