---
type: "[[task]]"
id: TASK-0195
title: "Page set-up puts the backup back as a new note"
status: done
phase:
owner: agent:claude
created: 2026-12-31
updated: "2027-01-01"
source: ["Card 1c5bf24aa692, 2026-12-31, accepted; the answer is in TASK-0194 under \"Decision record\""]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: ["[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]"]
blocks: []
related: ["[[RISK-0018-Writing-The-Note-File-Can-Damage-A-Note]]"]
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Page set-up puts the backup back as a new note

Page set-up gets a row "Backup" while there is a backup of a note (TASK-0194). A tap puts the backup beside its note as a new note. Three questions came with the decision: whether every note has a backup, what happens after a switch to another note and back, and what happens when the note file changes in the meantime. So the row answers it: one backup, of the last note "Update this page" was used in, as that note was before that Draw.

## Definition of Done
- [x] The row shows only when a backup exists and names the note, the date and time, also when another note is open. Evidence: `__tests__/backup.test.ts`, "Page set-up with a backup" in `__tests__/screen.test.tsx`.
- [x] A tap adds a new note "<name> backup.note", with a number when taken, in the note's folder. It changes no file, opens nothing and keeps the backup. Evidence: `backup.test.ts` and `NoteAppendTest.kt` (`copiesTheOtherWayOnlyToANameThatIsFree`).
- [x] A folder that is gone, no room and another failure each get one short sentence in the band; success names the new note. Evidence: `backup.test.ts`.
- [x] A backup whose size is not what the file beside it says is not offered, and the log says why. Evidence: `backup.test.ts`.
- [x] Page set-up with the row works in the six window sizes of REF-0009. Evidence: the six cases in `screen.test.tsx`.
- [x] (2027-01-01, 1.0.11, step 17: passed, the new note is there and opens; the log has "copied 20316765 bytes to a new note, 290 ms". What the same `FILE_ID` does to cloud sync and links was not tried.) Tried on the Manta: whether the Supernote lists the new note by itself, and opens it; whether it matters that it has the same `FILE_ID` as the old one (also for cloud sync and links).

## Outcome
Built on 2026-12-31 and tested on the Mac only. The words and names are in `src/backup.ts`, the device calls in `src/supernote-backup.ts`, and the row in `src/PageSetUp.tsx`. With `replace` false, `NoteAppend.copy` now takes a working file name that was free, so that no file of the user's is removed.

**Found on the Manta, 2027-01-01 09:52 (1.0.10):** the copy was made and had its name ("… backup.note", whole), but the band said "The backup could not be copied." `NoteAppend.copy` deleted its working file at the end, also after that file had got its new name. Among the user's files the Supernote refuses a delete without the permission `FILE:DELETE`, also of a file that is no longer there, and that looked like a failed copy. Now it deletes only after a copy that failed, and where that is refused it empties the file. Test: `aRefusedDeleteDoesNotMakeAGoodCopyAFailure`. In the next version.

## Handoff (2027-01-01, 09:56)

- **Done:** the false "could not be copied" is repaired and tested on the Mac (0c98ba5). Not on the tablet yet.
- **Found in step 13:** see [[TASK-0215-Every-Built-In-Background-Is-Read-As-Itself]].
- **Next:** The owner opens the note "… backup" on the Manta (step 17 of the walk of 1.0.10) and does steps 9 to 18. Then the next version is built with every repair, installed after the owner's yes, and "Restore" is tried again: the band must name the new note.
- **Set aside:** asking for the permission to delete, since a good copy needs no delete.

## Notes
Nothing in supernote-plugins-common REF-0004, REF-0011 or REF-0019 says whether the Supernote lists a file that a plugin puts in the Note folder. REF-0011 says that whether `FILE_ID` stays the same in a renamed or copied note was not tried. This copy has the same bytes, so the same `FILE_ID`.

The help page got no sentence: the two topics that name Page set-up have five steps each, which is the most a topic holds.

**2027-01-01:** every box above is ticked and step 14 of [[TST-0014-Sideways-And-Landscape-Notes-On-Device]] has its answer. That check is settled (`partial` in the release ledger), so this task is done.
