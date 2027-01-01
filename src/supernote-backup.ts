/**
 * The device calls of the row "Backup" on Page set-up (TASK-0195): reading what the backup is, and putting it beside its
 * note as a new note. Nothing here writes over a file or changes one, and the backup stays.
 * @format
 */

import {NativeModules} from 'react-native';
import {FileUtils, PluginManager} from 'sn-plugin-lib';
import {BACKUP_FAILED_TEXT, BACKUP_FILE, BACKUP_INFO_FILE, BACKUP_NO_FOLDER_TEXT, BACKUP_NO_ROOM_TEXT, backupDoneText, backupOf, folderOf, newNotePath, type Backup} from './backup';
import {templateDevice} from './supernote';

type FileBytes = {
  fileSize(path: string): Promise<number>;
  readRange(path: string, start: number, length: number): Promise<string>;
  copyNote(from: string, to: string, replace: boolean, info: string): Promise<boolean>;
};
const fileBytes = (): FileBytes | null => ((NativeModules as Record<string, unknown>).ComicPanelsFileBytes as FileBytes | undefined) ?? null;

/** How many names are tried for the new note. */
const NAMES = 99;

const say = (text: string): void => console.log('CPTIME backup: ' + text);
const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function ownFolder(): Promise<string | null> {
  const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
  return dir ? dir.replace(/\/+$/, '') : null;
}

const sizeOf = (mod: FileBytes, path: string): Promise<number | null> => mod.fileSize(path).catch(() => null);

/** The text of a small UTF-8 file. */
async function textOf(mod: FileBytes, path: string): Promise<string | null> {
  const size = await sizeOf(mod, path);
  if (size === null || size > 4096) {
    return null;
  }
  const binary = atob(await mod.readRange(path, 0, size));
  return decodeURIComponent(Array.from(binary, c => '%' + (c.charCodeAt(0) < 16 ? '0' : '') + c.charCodeAt(0).toString(16)).join(''));
}

/** The backup there is, or null: none, or one whose size is not what the file beside it says. Never throws. */
export async function readBackup(): Promise<Backup | null> {
  const mod = fileBytes();
  if (!mod) {
    return null;
  }
  try {
    const dir = await ownFolder();
    const text = dir === null ? null : await textOf(mod, dir + '/' + BACKUP_INFO_FILE);
    const backup = text === null ? null : backupOf(text);
    if (dir === null || !backup) {
      say(text === null ? 'there is none' : 'the file beside it could not be read');
      return null;
    }
    const size = await sizeOf(mod, dir + '/' + BACKUP_FILE);
    if (size !== backup.size) {
      say('not offered: the backup is ' + size + ' bytes and should be ' + backup.size);
      return null;
    }
    return backup;
  } catch (e) {
    say('not read: ' + messageOf(e));
    return null;
  }
}

/** Puts the backup beside its note as a new note, and answers what the band then says. Never throws. */
export async function putBackupBack(backup: Backup): Promise<string> {
  const mod = fileBytes();
  try {
    const dir = await ownFolder();
    if (!mod || dir === null || !(await templateDevice.permit())) {
      return BACKUP_FAILED_TEXT;
    }
    if ((await FileUtils.exists(folderOf(backup.note))) !== true) {
      say('the folder of the note is gone');
      return BACKUP_NO_FOLDER_TEXT;
    }
    const from = dir + '/' + BACKUP_FILE;
    if ((await sizeOf(mod, from)) !== backup.size) {
      say('the backup changed since the row was shown');
      return BACKUP_FAILED_TEXT;
    }
    for (let n = 1; n <= NAMES; n++) {
      const to = newNotePath(backup.note, n);
      if ((await FileUtils.exists(to)) === true) {
        continue;
      }
      const t = Date.now();
      if ((await mod.copyNote(from, to, false, '')) === true) {
        say('copied ' + backup.size + ' bytes to a new note, ' + (Date.now() - t) + ' ms');
        return backupDoneText(to);
      }
    }
    say('no name was free');
    return BACKUP_FAILED_TEXT;
  } catch (e) {
    say('not copied: ' + messageOf(e));
    return /ENOSPC|No space/i.test(messageOf(e)) ? BACKUP_NO_ROOM_TEXT : BACKUP_FAILED_TEXT;
  }
}
