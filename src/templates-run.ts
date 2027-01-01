/**
 * The saved templates of MyStyle/Comic Panels (TASK-0122): the list, Rename, Delete and "add a page with this template".
 * The device is passed in (`templateFilesDevice` in supernote.ts is the real one), so __tests__/templatesRun.test.ts runs
 * every path on a stand-in. Delete and Rename reach only .png files directly in that folder. A file is never written over,
 * and a page is never removed.
 */
import {ADD_TEMPLATE_PAGE_QUESTION, ADD_WORD, DELETE_WORD, deleteTemplatesQuestion} from './plan';
import {TEMPLATE_FOLDER, cleanTemplateName, freeTemplateName, templatePicturePath} from './template';

/** How long a page takes to show after reloadFile (REF-0011). */
export const ADD_PAGE_WAIT_MS = 1500;

/** One saved template: its file and name, and when the file last changed, or null when the device did not say. */
export type TemplateFile = {path: string; name: string; modified: number | null};

export interface TemplateFilesDevice {
  /** The Supernote's own dialog. True only for the word at the right. */
  ask(question: string, yes: string): Promise<boolean>;
  /** The permissions to read and write files. */
  permit(): Promise<boolean>;
  /** The permission to delete a file outside the plugin's folder. Without it the Supernote closes the plugin on a delete. */
  permitDelete(): Promise<boolean>;
  exists(path: string): Promise<boolean | null>;
  /** The files of a folder, or null. */
  listFiles(folder: string): Promise<string[] | null>;
  /** When each file last changed, or null for one that cannot be read. */
  modified(paths: string[]): Promise<(number | null)[]>;
  fileMd5(path: string): Promise<string | null>;
  copyFile(from: string, to: string): Promise<boolean>;
  /** Deletes a template; refuses any path that is not one. True only when the file is gone. */
  deleteTemplateFile(path: string): Promise<boolean>;
  saveNote(): Promise<boolean>;
  pageCount(notePath: string): Promise<number | null>;
  insertPage(notePath: string, page: number, template: string): Promise<boolean>;
  /** The size of a page, or null. Asked only after a page was added to a landscape note. */
  pageSize(notePath: string, page: number): Promise<{width: number; height: number} | null>;
  reload(): Promise<boolean>;
  wait(ms: number): Promise<void>;
  log(text: string): void;
}

const fileNameOf = (path: string): string => String(path).split('/').pop() ?? '';
const nameOf = (path: string): string => fileNameOf(path).replace(/\.png$/i, '');

/** True for a .png file directly in the templates folder. */
export function isTemplateFile(path: string): boolean {
  if (!path.startsWith(TEMPLATE_FOLDER + '/')) {
    return false;
  }
  const rest = path.slice(TEMPLATE_FOLDER.length + 1);
  return !rest.includes('/') && /\.png$/i.test(rest) && rest.length > 4;
}

/** The saved templates, newest first, and by name where the device gives no time. Null when the folder cannot be read. */
export async function listTemplates(dev: TemplateFilesDevice): Promise<TemplateFile[] | null> {
  const there = await dev.exists(TEMPLATE_FOLDER);
  if (there === false) {
    return [];
  }
  const listed = await dev.listFiles(TEMPLATE_FOLDER);
  if (!listed) {
    return null;
  }
  const paths = listed.filter(isTemplateFile);
  const times = paths.length > 0 ? await dev.modified(paths) : [];
  return paths
    .map((path, i): TemplateFile => ({path, name: nameOf(path), modified: times[i] ?? null}))
    .sort((a, b) => (b.modified ?? 0) - (a.modified ?? 0) || a.name.localeCompare(b.name));
}

export type DeleteResult = {outcome: 'done' | 'no' | 'not-allowed'; failed: string[]};

/** Asks first, then deletes the ticked files. A file that is no template is refused. */
export async function deleteTemplates(dev: TemplateFilesDevice, paths: string[]): Promise<DeleteResult> {
  if (paths.length === 0 || !(await dev.ask(deleteTemplatesQuestion(paths.map(nameOf)), DELETE_WORD))) {
    return {outcome: 'no', failed: []};
  }
  if (!(await dev.permitDelete())) {
    return {outcome: 'not-allowed', failed: []};
  }
  const failed: string[] = [];
  for (const path of paths) {
    if (!isTemplateFile(path)) {
      failed.push(fileNameOf(path));
    } else if (!(await dev.deleteTemplateFile(path))) {
      failed.push(nameOf(path));
    }
  }
  return {outcome: 'done', failed};
}

export type RenameResult =
  | {outcome: 'done'; name: string}
  | {outcome: 'not-allowed'}
  /** `left`: the name of a copy that did not read the same and may be left behind. */
  | {outcome: 'failed'; left?: string};

/**
 * Copies the file to the new name, or the next free one, checks the copy and only then deletes the old file. The library
 * has a rename call, which was never tried on a Supernote; copy, MD5 and delete were. A copy that does not read the same is
 * deleted again: a read right before showed no file of that name, so it is this copy and never a file of the user.
 */
export async function renameTemplate(dev: TemplateFilesDevice, path: string, typed: string): Promise<RenameResult> {
  if (!isTemplateFile(path)) {
    return {outcome: 'failed'};
  }
  const wanted = cleanTemplateName(typed);
  if (wanted === nameOf(path)) {
    return {outcome: 'done', name: wanted};
  }
  if (!(await dev.permitDelete())) {
    return {outcome: 'not-allowed'};
  }
  const listed = await dev.listFiles(TEMPLATE_FOLDER);
  if (!listed) {
    return {outcome: 'failed'};
  }
  const name = freeTemplateName(wanted, listed.map(fileNameOf));
  const to = templatePicturePath(name, true, '');
  if ((await dev.exists(to)) !== false) {
    return {outcome: 'failed'};
  }
  const md5 = await dev.fileMd5(path);
  const copied = await dev.copyFile(path, to);
  if (!copied || md5 === null || (await dev.fileMd5(to)) !== md5) {
    return (await dev.exists(to)) === false || (await dev.deleteTemplateFile(to)) ? {outcome: 'failed'} : {outcome: 'failed', left: name};
  }
  if (!(await dev.deleteTemplateFile(path))) {
    return {outcome: 'failed', left: name};
  }
  return {outcome: 'done', name};
}

/**
 * Deletes the part of a picture a failed save left in the folder, and answers true when it is gone. Called only for the
 * file the save itself was writing, under a name that no file had right before.
 */
export async function deleteHalfSaved(dev: TemplateFilesDevice, name: string): Promise<boolean> {
  const path = templatePicturePath(name, true, '');
  return isTemplateFile(path) && (await dev.permitDelete()) && (await dev.deleteTemplateFile(path));
}

export type AddPageResult = {outcome: 'added'; page: number} | {outcome: 'no' | 'not-allowed' | 'not-saved' | 'failed'};

/**
 * Adds a page with this template after the open one, only after a yes. The note is saved first, the page count is read
 * before and after, and the note is reloaded. The open page stays open and no page is ever removed. `page` is the new
 * page's number as the user counts, from 1.
 */
export async function addTemplatePage(dev: TemplateFilesDevice, open: {filePath: string; page: number; size?: {width: number; height: number}}, template: string): Promise<AddPageResult> {
  if (!isTemplateFile(template) || !(await dev.ask(ADD_TEMPLATE_PAGE_QUESTION, ADD_WORD))) {
    return {outcome: 'no'};
  }
  if (!(await dev.permit())) {
    return {outcome: 'not-allowed'};
  }
  if (!(await dev.saveNote())) {
    return {outcome: 'not-saved'};
  }
  const before = await dev.pageCount(open.filePath);
  if (before === null) {
    return {outcome: 'failed'};
  }
  await dev.insertPage(open.filePath, open.page + 1, template);
  if ((await dev.pageCount(open.filePath)) !== before + 1) {
    return {outcome: 'failed'};
  }
  // Which size and direction the Supernote gives a page from a template on a landscape page, a template saved upright
  // included, was never seen: the log says it (TASK-0185, RISK-0017). Nothing is removed here whatever it says.
  if (open.size && open.size.width > open.size.height) {
    const made = await dev.pageSize(open.filePath, open.page + 1);
    dev.log('page added with ' + template + ': the open page is ' + open.size.width + ' x ' + open.size.height + ', the new page ' + (made ? made.width + ' x ' + made.height : 'not known'));
  }
  await dev.reload();
  await dev.wait(ADD_PAGE_WAIT_MS);
  return {outcome: 'added', page: open.page + 2};
}
