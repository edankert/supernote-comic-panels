/**
 * makePageTemplate in supernote.ts against a stand-in sn-plugin-lib (TASK-0047): the device calls come in the measured
 * order for each Page choice (supernote-plugins-common REF-0011), each answer is read the way the library gives it, and a
 * delete outside the plugin's own folder is refused. The rules of each path are tested in templateRun.test.ts.
 */
type MockEl = {type: number; seed?: number; numInPage?: number; layerNum: number; pageNum?: number; userData: string; uuid?: string; stroke?: unknown; contoursSrc?: unknown; geometry?: unknown};
type MockPage = {template: string; layers: {layerId: number; name: string}[]; elements: MockEl[]};

const mockSn = {
  calls: [] as string[],
  files: new Map<string, {pages?: MockPage[]; md5?: string}>(),
  shown: [] as MockPage[],
  /** What FileUtils.listFiles answers for MyStyle/Comic Panels; undefined: its files as {path, type}, as the library gives them. */
  listed: undefined as unknown,
  /** How many items read were released with recycle(). */
  recycled: 0,
  /** The page on the screen, what is selected on it, and the sticker files (TASK-0114). */
  open: 0,
  selected: [] as MockEl[],
  stickers: new Map<string, MockEl[]>(),
};
/** What is placed or deleted on the open page is on the screen at once, and in the file after the save. */
const mockShow = (page: number) => (mockSn.shown[page] = JSON.parse(JSON.stringify(mockNote('/Note/a.note')[page])));
/** The layer of the open page that takes what is selected and placed. */
const mockOpenLayer = () => (mockSn.shown[mockSn.open].layers as {layerId: number; isCurrentLayer?: boolean}[]).find(l => l.isCurrentLayer)?.layerId ?? 0;
const mockAnswer = <T,>(result: T) => ({success: true, result});
const mockNumbered = (els: MockEl[]) => els.map((el, i) => ({...el, numInPage: i}));
const mockNote = (path: string) => mockSn.files.get(path)!.pages!;
/** A list as the library gives it: its size and a getRange, each value made by `value` from its place. */
const mockList = (n: number, value: (i: number) => unknown) => ({size: async () => n, getRange: async (start: number, count: number) => Array.from({length: count}, (_, i) => value(start + i))});

const mockDialog = {answer: (async () => true) as () => Promise<unknown>, asked: [] as unknown[][]};
jest.mock('sn-plugin-lib', () => ({
  NativeUIUtils: {
    showRattaDialog: (...args: unknown[]) => {
      mockDialog.asked.push(args);
      return mockDialog.answer();
    },
  },
  PluginManager: {
    hasPermission: async () => 1,
    getPluginDirPath: async () => '/data/plugin/',
  },
  PluginNoteAPI: {
    saveCurrentNote: async () => {
      mockSn.calls.push('saveCurrentNote');
      return mockAnswer(true);
    },
  },
  PluginCommAPI: {
    reloadFile: async () => {
      mockSn.calls.push('reloadFile');
      mockSn.shown = JSON.parse(JSON.stringify(mockNote('/Note/a.note')));
      return mockAnswer(true);
    },
    jumpToPage: async (page: number) => {
      mockSn.calls.push('jumpToPage ' + page);
      mockSn.open = page;
      return mockAnswer(true);
    },
    getCurrentFilePath: async () => mockAnswer('/Note/a.note'),
    getCurrentPageNum: async () => mockAnswer(mockSn.open),
    lassoElements: async () => {
      mockSn.calls.push('lassoElements');
      mockSn.selected = mockNote('/Note/a.note')[mockSn.open].elements.filter(el => el.layerNum === mockOpenLayer());
      return mockAnswer(mockSn.selected.length > 0);
    },
    getLassoRect: async () => mockAnswer({left: 1, top: 1, right: 9, bottom: 9}),
    setLassoBoxState: async () => mockAnswer(true),
    saveStickerByLasso: async (path: string) => {
      mockSn.calls.push('saveStickerByLasso');
      mockSn.stickers.set(path, JSON.parse(JSON.stringify(mockSn.selected)));
      mockSn.files.set(path, {md5: 'sticker'});
      return mockAnswer(true);
    },
    insertSticker: async (path: string) => {
      mockSn.calls.push('insertSticker');
      const p = mockNote('/Note/a.note')[mockSn.open];
      const layerNum = mockOpenLayer();
      let last = Math.max(0, ...p.elements.map(el => el.numInPage ?? 0));
      // A copy is drawn as its original is, under another number (REF-0011).
      p.elements = [...p.elements, ...mockSn.stickers.get(path)!.map(el => ({...el, seed: el.seed ?? 100 * el.layerNum + (el.numInPage ?? 0), layerNum, numInPage: ++last, uuid: 'sticker-' + el.uuid}))];
      mockShow(mockSn.open);
      return mockAnswer(true);
    },
    resizeLassoRect: async () => mockAnswer(true),
    deletePageElements: async (nums: number[], page: number) => {
      mockSn.calls.push('deletePageElements ' + nums.join(','));
      const p = mockNote('/Note/a.note')[page];
      p.elements = p.elements.filter(el => !nums.includes(el.numInPage!));
      mockShow(page);
      return mockAnswer(true);
    },
  },
  PluginFileAPI: {
    deleteLayers: async (path: string, page: number, layerIds: number[]) => {
      mockSn.calls.push('deleteLayers ' + JSON.stringify([path, page, layerIds]));
      return mockAnswer(!layerIds.includes(3));
    },
    modifyLayers: async (path: string, page: number, layers: {layerId: number; name: string; isCurrentLayer: boolean; isVisible: boolean}[]) => {
      mockSn.calls.push('modifyLayers ' + page);
      for (const note of [mockNote(path), mockSn.shown]) {
        if (note[page]) {
          note[page].layers = note[page].layers.map(l => ({...l, ...layers.find(x => x.layerId === l.layerId)}));
        }
      }
      return mockAnswer(true);
    },
    getLayers: async (path: string, page: number) => {
      mockSn.calls.push('getLayers ' + page);
      return mockAnswer((path === '/Note/a.note' ? mockSn.shown : mockNote(path))[page].layers);
    },
    getElements: async (page: number, path: string) => {
      mockSn.calls.push('getElements ' + page + (path === '/Note/a.note' ? '' : ' copy'));
      const pages = path === '/Note/a.note' ? mockSn.shown : mockNote(path);
      // Pen strokes carry their point lists as accessors, as on the device.
      // The lists of a copy hold what its original's hold, as REF-0011 saw, so they are made from the layer and number.
      const seed = (el: MockEl) => el.seed ?? 100 * el.layerNum + (el.numInPage ?? 0);
      const recycle = async () => {
        mockSn.recycled += 1;
      };
      return mockAnswer(
        pages[page].elements.map(el =>
          el.type === 0
            ? {
                ...el,
                recycle,
                stroke: {
                  points: mockList(20, i => ({x: seed(el) + i, y: 2 * i})),
                  pressures: mockList(20, i => 1000 + i),
                  flagDraw: mockList(20, () => true),
                  markPenDirection: mockList(2, () => ({x: 0, y: 1})),
                  // The library counts an empty list as -1.
                  eraseLineTrailNums: mockList(-1, () => 0),
                },
                angles: mockList(20, i => ({x: i, y: 45})),
                contoursSrc: mockList(6, i => [{x: seed(el), y: i}]),
              }
            : {...el, recycle},
        ),
      );
    },
    getKeyWords: async () => mockAnswer([]),
    getNoteTotalPageNum: async (path: string) => mockAnswer(mockNote(path).length),
    clearLayerElements: async (path: string, page: number, layer: number) => {
      mockSn.calls.push('clearLayerElements ' + layer);
      const p = mockNote(path)[page];
      p.elements = mockNumbered(p.elements.filter(el => el.layerNum !== layer));
      return mockAnswer(true);
    },
    deleteElements: async (path: string, page: number, nums: number[]) => {
      mockSn.calls.push('deleteElements ' + nums.join(','));
      const p = mockNote(path)[page];
      p.elements = mockNumbered(p.elements.filter(el => !nums.includes(el.numInPage!)));
      return mockAnswer(true);
    },
    generateNotePng: async ({notePath, page, pngPath, type, times}: {notePath: string; page: number; pngPath: string; type: number; times: number}) => {
      mockSn.calls.push('generateNotePng type ' + type + ' times ' + times);
      mockSn.files.set(pngPath, {md5: 'ABC' + mockNote(notePath)[page].elements.length});
      return mockAnswer(true);
    },
    getPageSize: async () => mockAnswer({width: 1920, height: 2560}),
    generateNoteTemplatePng: async (notePath: string, page: number, pngPath: string) => {
      mockSn.calls.push('generateNoteTemplatePng ' + page);
      mockSn.files.set(pngPath, {md5: mockNote(notePath)[page].template});
      return mockAnswer(true);
    },
    createNote: async ({notePath, template, mode, isPortrait}: {notePath: string; template: string; mode: number; isPortrait: boolean}) => {
      mockSn.calls.push('createNote ' + notePath + ' ' + template + ' mode ' + mode + ' portrait ' + isPortrait);
      mockSn.files.set(notePath, {pages: [{template: mockSn.files.get(template)!.md5!, layers: [{layerId: 0, name: 'Main Layer'}], elements: []}]});
      return mockAnswer(true);
    },
    getNotePageTemplate: async (path: string, page: number) => mockAnswer({name: 'user_template', md5: mockNote(path)[page].template + '_4711'}),
    insertNotePage: async ({notePath, page, template}: {notePath: string; page: number; template: string}) => {
      mockSn.calls.push('insertNotePage ' + page + ' ' + template);
      mockNote(notePath).splice(page, 0, {template: template === 'style_white' ? template : mockSn.files.get(template)!.md5!, layers: [{layerId: 0, name: 'Main Layer'}], elements: []});
      return mockAnswer(true);
    },
    insertLayer: async (path: string, page: number, layer: {layerId: number; name: string}) => {
      mockSn.calls.push('insertLayer ' + layer.layerId);
      mockNote(path)[page].layers.unshift(layer);
      if (path === '/Note/a.note' && mockSn.shown[page]) {
        mockSn.shown[page].layers.unshift(JSON.parse(JSON.stringify(layer)));
      }
      return mockAnswer(true);
    },
    insertElements: async (path: string, page: number, els: MockEl[]) => {
      mockSn.calls.push('insertElements ' + els.length + ' pageNum ' + els.map(el => el.pageNum).join(','));
      const p = mockNote(path)[page];
      // As on the Supernote (REF-0011): new items with a new uuid that keep the numInPage they were sent with.
      p.elements = [...p.elements, ...els.map(el => ({type: el.type, layerNum: el.layerNum, userData: el.userData, numInPage: el.numInPage, uuid: 'new-' + el.uuid}))];
      return mockAnswer(true);
    },
    removeNotePage: async (path: string, page: number) => {
      mockSn.calls.push('removeNotePage ' + page);
      mockNote(path).splice(page, 1);
      return mockAnswer(true);
    },
  },
  FileUtils: {
    exists: async (path: string) => mockSn.files.has(path) || path === '/storage/emulated/0/MyStyle/Comic Panels',
    makeDir: async () => true,
    // As RTNFileModule.listFiles in sn-plugin-lib 0.2.5: null for an empty folder, {path, type} for each file (TASK-0090).
    listFiles: async (folder: string) => {
      if (mockSn.listed !== undefined) {
        return mockSn.listed;
      }
      const found = [...mockSn.files.keys()].filter(p => p.startsWith(folder + '/')).map(path => ({path, type: 1}));
      return found.length > 0 ? found : null;
    },
    copyFile: async (from: string, to: string) => {
      mockSn.calls.push('copyFile ' + to);
      mockSn.files.set(to, JSON.parse(JSON.stringify(mockSn.files.get(from))));
      return true;
    },
    deleteFile: async (path: string) => {
      mockSn.calls.push('deleteFile ' + path);
      mockSn.files.delete(path);
      return true;
    },
    getFileMD5: async (path: string) => mockSn.files.get(path)?.md5 ?? '',
  },
}));

import {NativeModules} from 'react-native';
import calls from './templateCalls.json';
import {CUT_LIMIT_MS, askUnfinished, makePageTemplate, takeUnfinishedRun, templateDevice} from '../src/supernote';
import * as templateRun from '../src/template-run';
import {appendMark, backgroundBytes} from '../src/note-background';
import {decodeBase64} from '../src/note-file';
import {encodeBase64} from '../src/sticker-file';
import {backgroundNote, pngOf} from '../testing/backgroundNote';
import {goesInPicture, type PageChoice, type PictureBackground, type TemplateChoices} from '../src/template';

/** A page whose size is not known, so the picture is made from a copy of the note; with its size, see TASK-0112 below. */
const PAGE = {filePath: '/Note/a.note', page: 0, size: undefined as unknown as {width: number; height: number}};

function setUp(): void {
  const page: MockPage = {
    template: 'old',
    layers: [
      {layerId: 2, name: 'Ink'},
      {layerId: 1, name: 'Panels'},
      {layerId: 0, name: 'Main Layer'},
      {layerId: -1, name: 'Background Layer'},
    ],
    elements: mockNumbered([
      {type: 700, layerNum: 1, userData: 'cp1|abc123|b1', uuid: 'u-b1'},
      {type: 0, layerNum: 2, userData: '', uuid: 'u-s1'},
      {type: 700, layerNum: 1, userData: 'cp1|abc123|b2', uuid: 'u-b2'},
      {type: 0, layerNum: 1, userData: '', uuid: 'u-s2'},
    ]),
  };
  mockSn.calls = [];
  mockSn.files = new Map([['/Note/a.note', {pages: [page]}]]);
  mockSn.shown = JSON.parse(JSON.stringify([page]));
}

/** What a Draw of these tests paints; the stand-in does not look into it. */
const SPEC = {width: 1920, height: 2560, old: null, fills: [], panels: 0, borders: 0};

/** The run as the plugin starts it: Page "No change" is a saved template, which picks its items; anything else is a Draw. */
function make(at: typeof PAGE, choices: TemplateChoices, ticks: number[], background?: PictureBackground) {
  if (choices.page !== 'none') {
    return makePageTemplate(at, choices, ticks, background, {picture: SPEC});
  }
  const pick = {goes: (el: templateRun.DeviceElement) => goesInPicture(el, ticks), add: []};
  return templateRun.runTemplate(templateDevice, at, choices, ticks, background, {pick});
}

/** Runs makePageTemplate with the reload waits and the awake timer run by fake timers. */
async function draw(page: PageChoice, save: boolean, background?: PictureBackground) {
  const done = make(PAGE, {drawAs: 'template', name: 'a p1', save, page}, [1, -1], background);
  let settled = false;
  done.then(() => (settled = true));
  for (let i = 0; i < 200 && !settled; i++) {
    await jest.advanceTimersByTimeAsync(1000);
  }
  return done;
}

/** The plugin's Android modules: the look for ink along lines, and the small files. */
const marks = {text: '', written: [] as string[]};
Object.assign(NativeModules, {
  ComicPanelsTemplateDecoder: {
    panelPicture: async (path: string) => {
      mockSn.calls.push('panelPicture');
      mockSn.files.set(path, {md5: 'ABC0'});
      return true;
    },
  },
  ComicPanelsSettings: {
    read: async (path: string) => (path === '/data/plugin/run.json' ? marks.text || null : null),
    write: async (path: string, text: string) => {
      if (path === '/data/plugin/run.json') {
        marks.text = text;
        marks.written.push(text);
      }
    },
  },
});

beforeEach(() => {
  Object.assign(marks, {text: '', written: []});
  mockSn.listed = undefined;
  mockSn.open = 0;
  mockSn.selected = [];
  mockSn.stickers = new Map();
  jest.useFakeTimers();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  setUp();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const PICTURE_STEPS = [
  'saveCurrentNote',
  'getLayers 0',
  'getElements 0',
  'copyFile /data/plugin/template-copy.note',
  'getElements 0 copy',
  'deleteElements 3',
  'clearLayerElements 2',
  'getElements 0 copy',
  'generateNotePng type 1 times 1',
  'deleteFile /data/plugin/template-copy.note',
];

describe('TASK-0047 makePageTemplate on the stand-in Supernote', () => {
  it('No change: the picture, then the copy into MyStyle/Comic Panels; the note is not touched', async () => {
    const report = await draw('none', true);
    expect(report).toMatchObject({outcome: 'done', saved: true, name: 'a p1'});
    expect(mockSn.calls).toEqual([...PICTURE_STEPS, 'copyFile /storage/emulated/0/MyStyle/Comic Panels/a p1.png']);
  });

  it('Add an empty page: insertNotePage after the open page with the full path of the picture, reloadFile, jumpToPage', async () => {
    const report = await draw('add', false);
    expect(report).toMatchObject({outcome: 'done', saved: false, pageNumber: 2});
    // TASK-0197: a Draw paints the plan, so the note is neither copied nor read into another note.
    expect(mockSn.calls).toEqual(['saveCurrentNote', 'getLayers 0', 'getElements 0', 'panelPicture', 'insertNotePage 1 /data/plugin/template.png', 'reloadFile', 'getElements 0', 'getElements 1', 'jumpToPage 1']);
  });

});

/** Every call into the stand-in sn-plugin-lib with its arguments, in order. */
function recordLibrary(): string[] {
  const seen: string[] = [];
  const lib = jest.requireMock('sn-plugin-lib') as Record<string, Record<string, (...args: unknown[]) => unknown>>;
  for (const [group, functions] of Object.entries(lib)) {
    for (const [name, real] of Object.entries(functions)) {
      jest.spyOn(functions, name).mockImplementation((...args: unknown[]) => {
        seen.push(group + '.' + name + ' ' + JSON.stringify(args));
        return real(...args);
      });
    }
  }
  return seen;
}

describe('without a Start again the library gets the calls it got before TASK-0063', () => {
  // templateCalls.json was written by this recorder from the code as it was before TASK-0063 changed it, and written again
  // in TASK-0096 with the reads of its proof added and a uuid on each item; the writes are the same.
  it.each([
    ['none', true],
    ['add', false],
    ['add', true],
  ] as [PageChoice, boolean][])('Page %s, Save as template %s', async (page, save) => {
    const seen = recordLibrary();
    expect((await draw(page, save)).outcome).toBe('done');
    expect(seen).toEqual((calls.library as Record<string, string[]>)[page + (save ? ', saved' : ', not saved')]);
  });
});

describe('TASK-0090 the folder MyStyle/Comic Panels as the tablet lists it', () => {
  const FOLDER = '/storage/emulated/0/MyStyle/Comic Panels';

  it('an empty folder, which listFiles answers with null, takes the template (as on the tablet with 0.0.20)', async () => {
    const report = await draw('none', true);
    expect(report).toMatchObject({outcome: 'done', saved: true, name: 'a p1', failedStep: null});
  });

  it('reads the {path, type} answers, so a taken name gets " (2)" and nothing is written over', async () => {
    mockSn.files.set(FOLDER + '/a p1.png', {md5: 'old'});
    const report = await draw('none', true);
    expect(report).toMatchObject({outcome: 'done', saved: true, name: 'a p1 (2)'});
    expect(mockSn.calls).toContain('copyFile ' + FOLDER + '/a p1 (2).png');
    expect(mockSn.files.get(FOLDER + '/a p1.png')).toEqual({md5: 'old'});
  });

  it('a folder the Supernote cannot list stops the copy, and the page says so', async () => {
    mockSn.listed = 'not a list';
    const report = await draw('none', true);
    expect(report).toMatchObject({outcome: 'not-kept', saved: false, failedStep: 'listFiles'});
  });
});

describe('TASK-0112 a saved template on a page whose size is known', () => {
  it('makes the picture from a small note: the background alone, a note of one page, the lines, its picture; the note file is not copied', async () => {
    const done = make({...PAGE, size: {width: 1920, height: 2560}}, {drawAs: 'template', name: 'a p1', save: false, page: 'none'}, [1, -1]);
    await jest.advanceTimersByTimeAsync(1000);
    expect((await done).outcome).toBe('done');
    expect(mockSn.calls.filter(c => !c.startsWith('getLayers') && !c.startsWith('getElements') && !c.startsWith('deleteFile'))).toEqual([
      'saveCurrentNote',
      'generateNoteTemplatePng 0',
      'createNote /data/plugin/template-picture.note /data/plugin/template-background.png mode 0 portrait true',
      'insertElements 2 pageNum 0,0',
      'generateNotePng type 1 times 1',
      // Page No change keeps the picture in MyStyle.
      'copyFile /storage/emulated/0/MyStyle/Comic Panels/a p1.png',
    ]);
    expect(mockSn.files.has('/data/plugin/template.png')).toBe(true);
    expect(mockSn.files.has('/data/plugin/template-picture.note')).toBe(false);
  });
});

describe('TASK-0144 the dialog after a Draw', () => {
  it('asks with the two words and gives back which was tapped', async () => {
    mockDialog.asked = [];
    mockDialog.answer = async () => true;
    expect(await askUnfinished('text', 'Close', 'Open again')).toBe(true);
    mockDialog.answer = async () => false;
    expect(await askUnfinished('text', 'Close', 'Open again')).toBe(false);
    expect(mockDialog.asked[0]).toEqual(['text', 'Close', 'Open again', false]);
  });

  it('gives null when the dialog throws', async () => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    mockDialog.answer = async () => {
      throw new Error('no dialog');
    };
    expect(await askUnfinished('text', 'Close', 'Open again')).toBeNull();
  });
});

describe('second review of 2026-12-28: a settings module that fails holds nothing up and never warns wrongly', () => {
  const page = {filePath: '/Note/a.note', page: 0, size: {width: 1920, height: 2560}};
  const settings = (NativeModules as unknown as {ComicPanelsSettings: {write: (path: string, text: string) => Promise<void>}}).ComicPanelsSettings;
  const write = settings.write;
  afterEach(() => (settings.write = write));

  it('draws to the end when the write of the mark never answers', async () => {
    settings.write = () => new Promise<void>(() => {});
    expect((await draw('add', false)).outcome).toBe('done');
  });

  it('never warns of a run that ended well though its mark could not be cleared, and clears it then', async () => {
    settings.write = async (path, text) => {
      if (text === '') {
        throw new Error('no space');
      }
      return write(path, text);
    };
    expect((await draw('add', false)).outcome).toBe('done');
    expect(marks.text).not.toBe('');
    settings.write = write;
    expect(await takeUnfinishedRun(page)).toBeNull();
    expect(marks.text).toBe('');
  });
});

/**
 * The file module of the plugin as FileBytesModule.kt answers, over one note file kept as bytes. A picture is read as a
 * PNG of the page's size. TASK-0194.
 */
function fileModule() {
  const NOTE = '/Note/a.note';
  const state = {note: backgroundNote([{}]), backups: new Map<string, Uint8Array>(), info: '', asked: [] as string[]};
  const first = state.note.slice();
  const base64 = (bytes: Uint8Array) => encodeBase64(bytes);
  const bytes = (data: string) => decodeBase64(data);
  const picture = (path: string) => pngOf(1920, 2560, mockSn.files.get(path)!.md5!);
  const module = {
    fileSize: async (path: string) => (path === NOTE ? state.note.length : picture(path).length),
    readRange: async (path: string, start: number, length: number) => base64((path === NOTE ? state.note : picture(path)).slice(start, start + length)),
    inode: async () => 77,
    copyNote: async (_from: string, to: string, _replace: boolean, info: string) => {
      state.asked.push('copyNote ' + to);
      state.backups.set(to, state.note.slice());
      state.info = info;
      return true;
    },
    appendToNote: async (_path: string, length: number, _end: string, data: string) => {
      state.asked.push('appendToNote');
      if (state.note.length !== length) {
        return false;
      }
      state.note = Uint8Array.from([...Array.from(state.note), ...Array.from(bytes(data))]);
      return true;
    },
    cutNote: async (_path: string, length: number, _end: string, _start: string, _added: number, size: number) => {
      state.asked.push('cutNote');
      if (state.note.length !== size) {
        return false;
      }
      state.note = state.note.slice(0, length);
      return true;
    },
  };
  return {state, first, module, NOTE};
}

describe('TASK-0194 "Update this page" on the device calls', () => {
  const modules = NativeModules as Record<string, unknown>;
  const page = {filePath: '/Note/a.note', page: 0, size: {width: 1920, height: 2560}};
  afterEach(() => {
    delete modules.ComicPanelsFileBytes;
  });

  it('backs the note up, adds to its file, reloads and deletes the plugin\'s lines, and adds or removes no page', async () => {
    const {state, first, module, NOTE} = fileModule();
    modules.ComicPanelsFileBytes = module;
    const lib = jest.requireMock('sn-plugin-lib') as {PluginCommAPI: {reloadFile: () => Promise<unknown>}};
    const reload = lib.PluginCommAPI.reloadFile;
    jest.spyOn(lib.PluginCommAPI, 'reloadFile').mockImplementation(async () => {
      const text = String.fromCharCode(...Array.from(state.note));
      const named = [...text.matchAll(/<PAGESTYLEMD5:([^>]*)_77>/g)].pop();
      mockNote(NOTE)[0].template = named![1];
      return reload();
    });
    const report = await draw('update', false);
    expect(report).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(mockSn.calls.filter(c => /^(reloadFile|deletePageElements|insertNotePage|removeNotePage)/.test(c))).toEqual(['reloadFile', 'deletePageElements 0,2']);
    const folder = (await templateDevice.pluginDir())!.replace(/\/+$/, '');
    expect(state.asked).toEqual(['copyNote ' + folder + '/note-backup.bak', 'appendToNote']);
    expect(state.backups.get(folder + '/note-backup.bak')).toEqual(first);
    expect(JSON.parse(state.info)).toMatchObject({note: NOTE, page: 1, size: first.length});
    expect(state.note.subarray(0, first.length)).toEqual(first);
    expect(marks.written.map(t => (t === '' ? '' : JSON.parse(t).append ? 'length' : 'run'))).toEqual(['run', 'length', 'run', '']);
    expect(mockNote(NOTE)[0].elements.map(el => el.uuid)).toEqual(['u-s1', 'u-s2']);
  });

  async function broken(extra: number) {
    const {state, first, module, NOTE} = fileModule();
    modules.ComicPanelsFileBytes = module;
    const reader = {size: first.length, read: async (a: number, b: number) => first.subarray(a, b)};
    const added = await backgroundBytes(reader, 0, {width: 1920, height: 2560}, {name: 'user_a', md5: 'abc_77', png: pngOf(1920, 2560)});
    if (added.kind !== 'bytes') {
      throw new Error(added.why);
    }
    state.note = Uint8Array.from([...Array.from(first), ...Array.from(added.bytes.subarray(0, extra))]);
    // Page 5: not the page of the other tests, whose ended runs the module remembers.
    marks.text = JSON.stringify({note: NOTE, page: 4, how: 'update', append: appendMark(added)});
    return {state, first, module};
  }

  it('cuts off a write that broke off, at the next opening on that note', async () => {
    const {state, first} = await broken(100);
    expect(await takeUnfinishedRun(page)).toEqual({page: 5, how: 'update'});
    expect(state.note).toEqual(first);
    expect(marks.text).toBe('');
  });

  it('says that no cut is left only after the cut has answered (TASK-0194)', async () => {
    const {state, first, module} = await broken(100);
    let answer = () => {};
    const cut = module.cutNote;
    module.cutNote = async (...args: Parameters<typeof cut>) => {
      await new Promise<void>(done => (answer = done));
      return cut(...args);
    };
    let free = false;
    const run = takeUnfinishedRun(page, () => (free = true));
    await jest.advanceTimersByTimeAsync(100);
    expect(free).toBe(false);
    answer();
    await run;
    expect(free).toBe(true);
    expect(state.note).toEqual(first);
  });

  it('starts no cut after the time limit, and leaves the note and the mark as they are', async () => {
    const {state, module} = await broken(100);
    const was = state.note.slice();
    const kept = marks.text;
    let answer = () => {};
    const size = module.fileSize;
    module.fileSize = async (path: string) => {
      await new Promise<void>(done => (answer = done));
      return size(path);
    };
    let free = false;
    const run = takeUnfinishedRun(page, () => (free = true));
    await jest.advanceTimersByTimeAsync(CUT_LIMIT_MS - 1);
    expect(free).toBe(false);
    await jest.advanceTimersByTimeAsync(2);
    expect(await run).toBeNull();
    expect(free).toBe(true);
    answer();
    await jest.advanceTimersByTimeAsync(100);
    expect(state.asked).not.toContain('cutNote');
    expect(state.note).toEqual(was);
    expect(marks.text).toBe(kept);
  });

  it('without a write that broke off, waits for nothing but the read of the mark', async () => {
    const settings = (NativeModules as unknown as {ComicPanelsSettings: {write: (path: string, text: string) => Promise<void>}}).ComicPanelsSettings;
    const write = settings.write;
    settings.write = () => new Promise<void>(() => {});
    try {
      marks.text = JSON.stringify({note: page.filePath, page: 8, how: 'update'});
      let free = false;
      takeUnfinishedRun(page, () => (free = true)).catch(() => {});
      await jest.advanceTimersByTimeAsync(0);
      expect(free).toBe(true);
      await jest.advanceTimersByTimeAsync(5000);
    } finally {
      settings.write = write;
    }
  });

  it('cuts it also when another note is open, and says it at the next opening of that note', async () => {
    const {state, first} = await broken(100);
    expect(await takeUnfinishedRun({...page, filePath: '/Note/b.note'})).toBeNull();
    expect(state.note).toEqual(first);
    expect(await takeUnfinishedRun(page)).toEqual({page: 5, how: 'update'});
  });

  it('still reads the mark of a run that added a page, left by an earlier version (TASK-0209)', async () => {
    // Page 7: not a page of the runs above.
    marks.text = JSON.stringify({note: page.filePath, page: 6, how: 'add'});
    expect(await takeUnfinishedRun(page)).toEqual({page: 7, how: 'add'});
  });

  it('cuts nothing from a file the note app has saved since', async () => {
    const {state, first} = await broken(100);
    state.note = backgroundNote([{}, {}]);
    const was = state.note.slice();
    await takeUnfinishedRun(page);
    expect(state.note).toEqual(was);
    expect(first.length).toBeLessThan(was.length);
    expect(state.asked).not.toContain('cutNote');
  });
});

describe('TASK-0203 the call that takes a layer away', () => {
  it('hands the library the note, the page and the layer ids, and a refusal comes back as false', async () => {
    mockSn.calls.length = 0;
    expect(await templateDevice.deleteLayers('/Note/a.note', 0, [1])).toBe(true);
    expect(await templateDevice.deleteLayers('/Note/a.note', 0, [3])).toBe(false);
    expect(mockSn.calls).toEqual(['deleteLayers ["/Note/a.note",0,[1]]', 'deleteLayers ["/Note/a.note",0,[3]]']);
  });
});
