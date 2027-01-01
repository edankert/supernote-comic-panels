/**
 * The saved templates of MyStyle/Comic Panels (TASK-0122): listing them, renaming, deleting and adding a page with one,
 * against a stand-in Supernote.
 * @format
 */

import {addTemplatePage, deleteHalfSaved, deleteTemplates, isTemplateFile, listTemplates, renameTemplate, type TemplateFilesDevice} from '../src/templates-run';

const FOLDER = '/storage/emulated/0/MyStyle/Comic Panels';
const NOTE = '/storage/emulated/0/Note/Comic.note';
const path = (name: string) => FOLDER + '/' + name + '.png';

class StandIn implements TemplateFilesDevice {
  files = new Map<string, {md5: string; modified: number | null}>([
    [path('Old'), {md5: 'a', modified: 1}],
    [path('New one'), {md5: 'b', modified: 3}],
    [path('Middle'), {md5: 'c', modified: 2}],
    [FOLDER + '/notes.txt', {md5: 'd', modified: 9}],
  ]);
  folder = true;
  calls: string[] = [];
  answer = true;
  allowed = true;
  pages = 2;
  fails = new Set<string>();
  questions: string[] = [];

  private call(text: string): boolean {
    this.calls.push(text);
    return !this.fails.has(text.split(' ')[0]);
  }
  ask = async (question: string, _yes: string) => {
    this.questions.push(question);
    return this.answer;
  };
  permitDelete = async () => this.call('permitDelete') && this.allowed;
  permit = async () => this.call('permit');
  /** What getPageSize answers for the page added. */
  addedSize: {width: number; height: number} | null = {width: 2560, height: 1920};
  logs: string[] = [];
  pageSize = async (_path: string, page: number) => (this.call('pageSize ' + page) ? this.addedSize : null);
  exists = async (p: string) => (p === FOLDER ? this.folder : this.files.has(p));
  listFiles = async (_f: string) => (this.call('listFiles') ? [...this.files.keys()] : null);
  modified = async (paths: string[]) => paths.map(p => this.files.get(p)?.modified ?? null);
  fileMd5 = async (p: string) => this.files.get(p)?.md5 ?? null;
  copyFile = async (from: string, to: string) => {
    if (!this.call('copyFile ' + from + ' -> ' + to)) {
      return false;
    }
    this.files.set(to, {...this.files.get(from)!});
    return true;
  };
  deleteTemplateFile = async (p: string) => {
    if (!this.call('delete ' + p)) {
      return false;
    }
    this.files.delete(p);
    return true;
  };
  saveNote = async () => this.call('saveNote');
  pageCount = async () => (this.call('pageCount') ? this.pages : null);
  insertPage = async (_n: string, page: number, template: string) => {
    if (!this.call('insertNotePage ' + page + ' ' + template)) {
      return false;
    }
    this.pages += 1;
    return true;
  };
  reload = async () => this.call('reload');
  wait = async () => {};
  log = (text: string) => {
    this.logs.push(text);
  };
}

describe('the list of saved templates (TASK-0122)', () => {
  it('takes only the .png files directly in the folder', () => {
    expect(isTemplateFile(path('A'))).toBe(true);
    expect(isTemplateFile(FOLDER + '/sub/A.png')).toBe(false);
    expect(isTemplateFile(FOLDER + '/A.jpg')).toBe(false);
    expect(isTemplateFile('/storage/emulated/0/MyStyle/A.png')).toBe(false);
    expect(isTemplateFile(FOLDER + '/../A.png')).toBe(false);
  });

  it('lists them newest first', async () => {
    expect((await listTemplates(new StandIn()))!.map(t => t.name)).toEqual(['New one', 'Middle', 'Old']);
  });

  it('lists them by name when the times cannot be read', async () => {
    const dev = new StandIn();
    dev.modified = async paths => paths.map(() => null);
    expect((await listTemplates(dev))!.map(t => t.name)).toEqual(['Middle', 'New one', 'Old']);
  });

  it('lists nothing when the folder is not there, and says null when it cannot be read', async () => {
    const dev = new StandIn();
    dev.folder = false;
    expect(await listTemplates(dev)).toEqual([]);
    const failing = new StandIn();
    failing.fails.add('listFiles');
    expect(await listTemplates(failing)).toBeNull();
  });
});

describe('delete (TASK-0122)', () => {
  it('asks first and deletes only the ticked files', async () => {
    const dev = new StandIn();
    expect(await deleteTemplates(dev, [path('Old'), path('Middle')])).toEqual({outcome: 'done', failed: []});
    expect(dev.questions).toHaveLength(1);
    expect(dev.questions[0]).toContain('2');
    expect([...dev.files.keys()]).toEqual([path('New one'), FOLDER + '/notes.txt']);
  });

  it('deletes nothing on no', async () => {
    const dev = new StandIn();
    dev.answer = false;
    expect(await deleteTemplates(dev, [path('Old')])).toEqual({outcome: 'no', failed: []});
    expect(dev.calls.filter(c => c.startsWith('delete'))).toEqual([]);
  });

  it('deletes nothing without the permission to delete', async () => {
    const dev = new StandIn();
    dev.allowed = false;
    expect(await deleteTemplates(dev, [path('Old')])).toEqual({outcome: 'not-allowed', failed: []});
    expect(dev.calls.filter(c => c.startsWith('delete '))).toEqual([]);
  });

  it('refuses a file outside the folder or not a png', async () => {
    const dev = new StandIn();
    expect(await deleteTemplates(dev, [FOLDER + '/notes.txt', NOTE])).toEqual({outcome: 'done', failed: ['notes.txt', 'Comic.note']});
    expect(dev.calls.filter(c => c.startsWith('delete '))).toEqual([]);
  });

  it('names the ones that could not be deleted', async () => {
    const dev = new StandIn();
    dev.fails.add('delete');
    expect(await deleteTemplates(dev, [path('Old')])).toEqual({outcome: 'done', failed: ['Old']});
  });
});

describe('rename (TASK-0122)', () => {
  it('copies to the new name, checks it, and only then deletes the old file', async () => {
    const dev = new StandIn();
    expect(await renameTemplate(dev, path('Old'), 'Grid')).toEqual({outcome: 'done', name: 'Grid'});
    expect(dev.calls.filter(c => /^(copyFile|delete )/.test(c))).toEqual(['copyFile ' + path('Old') + ' -> ' + path('Grid'), 'delete ' + path('Old')]);
  });

  it('never writes over a file: a taken name gets a number', async () => {
    const dev = new StandIn();
    expect(await renameTemplate(dev, path('Old'), 'middle')).toEqual({outcome: 'done', name: 'middle (2)'});
    expect(dev.files.get(path('Middle'))!.md5).toBe('c');
  });

  it('keeps the old file and deletes its own copy when that does not read the same', async () => {
    const dev = new StandIn();
    const copy = dev.copyFile;
    dev.copyFile = async (from, to) => {
      await copy(from, to);
      dev.files.get(to)!.md5 = 'broken';
      return true;
    };
    expect(await renameTemplate(dev, path('Old'), 'Grid')).toEqual({outcome: 'failed'});
    expect(dev.files.has(path('Old'))).toBe(true);
    expect(dev.files.has(path('Grid'))).toBe(false);
    expect(dev.calls.filter(c => c.startsWith('delete '))).toEqual(['delete ' + path('Grid')]);
  });

  it('names the copy that does not read the same when it cannot be deleted', async () => {
    const dev = new StandIn();
    const copy = dev.copyFile;
    dev.copyFile = async (from, to) => {
      await copy(from, to);
      dev.files.get(to)!.md5 = 'broken';
      return false;
    };
    dev.fails.add('delete');
    expect(await renameTemplate(dev, path('Old'), 'Grid')).toEqual({outcome: 'failed', left: 'Grid'});
    expect(dev.files.has(path('Old'))).toBe(true);
  });

  it('does nothing without the permission to delete, or when the name does not change', async () => {
    const dev = new StandIn();
    expect(await renameTemplate(dev, path('Old'), 'Old')).toEqual({outcome: 'done', name: 'Old'});
    dev.allowed = false;
    expect(await renameTemplate(dev, path('Old'), 'Grid')).toEqual({outcome: 'not-allowed'});
    expect(dev.calls.filter(c => c.startsWith('copyFile'))).toEqual([]);
  });
});

describe('the part of a picture a failed save left (TASK-0122)', () => {
  it('is deleted, and nothing else', async () => {
    const dev = new StandIn();
    expect(await deleteHalfSaved(dev, 'Old')).toBe(true);
    expect(dev.calls.filter(c => c.startsWith('delete '))).toEqual(['delete ' + path('Old')]);
  });

  it('stays, and the answer says so, without the permission to delete', async () => {
    const dev = new StandIn();
    dev.allowed = false;
    expect(await deleteHalfSaved(dev, 'Old')).toBe(false);
    expect(dev.files.has(path('Old'))).toBe(true);
  });
});

describe('a page with a saved template (TASK-0122)', () => {
  const open = {filePath: NOTE, page: 0};

  it('TASK-0185: on a landscape page says in the log which size the added page has', async () => {
    const dev = new StandIn();
    dev.addedSize = {width: 1920, height: 2560};
    expect(await addTemplatePage(dev, {...open, size: {width: 2560, height: 1920}}, path('Old'))).toEqual({outcome: 'added', page: 2});
    expect(dev.logs).toEqual(['page added with ' + path('Old') + ': the open page is 2560 x 1920, the new page 1920 x 2560']);
  });

  it('TASK-0185: on an upright page asks for no size', async () => {
    const dev = new StandIn();
    await addTemplatePage(dev, {...open, size: {width: 1920, height: 2560}}, path('Old'));
    expect(dev.calls).toEqual(['permit', 'saveNote', 'pageCount', 'insertNotePage 1 ' + path('Old'), 'pageCount', 'reload']);
  });

  it('asks, saves the note, adds the page right after the open one and reads the count back', async () => {
    const dev = new StandIn();
    expect(await addTemplatePage(dev, open, path('Old'))).toEqual({outcome: 'added', page: 2});
    expect(dev.questions[0]).toContain('cannot take');
    expect(dev.calls).toEqual(['permit', 'saveNote', 'pageCount', 'insertNotePage 1 ' + path('Old'), 'pageCount', 'reload']);
  });

  it('changes nothing on no', async () => {
    const dev = new StandIn();
    dev.answer = false;
    expect(await addTemplatePage(dev, open, path('Old'))).toEqual({outcome: 'no'});
    expect(dev.calls).toEqual([]);
  });

  it('says it failed when the count did not grow, and never removes a page', async () => {
    const dev = new StandIn();
    dev.fails.add('insertNotePage');
    expect(await addTemplatePage(dev, open, path('Old'))).toEqual({outcome: 'failed'});
    expect(dev.calls.some(c => c.startsWith('remove'))).toBe(false);
  });
});
