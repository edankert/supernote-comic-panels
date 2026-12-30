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
import {askUnfinished, makePageTemplate, takeUnfinishedRun, templateDevice} from '../src/supernote';
import type {PageChoice, PictureBackground} from '../src/template';
import type {StrokeInk} from '../src/template-run';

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

/** Runs makePageTemplate with the reload waits and the awake timer run by fake timers. */
async function draw(page: PageChoice, save: boolean, background?: PictureBackground) {
  const done = makePageTemplate(PAGE, {drawAs: 'template', name: 'a p1', save, page}, [1, -1], background, {removeOldPage: true});
  let settled = false;
  done.then(() => (settled = true));
  for (let i = 0; i < 200 && !settled; i++) {
    await jest.advanceTimersByTimeAsync(1000);
  }
  return done;
}

/** The plugin's Android modules: the comparison of two page pictures, and the small files. */
const look = {answer: {missing: 0, extra: 0, count: 0, left: 0, top: 0, right: 0, bottom: 0, ms: 9, oldInk: 10, newInk: 10, allowedMissing: 0, allowedExtra: 0} as unknown, asked: [] as unknown[][]};
const marks = {text: '', written: [] as string[]};
Object.assign(NativeModules, {
  ComicPanelsTemplateDecoder: {
    inkAlong: async (_png: string, segments: number[][]) => ({ink: 10, along: segments.map(() => 1)}),
    comparePages: async (...args: unknown[]) => {
      look.asked.push(args);
      return look.answer;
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
  Object.assign(look, {answer: {missing: 0, extra: 0, count: 0, left: 0, top: 0, right: 0, bottom: 0, ms: 9, oldInk: 10, newInk: 10, allowedMissing: 0, allowedExtra: 0}, asked: []});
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
    expect(mockSn.calls).toEqual([...PICTURE_STEPS, 'insertNotePage 1 /data/plugin/template.png', 'reloadFile', 'getElements 0', 'getElements 1', 'jumpToPage 1']);
  });

  it('Update this page: layers and items onto the new page, reload, read back, and only then removeNotePage on the old page', async () => {
    const report = await draw('update', false);
    expect(report).toMatchObject({outcome: 'done', pageNumber: 1, emptyLayers: []});
    expect(mockSn.calls).toEqual([
      // TASK-0096, "Ids are made per read": the open page read a second time, only to log how many ids repeat.
      ...PICTURE_STEPS.slice(0, 3),
      'getElements 0',
      // TASK-0096, fourth review: the points of every pen stroke of the open page, read once at the start.
      'getElements 0',
      ...PICTURE_STEPS.slice(3),
      // TASK-0114: a sticker of each layer of the open page, then its layers as they were.
      'getLayers 0',
      'getLayers 0',
      'saveCurrentNote',
      'modifyLayers 0',
      'getLayers 0',
      'lassoElements',
      'saveStickerByLasso',
      'getLayers 0',
      'saveCurrentNote',
      'modifyLayers 0',
      'getLayers 0',
      'lassoElements',
      'saveStickerByLasso',
      'getLayers 0',
      'saveCurrentNote',
      'modifyLayers 0',
      'getLayers 0',
      // Second review: the old page is pictured here, with every layer shown.
      'generateNotePng type 1 times 1',
      'getLayers 0',
      'insertNotePage 1 /data/plugin/template.png',
      'reloadFile',
      'getElements 0',
      // Review finding 4: the open page read again with the counts of each pen stroke.
      'getElements 0',
      // TASK-0096: the open page and the new page read before anything is written on the new page.
      'getElements 0',
      'getElements 1',
      'insertLayer 1',
      // Review of 2026-12-28: each new layer is read before the next is made, and then their order.
      'getLayers 1',
      'insertLayer 2',
      'getLayers 1',
      'getLayers 1',
      // TASK-0114: each layer gets its sticker; the layer is opened first, after a save.
      'jumpToPage 1',
      'getLayers 1',
      'saveCurrentNote',
      'modifyLayers 1',
      'getLayers 1',
      'insertSticker',
      'getLayers 1',
      'saveCurrentNote',
      'modifyLayers 1',
      'getLayers 1',
      'insertSticker',
      'saveCurrentNote',
      // The panel lines, which are in the background now, are taken off again.
      'getElements 1',
      'getLayers 1',
      'saveCurrentNote',
      'modifyLayers 1',
      'getLayers 1',
      'deletePageElements 1,2',
      'saveCurrentNote',
      // Second review: the new page is pictured while every layer of it is still shown.
      'generateNotePng type 1 times 1',
      'saveCurrentNote',
      'getLayers 1',
      'saveCurrentNote',
      'modifyLayers 1',
      'getLayers 1',
      'reloadFile',
      'getLayers 1',
      'getElements 1',
      'saveCurrentNote',
      // TASK-0096: read again right before the old page is removed.
      'getElements 0',
      'getElements 1',
      // Fourth review: the points of every pen stroke of the old page and of the new page.
      'getElements 0',
      'getElements 1',
      // The two pictures are compared by the Android module, then the save and the whole proof once more.
      'saveCurrentNote',
      'getElements 0',
      'getElements 1',
      'removeNotePage 0',
      'reloadFile',
      // Review findings 1 and 7: the page at the old page's place is read again, and holds the copies.
      'getElements 0',
      'jumpToPage 0',
      'deleteFile /data/plugin/update-layer-1.sticker',
      'deleteFile /data/plugin/update-layer-2.sticker',
      'deleteFile /data/plugin/template-look-old.png',
      'deleteFile /data/plugin/template-look-new.png',
    ]);
    const pages = mockNote('/Note/a.note');
    expect(pages.length).toBe(1);
    expect(pages[0].template).toBe('ABC2');
    expect(pages[0].elements.map(el => el.layerNum).sort()).toEqual([1, 2]);
  });

  it('refuses to delete a file outside the plugin folder', async () => {
    expect(await templateDevice.deleteFile('/storage/emulated/0/MyStyle/Comic Panels/a p1.png')).toBe(false);
    expect(await templateDevice.deleteFile('/storage/emulated/0/Note/a.note')).toBe(false);
    expect(mockSn.calls.filter(c => c.startsWith('deleteFile'))).toEqual([]);
  });

  it('tells a failed template read from a page with no template MD5 (review finding 6)', async () => {
    const lib = jest.requireMock('sn-plugin-lib') as {PluginFileAPI: Record<string, (...args: unknown[]) => unknown>};
    expect(await templateDevice.pageTemplateMd5('/Note/a.note', 0)).toBe('old');
    jest.spyOn(lib.PluginFileAPI, 'getNotePageTemplate').mockImplementation(async () => ({success: true, result: {name: 'style_white', md5: ''}}));
    expect(await templateDevice.pageTemplateMd5('/Note/a.note', 0)).toBe('');
    jest.spyOn(lib.PluginFileAPI, 'getNotePageTemplate').mockImplementation(async () => ({success: false, error: {message: 'no'}}));
    expect(await templateDevice.pageTemplateMd5('/Note/a.note', 0)).toBeNull();
    jest.spyOn(lib.PluginFileAPI, 'getNotePageTemplate').mockImplementation(async () => {
      throw new Error('broken');
    });
    expect(await templateDevice.pageTemplateMd5('/Note/a.note', 0)).toBeNull();
  });

  it('reads the two counts of a pen stroke from its accessors', async () => {
    const els = await templateDevice.elements('/Note/a.note', 0, true);
    expect(els?.filter(el => el.type === 0).map(el => [el.pointCount, el.contourCount])).toEqual([
      [20, 6],
      [20, 6],
    ]);
    const plain = await templateDevice.elements('/Note/a.note', 0, false);
    expect(plain?.some(el => 'pointCount' in el)).toBe(false);
  });

  it('reads every list of each pen stroke the library declares, and releases every item it read (TASK-0096, fourth and fifth review)', async () => {
    mockSn.recycled = 0;
    const ink = await templateDevice.strokeInk('/Note/a.note', 0);
    const sizes = (i: StrokeInk) => Object.entries(i.lists).map(([name, l]) => name + ' ' + (l.state === 'read' ? l.values.length : l.state));
    expect(ink?.map(i => [i.layerNum, i.numInPage, ...sizes(i)])).toEqual([
      [2, 1, 'points 20', 'pressures 20', 'flagDraw 20', 'angles 20', 'markPenDirection 2', 'eraseLineTrailNums 0', 'contoursSrc 6'],
      [1, 3, 'points 20', 'pressures 20', 'flagDraw 20', 'angles 20', 'markPenDirection 2', 'eraseLineTrailNums 0', 'contoursSrc 6'],
    ]);
    expect((ink?.[0].lists.points as {values: unknown[]}).values.slice(0, 2)).toEqual([
      [201, 0],
      [202, 2],
    ]);
    // Every item of the read is released, the lines too.
    expect(mockSn.recycled).toBe(4);
  });

  /** Reads the page with the second pen stroke changed by `change`, and gives back the state of each of its lists. */
  async function statesWith(change: (stroke: Record<string, unknown>, el: Record<string, unknown>) => void): Promise<Record<string, string> | null> {
    const lib = jest.requireMock('sn-plugin-lib') as {PluginFileAPI: {getElements: (page: number, path: string) => Promise<{result: Record<string, unknown>[]}>}};
    const real = lib.PluginFileAPI.getElements;
    const spy = jest.spyOn(lib.PluginFileAPI, 'getElements').mockImplementation(async (page, path) => {
      const answer = await real(page, path);
      const el = {...answer.result[3]};
      el.stroke = {...(el.stroke as Record<string, unknown>)};
      change(el.stroke as Record<string, unknown>, el);
      answer.result[3] = el;
      return answer;
    });
    const ink = await templateDevice.strokeInk('/Note/a.note', 0);
    spy.mockRestore();
    return ink ? Object.fromEntries(Object.entries(ink[1].lists).map(([name, l]) => [name, l.state])) : null;
  }

  it.each([
    ['getRange throws', (s: Record<string, unknown>) => (s.pressures = {size: async () => 20, getRange: async () => Promise.reject(new Error('cache'))}), 'pressures', 'failed'],
    ['getRange gives fewer values than the count', (s: Record<string, unknown>) => (s.flagDraw = {size: async () => 20, getRange: async () => [true]}), 'flagDraw', 'failed'],
    ['size answers no number', (s: Record<string, unknown>) => (s.markPenDirection = {size: async () => undefined, getRange: async () => []}), 'markPenDirection', 'failed'],
    ['size throws', (s: Record<string, unknown>) => (s.points = {size: async () => Promise.reject(new Error('x')), getRange: async () => []}), 'points', 'failed'],
    ['the list is no accessor', (s: Record<string, unknown>) => (s.pressures = [1, 2, 3]), 'pressures', 'failed'],
    ['a point has no number for x', (s: Record<string, unknown>) => (s.points = {size: async () => 1, getRange: async () => [{x: 'a', y: 1}]}), 'points', 'failed'],
    ['the stroke has no such list', (s: Record<string, unknown>) => delete s.eraseLineTrailNums, 'eraseLineTrailNums', 'not-there'],
    ['the item has no outline', (_s: Record<string, unknown>, el: Record<string, unknown>) => delete el.contoursSrc, 'contoursSrc', 'not-there'],
    ['the list is empty (-1)', (s: Record<string, unknown>) => (s.pressures = {size: async () => -1, getRange: async () => []}), 'pressures', 'read'],
  ] as const)('fifth review: tells a list read, not there and failed apart: %s', async (_what, change, name, state) => {
    const states = await statesWith(change);
    expect(states?.[name]).toBe(state);
    // The other lists of that stroke are still read.
    expect(Object.entries(states ?? {}).filter(([n]) => n !== name).every(([, s]) => s === 'read')).toBe(true);
  });

  it('gives no ink when a pen stroke has no layer or number, and still releases what it read', async () => {
    mockSn.recycled = 0;
    const lib = jest.requireMock('sn-plugin-lib') as {PluginFileAPI: {getElements: (page: number, path: string) => Promise<{result: Record<string, unknown>[]}>}};
    const read = lib.PluginFileAPI.getElements;
    jest.spyOn(lib.PluginFileAPI, 'getElements').mockImplementation(async (page, path) => {
      const answer = await read(page, path);
      answer.result[1] = {...answer.result[1], numInPage: undefined};
      return answer;
    });
    expect(await templateDevice.strokeInk('/Note/a.note', 0)).toBeNull();
    expect(mockSn.recycled).toBe(4);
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
    ['update', false],
    ['update', true],
  ] as [PageChoice, boolean][])('Page %s, Save as template %s', async (page, save) => {
    const seen = recordLibrary();
    expect((await draw(page, save)).outcome).toBe('done');
    expect(seen).toEqual((calls.library as Record<string, string[]>)[page + (save ? ', saved' : ', not saved')]);
  });
});

/** `list` with `more` put in front of the first `next` that follows the first `after`, or with `last` the last one. */
function insertAfterLast(list: string[], after: string, next: string, more: string[], last = false): string[] {
  const from = last ? list.lastIndexOf(after) : list.indexOf(after);
  const at = list.findIndex((s, i) => i > from && s.startsWith(next));
  return [...list.slice(0, at), ...more, ...list.slice(at)];
}
const BEHIND = '/data/plugin/template-look-background.png';
const oldLook = [`FileUtils.exists ["${BEHIND}"]`, `PluginFileAPI.generateNoteTemplatePng ["/Note/a.note",0,"${BEHIND}"]`, `FileUtils.exists ["${BEHIND}"]`];
const oldLookGone = [`FileUtils.exists ["${BEHIND}"]`, 'PluginManager.getPluginDirPath []', `FileUtils.deleteFile ["${BEHIND}"]`, `FileUtils.exists ["${BEHIND}"]`];

describe('TASK-0063 after a Start again', () => {
  it('the library adds the white page, the layer and the lines to the copy, and makes the picture of that page', async () => {
    const seen = recordLibrary();
    expect((await draw('update', true, 'white')).outcome).toBe('done');
    const copy = '/data/plugin/template-copy.note';
    const before = (calls.library as Record<string, string[]>)['update, saved'];
    const at = before.findIndex(s => s.startsWith('PluginFileAPI.generateNotePng'));
    const line = (part: string, num: number) => ({type: 700, layerNum: 1, userData: 'cp1|abc123|' + part, uuid: 'u-' + part, numInPage: num, pageNum: 1});
    // Review finding 3: the white page is shown to be right after the open page in the copy before anything is put on
    // it, after the lines are on it, and after the picture is made.
    const proof = [
      `PluginFileAPI.getNoteTotalPageNum ["${copy}"]`,
      `PluginFileAPI.getElements [0,"${copy}"]`,
      `PluginFileAPI.getNotePageTemplate ["${copy}",0]`,
      `PluginFileAPI.getNotePageTemplate ["${copy}",1]`,
      `PluginFileAPI.getElements [1,"${copy}"]`,
    ];
    expect(seen).toEqual([
      ...before.slice(0, at),
      `PluginFileAPI.getNoteTotalPageNum ["${copy}"]`,
      `PluginFileAPI.getNotePageTemplate ["${copy}",0]`,
      `PluginFileAPI.insertNotePage [{"notePath":"${copy}","page":1,"template":"style_white"}]`,
      ...proof,
      `PluginFileAPI.insertLayer ["${copy}",1,{"layerId":1,"name":"Panels","isCurrentLayer":false,"isVisible":true}]`,
      'PluginFileAPI.insertElements ' + JSON.stringify([copy, 1, [line('b1', 0), line('b2', 1)]]),
      ...proof,
      before[at].replace('"page":0', '"page":1'),
      before[at + 1],
      ...proof,
      // The old background is left out after Start again, so its picture goes to the comparison, and goes at the end.
      ...insertAfterLast(
        insertAfterLast(before.slice(at + 2), 'FileUtils.exists ["/data/plugin/template-look-new.png"]', 'FileUtils.getFileMD5', oldLook),
        'FileUtils.exists ["/data/plugin/template-look-new.png"]',
        'PluginManager.getPluginDirPath []',
        oldLookGone,
        true,
      ),
    ]);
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

describe('TASK-0112 makePageTemplate on a page whose size is known', () => {
  it('makes the picture from a small note: the background alone, a note of one page, the lines, its picture; the note file is not copied', async () => {
    const done = makePageTemplate({...PAGE, size: {width: 1920, height: 2560}}, {drawAs: 'template', name: 'a p1', save: false, page: 'none'}, [1, -1]);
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

describe('review of 2026-12-28: the look compare and the mark of a run', () => {
  it('compares the two pictures with the Android module, and keeps both pages when it finds a difference', async () => {
    const report = await draw('update', false);
    expect(report.outcome).toBe('done');
    expect(look.asked).toEqual([['/data/plugin/template-look-old.png', '/data/plugin/template-look-new.png', [], '', [], '', []]]);
    setUp();
    look.answer = {missing: 3, extra: 0, count: 3, left: 1, top: 1, right: 2, bottom: 2, ms: 9, oldInk: 10, newInk: 10, allowedMissing: 0, allowedExtra: 0};
    expect((await draw('update', false)).outcome).toBe('old-not-removed');
    expect(mockSn.calls).not.toContain('removeNotePage 0');
  });

  it('keeps both pages when the module answers something else', async () => {
    look.answer = {missing: 0};
    expect((await draw('update', false)).outcome).toBe('old-not-removed');
  });

  it('marks the run while it lasts, and only for a run that adds a page', async () => {
    await draw('none', true);
    expect(marks.written).toEqual([]);
    await draw('add', false);
    expect(marks.written).toEqual([JSON.stringify({note: '/Note/a.note', page: 0}), '']);
  });

  it('gives the page of a run that never ended on this note, once', async () => {
    const page = {filePath: '/Note/a.note', page: 1, size: {width: 1920, height: 2560}};
    marks.text = JSON.stringify({note: '/Note/a.note', page: 2});
    expect(await takeUnfinishedRun({...page, filePath: '/Note/b.note'})).toBeNull();
    expect(await takeUnfinishedRun(page)).toBe(3);
    expect(await takeUnfinishedRun(page)).toBeNull();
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

describe('TASK-0151 the device calls for a sticker file', () => {
  const modules = NativeModules as Record<string, unknown>;
  afterEach(() => {
    delete modules.ComicPanelsFileBytes;
  });

  it('without the module no file is read or written', async () => {
    expect(await templateDevice.fileSize('/Note/a.note')).toBeNull();
    expect(await templateDevice.readRange('/Note/a.note', 0, 4)).toBeNull();
    expect(await templateDevice.writeSticker('/data/plugin/a.sticker', new Uint8Array(1))).toBe(false);
  });

  it('reads a part of a file, writes only in the folder of the plugin, and answers null or false when the module refuses', async () => {
    const written: string[][] = [];
    modules.ComicPanelsFileBytes = {
      fileSize: async () => 4,
      readRange: async () => 'AQID/w==',
      writeNewFile: async (path: string, data: string) => written.push([path, data]),
    };
    expect(await templateDevice.fileSize('/Note/a.note')).toBe(4);
    expect(Array.from((await templateDevice.readRange('/Note/a.note', 0, 4))!)).toEqual([1, 2, 3, 255]);
    const folder = (await templateDevice.pluginDir())!.replace(/\/+$/, '');
    expect(await templateDevice.writeSticker(folder + '/a.sticker', Uint8Array.of(1, 2, 3, 255))).toBe(true);
    expect(await templateDevice.writeSticker('/Note/a.sticker', Uint8Array.of(1))).toBe(false);
    expect(written).toEqual([[folder + '/a.sticker', 'AQID/w==']]);
    const refused = async () => Promise.reject(new Error('no'));
    modules.ComicPanelsFileBytes = {fileSize: refused, readRange: refused, writeNewFile: refused};
    expect([await templateDevice.fileSize('/x'), await templateDevice.readRange('/x', 0, 1), await templateDevice.writeSticker(folder + '/a.sticker', Uint8Array.of(1))]).toEqual([null, null, false]);
  });
});
