---
type: "[[risk]]"
id: RISK-0018
title: "Writing the note file can damage a note"
status: open
owner: user:owner
created: 2026-12-31
updated: 2027-01-01
source: ["Risk scan of TASK-0194, 2026-12-31"]
likelihood: low
impact: high
mitigation: ["[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]"]
related: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]", "[[RISK-0016-The-Sticker-File-Format-Can-Change]]"]
---

# Writing the note file can damage a note

## Description
Draw with "Template", and "Replace" with "Layer", add a new background at the end of the user's note file. A wrong or half-written end can make the whole note unreadable, not only the open page. The format is not documented, and an update of the Supernote can change it.

It worked twice on one Manta, on a small note Event Probe had made (2026-12-31). Since then, on 2027-01-01 with 1.0.11, Draw with "Template" was tried on upright and landscape notes, and a note of 20 MB was copied back from its backup ([[TASK-0195-Page-Set-Up-Puts-The-Backup-Back-As-A-New-Note]]). Not seen: cloud sync, an A5 X or a Nomad, and a note the app saves by itself at the same moment.

## Mitigation
- The note file is copied to the plugin's folder before every write. One backup is kept, of the last note whose background Draw changed (decided 2026-12-31: a backup each time). When the copy fails, nothing is written. The row "Backup" on the working page puts it beside its note as a new note ([[TASK-0195-Page-Set-Up-Puts-The-Backup-Back-As-A-New-Note]]); on a Manta the new note was there and opened (1.0.11, 2027-01-01).
- The plugin only adds bytes, and only when the file still has the length and the end it read just before.
- It writes into a file of the version it knows, or of another version when the way to the page's background can be followed (`src/note-background.ts`), and refuses the file when a part of that way is missing.
- Before the reload it reads the added part back and cuts it off when it is wrong.
- The old length is kept in `run.json` while the bytes are added, so a write broken off by a crash or an empty battery is cut back at the next opening.
- Lines are deleted only after the Supernote names the new picture for the page. Items and page pictures are no longer compared (decided 2026-12-31, because not all of those checks are needed): nothing is copied, so there is nothing to compare.

## Triggers
- A note does not open after a Draw with "Update this page".
- The device log says that the added bytes were not read back, or that the file was not as it was read.
- A firmware update gives note files another version than `noteSN_FILE_VER_20260016`.
- Cloud sync makes a second copy of a note after such a Draw.
