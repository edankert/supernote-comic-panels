---
type: "[[risk]]"
id: RISK-0001
title: "The device calls and the clearing have not run on a Supernote"
status: open
owner: user:owner
created: 2026-12-17
updated: 2026-12-30
source: ["Chat, 2026-12-17: wanted are a way to clear a panel, a way to fill one, suggested layers for both, and a plugin that makes comic panels", "Card a99d7ab5b8b5, 2026-12-17: the first version is built in a new repository, with the layout picker, Split and Clear panel"]
likelihood: medium
impact: high
mitigation: ["[[TASK-0002-Run-It-On-The-Supernote]]", "[[TASK-0019-Run-The-Main-Page-On-The-Supernote]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0003-Undo-A-Drawing-With-One-Tap]]"]
---

# The device calls and the clearing have not run on a Supernote

## Description
Most of the code was copied from plugins that did run on the device, but in this plugin none of it has. Clear removes drawing the user made, so a wrong sort costs more here than a wrong line did before.
- **Clearing.** Clear deletes elements by their number in the page. If numbers change between the read and the delete, the wrong elements could go. The plugin reads twice and deletes only when the numbers match what the screen showed.
- **Headings and links.** The plugin keeps strokes that belong to a heading or a link, found from the stroke numbers those elements hold. Whether the device lists them that way is not known.
- **Ellipses.** The unit of an ellipse's angle is not documented. The plugin samples both readings.
- **Undo.** Whether the Supernote's Undo brings back what a plugin deleted is not known, and the screen does not promise it.
- **The lasso box.** `getLassoRect` is read for the first time; its unit is assumed to be page pixels.
- **Own panels.** The plugin finds its panels from the points of their lines. A moved panel is expected to be found at its new place.
- **Tags.** `userData` is written from the first version and read back for Replace, Split and Clear. A tag survived a restart in other plugins, but not yet in this one.
- **Layer choice.** The lowest free id of 1 to 3 is chosen before `insertLayer`.
- **The picture of the page.** The picker shows a picture made by the device's PNG call, and shows it from a file address. No the owner plugin has shown such a picture before. If it does not show, the panels are outlined on white.
- **The tap.** A tap's screen position is turned into a page point through the picture's scale. No the owner plugin has read a tap position on a device before.
- **One main page ([[FEAT-0004-One-Main-Page-With-Split-And-Merge]]).** Draw puts in white straight lines (pen colour 254) with this plugin's tag, and runs every planned clear after a recount. Neither has run on a Supernote. Draw still ends with `reloadFile`, so it empties the note's undo list until [[FEAT-0003-Undo-A-Drawing-With-One-Tap]] is built. Draw also deletes this plugin's own old border lines when a panel it drew is split or merged, only after the new lines are found on the page by a read-back that is retried up to four times; that delete and the read-back have not run on a Supernote either ([[TASK-0020-Own-Panels-Are-Redrawn-Not-Covered-With-White-Marks]]). Whether a white mark hides the old border fully is [[RISK-0003-White-Marks-May-Leave-Part-Of-An-Old-Border-Showing]].
- **Grey borders ([[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]]), version 0.0.12.** Draw can now put in border lines of pen colour 157 (dark grey) and 201 (light grey). The plugin docs list these codes, but no grey line from this plugin has been on a Supernote. Light grey may be faint on the e-ink screen. The panel finder treats any tagged line that is not white as a wall, and Draw finds its own lines by tag and ends, so grey lines should be found again on reopening; that has not been shown on the tablet.
- **Undo a drawing ([[FEAT-0003-Undo-A-Drawing-With-One-Tap]]), active work since 2026-12-20.** Not built yet. When it is, a Draw rests on ten SDK calls this plugin has not used: `convertElement2Sticker`, `insertSticker`, `getLassoRect` in a new role, `resizeLassoRect`, `setLassoBoxState`, `lassoElements`, `getLassoElements`, `deleteLassoElements`, `modifyLayers`, and `getPluginDirPath` for a sticker file. The tablet refuses a sticker whose elements name any layer but the main one (supernote-plugins-common REF-0004, "The sticker file"). A lasso round old lines can also catch the user's strokes on the same layer, so a split or merge would delete by lasso only when the lasso holds exactly the old lines. The sibling plugins built this way, but none of their tablet checks has been walked, so it is unproven on the tablet. Two hazards are particular to Comic Panels: a sticker that is resized shrinks its lines by about 2 %, pen width too, which moves white marks off the borders they cover; and the white marks must stay under the black lines inside the sticker, which the tablet has not shown either.

## Mitigation
- Every device call logs its answer and its time with the prefix `CPTIME`.
- Replace and Split remove only `cp` tagged lines, after the new ones are found whole on the page. Draw does the same for a split or merge of a panel this plugin drew: it finds each old line by tag and ends, inserts, reloads, reads back, and deletes by the numbers of that read only when every new line is found; otherwise it deletes nothing and says the old lines were left.
- Clear never removes tagged lines of this plugin, white strokes, pictures, text, headings or links, and keeps strokes across the border unless asked.
- The device check ([[TST-0002-Comic-Panels-On-Device]]) is run on a copy of a note.
- The picture and each tap are logged with the prefix `CPTIME`.
- Draw changes nothing when a recount differs from what the main page showed or when an old line is not where the plan saw it. Split and Merge delete only this plugin's own tagged lines; borders of the template and of the user's drawing are never deleted, only covered with white.
- Grey borders: the owner splits one panel in dark grey and another in light grey on a copy of a note, then reopens the plugin and splits and merges them ([[TASK-0029-Border-Colour-Picks-Black-Dark-Grey-Or-Light-Grey]], [[TST-0006-One-Main-Page-On-Device]]).
- The undo feature keeps today's route as its fallback, and its device check is [[TST-0005-Undo-A-Drawing-On-Device]].

## Triggers
- A line of the user's is gone after Clear and the screen did not name it.
- A panel's own border is gone after Replace, Split or Clear, or an old line of this plugin is still under the new ones after a Draw.
- A line of the user's is gone after a split or merge.
- A split leaves a panel with fewer than four lines.
- The picture does not show, or a tap picks a panel other than the one under it.
- A grey panel is not found again after reopening, or its lines are too faint to see on the tablet.
- After a draw with the undo feature, a stroke of the user's is gone, or undo is still greyed out.

## State on 2026-12-30
The title and the description are from 2026-12-17. Device calls, Draw and Clear have since run on the owner's Manta (reported 2026-12-28: Clear took the drawings away). The risk stays open because its triggers, above all a lost stroke, can still happen.
