---
type: "[[reference]]"
id: REF-0008
title: "The owner's remarks on 0.0.47, 2026-12-29"
status: active
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner's handwritten remarks, read from the Supernote on 2026-12-29, 09:31; the device log of 09:25; the Supernote's note app and plugin host, read on the Mac"]
related: ["[[REF-0007-Owners-Remarks-On-0.0.46]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]", "[[TASK-0147-Lines-In-Line-Are-Held-As-One]]", "[[TASK-0149-The-Settings-Look-Like-The-Other-Plugins]]"]
---

# The owner's remarks on 0.0.47, 2026-12-29

"Template" fails on every page with a drawing, because the Supernote refuses to save that drawing as a sticker. The cause is found. Reported: making a template almost never worked.

## Why "Template" fails

- **What happened at 09:25.** The lines were drawn on the layer Panels. The template picture was made. Then the plugin selected the drawing (59 strokes) and asked for a sticker of it. The Supernote answered "No lasso action has been performed" (error 904), twice. The run stopped there, added no page and removed none, and the dialog said that no template was made.
- **Why it answers that.** The note app does not look at the selection that is open. It looks at a note it made earlier (`getNoteOperateTrails`). That note is written in one place only: when a person taps a plugin's button in the menu of the lasso. A selection made by a plugin (`lassoElements`) never writes it. It is empty after every restart of the note app. The Supernote was restarted at 08:27 that day.
- **How sure this is.** Read in the program of the note app and the plugin host on the owner's tablet, and in line with every run so far: refused on 2026-12-22, accepted 14 of 14 times on 2026-12-27 after the Sticker plugin was opened from the lasso menu at 12:29, refused on 2026-12-29. Proven at 09:45: the owner tapped "Panel" in the lasso menu first, and the Supernote then saved all three stickers.
- **Why a page without a drawing works.** Such a page needs no sticker. This fits the remark that a template made from nothing seems to work.
- **The log holds one run only.** It starts at 09:23:56; the runs before it are lost.

- **The owner's try at 09:41 was without the tap on "Panel".** Reported: after something was selected with the lasso, making a template still failed. The Supernote refused with the same error 904, twice, on page 8. The log shows Comic Panels opened from the toolbar (button 100), and no plugin opened from the lasso menu since 09:26. A lasso alone does not write the note app's note; the tap on a plugin's button does.

## Why the page was copied but not replaced, 09:45

Reported: a copy was made, but the page was not replaced. The last check before the old page goes compares a picture of both pages. It found 2 pixels of 370240 missing, and the rule allows none, so page 8 stayed and page 9 was added.

- **Which pixels:** (1027, 1255) and (1073, 1255). They belong to the light grey edge (value 227) of a border of the old template, at the two corners where the white gap ends. In the new template the round end of that white covers 1 pixel more. A copy of the note, compared on the Mac, gives the same 2 pixels and nothing else.
- **The drawing is the same on both pages:** all 95 strokes with 4742 points passed the check before it, and the pictures show no other difference.
- **It can happen on every page whose template has soft edges and gets a white gap over them.**
- **Proposed solution:** ink may be missing when it is ink of the old template and lies within 2 px of the edge of a white line of this plugin. Ink of the drawing may still never be missing, also there.
- **The run took 71.5 s.**

## What copies the drawing without that sticker

| Way | What it keeps | What it does not |
|---|---|---|
| Write the strokes directly (`insertElements`) | Pen strokes, straight lines, headings, links, text boxes, stars (measured on 2026-12-27, supernote-event-probe TST-0021) | Strokes that were partly erased lose their ink; a picture is refused |
| The sticker, after one tap on "Panel" in the lasso menu | Everything but key words | Needs that tap once after each restart of the note app |

## The remarks

| Remark | Cause | Proposed solution |
|---|---|---|
| A template made from nothing seems to work. With text added, or when the template is updated, it fails. | Above. | Try the sticker first. When it is refused, write the strokes directly. |
| A line cannot snap to a panel's outer border, the one beside the margin. | For a panel with a slanted side, its outer border can snap to the margin only, not to the outer borders of the other panels (`moveSnapTargets` in `src/edits.ts`, `src/requests.ts:3926`). Replayed: a panel at 1800 cannot reach the 1788 of the rows below. Rectangular panels do snap there. | A panel with a slanted side gets the same places as a rectangular one. |
| After a move, the cut can show for a moment as if it belonged to one panel only. | The set of pieces is remembered for one plan, and a move makes a new plan. The page then shows the tapped piece first and finds the others a moment later (`src/requests.ts:3201`, `App.tsx:1484`). | Find all pieces before the moved line is shown. The picture then comes about 0.1 s later. |
| While a cut on a selected panel is moved, white marks show where it was. | While a cut is dragged, its old place is painted white (`OldPlace` in `src/LineGrips.tsx`). Selected panels are grey, so a white strip stays. Read in the code, not replayed on the screen. | Paint the old place grey between selected panels. |
| With panels selected, a tap on a cut between other panels no longer selects its pieces together. | With panels selected, only pieces beside those panels are held together; a tap on a cut elsewhere finds none (`src/requests.ts:3252`). Replayed: 1 piece held instead of 3. | A tap on a cut beside no selected panel holds the whole line. A tap beside a selected panel holds only the pieces there, as now. |
| It is unclear what "Draw on layer" does when the lines are meant to lie on top. | Draw moves the chosen layer to the top. The row does not say so, and a layer with a drawing on it is not moved. | Decided on 2026-12-29 (card 8d161235e674): it stays as it is, and the page says so. Built: every layer can still be chosen, and the sentence under the row says that the layer goes to the top, or that it stays where it is because the user's drawing is on it (TASK-0154). |
| "Templates" may belong on the front page. | It is a row on Page set-up. | A row "Templates" under "Draw panels in". |
| The status message at the foot of the page may have to go up. | The notes about "Template" stand under the last row (`template-warnings` in `App.tsx`), while every other message stands in the band. | They go to the band under the title bar. |
| The buttons "Layer" and "Template" should be as wide as the controls above them. | The two buttons take 420, the drop-downs above them 240. | The two buttons together take the width of the drop-downs above. |
