/**
 * The row "Backup" (TASK-0195): the words and names of src/backup.ts, and the device calls of src/supernote-backup.ts
 * against stand-ins for the file module and FileUtils.
 * @format
 */

import {NativeModules} from 'react-native';
import {BACKUP_FAILED_TEXT, BACKUP_NO_FOLDER_TEXT, BACKUP_NO_ROOM_TEXT, backupDate, backupOf, backupSentence, newNotePath} from '../src/backup';
import {putBackupBack, readBackup} from '../src/supernote-backup';

const mockFiles = new Map<string, string>();
const mockFolders = new Set<string>();
const mockLog: string[] = [];

jest.mock('sn-plugin-lib', () => ({
  FileUtils: {exists: async (path: string) => mockFiles.has(path) || mockFolders.has(path)},
  PluginManager: {getPluginDirPath: async () => '/data/plugin/'},
}));
jest.mock('../src/supernote', () => ({templateDevice: {permit: async () => true}}));

const NOTE = '/storage/emulated/0/Note/Bücher/Comic.note';
const INFO = {note: NOTE, page: 3, date: '2026-12-31T13:05:00.000Z', size: 6};
/** The bytes of a text, one character for each. */
const utf8 = (text: string) => unescape(encodeURIComponent(text));
let failure: string | null = null;

beforeEach(() => {
  mockFiles.clear();
  mockFolders.clear();
  mockLog.length = 0;
  failure = null;
  mockFolders.add('/storage/emulated/0/Note/Bücher');
  mockFiles.set('/data/plugin/note-backup.json', utf8(JSON.stringify(INFO)));
  mockFiles.set('/data/plugin/note-backup.bak', 'backup');
  jest.spyOn(console, 'log').mockImplementation(line => void mockLog.push(String(line)));
  (NativeModules as Record<string, unknown>).ComicPanelsFileBytes = {
    fileSize: async (path: string) => {
      const held = mockFiles.get(path);
      if (held === undefined) {
        throw new Error('there is no file');
      }
      return held.length;
    },
    readRange: async (path: string, start: number, length: number) => btoa(mockFiles.get(path)!.slice(start, start + length)),
    copyNote: async (from: string, to: string, replace: boolean) => {
      if (failure !== null) {
        throw new Error(failure);
      }
      if (!replace && mockFiles.has(to)) {
        return false;
      }
      mockFiles.set(to, mockFiles.get(from)!);
      return true;
    },
  };
});

it('reads the backup, also of a note whose path is not ASCII', async () => {
  expect(await readBackup()).toEqual({note: NOTE, date: INFO.date, size: 6});
});

it('does not offer a backup whose size is not what the file beside it says, and logs why', async () => {
  mockFiles.set('/data/plugin/note-backup.bak', 'back');
  expect(await readBackup()).toBeNull();
  expect(mockLog.join(' ')).toContain('the backup is 4 bytes and should be 6');
});

it('offers nothing without a backup, or with a file beside it that does not say all', async () => {
  mockFiles.delete('/data/plugin/note-backup.json');
  expect(await readBackup()).toBeNull();
  expect(backupOf('{"note":"/a/b.note","size":6}')).toBeNull();
  expect(backupOf('{')).toBeNull();
});

it('puts it beside the note under a new name, touches nothing that is there, and keeps the backup', async () => {
  const first = '/storage/emulated/0/Note/Bücher/Comic backup.note';
  mockFiles.set(NOTE, 'the note now');
  mockFiles.set(first, 'another file');
  expect(await putBackupBack(INFO)).toBe('The backup is now the note "Comic backup 2".');
  expect(mockFiles.get(NOTE)).toBe('the note now');
  expect(mockFiles.get(first)).toBe('another file');
  expect(mockFiles.get('/storage/emulated/0/Note/Bücher/Comic backup 2.note')).toBe('backup');
  expect(mockFiles.get('/data/plugin/note-backup.bak')).toBe('backup');
});

it('says when the folder is gone, when there is no room and when the copy fails otherwise', async () => {
  failure = 'write failed: ENOSPC (No space left on device)';
  expect(await putBackupBack(INFO)).toBe(BACKUP_NO_ROOM_TEXT);
  failure = 'something';
  expect(await putBackupBack(INFO)).toBe(BACKUP_FAILED_TEXT);
  mockFolders.clear();
  expect(await putBackupBack(INFO)).toBe(BACKUP_NO_FOLDER_TEXT);
});

it('names the note, the day and the time', () => {
  expect(backupDate('2026-12-31T13:05:00.000Z')).toMatch(/^31 Dec, \d\d:05$/);
  // The name of the note, which may be cut, and then the day and the time, which stay (TASK-0212).
  expect(backupSentence(INFO)).toEqual({cut: 'Comic', kept: ', ' + backupDate(INFO.date)});
  expect(newNotePath(NOTE, 1)).toBe('/storage/emulated/0/Note/Bücher/Comic backup.note');
});
