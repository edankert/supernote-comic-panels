/**
 * The one backup of a note (TASK-0194) and the row "Backup" of the working page that puts it back as a new note (TASK-0195,
 * TASK-0212):
 * its file names, what the file beside it says, the name of the new note and the words. It has no device calls.
 * @format
 */

/** The backup in the plugin's folder, under an ending the Supernote does not list. */
export const BACKUP_FILE = 'note-backup.bak';
/** What `FileBytesModule.copyNote` writes beside it: the name of the backup with ".json". */
export const BACKUP_INFO_FILE = 'note-backup.json';

export type Backup = {
  /** The path of the note it is a copy of. */
  note: string;
  /** When the copy was made, as `Date.toISOString` gives it. */
  date: string;
  /** The size of the note then, in bytes. */
  size: number;
};

/** What the file beside the backup says, or null when it does not say all of it. */
export function backupOf(text: string): Backup | null {
  try {
    const v = JSON.parse(text) as Partial<Backup> | null;
    return v && typeof v.note === 'string' && v.note.includes('/') && typeof v.date === 'string' && !Number.isNaN(Date.parse(v.date)) && typeof v.size === 'number' && v.size > 0
      ? {note: v.note, date: v.date, size: v.size}
      : null;
  } catch {
    return null;
  }
}

export const folderOf = (path: string): string => path.slice(0, path.lastIndexOf('/'));

/** The name of a note as the Supernote shows it. */
export const noteName = (path: string): string => path.slice(path.lastIndexOf('/') + 1).replace(/\.note$/i, '');

/** The path of the new note, the `n`th try from 1: "Comic backup.note", then "Comic backup 2.note". */
export const newNotePath = (note: string, n: number): string => folderOf(note) + '/' + noteName(note) + ' backup' + (n > 1 ? ' ' + n : '') + '.note';

const two = (n: number): string => (n < 10 ? '0' : '') + n;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The day and time of the backup, in the time of the tablet: "31 Dec, 14:05". */
export function backupDate(date: string): string {
  const d = new Date(date);
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + two(d.getHours()) + ':' + two(d.getMinutes());
}

export const BACKUP_ROW = 'Backup';
/** The word at the right of the row, which the tap does. */
export const BACKUP_ACTION = 'Restore';
/** The sentence of the row while there is no backup. */
export const BACKUP_NONE = 'None yet';

/** The sentence of the row, in two parts: a long note name is cut, and the day and time stay in sight. */
export const backupSentence = (b: Backup): {cut: string; kept: string} => ({cut: noteName(b.note), kept: ', ' + backupDate(b.date)});

export const COPYING_BACKUP_TEXT = 'Copying the backup…';
export const backupDoneText = (path: string): string => `The backup is now the note "${noteName(path)}".`;
export const BACKUP_NO_FOLDER_TEXT = 'The folder of that note is gone, so nothing was copied.';
export const BACKUP_NO_ROOM_TEXT = 'There is no room for the copy, so nothing was copied.';
export const BACKUP_FAILED_TEXT = 'The backup could not be copied.';
