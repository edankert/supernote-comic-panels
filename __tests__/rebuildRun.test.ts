/**
 * The device steps that rebuild partly erased strokes (TASK-0071) against a stand-in Supernote. The stand-in keeps the open
 * page and the saved file apart: a sticker is on the page at once and in the file only after a save, and getElements reads
 * the file. The note file it opens is built by testing/noteBytes.ts. Every call that can change the page is in `writes`.
 */
import {protectionOf, sortPage, toItem, type RawElement} from '../src/clear';
import {isOwnMark, readTag, type Layer} from '../src/plan';
import {
  REBUILD_PROBLEMS,
  leftCounts,
  makeStrokes,
  rebuildLogLine,
  runRebuild,
  type DeviceStroke,
  type ListName,
  type PieceOnPage,
  type RebuildAsk,
  type RebuildDevice,
  type RebuildPage,
} from '../src/rebuild-run';
import type {Point, Rect} from '../src/geometry';
import {PAGE, noteBytes, type StrokeSpec} from '../testing/noteBytes';

const OPEN: RebuildPage = {filePath: '/Note/a.note', page: 0, size: PAGE};
const rect = (left: number, top: number, right: number, bottom: number): Point[] => [
  {x: left, y: top},
  {x: right, y: top},
  {x: right, y: bottom},
  {x: left, y: bottom},
];
/** 2304 units draw 24 px, so a cut end is pulled back 12 px. */
const UNITS = 2304;
const line = (y: number): Point[] => Array.from({length: 51}, (_v, i) => ({x: 100 + 4 * i, y}));

type Lists = Partial<Record<ListName, unknown[]>>;
type El = {type: number; num: number; layerNum: number; userData: string | null; thickness: number; penType: number; penColor: number; recognizeResult?: unknown; pageNum?: number; lists: Lists};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** A partly erased stroke at height y: the hidden stroke `num`, and the pieces after it, each from left to right. */
type Erased = {num: number; y: number; pieces: {num: number; from: number; to: number; dy?: number; half?: number; layer?: number; original?: number}[]};
const outline = (y: number, from: number, to: number, half = 12): Point[] => rect(from, y - half, to, y + half);
const fileStrokes = (erased: Erased[]): StrokeSpec[] =>
  erased.flatMap(e => [
    {num: e.num, points: line(e.y), pressures: line(e.y).map((_p, i) => 1000 + i), width: UNITS, hidden: true, contours: [outline(e.y, 88, 312)]},
    ...e.pieces.map(p => ({num: p.num, width: UNITS, contours: [outline(e.y, p.from, p.to, p.half)], original: p.original ?? e.num, cutBy: [90]})),
  ]);
const pageItems = (erased: Erased[]): El[] =>
  erased.flatMap(e =>
    e.pieces.map(p => ({
      type: 0,
      num: p.num,
      layerNum: p.layer ?? 0,
      userData: null,
      thickness: UNITS,
      penType: 1,
      penColor: 157,
      recognizeResult: {predict_name: 'others'},
      lists: {points: [], contoursSrc: [outline(e.y + (p.dy ?? 0), p.from, p.to, p.half)]},
    })),
  );

const LAYERS: Layer[] = [
  {layerId: 1, name: 'Ink', isVisible: true, isCurrentLayer: false},
  {layerId: 0, name: 'Main Layer', isVisible: true, isCurrentLayer: true},
  {layerId: -1, name: 'Background Layer', isVisible: true, isCurrentLayer: false},
];

type Refusable = 'permit' | 'saveNote' | 'elements' | 'layers' | 'openFile' | 'createStroke' | 'writeSticker' | 'insertSticker' | 'openLayer' | 'moveLasso' | 'deleteLasso' | 'deletePieces';

class StandIn implements RebuildDevice {
  live: El[];
  file: El[];
  calls: string[] = [];
  logs: string[] = [];
  refuses = new Set<Refusable>();
  notMeasured: string | null = null;
  openLayerId = 0;
  bytes: Uint8Array;
  sticker: El[] = [];
  selection: El[] | null = null;
  /** How many stickers are taken and dropped, as when the note app is busy. */
  drops = 0;
  /** A sticker loses its last stroke. */
  losesOne = false;
  /** Runs once, right after the sticker is in. */
  meanwhile: (() => void) | null = null;
  filesOpened = 0;
  filesClosed = 0;
  clock = 0;

  constructor(erased: Erased[], others: El[] = [], version?: string) {
    this.live = [...pageItems(erased), ...others];
    this.file = clone(this.live);
    this.bytes = noteBytes([fileStrokes(erased)], version);
  }

  private call(text: string, name?: Refusable): boolean {
    this.calls.push(text);
    this.clock += 5;
    return !(name && this.refuses.has(name));
  }
  private give = (els: El[]): DeviceStroke[] =>
    els.map(el => ({type: el.type, numInPage: el.num, layerNum: el.layerNum, userData: el.userData, thickness: el.thickness, recognizeResult: el.recognizeResult, stroke: {penType: el.penType, penColor: el.penColor}, lists: el.lists}));
  private lists = (el: DeviceStroke): Lists => el.lists as Lists;

  permit = async () => this.call('permit', 'permit');
  saveNote = async () => {
    if (!this.call('save', 'saveNote')) {
      return false;
    }
    this.file = clone(this.live);
    return true;
  };
  elements = async () => (this.call('getElements', 'elements') ? this.give(clone(this.file)) : null);
  layers = async () => (this.call('getLayers', 'layers') ? LAYERS : null);
  openFile = async () => {
    if (!this.call('openFile', 'openFile')) {
      return null;
    }
    this.filesOpened += 1;
    return {size: this.bytes.length, read: async (a: number, b: number) => this.bytes.slice(a, b), close: () => {
        this.filesClosed += 1;
      }};
  };
  createStroke = async (): Promise<DeviceStroke | null> => (this.call('createElement', 'createStroke') ? {type: 0, stroke: {}, lists: {}} : null);
  listSize = async (el: DeviceStroke, list: ListName) => this.lists(el)[list]?.length ?? 0;
  listRead = async (el: DeviceStroke, list: ListName, start: number, count: number) => (this.lists(el)[list] ?? []).slice(start, start + count);
  listFill = async (el: DeviceStroke, list: ListName, values: unknown[]) => {
    this.lists(el)[list] = values;
    return true;
  };
  closeLasso = async () => {
    this.call('closeLasso');
    this.selection = null;
    return true;
  };
  openLayer = async (_open: RebuildPage, _layers: Layer[], layerId: number) => {
    if (!this.call('openLayer ' + layerId, 'openLayer')) {
      return false;
    }
    this.openLayerId = layerId;
    this.live = clone(this.file);
    return true;
  };
  writeSticker = async (strokes: DeviceStroke[]) => {
    if (!this.call('writeSticker ' + strokes.length, 'writeSticker')) {
      return null;
    }
    expect(strokes.every(s => s.layerNum === 0)).toBe(true);
    this.sticker = strokes.map(s => {
      const pen = s.stroke as {penType: number; penColor: number};
      return clone({type: 0, num: 0, layerNum: 0, userData: s.userData as string, thickness: s.thickness as number, penType: pen.penType, penColor: pen.penColor, recognizeResult: s.recognizeResult, pageNum: s.pageNum as number, lists: this.lists(s)});
    });
    return '/data/plugin/panels.sticker';
  };
  insertSticker = async () => {
    if (!this.call('insertSticker', 'insertSticker')) {
      return false;
    }
    if (this.drops > 0) {
      this.drops -= 1;
      return true;
    }
    let num = Math.max(0, ...this.live.map(el => el.num), ...[90]);
    const put = (this.losesOne ? this.sticker.slice(0, -1) : this.sticker).map(el => ({...clone(el), num: ++num, layerNum: this.openLayerId}));
    this.live.push(...put);
    this.selection = put;
    this.shift({x: 300, y: 200});
    this.meanwhile?.();
    return true;
  };
  private shift(by: Point) {
    for (const el of this.selection ?? []) {
      el.lists.points = (el.lists.points as Point[]).map(p => ({x: p.x + by.x, y: p.y + by.y}));
    }
  }
  /** Wider on the left than on the right, as round a thick and a thin stroke, so its middle is not the strokes' middle. */
  private box(): Rect | null {
    if (this.selection === null || this.selection.length === 0) {
      return null;
    }
    const points = this.selection.flatMap(el => el.lists.points as Point[]);
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    return {left: Math.min(...xs) - 20, top: Math.min(...ys) - 12, right: Math.max(...xs) + 8, bottom: Math.max(...ys) + 12};
  }
  lassoBox = async () => this.box();
  lassoItems = async () => (this.selection === null ? null : this.give(this.selection));
  moveLasso = async (to: Rect) => {
    if (!this.call('moveLasso', 'moveLasso')) {
      return false;
    }
    const from = this.box()!;
    expect([to.right - to.left, to.bottom - to.top]).toEqual([from.right - from.left, from.bottom - from.top]);
    this.shift({x: to.left - from.left, y: to.top - from.top});
    return true;
  };
  deleteLasso = async () => {
    if (!this.call('deleteLasso', 'deleteLasso')) {
      return false;
    }
    this.live = this.live.filter(el => !this.selection?.includes(el));
    this.selection = null;
    return true;
  };
  whyNoDelete = () => this.notMeasured;
  deletePieces = async (_open: RebuildPage, pieces: PieceOnPage[]) => {
    if (!this.call('deletePieces ' + pieces.map(p => p.num + '@' + p.layerId).join(','), 'deletePieces')) {
      return 'refused';
    }
    this.live = this.live.filter(el => !pieces.some(p => p.num === el.num));
    this.file = clone(this.live);
    return null;
  };
  sendAgain = async (_open: RebuildPage, strokes: DeviceStroke[]) => {
    this.call('sendAgain ' + strokes.length);
    return null;
  };
  wait = async (ms: number) => {
    this.clock += ms;
  };
  now = () => this.clock;
  log = (text: string) => {
    this.logs.push(text);
  };
  progress = () => {};

  /** The calls that can change the page, or make something to put on it. */
  writes = (): string[] => this.calls.filter(c => /^(createElement|writeSticker|insertSticker|moveLasso|deleteLasso|deletePieces|sendAgain|openLayer)/.test(c));
  nums = (): number[] => this.live.map(el => el.num);
  rebuilt = (): El[] => this.live.filter(el => el.userData?.startsWith('rebuilt|'));
}

const asks = (...nums: number[]): RebuildAsk[] => nums.map(num => ({num}));
/** The stroke at 500 with a bit erased out of its middle, and one at 700 with its right end erased. */
const TWO: Erased[] = [
  {num: 4, y: 500, pieces: [{num: 6, from: 88, to: 180}, {num: 7, from: 222, to: 312}]},
  {num: 10, y: 700, pieces: [{num: 12, from: 88, to: 200}]},
];
const whole = (num: number, y: number): El => ({type: 0, num, layerNum: 0, userData: null, thickness: UNITS, penType: 1, penColor: 0, lists: {points: line(y), contoursSrc: [outline(y, 88, 312)]}});

describe('a rebuild that works', () => {
  it('puts the new strokes in, finds them, and only then deletes the pieces', async () => {
    const dev = new StandIn(TWO, [whole(20, 900)]);
    const report = await runRebuild(dev, OPEN, asks(6, 7));
    expect(report).toMatchObject({outcome: 'done', asked: 2, rebuilt: [6, 7], kept: [], left: [], strokes: 2, problem: null, failedStep: null, sentAgain: true, leftOnLayer: false});
    expect(dev.calls).toEqual([
      'permit',
      'save',
      'getElements',
      'openFile',
      'createElement',
      'createElement',
      'save',
      'getLayers',
      'closeLasso',
      'writeSticker 2',
      'insertSticker',
      'moveLasso',
      'closeLasso',
      'save',
      'getElements',
      'deletePieces 6@0,7@0',
      'getElements',
      'sendAgain 2',
    ]);
    expect([dev.filesOpened, dev.filesClosed]).toEqual([1, 1]);
  });

  it('rebuilds only the strokes asked for', async () => {
    const dev = new StandIn(TWO, [whole(20, 900)]);
    const before = clone(dev.live);
    expect((await runRebuild(dev, OPEN, asks(7))).rebuilt).toEqual([7]);
    expect(dev.live.filter(el => !el.userData)).toEqual(before.filter(el => el.num !== 7));
    expect(dev.rebuilt()).toHaveLength(1);
  });

  it('gives a new stroke the pen of the piece and the points, pressures and angles of the hidden stroke', async () => {
    const dev = new StandIn(TWO);
    await runRebuild(dev, OPEN, asks(6));
    const [el] = dev.rebuilt();
    expect(el).toMatchObject({penType: 1, penColor: 157, thickness: UNITS, pageNum: 0, layerNum: 0});
    const points = el.lists.points as Point[];
    // In its place: the uncut end where it was, the cut end half a width back from 176, the last point inside the old edge at 180.
    expect(points[0]).toEqual({x: 100, y: 500});
    expect(points[points.length - 1]).toEqual({x: 164, y: 500});
    expect((el.lists.pressures as number[]).slice(0, 3)).toEqual([1000, 1001, 1002]);
    expect(el.lists.angles).toHaveLength(points.length);
    expect(el.lists.flagDraw).toHaveLength(points.length);
    expect(el.recognizeResult).toEqual({predict_name: 'others', up_left_point_x: 100, up_left_point_y: 500, down_right_point_x: 164, down_right_point_y: 500});
  });

  it('cuts where the caller asks, and a piece of which nothing stays goes without a new stroke', async () => {
    const dev = new StandIn(TWO);
    const seen: unknown[] = [];
    const report = await runRebuild(dev, OPEN, [
      {
        num: 6,
        cut: s => {
          seen.push([s.penType, s.units]);
          return [s.samples.slice(0, 5), s.samples.slice(8, 12)];
        },
      },
      {num: 7, cut: () => []},
    ]);
    expect(seen).toEqual([[1, UNITS]]);
    expect(report).toMatchObject({outcome: 'done', rebuilt: [6, 7], strokes: 2});
    expect(dev.rebuilt().map(el => (el.lists.points as Point[]).map(p => p.x))).toEqual([
      [100, 104, 108, 112, 116],
      [132, 136, 140, 144],
    ]);
    expect(dev.nums()).not.toContain(7);
  });

  it('opens the layer of the pieces, waits, and opens the layer the user was on again', async () => {
    const dev = new StandIn([{num: 4, y: 500, pieces: [{num: 6, from: 88, to: 180, layer: 1}, {num: 7, from: 222, to: 312}]}]);
    const report = await runRebuild(dev, OPEN, asks(6, 7));
    expect(report).toMatchObject({outcome: 'done', rebuilt: [6, 7], leftOnLayer: false});
    // The open layer first, so the note loads again as few times as it can.
    expect(dev.writes()).toEqual(['createElement', 'createElement', 'writeSticker 1', 'insertSticker', 'moveLasso', 'writeSticker 1', 'openLayer 1', 'insertSticker', 'moveLasso', 'openLayer 0', 'deletePieces 7@0,6@1', 'sendAgain 2']);
    expect(dev.rebuilt().map(el => el.layerNum)).toEqual([0, 1]);
  });

  it('sends the sticker again when the Supernote drops the first one', async () => {
    const dev = new StandIn(TWO);
    dev.drops = 1;
    expect((await runRebuild(dev, OPEN, asks(6))).outcome).toBe('done');
    expect(dev.calls.filter(c => c === 'insertSticker')).toHaveLength(2);
    expect(dev.rebuilt()).toHaveLength(1);
  });

  it('works out a crumb between two points of the hidden stroke from its outline', async () => {
    const dev = new StandIn([{num: 4, y: 500, pieces: [{num: 6, from: 201, to: 203, half: 8}]}]);
    const made = await makeStrokes(dev, OPEN, asks(6));
    expect(made.left).toEqual([]);
    expect(made.pieces[0].strokes).toHaveLength(1);
    expect(made.pieces[0].strokes[0].points.every(p => p.x >= 200 && p.x <= 204 && p.y >= 488 && p.y <= 512)).toBe(true);
  });
});

describe('what is left alone and counted, with no write call', () => {
  const left = async (dev: StandIn, nums: number[]) => {
    const before = clone(dev.live);
    const report = await runRebuild(dev, OPEN, asks(...nums));
    expect(dev.live).toEqual(before);
    expect(dev.writes()).toEqual([]);
    expect(report).toMatchObject({outcome: 'nothing', rebuilt: [], strokes: 0});
    return leftCounts(report.left);
  };

  it('a piece the user moved', async () => {
    expect(await left(new StandIn([{num: 4, y: 500, pieces: [{num: 6, from: 88, to: 180, dy: 60}]}]), [6])).toEqual({moved: 1});
  });
  it('a piece whose hidden stroke is gone', async () => {
    expect(await left(new StandIn([{num: 4, y: 500, pieces: [{num: 6, from: 88, to: 180, original: 3}, {num: 7, from: 222, to: 312, original: -1}]}]), [6, 7])).toEqual({gone: 2});
  });
  it('a whole stroke, and a number that is not on the page', async () => {
    expect(await left(new StandIn(TWO, [whole(20, 900)]), [20, 99])).toEqual({'not-a-piece': 2});
  });
  it('a stroke the note file has points for, whatever the library answers', async () => {
    const dev = new StandIn([{num: 4, y: 500, pieces: [{num: 6, from: 88, to: 180}]}]);
    dev.bytes = noteBytes([[{num: 6, points: line(500), contours: [outline(500, 88, 312)]}]]);
    expect(await left(dev, [6])).toEqual({'not-a-piece': 1});
  });
  it('every piece when the note file has another layout', async () => {
    expect(await left(new StandIn(TWO, [], 'noteSN_FILE_VER_20270101'), [6, 7, 12])).toEqual({'unknown-layout': 3});
  });
  it('every piece when the note file cannot be opened or is damaged', async () => {
    const closed = new StandIn(TWO);
    closed.refuses.add('openFile');
    expect(await left(closed, [6, 7])).toEqual({unreadable: 2});
    const damaged = new StandIn(TWO);
    damaged.bytes = damaged.bytes.slice(0, 60);
    expect(await left(damaged, [6, 7])).toEqual({unreadable: 2});
    expect(damaged.filesClosed).toBe(1);
  });

  it('counts the left ones beside those it rebuilds', async () => {
    const dev = new StandIn([...TWO, {num: 30, y: 900, pieces: [{num: 32, from: 88, to: 180, dy: 60}]}]);
    const report = await runRebuild(dev, OPEN, asks(6, 32, 12, 6));
    expect(report).toMatchObject({outcome: 'done', asked: 3, rebuilt: [6, 12], left: [{num: 32, why: 'moved'}]});
    expect(dev.nums()).toEqual(expect.arrayContaining([7, 32]));
  });

  it('a piece whose strokes the Supernote does not make, or whose cut leaves a single point', async () => {
    const dev = new StandIn(TWO);
    dev.refuses.add('createStroke');
    expect(await runRebuild(dev, OPEN, asks(6))).toMatchObject({outcome: 'nothing', left: [{num: 6, why: 'not-made'}]});
    const single = new StandIn(TWO);
    expect(await runRebuild(single, OPEN, [{num: 6, cut: s => [s.samples.slice(0, 1)]}])).toMatchObject({outcome: 'nothing', left: [{num: 6, why: 'not-made'}]});
    expect([...dev.writes(), ...single.writes()]).toEqual(['createElement']);
  });
});

describe('a step that fails never costs ink', () => {
  const PIECES = [6, 7, 12];
  const run = async (dev: StandIn, nums = [6, 7]) => {
    const report = await runRebuild(dev, OPEN, asks(...nums));
    expect(report.problem).not.toBeNull();
    expect(report.failedStep).not.toBeNull();
    return report;
  };
  const allThere = (dev: StandIn) => expect(dev.nums()).toEqual(expect.arrayContaining(PIECES));

  it.each(['permit', 'saveNote', 'elements'] as Refusable[])('%s refused: nothing is written', async name => {
    const dev = new StandIn(TWO);
    dev.refuses.add(name);
    expect(await run(dev)).toMatchObject({outcome: 'not-read', problem: REBUILD_PROBLEMS['not-read']});
    expect(dev.writes()).toEqual([]);
  });

  it('while the delete is not measured, no stroke is put on the page', async () => {
    const dev = new StandIn(TWO);
    dev.notMeasured = 'Not measured yet.';
    const before = clone(dev.live);
    expect(await run(dev)).toMatchObject({outcome: 'not-ready', problem: 'Not measured yet.', kept: [6, 7], rebuilt: []});
    expect(dev.live).toEqual(before);
    expect(dev.writes()).toEqual(['createElement', 'createElement']);
  });

  it.each(['writeSticker', 'insertSticker', 'moveLasso'] as Refusable[])('%s refused: the page is as it was', async name => {
    const dev = new StandIn(TWO);
    dev.refuses.add(name);
    const before = clone(dev.live);
    expect(await run(dev)).toMatchObject({outcome: 'not-written', kept: [6, 7], rebuilt: []});
    expect(dev.live).toEqual(before);
    expect(dev.calls.some(c => c.startsWith('deletePieces'))).toBe(false);
  });

  it('new strokes that can be neither placed nor taken away: the pieces stay and the answer says the page is unsure', async () => {
    const dev = new StandIn(TWO);
    dev.refuses.add('moveLasso').add('deleteLasso');
    expect((await run(dev)).outcome).toBe('unsure');
    allThere(dev);
  });

  it('a sticker that is dropped every time: the pieces stay', async () => {
    const dev = new StandIn(TWO);
    dev.drops = 9;
    expect((await run(dev)).outcome).toBe('unsure');
    allThere(dev);
  });

  it('one new stroke not found: every piece stays, also the one whose stroke is there', async () => {
    const dev = new StandIn(TWO);
    dev.losesOne = true;
    expect(await run(dev)).toMatchObject({outcome: 'not-found', rebuilt: [], kept: [6, 7]});
    allThere(dev);
    expect(dev.calls.some(c => c.startsWith('deletePieces'))).toBe(false);
  });

  it('a refused delete: the new strokes and the pieces are both there', async () => {
    const dev = new StandIn(TWO);
    dev.refuses.add('deletePieces');
    expect(await run(dev)).toMatchObject({outcome: 'not-removed', rebuilt: [], kept: [6, 7], strokes: 2});
    allThere(dev);
    expect(dev.rebuilt()).toHaveLength(2);
  });

  it('a delete that answers yes and does nothing: no piece counts as gone', async () => {
    const dev = new StandIn(TWO);
    dev.deletePieces = async () => null;
    expect(await run(dev)).toMatchObject({outcome: 'unsure', rebuilt: [], kept: [6, 7]});
  });

  it('deletes a piece by its number in the last read, and never another item that has the old number', async () => {
    const dev = new StandIn(TWO);
    // The numbers shift by one while the strokes go in: 6 becomes 7 and 7 becomes 8.
    dev.meanwhile = () => dev.live.forEach(el => (el.num += 1));
    expect(await runRebuild(dev, OPEN, asks(6))).toMatchObject({outcome: 'done', rebuilt: [6]});
    expect(dev.calls).toContain('deletePieces 7@0');
    expect(dev.live.filter(el => !el.userData).map(el => (el.lists.contoursSrc as Point[][])[0][0])).toEqual([
      {x: 222, y: 488},
      {x: 88, y: 688},
    ]);
  });

  it('a piece that is no longer as it was read is not deleted', async () => {
    const dev = new StandIn(TWO);
    dev.meanwhile = () => {
      const el = dev.live.find(e => e.num === 6)!;
      el.lists.contoursSrc = [outline(500, 88, 140)];
    };
    expect(await run(dev)).toMatchObject({outcome: 'not-removed', rebuilt: [7], kept: [6]});
    expect(dev.nums()).toContain(6);
  });

  it('a layer that does not open: its pieces stay, those of the open layer are rebuilt', async () => {
    const dev = new StandIn([{num: 4, y: 500, pieces: [{num: 6, from: 88, to: 180, layer: 1}, {num: 7, from: 222, to: 312}]}]);
    dev.refuses.add('openLayer');
    expect(await run(dev)).toMatchObject({outcome: 'not-written', failedStep: 'modifyLayers', rebuilt: [7], kept: [6]});
    expect(dev.nums()).toContain(6);
  });

  it('a call that throws after the sticker: no piece is deleted', async () => {
    const dev = new StandIn(TWO);
    dev.lassoItems = async () => {
      throw new Error('gone wrong');
    };
    expect(await run(dev)).toMatchObject({outcome: 'unsure', failedStep: 'threw: gone wrong'});
    allThere(dev);
  });
});

describe('a rebuilt stroke is the user\'s drawing', () => {
  it('carries no tag of this plugin, and Clear removes it', async () => {
    const dev = new StandIn(TWO);
    await runRebuild(dev, OPEN, asks(6));
    const [el] = dev.rebuilt();
    const tag = readTag(el.userData);
    expect(tag !== null && isOwnMark(tag.mark)).toBe(false);
    const raw: RawElement = {type: 0, numInPage: el.num, layerNum: 0, userData: el.userData, stroke: {penColor: el.penColor}};
    const item = toItem(raw, el.lists.points as Point[], new Set());
    expect(protectionOf(item)).toBeNull();
    const panel = {kind: 'own' as const, rect: {left: 50, top: 400, right: 400, bottom: 600}, halfBorder: 4};
    expect(sortPage([item], panel).entries).toEqual([{num: el.num, layerId: 0, where: 'inside'}]);
  });
});

describe('the log line', () => {
  it('is one "rebuild:" line per run, with the counts and the four times', async () => {
    const dev = new StandIn([...TWO, {num: 30, y: 900, pieces: [{num: 32, from: 88, to: 180, dy: 60}]}]);
    const report = await runRebuild(dev, OPEN, asks(6, 7, 32));
    const lines = dev.logs.filter(l => l.startsWith('rebuild: '));
    expect(lines).toEqual([rebuildLogLine(report)]);
    expect(lines[0]).toMatch(/^rebuild: asked 3, rebuilt 2, new strokes 2, kept 0, left 1 \(moved 1\), ended done, read page \d+ ms, read file \d+ ms, make \d+ ms, write \d+ ms, total \d+ ms$/);
    expect(report.totalMs).toBe(report.readPageMs + report.readFileMs + report.makeMs + report.writeMs);
  });
});
