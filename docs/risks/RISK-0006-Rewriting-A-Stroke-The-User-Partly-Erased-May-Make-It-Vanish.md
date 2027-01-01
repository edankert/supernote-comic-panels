---
type: "[[risk]]"
id: RISK-0006
title: "Rewriting a stroke the user partly erased may make it vanish"
status: open
owner: user:owner
created: 2026-12-21
updated: 2026-12-30
source: ["supernote-event-probe TST-0014, run of Way G2, 2026-12-21 (Event Probe 0.0.22 on an A5 X2): both pieces of the cut were gone", "supernote-plugins-common REF-0004, \"Cutting or trimming a stroke\"", "supernote-plugins-common REF-0016", "Cockpit card e33864f68f26, 2026-12-22, on changing Draw to keep the hidden strokes before 0.0.16 was walked: the other call is measured on the tablet and Draw changes at once, so the walk covers a changed Draw"]
likelihood: medium
impact: high
mitigation: ["[[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]]", "[[TASK-0069-Draw-Keeps-The-Hidden-Strokes]]", "[[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]]", "[[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]", "[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]", "[[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]", "[[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]"]
related: ["[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]", "[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]", "[[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]"]
---

# Rewriting a stroke the user partly erased may make it vanish

## Description
A stroke the user has partly erased can disappear from the page when a plugin writes it back. Today no part of Comic Panels writes a user's stroke back: Clear deletes whole strokes, and every other change is to this plugin's own lines. The risk comes with the clean-up press ([[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]), which cuts the user's strokes at the panel borders, with the choice "Cut" planned for Clear ([[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]), and with any later change that moves or copies the user's strokes.

What was seen (supernote-event-probe TST-0014, 2026-12-21). When the Supernote's eraser cuts a stroke, the pieces it leaves have no points, only an outline (`contoursSrc`). The probe halved the outline of such pieces in place with `setRange` and sent them with `modifyElements`. Both erased strokes vanished from the page; the strokes that had not been erased were untouched. Read back, the pieces were still in the note under their own numbers, but with no outline left. The Supernote draws a stroke a plugin writes from its points, and these have none.

A copy of such a piece inserted by the probe was stored but not drawn. Not tried: moving it to another layer.

A partly erased stroke has no points of its own to cut at a border. Since 2026-12-22 there is a way round this: the whole stroke is still hidden in the note file, and a plugin can rebuild the visible part from it as a normal stroke and cut that (supernote-plugins-common REF-0016). Nothing in Comic Panels does this yet; it is planned as [[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]. Until [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]] is built, the clean-up leaves such a stroke or deletes it whole.

**Draw can take that way back for good (version 0.0.16).** When Draw cannot use the sticker and has new lines to put in, it uses `insertElements` and a reload (`src/supernote.ts:984`). That removes every hidden whole stroke of the page, also far from the new lines (supernote-event-probe TST-0016, page 5). It happens when a clear is planned, when the old lines lie on another layer than the new ones or on several, when the lasso cannot hold them without a neighbour, and when the Supernote refuses the sticker. The page looks the same, so nobody notices. The parts can then only be estimated. Whether Draw's `deleteElements` does the same is not known.

**The way round rests on a file layout Supernote does not document.** An update of the Supernote can change it. Then no stroke can be rebuilt.

Found in the code on 2026-12-22: "Clear" does not delete partly erased strokes. It finds no points, counts them as unreadable and skips them without a message (`src/clear.ts:234`).

## Mitigation
- [[TASK-0068-Measure-Which-Calls-Keep-The-Hidden-Strokes]] measures which calls keep the hidden strokes, and [[TASK-0069-Draw-Keeps-The-Hidden-Strokes]] makes Draw use them. Until that is installed, work on a copy of a note with partly erased strokes when Draw also clears.
- New strokes are found on the page before the old parts are deleted ([[TASK-0071-Device-Steps-That-Rebuild-A-Partly-Erased-Stroke]]). Cut on the Clear page does the same for whole strokes ([[TASK-0093-Clear-Drawing-Cuts-Strokes-At-The-Panel-Border]]).
- The shared code reads the version of the note file. With any layout other than `noteSN_FILE_VER_20260016` the strokes are left alone and counted ([[TASK-0070-Take-The-Shared-Code-That-Reads-The-Note-File]]).
- Before the clean-up or any other change rewrites a user's stroke, find the partly erased ones and leave them alone: a pen stroke whose `points` list is empty (the library's `size()` answers -1, the native size 0) while `contoursSrc` is not empty. The plan should say how many it left, so the user can erase or delete them by hand.
- Deleting a partly erased stroke whole stays allowed where the user asked for the stroke to go (Clear, or a stroke lying wholly outside the panels); a deleted stroke is meant to disappear.
- [[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]] builds the two rules above into the clean-up and counts the strokes it leaves; [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]] reports the count in the box over the note. The plan has no picture to mark them on, so they are counted, not marked.
- **"Update this page" copies partly erased strokes with a sticker since 0.0.46** ([[TASK-0114-Update-This-Page-Carries-The-Drawing-With-Stickers]]). A sticker made from a lasso selection holds them exactly: supernote-event-probe TST-0023 copied 577 strokes, and their outlines read back the same. Writing such a stroke with an insert call still loses its ink (TST-0014, Way G1), so the plugin never does that. A partly erased stroke on a panel layer is copied like any other drawing and stays on its layer (the owner's first point of 2026-12-28). Only a template saved by name with that layer ticked takes it into a picture. Before the old page is removed, every outline is compared, and pictures of both pages are compared pixel by pixel. This had not run on a Supernote when it was written; on 2026-12-29, 0.0.51 and later, "Template" replaced pages with drawing on the owner's Manta, but no result for a partly erased stroke is recorded.
- Start again refuses nothing for such a stroke: it is copied to the new page, which only leaves the old background out.

## Triggers
- The note file holds fewer hidden strokes after a Draw than before it.
- A Supernote update is installed, or the plugin says it does not know the layout of the note file.
- After a clean-up or a cut, a stroke the user had erased part of is missing from the page.
- A read-back finds a user's stroke with an empty outline that had one before.
