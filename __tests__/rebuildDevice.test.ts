/**
 * The binding of the rebuild steps to the library (TASK-0071, `rebuildDevice` in supernote.ts): the delete of the pieces
 * refuses and makes no call, a rebuild then writes nothing to the page, and the note file and the point lists are read and
 * written the way the device gives them. The rules of each path are tested in rebuildRun.test.ts.
 */
const mockCalls: string[] = [];
const mockItems: Record<string, unknown>[] = [];
const mockAnswer = <T,>(result: T) => ({success: true, result});
/** A list accessor: size() answers -1 for an empty list, and setRange replaces the entries from index to endIndex. */
const mockList = (entries: unknown[]) => ({
  entries,
  size: async () => (entries.length === 0 ? -1 : entries.length),
  getRange: async (start: number, count: number) => entries.slice(start, start + count),
  setRange: async (index: number, endIndex: number, values: unknown[]) => {
    entries.splice(index, endIndex - index + 1, ...values);
    return values.length > 0;
  },
});

jest.mock('sn-plugin-lib', () => {
  // Any call not listed here is recorded too, so the test sees every call that reaches the library.
  const api = (group: string, known: Record<string, (...args: never[]) => unknown>) =>
    new Proxy(known, {
      get: (target, name) =>
        typeof name !== 'string'
          ? undefined
          : async (...args: never[]) => {
              mockCalls.push(group + '.' + name);
              return target[name] ? target[name](...args) : mockAnswer(true);
            },
    });
  return {
    PluginManager: api('PluginManager', {hasPermission: () => 1, getPluginDirPath: () => '/data/plugin/', getDeviceType: () => 3}),
    PluginNoteAPI: api('PluginNoteAPI', {}),
    PluginCommAPI: api('PluginCommAPI', {
      createElement: () => mockAnswer({type: 0, angles: mockList([]), stroke: {points: mockList([]), pressures: mockList([]), flagDraw: mockList([])}}),
    }),
    PluginFileAPI: api('PluginFileAPI', {getElements: () => mockAnswer(mockItems)}),
    FileUtils: api('FileUtils', {}),
  };
});

import {PIECE_DELETE_NOT_MEASURED, rebuildDevice, rebuildStrokes} from '../src/supernote';
import {PAGE, base64, noteBytes} from '../testing/noteBytes';

const OPEN = {filePath: '/Note/Page #1?.note', page: 0, size: PAGE};
const line = Array.from({length: 51}, (_v, i) => ({x: 100 + 4 * i, y: 500}));
const outline = (from: number, to: number) => [
  {x: from, y: 488},
  {x: to, y: 488},
  {x: to, y: 512},
  {x: from, y: 512},
];

/** What the stand-in XMLHttpRequest and FileReader give, and what they were asked. */
const web = {bytes: null as Uint8Array | null, urls: [] as string[], closed: 0};
class Request {
  onload = () => {};
  onerror = () => {};
  responseType = '';
  timeout = 0;
  response: unknown = null;
  open(_method: string, url: string) {
    web.urls.push(url);
  }
  send() {
    const {bytes} = web;
    if (bytes === null) {
      this.onerror();
      return;
    }
    this.response = {size: bytes.length, slice: (a: number, b: number) => bytes.slice(a, b), close: () => (web.closed += 1)};
    this.onload();
  }
}
class Reader {
  onload = () => {};
  result = '';
  readAsDataURL(slice: Uint8Array) {
    this.result = 'data:application/octet-stream;base64,' + base64(slice);
    this.onload();
  }
}
const world = globalThis as unknown as Record<string, unknown>;
const real = {XMLHttpRequest: world.XMLHttpRequest, FileReader: world.FileReader};

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockCalls.length = 0;
  mockItems.length = 0;
  mockItems.push({type: 0, numInPage: 6, layerNum: 0, thickness: 2304, contoursSrc: mockList([outline(88, 180)]), angles: mockList([]), stroke: {penType: 1, penColor: 0, points: mockList([])}});
  web.bytes = noteBytes([[{num: 4, points: line, hidden: true, contours: [outline(88, 312)]}, {num: 6, contours: [outline(88, 180)], original: 4, cutBy: [5]}]]);
  web.urls = [];
  web.closed = 0;
  world.XMLHttpRequest = Request;
  world.FileReader = Reader;
});
afterEach(() => {
  Object.assign(world, real);
  jest.restoreAllMocks();
});

const WRITES = /insert|delete|modify|Update|Sticker|reload|Lasso/i;

describe('until the delete of the pieces is measured', () => {
  it('refuses with a plain sentence and makes no call', async () => {
    expect(rebuildDevice.whyNoDelete()).toBe(PIECE_DELETE_NOT_MEASURED);
    expect(await rebuildDevice.deletePieces(OPEN, [{num: 6, layerId: 0}])).toBe(PIECE_DELETE_NOT_MEASURED);
    expect(await rebuildDevice.sendAgain(OPEN, [])).toContain('Not measured yet');
    expect(mockCalls).toEqual([]);
  });

  it('a rebuild reads the page and the file, makes the strokes, and writes nothing', async () => {
    const report = await rebuildStrokes(OPEN, [{num: 6}]);
    expect(report).toMatchObject({outcome: 'not-ready', problem: PIECE_DELETE_NOT_MEASURED, asked: 1, rebuilt: [], kept: [6], left: []});
    expect(mockCalls).toContain('PluginCommAPI.createElement');
    expect(mockCalls.filter(c => WRITES.test(c))).toEqual([]);
    expect(web.closed).toBe(1);
  });

  it('writes one "CPTIME rebuild:" line to the device log', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    await rebuildStrokes(OPEN, [{num: 6}]);
    const lines = log.mock.calls.map(c => c.join(' ')).filter(l => l.includes('CPTIME rebuild:'));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/asked 1, rebuilt 0, new strokes 0, kept 1, left 0, ended not-ready/);
  });
});

describe('the library as the rebuild uses it', () => {
  it('opens a note whose name holds a # and a ?, and gives the bytes of a slice', async () => {
    const opened = await rebuildDevice.openFile(OPEN.filePath);
    expect(web.urls).toEqual(['file:///Note/Page%20%231%3F.note']);
    expect(opened?.size).toBe(web.bytes!.length);
    expect(String.fromCharCode(...Array.from(await opened!.read(0, 24)))).toBe('noteSN_FILE_VER_20260016');
  });

  it('answers null for a file that does not open, and the strokes are left', async () => {
    web.bytes = null;
    expect(await rebuildDevice.openFile(OPEN.filePath)).toBeNull();
    expect((await rebuildStrokes(OPEN, [{num: 6}])).left).toEqual([{num: 6, why: 'unreadable'}]);
  });

  it('reads an empty list as 0 and a missing one as null, and fills the lists of a new stroke', async () => {
    const el = (await rebuildDevice.createStroke())!;
    expect(await rebuildDevice.listSize(el, 'points')).toBe(0);
    expect(await rebuildDevice.listSize(el, 'contoursSrc')).toBeNull();
    expect(await rebuildDevice.listFill(el, 'points', line)).toBe(true);
    expect(await rebuildDevice.listFill(el, 'angles', [{x: 1, y: 2}])).toBe(true);
    expect(await rebuildDevice.listSize(el, 'points')).toBe(51);
    expect(await rebuildDevice.listRead(el, 'points', 50, 1)).toEqual([{x: 300, y: 500}]);
    expect(await rebuildDevice.listFill(el, 'contoursSrc', [1])).toBe(false);
  });

  it('a file that is not a note is refused before any call', async () => {
    expect(await rebuildStrokes({...OPEN, filePath: '/Document/a.pdf'}, [{num: 6}])).toMatchObject({outcome: 'not-read', asked: 1});
    expect(mockCalls).toEqual([]);
  });
});
