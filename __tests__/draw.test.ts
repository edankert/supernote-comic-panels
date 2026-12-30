/**
 * Draw on the main page against a stand-in Supernote with layers, an open layer, a selection, a sticker file and an undo
 * list. As on the device: a sticker lands in the middle of the page on the open layer, whatever layer its elements name, in
 * a box a little wider than its lines; closing its selection adds one undo step; a lasso takes every item of the open layer
 * that lies even partly in its rectangle (counting the pen's width), and deleting by the lasso is an undo step of its own.
 * Calls that work on the note's file (insertElements, deleteElements, reloadFile) empty the undo list, and getElements
 * gives the list from before an insertElements until reloadFile.
 */
import type {Point, Rect} from '../src/geometry';
import {sameGaps} from '../src/layouts';

type El = {
  numInPage: number;
  layerNum: number;
  userData: string;
  type: number;
  label?: string;
  geometry?: {type: string; points: Point[]; penColor: number; penWidth: number};
  stroke?: {penColor: number; points: {size: () => Promise<number>; getRange: (a: number, b: number) => Promise<Point[]>}};
  /** A freehand stroke's points, for the stand-in's lasso. */
  pts?: Point[];
};
type Box = {left: number; top: number; right: number; bottom: number};
type StandInLayer = {layerId: number; name: string; isCurrentLayer: boolean; isVisible: boolean};

const mockNote = {
  layers: [] as StandInLayer[],
  page: [] as El[],
  sticker: [] as El[],
  held: null as El[] | null,
  box: null as Box | null,
  /** What the page held before each step that undo can take back. */
  undo: [] as El[][],
  before: null as El[] | null,
  /** What getElements gives between an insertElements and the next reloadFile. */
  stale: null as El[] | null,
  calls: [] as string[],
  refuse: [] as string[],
  next: 100,
  /** How many of the next stickers the device answers with success and places nothing, as when the note is still loading. */
  dropStickers: 0,
  /** When true, getLassoElements gives the items without their userData. */
  noUserData: false,
  /** Each resizeLassoRect: the rectangle asked for and the box it replaced. */
  resizes: [] as {to: Box; box: Box}[],
  /** The stand-in's time in ms: the waits of the code move it on, the calls take none. */
  clock: 0,
  /**
   * After insertLayer the note app loads the page again, until this time. It reads the list of layers when the load starts
   * and writes it back when it ends, so a modifyLayers sent in between is lost although it answers success (measured on a
   * Supernote A5 X2, 100 to 135 ms). A sticker sent in between is dropped.
   */
  loadUntil: 0,
  /** When each insertLayer and modifyLayers was sent, and each list modifyLayers was sent. */
  sent: [] as {call: string; at: number; open: number | undefined}[],
  /** When true, insertLayer makes the layer and does not open it. */
  insertLayerOpensNothing: false,
  /** A layer modifyLayers cannot open: the call answers success and the open layer stays. */
  cannotOpen: null as number | null,
  /** How far off its box resizeLassoRect puts the lines, or null when it puts them where asked (TASK-0150). */
  slip: null as Point | null,
  /**
   * What the selection held before it was moved. As on the Supernote, getLassoRect answers with the old box after
   * resizeLassoRect, and getLassoElements is taken to answer with the old places too, until another selection is made.
   */
  beforeMove: null as {box: {left: number; top: number; right: number; bottom: number}; held: unknown[]} | null,
  /** What the next reads of the page give instead of the page, in turn, once the box was moved (TASK-0150). */
  oldLists: [] as ((page: unknown[]) => unknown[])[],
  /** What getElements does once the box was moved. */
  afterMove: null as 'refused' | 'never' | null,
  /** The last time limit Draw set on a call; only the stand-in runs it out. */
  limit: null as (() => void) | null,
  /** The layer a sticker's lines land on, when the note app has another one open than getLayers says. */
  stickerLandsOn: null as number | null,
  /** Calls that throw instead of answering. */
  throws: [] as string[],
  /** What getCurrentFilePath and getCurrentPageNum answer (TASK-0156). */
  openNote: '/Note/a.note',
  openPage: 0,
  /** The first call of this name changes what is open: the user turns the page or opens another note meanwhile. */
  turn: null as {on: string; note?: string; page?: number} | null,
  /** The read of the open note gives no answer. */
  noOpenAnswer: false,
  /** When true, getLassoElements gives the items without their layerNum. */
  noLayerNum: false,
  /** The ids of each sortLayers call, top first. */
  sorted: [] as number[][],
  /** When true, the selection of a lasso round the whole page misses one item. */
  lassoMisses: false,
  /** When true, insertElements leaves out the first element it is given. */
  insertLoses: false,
  /** When set, a save moves every point not yet saved as the Supernote's write and read do (supernote-plugins-common REF-0011). */
  drift: null as ((p: Point) => Point) | null,
  /** The items whose points have been through `drift`. */
  stored: new WeakSet<object>(),
  /**
   * When set, the stand-in writes, draws and reads points as a Supernote X2 was seen to with a page of 1920 x 2560
   * (TASK-0182): the page holds the pixel each point was written at, which is where it is drawn; a read of the page gives
   * it through the note's finer units; a sticker lands in the top left corner, moved by a whole number of pixels; and its
   * selection reads each written point by one rounding, less that move.
   */
  device: false,
  /** What the selection of the sticker just put in answers for each of its items. */
  selection: new Map<number, Point[]>(),
  /** When set, the selection of a sticker answers each written point through this, less the sticker's move (TASK-0182). */
  selRead: null as ((p: Point) => Point) | null,
};
/** The page read: stored in units of the page's size minus one, read with the size. Across runs from the right edge. */
const mockPageRead = (p: Point): Point => ({
  x: 1919 - Math.round((Math.round(((1919 - p.x) * 16224) / 1919) * 1920) / 16224),
  y: Math.round((Math.round((p.y * 21632) / 2559) * 2560) / 21632),
});
const mockSelRead = (p: Point): Point => ({x: 1919 - Math.round(((1919 - p.x) * 1920) / 1919), y: Math.round((p.y * 2560) / 2559)});
const mockAsRead = (els: El[]): El[] => (mockNote.device ? els.map(e => mockMove(e, mockPageRead)) : els);
const mockOpen = () => mockNote.layers.find(l => l.isCurrentLayer)?.layerId ?? 0;
const mockPoints = (e: El): Point[] => e.geometry?.points ?? e.pts ?? [];
const mockHalf = (e: El) => (e.geometry ? e.geometry.penWidth / 96 / 2 : 0);
/** The drawn box of the elements: their points, widened by half of each one's pen. */
const mockExtents = (els: El[]): Box => {
  const r = {left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity};
  for (const e of els) {
    for (const p of mockPoints(e)) {
      r.left = Math.min(r.left, p.x - mockHalf(e));
      r.top = Math.min(r.top, p.y - mockHalf(e));
      r.right = Math.max(r.right, p.x + mockHalf(e));
      r.bottom = Math.max(r.bottom, p.y + mockHalf(e));
    }
  }
  return r;
};
/** True when a segment, widened by `half`, reaches into the rectangle (clipping the segment against the widened rectangle). */
const mockCrosses = (a: Point, b: Point, r: Box, half: number): boolean => {
  const [x0, y0, x1, y1] = [r.left - half, r.top - half, r.right + half, r.bottom + half];
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (const [p, q] of [
    [-dx, a.x - x0],
    [dx, x1 - a.x],
    [-dy, a.y - y0],
    [dy, y1 - a.y],
  ]) {
    if (p === 0) {
      if (q < 0) {
        return false;
      }
      continue;
    }
    const t = q / p;
    if (p < 0) {
      t0 = Math.max(t0, t);
    } else {
      t1 = Math.min(t1, t);
    }
    if (t0 > t1) {
      return false;
    }
  }
  return true;
};
const mockTouches = (e: El, r: Box): boolean => {
  const pts = mockPoints(e);
  if (pts.length === 1) {
    return mockCrosses(pts[0], pts[0], r, mockHalf(e));
  }
  return pts.some((p, i) => i > 0 && mockCrosses(pts[i - 1], p, r, mockHalf(e)));
};
const mockAnswer = (name: string, run: () => unknown = () => true) => {
  mockNote.calls.push(name);
  if (mockNote.turn?.on === name) {
    Object.assign(mockNote, {openNote: mockNote.turn.note ?? mockNote.openNote, openPage: mockNote.turn.page ?? mockNote.openPage, turn: null});
  }
  if (mockNote.throws.includes(name)) {
    throw new Error(name + ' threw');
  }
  if (mockNote.refuse.includes(name)) {
    return {success: false, error: {code: 1, message: 'refused'}};
  }
  const result = run();
  return result === undefined ? {success: false, error: {code: 904, message: 'no lasso'}} : {success: true, result};
};
const mockMove = (e: El, f: (p: Point) => Point): El => (e.geometry ? {...e, geometry: {...e.geometry, points: e.geometry.points.map(f)}} : e);

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1, getDeviceType: async () => 5, getPluginDirPath: async () => '/plugin'},
  FileUtils: {},
  PluginNoteAPI: {
    saveCurrentNote: async () =>
      mockAnswer('saveCurrentNote', () => {
        const trip = mockNote.drift;
        if (trip) {
          mockNote.page = mockNote.page.map(e => {
            if (mockNote.stored.has(e)) {
              return e;
            }
            const out = mockMove(e, trip);
            mockNote.stored.add(out);
            return out;
          });
        }
        return true;
      }),
  },
  PluginCommAPI: {
    getCurrentFilePath: async () => {
      if (mockNote.noOpenAnswer) {
        Promise.resolve().then(() => mockNote.limit?.());
        return new Promise(() => {});
      }
      return {success: true, result: mockNote.openNote};
    },
    getCurrentPageNum: async () => ({success: true, result: mockNote.openPage}),
    createElement: async () => ({success: true, result: {type: 700}}),
    reloadFile: async () =>
      mockAnswer('reloadFile', () => {
        Object.assign(mockNote, {undo: [], stale: null, held: null, box: null});
        return true;
      }),
    convertElement2Sticker: async (p: {elements: El[]; stickerPath: string}) =>
      mockAnswer('convertElement2Sticker', () => {
        mockNote.sticker = p.elements.map(e => ({...e}));
        // As on the device: a sticker whose elements name a layer other than the main layer is refused.
        return p.stickerPath === '/plugin/panels.sticker' && p.elements.every(e => e.layerNum === 0);
      }),
    insertSticker: async () =>
      mockAnswer('insertSticker', () => {
        if (mockNote.dropStickers > 0 || mockNote.clock < mockNote.loadUntil) {
          mockNote.dropStickers--;
          return true;
        }
        mockNote.before = mockNote.page;
        if (mockNote.device) {
          const e = mockExtents(mockNote.sticker);
          const [ox, oy] = [Math.floor(e.left) - 2, Math.floor(e.top) - 2];
          mockNote.held = mockNote.sticker.map(el => ({...mockMove(el, p => ({x: p.x - ox, y: p.y - oy})), layerNum: mockOpen(), numInPage: mockNote.next++}));
          mockNote.selection = new Map(
            mockNote.held.map((el, i) => [el.numInPage, mockPoints(mockNote.sticker[i]).map(p => ({x: mockSelRead(p).x - ox, y: mockSelRead(p).y - oy}))]),
          );
          mockNote.page = [...mockNote.page, ...mockNote.held];
          mockNote.box = {left: 0, top: 0, right: Math.ceil(e.right) - ox + 2, bottom: Math.ceil(e.bottom) - oy + 2};
          return true;
        }
        // In the middle of the page (1000 x 1200), on the open layer, in its own order.
        const b = mockExtents(mockNote.sticker);
        const dx = Math.round(500 - (b.left + b.right) / 2);
        const dy = Math.round(600 - (b.top + b.bottom) / 2);
        mockNote.held = mockNote.sticker.map(e => ({...mockMove(e, p => ({x: p.x + dx, y: p.y + dy})), layerNum: mockNote.stickerLandsOn ?? mockOpen(), numInPage: mockNote.next++}));
        mockNote.page = [...mockNote.page, ...mockNote.held];
        const sel = mockNote.selRead;
        mockNote.selection = new Map(sel ? mockNote.held.map((el, i) => [el.numInPage, mockPoints(mockNote.sticker[i]).map(p => ({x: sel(p).x + dx, y: sel(p).y + dy}))]) : []);
        mockNote.box = {left: Math.floor(b.left + dx - 8), top: Math.floor(b.top + dy - 8), right: Math.ceil(b.right + dx + 8), bottom: Math.ceil(b.bottom + dy + 8)};
        return true;
      }),
    getLassoRect: async () => mockAnswer('getLassoRect', () => mockNote.beforeMove?.box ?? mockNote.box ?? undefined),
    resizeLassoRect: async (to: Box) =>
      mockAnswer('resizeLassoRect', () => {
        const box = mockNote.box!;
        mockNote.resizes.push({to, box});
        // A change of size scales the lines, as on the device; a move shifts them.
        const sx = (to.right - to.left) / (box.right - box.left);
        const sy = (to.bottom - to.top) / (box.bottom - box.top);
        const slip = mockNote.slip ?? {x: 0, y: 0};
        mockNote.beforeMove ??= {box, held: mockNote.held!};
        const moved = mockNote.held!.map(e => mockMove(e, p => ({x: to.left + (p.x - box.left) * sx + slip.x, y: to.top + (p.y - box.top) * sy + slip.y})));
        mockNote.page = mockNote.page.map(e => moved.find(m => m.numInPage === e.numInPage) ?? e);
        mockNote.held = moved;
        mockNote.box = to;
        return true;
      }),
    setLassoBoxState: async () =>
      mockAnswer('setLassoBoxState', () => {
        mockNote.beforeMove = null;
        if (!mockNote.held) {
          return undefined;
        }
        if (mockNote.before) {
          mockNote.undo.push(mockNote.before);
        }
        Object.assign(mockNote, {held: null, box: null, before: null});
        return true;
      }),
    lassoElements: async (r: Box) =>
      mockAnswer('lassoElements', () => {
        mockNote.beforeMove = null;
        mockNote.selection = new Map();
        mockNote.held = mockNote.page.filter(e => e.layerNum === mockOpen() && mockTouches(e, r));
        mockNote.box = r;
        mockNote.before = null;
        return true;
      }),
    getLassoElements: async () =>
      mockAnswer('getLassoElements', () =>
        mockNote.held
          ? ((mockNote.beforeMove?.held ?? mockNote.held) as El[]).slice(mockNote.lassoMisses && mockNote.box && mockNote.box.right - mockNote.box.left >= 1000 ? 1 : 0).map(e => {
              const own = mockNote.selection.get(e.numInPage);
              const read = own ? {...e, geometry: {...e.geometry!, points: own}} : mockAsRead([e])[0];
              const out: Partial<El> = mockNote.noUserData ? {...read, userData: undefined} : {...read};
              if (mockNote.noLayerNum) {
                delete out.layerNum;
              }
              return out;
            })
          : undefined,
      ),
    deleteLassoElements: async () =>
      mockAnswer('deleteLassoElements', () => {
        mockNote.beforeMove = null;
        const gone = mockNote.held!;
        mockNote.undo.push(mockNote.before ?? mockNote.page);
        mockNote.page = mockNote.page.filter(e => !gone.some(g => g.numInPage === e.numInPage));
        Object.assign(mockNote, {held: null, box: null, before: null});
        return true;
      }),
    insertPageElements: async () => mockAnswer('insertPageElements'),
    deletePageElements: async () => mockAnswer('deletePageElements'),
    batchUpdatePageElements: async () => mockAnswer('batchUpdatePageElements'),
  },
  PluginFileAPI: {
    getLayers: async () => mockAnswer('getLayers', () => [...mockNote.layers, {layerId: -1, name: 'Background Layer', isCurrentLayer: false, isVisible: true}]),
    sortLayers: async (_f: string, _p: number, ids: number[]) =>
      mockAnswer('sortLayers', () => {
        mockNote.sorted.push(ids);
        // Error 806 on the device when the background is named.
        const background = mockNote.layers.filter(l => l.layerId < 0);
        if (ids.some(id => id < 0) || ids.length !== mockNote.layers.length - background.length) {
          return false;
        }
        mockNote.undo.push(mockNote.page);
        mockNote.layers = [...ids.map(id => mockNote.layers.find(l => l.layerId === id)!), ...background];
        return true;
      }),
    modifyLayers: async (_f: string, _p: number, layers: StandInLayer[]) =>
      mockAnswer('modifyLayers', () => {
        if (layers.some(l => l.layerId < 0)) {
          return false;
        }
        const wanted = layers.find(l => l.isCurrentLayer)?.layerId;
        mockNote.sent.push({call: 'modifyLayers', at: mockNote.clock, open: wanted});
        // The note app's old list is written over this one when the load ends, so nothing of it stays.
        if (mockNote.clock < mockNote.loadUntil || wanted === mockNote.cannotOpen) {
          return true;
        }
        mockNote.layers = layers;
        return true;
      }),
    insertLayer: async (_f: string, _p: number, layer: StandInLayer) =>
      mockAnswer('insertLayer', () => {
        const opens = layer.isCurrentLayer && !mockNote.insertLayerOpensNothing;
        const others = opens ? mockNote.layers.map(l => ({...l, isCurrentLayer: false})) : mockNote.layers;
        mockNote.layers = [{...layer, isCurrentLayer: opens}, ...others];
        mockNote.loadUntil = mockNote.clock + 135;
        mockNote.sent.push({call: 'insertLayer', at: mockNote.clock, open: opens ? layer.layerId : undefined});
        return true;
      }),
    getElements: () => {
      if (mockNote.resizes.length > 0 && mockNote.afterMove === 'never') {
        Promise.resolve().then(() => mockNote.limit?.());
        return new Promise(() => {});
      }
      if (mockNote.resizes.length > 0 && mockNote.afterMove === 'refused') {
        return Promise.resolve({success: false, error: {code: 1, message: 'refused'}});
      }
      return Promise.resolve(
        mockAnswer('getElements', () => {
          const answer = mockNote.resizes.length > 0 ? mockNote.oldLists.shift() : undefined;
          return mockAsRead(mockNote.stale ?? (answer ? (answer(mockNote.page) as El[]) : mockNote.page));
        }),
      );
    },
    insertElements: async (_f: string, _p: number, els: El[]) =>
      mockAnswer('insertElements', () => {
        mockNote.stale ??= mockNote.page;
        mockNote.page = [...mockNote.page, ...els.slice(mockNote.insertLoses ? 1 : 0).map(e => ({...e, numInPage: mockNote.next++}))];
        mockNote.undo = [];
        return true;
      }),
    deleteElements: async (_f: string, _p: number, nums: number[]) =>
      mockAnswer('deleteElements', () => {
        mockNote.page = mockNote.page.filter(e => !nums.includes(e.numInPage));
        mockNote.undo = [];
        return true;
      }),
  },
}));

import {PluginCommAPI} from 'sn-plugin-lib';
import {EMPTY_PAGE_MARGIN, panelAtPoint, planMerge, planRemove, planSplit, plannedLines, wallsWithPlan, type LineChange, type LineOptions, type PlannedChange, type PlannedLine, type SelectedPanel} from '../src/edits';
import type {ReadElement} from '../src/panels';
import {applyPageStrokes, emptyGrid, type CellGrid} from '../src/pixels';
import {
  UNDO_LOST_MESSAGE,
  afterDrawPlanMessage,
  noUndoLine,
  pageLinesFor,
  plannedLineLogLine,
  readTag,
  writeTag,
  type LayerChoice,
} from '../src/plan';
import {drawPlan} from '../src/supernote';
import {everyOwnLine} from '../src/plan';
import {PANELS_MISPLACED_TEXT, drawUnfinished, templateMayFollow} from '../src/template';
import {READ_BACK_WAIT_MS} from '../src/plan';
import {readShapeMark, shapeMarkSettings} from '../src/shapeMark';
import type {KeptShape} from '../src/edits';

const SIZE = {width: 1000, height: 1200};
const PAGE = {filePath: '/Note/a.note', page: 0, size: SIZE};
const PANELS: LayerChoice = {kind: 'existing', layerId: 1};
/** A template panel: its border is in the template, not on the note. */
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};
const boxLines = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
const WALLS: CellGrid = applyPageStrokes(
  emptyGrid(SIZE),
  boxLines(P).map((points, order) => ({points, white: false, order, straight: true, widthPx: 6})),
).walls;

const black = (a: Point, b: Point): PlannedLine => ({a, b, white: false, widthPx: 6, units: 576, penColor: 0});
const white = (a: Point, b: Point, widthPx = 14): PlannedLine => ({a, b, white: true, widthPx, units: Math.round(widthPx * 96), penColor: 254});
/** A split of the template panel into a left and a right half with a gap of 48: two new borders, white over the old border in the gap. */
const SPLIT: LineChange = {
  kind: 'split',
  points: [{x: 400, y: 500}],
  lines: [black({x: 376, y: 97}, {x: 376, y: 903}), black({x: 424, y: 97}, {x: 424, y: 903}), white({x: 386, y: 100}, {x: 414, y: 100}), white({x: 386, y: 900}, {x: 414, y: 900})],
};

let nextNum = 1;
const ruled = (label: string, a: Point, b: Point, layerNum: number, userData = '', units = 576, penColor = 0): El => ({
  label,
  numInPage: nextNum++,
  type: 700,
  layerNum,
  userData,
  geometry: {type: 'straightLine', points: [a, b], penColor, penWidth: units},
});
/** A freehand stroke of the user's; the device gives its points through an accessor. */
const stroke = (label: string, points: Point[], layerNum: number): El => ({
  label,
  numInPage: nextNum++,
  type: 0,
  layerNum,
  userData: '',
  pts: points,
  stroke: {penColor: 0, points: {size: async () => points.length, getRange: async (a: number, b: number) => points.slice(a, b)}},
});
const ownBox = (label: string, r: Rect, tag: string, layerNum = 1, units = 576, penColor = 0): El[] =>
  boxLines(r).map((l, i) => ruled(label + ' ' + i, l[0], l[1], layerNum, tag, units, penColor));

/** The main page as it reads these elements when it opens: the walls and this plugin's lines on the ticked layers. */
function mainPage(els: El[], ticked: number[] = [1]) {
  const read: ReadElement[] = els.map((el, ref) => {
    const pts = el.geometry?.points ?? null;
    return {ref, el: el as unknown as ReadElement['el'], points: pts, white: false, order: ref, straight: !!pts, widthPx: el.geometry ? el.geometry.penWidth / 96 : undefined};
  });
  const layers = [
    {layerId: 1, name: 'Panels'},
    {layerId: 0, name: 'Main Layer'},
  ];
  const pageLines = pageLinesFor(null, SIZE, read, new Set(ticked), layers);
  const walls = pageLines.without(new Set());
  const select = (p: Point) => panelAtPoint(wallsWithPlan(walls, [], pageLines), SIZE, EMPTY_PAGE_MARGIN, p) as SelectedPanel;
  const ctx = {walls, changes: [] as PlannedChange[], page: pageLines};
  return {
    split: (at: Point, options = {gaps: sameGaps(48), units: 576}) => planSplit(walls, [select(at)], {kind: 'grid', across: 2, down: 1}, options, ctx).change as LineChange,
    merge: (a: Point, b: Point, options: LineOptions = {gaps: sameGaps(48), units: 576}) => {
      const r = planMerge(walls, [select(a), select(b)], options, ctx);
      if ('message' in r) {
        throw new Error(r.message);
      }
      return r.change;
    },
    /** Remove (TASK-0039): the borders of the panel at `at`, or with no point every line of this plugin, as Start again. */
    remove: (at?: Point) => planRemove(walls, at ? [select(at)] : [], at ? 'selected' : 'all', ctx).change as LineChange,
    opts: {layer: PANELS, walls, edgeLayers: ticked, pageLines},
  };
}

const USER: El = stroke('earlier stroke', [{x: 30, y: 30}, {x: 60, y: 60}], 0);
const tagged = () => mockNote.page.filter(e => readTag(e.userData));
const labelsLeft = () => mockNote.page.filter(e => e.label).map(e => e.label);
const fileCalls = ['insertElements', 'reloadFile', 'deleteElements', 'deletePageElements', 'insertPageElements', 'batchUpdatePageElements'];
const undoOnce = () => {
  mockNote.page = mockNote.undo.pop()!;
};
const asRead = (els: El[]): ReadElement[] =>
  els.map((el, ref) => ({ref, el: el as unknown as ReadElement['el'], points: el.geometry?.points ?? null, white: false, order: ref, straight: !!el.geometry, widthPx: el.geometry ? el.geometry.penWidth / 96 : undefined}));
const LAYERS_HERE = [
  {layerId: 1, name: 'Panels'},
  {layerId: 0, name: 'Main Layer'},
];
const logged = () => (console.log as jest.Mock).mock.calls.map(c => String(c[0]));
/** The new lines on the page, as [a, b, colour, pen units], in the order they lie on the page. */
const landed = (id: string) =>
  mockNote.page.filter(e => readTag(e.userData)?.id === id).map(e => [...e.geometry!.points, e.geometry!.penColor, e.geometry!.penWidth]);
const planned = (changes: PlannedChange[]) => plannedLines(changes).map(l => [l.a, l.b, l.penColor, l.units]);
const idOf = () => readTag(mockNote.sticker[0]?.userData ?? tagged()[tagged().length - 1]?.userData)!.id;

function startWith(els: El[], open = 0): void {
  Object.assign(mockNote, {
    layers: [
      {layerId: 1, name: 'Panels', isCurrentLayer: open === 1, isVisible: true},
      {layerId: 0, name: 'Main Layer', isCurrentLayer: open === 0, isVisible: true},
    ],
    page: [USER, ...els],
    sticker: [],
    // The user's own stroke is the step before the Draw.
    undo: [els],
    held: null,
    box: null,
    before: null,
    stale: null,
    calls: [],
    refuse: [],
    next: 1000,
    dropStickers: 0,
    noUserData: false,
    resizes: [],
    clock: 0,
    loadUntil: 0,
    sent: [],
    insertLayerOpensNothing: false,
    cannotOpen: null,
    stickerLandsOn: null,
    slip: null,
    beforeMove: null,
    afterMove: null,
    oldLists: [],
    limit: null,
    throws: [],
    openNote: '/Note/a.note',
    openPage: 0,
    turn: null,
    noOpenAnswer: false,
    noLayerNum: false,
    sorted: [],
    lassoMisses: false,
    insertLoses: false,
    drift: null,
    stored: new WeakSet<object>(),
    device: false,
    selection: new Map(),
    selRead: null,
  });
}

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
    // A time limit on a call is no wait of Draw: it does not run out here.
    if ((ms ?? 0) >= 60_000) {
      mockNote.limit = fn;
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }
    mockNote.calls.push('wait ' + (ms ?? 0));
    mockNote.clock += ms ?? 0;
    Promise.resolve().then(fn);
    return 0;
  }) as never);
});
afterEach(() => jest.restoreAllMocks());

describe('a Draw goes on the page as one sticker (TASK-0010)', () => {
  it('puts every line and white mark in its place on "Panels" as one undo step, and the earlier stroke stays undoable', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 4, blackLines: 2, whiteMarks: 2, reloaded: false, leftOnLayer: false, refusedStep: null});
    const id = idOf();
    // Same place, colour and width as planned, and the white marks under the black lines, in the order plannedLines gives.
    expect(landed(id)).toEqual(planned([SPLIT]));
    expect(tagged().map(e => readTag(e.userData)!.part)).toEqual(['w1', 'w2', 'b1', 'b2']);
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
    expect(mockOpen()).toBe(0);
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
    // One undo takes the whole drawing away; the next takes the user's earlier stroke.
    expect(mockNote.undo).toHaveLength(2);
    undoOnce();
    expect(mockNote.page).toEqual([USER]);
    undoOnce();
    expect(mockNote.page).toEqual([]);
  });

  it('writes every element of the sticker on layer 0, which the stand-in insists on, as the tablet does', async () => {
    startWith([]);
    await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(mockNote.sticker).toHaveLength(4);
    expect(mockNote.sticker.every(e => e.layerNum === 0)).toBe(true);
    expect(mockNote.calls).toContain('convertElement2Sticker');
    // The same sticker naming the chosen layer is refused.
    const onPanels = mockNote.sticker.map(e => ({...e, layerNum: 1}));
    expect(await PluginCommAPI.convertElement2Sticker({machineType: 5, elements: onPanels as never, stickerPath: '/plugin/panels.sticker'})).toEqual({success: true, result: false});
  });

  it('moves the selection box to its place and never changes its size', async () => {
    startWith([]);
    await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(mockNote.resizes).toHaveLength(1);
    for (const {to, box} of mockNote.resizes) {
      expect(to.right - to.left).toBe(box.right - box.left);
      expect(to.bottom - to.top).toBe(box.bottom - box.top);
    }
  });

  it('places the box by its middle when the new lines cannot be read back, and the lines still land in place', async () => {
    startWith([]);
    const push = mockNote.calls.push.bind(mockNote.calls);
    mockNote.calls.push = (name: string) => {
      // Refuse only the read of the new lines, after the sticker went in.
      if (name === 'getLassoRect') {
        mockNote.refuse = ['getLassoElements'];
      }
      return push(name);
    };
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.undo).toBe('works');
    expect(landed(idOf())).toEqual(planned([SPLIT]));
    expect(logged().some(l => /^CPTIME sticker: box .*placed by its middle, so the lines may lie off/.test(l))).toBe(true);
  });

  it('makes a new layer that insertLayer opens, waits, checks it, and opens the user\'s layer again', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: {kind: 'new', name: 'Panels 2'}, walls: WALLS, edgeLayers: [1]});
    expect(report).toMatchObject({undo: 'works', layerId: 2, layerCreated: true, landing: 'chosen', leftOnLayer: false});
    expect(tagged().every(e => e.layerNum === 2)).toBe(true);
    const {calls} = mockNote;
    const before = calls.slice(calls.indexOf('insertLayer'), calls.indexOf('insertSticker'));
    expect(before).toEqual(['insertLayer', 'wait 1000', 'getLayers', 'convertElement2Sticker'].filter(c => c !== 'convertElement2Sticker'));
    // The only modifyLayers is the one that opens the user's layer again, at the end.
    expect(mockNote.sent.map(s => [s.call, s.open])).toEqual([
      ['insertLayer', 2],
      ['modifyLayers', 0],
    ]);
    expect(calls.indexOf('setLassoBoxState')).toBeLessThan(calls.indexOf('insertLayer'));
    expect(mockOpen()).toBe(0);
    expect(calls.filter(c => fileCalls.includes(c))).toEqual([]);
  });

  it('draws on a layer that exists with the calls it had: one modifyLayers, one wait, the sticker', async () => {
    startWith([]);
    await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    const {calls} = mockNote;
    expect(calls).not.toContain('insertLayer');
    expect(calls.slice(calls.indexOf('getLayers'), calls.indexOf('insertSticker'))).toEqual(['getLayers', 'convertElement2Sticker', 'setLassoBoxState', 'modifyLayers', 'wait 1000', 'getLayers']);
    expect(mockOpen()).toBe(0);
  });

  it('saves the note after the sticker is placed and before the user\'s layer is opened again', async () => {
    startWith([]);
    await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    const {calls} = mockNote;
    expect(calls.lastIndexOf('saveCurrentNote')).toBeGreaterThan(calls.lastIndexOf('setLassoBoxState'));
    expect(calls.lastIndexOf('modifyLayers')).toBeGreaterThan(calls.lastIndexOf('saveCurrentNote'));
  });

  it('changes no layer when "Panels" is the open one', async () => {
    startWith([], 1);
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.undo).toBe('works');
    expect(mockNote.calls).not.toContain('modifyLayers');
    expect(mockOpen()).toBe(1);
  });

  it('closes a selection the user left open before the sticker goes in, and the selected stroke stays', async () => {
    startWith([]);
    mockNote.held = [USER];
    mockNote.box = {left: 25, top: 25, right: 65, bottom: 65};
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.undo).toBe('works');
    expect(mockNote.calls.indexOf('setLassoBoxState')).toBeLessThan(mockNote.calls.indexOf('insertSticker'));
    expect(landed(idOf())).toEqual(planned([SPLIT]));
    expect(mockNote.page).toContainEqual(USER);
  });

  it('sends the sticker again when the first brings no selection box', async () => {
    startWith([]);
    mockNote.dropStickers = 1;
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.undo).toBe('works');
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(2);
    expect(landed(idOf())).toEqual(planned([SPLIT]));
    expect(logged()).toContain('CPTIME sticker: no selection box after 10 asks, so the sticker is sent again');
  });

  it('a Draw with a planned clear takes the file way, and the page says undo cannot take it back', async () => {
    const ink = stroke('ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0);
    startWith([ink]);
    const clear = {kind: 'clear' as const, point: {x: 250, y: 250}, layerIds: [0], across: 'keep' as const, count: 1};
    const report = await drawPlan(PAGE, [SPLIT, clear], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'clears', removed: 1, inserted: 4, reloaded: true});
    expect(labelsLeft()).toEqual(['earlier stroke']);
    expect(mockNote.calls).not.toContain('convertElement2Sticker');
    expect(mockNote.calls).not.toContain('insertSticker');
    expect(mockNote.calls).toContain('reloadFile');
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
    expect(afterDrawPlanMessage(report)).toContain(noUndoLine('clears')!);
    expect(logged()).toContain(`CPTIME draw: route file, undo clears, because 1 clear was planned, and a clear deletes in the note's file; outcome drawn, 4 inserted, 0 of 0 old lines taken away, left on the chosen layer no, ${report.totalMs} ms`);
  });

  it.each(['convertElement2Sticker', 'modifyLayers', 'insertSticker', 'resizeLassoRect'])('takes the file way when %s is refused, once, on "Panels"', async name => {
    startWith([]);
    mockNote.refuse = [name];
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'refused', inserted: 4, reloaded: true});
    expect(report.refusedStep).toBe(name);
    // Exactly one copy of the new lines, on "Panels" and in their place.
    expect(landed(readTag(tagged()[0].userData)!.id)).toEqual(planned([SPLIT]));
    expect(tagged()).toHaveLength(4);
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
    expect(mockNote.calls).toContain('reloadFile');
    expect(mockOpen()).toBe(0);
    expect(afterDrawPlanMessage(report)).toBe(`Drew 2 lines and 2 white marks on Panels. ${noUndoLine('refused')} Close this screen to see the page.`);
    expect(logged()).toContain(`CPTIME draw: route file, undo refused, because the Supernote refused ${name}; outcome drawn, 4 inserted, 0 of 0 old lines taken away, left on the chosen layer no, ${report.totalMs} ms`);
  });

  it('says the lines may be in the wrong place, and draws nothing more, when they can be neither moved nor taken away', async () => {
    startWith([]);
    mockNote.refuse = ['resizeLassoRect', 'deleteLassoElements'];
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'lost'});
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
    expect(afterDrawPlanMessage(report)).toBe(UNDO_LOST_MESSAGE);
    expect(mockOpen()).toBe(0);
  });

  it('says the same when neither sticker brings a selection box, after exactly two tries', async () => {
    startWith([]);
    mockNote.dropStickers = 99;
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.undo).toBe('lost');
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(2);
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
  });

  it('logs every planned line, the times of convertElement2Sticker and insertSticker, and one line with the route and why', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    const lines = logged();
    const id = idOf();
    expect(lines.filter(l => l.startsWith('CPTIME plan: '))).toEqual(plannedLines([SPLIT]).map(l => plannedLineLogLine(l, writeTag(id, l.part))));
    expect(lines.some(l => /^CPTIME draw: convertElement2Sticker 4: ok, \d+ ms$/.test(l))).toBe(true);
    expect(lines.some(l => /^CPTIME draw: insertSticker: ok, \d+ ms$/.test(l))).toBe(true);
    const routes = lines.filter(l => l.startsWith('CPTIME draw: route '));
    expect(routes).toEqual([
      `CPTIME draw: route sticker, undo works, because no clear was planned and every sticker step worked; outcome drawn, 4 inserted, 0 of 0 old lines taken away, left on the chosen layer no, new lines on the chosen layer, ${report.totalMs} ms`,
    ]);
  });
});

/** Two of this plugin's panels side by side, on "Panels": tags as the plugin writes them. */
const LEFT: Rect = {left: 100, top: 100, right: 376, bottom: 900};
const RIGHT: Rect = {left: 424, top: 100, right: 700, bottom: 900};
const OLD_TAG = writeTag('cccccc', 'p1');

describe('a split or merge takes this plugin\'s old lines away with the lasso (TASK-0011)', () => {
  it('a split of an own panel: the lasso takes the four old lines, then the sticker; undo takes the new lines, then brings the old ones back', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    const split = m.split({x: 400, y: 500});
    expect(split.removes).toHaveLength(4);
    const report = await drawPlan(PAGE, [split], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', oldLines: 4, oldRemoved: 4, oldKept: null, lassoHeld: 4, inserted: 8});
    const {calls} = mockNote;
    expect(calls.filter(c => c === 'deleteLassoElements')).toHaveLength(1);
    expect(calls.indexOf('deleteLassoElements')).toBeLessThan(calls.indexOf('insertSticker'));
    expect(calls.filter(c => fileCalls.includes(c))).toEqual([]);
    expect(labelsLeft()).toEqual(['earlier stroke']);
    expect(landed(idOf())).toEqual(planned([split]));
    const before = [USER, ...els];
    undoOnce();
    expect(tagged()).toEqual([]);
    undoOnce();
    expect(mockNote.page).toEqual(before);
    undoOnce();
    expect(mockNote.page).toEqual(els);
  });

  it('a merge of two own panels into one rectangle: the outer lines stay out of the lasso, and two undos give the two panels back', async () => {
    const els = [...ownBox('left', LEFT, writeTag('dddddd', 'p1')), ...ownBox('right', RIGHT, writeTag('dddddd', 'p2'))];
    startWith(els);
    const m = mainPage(els);
    const merge = m.merge({x: 200, y: 500}, {x: 600, y: 500});
    const report = await drawPlan(PAGE, [merge], m.opts);
    expect(report).toMatchObject({undo: 'works', oldLines: 6, oldRemoved: 6, lassoHeld: 6, inserted: 2});
    expect(labelsLeft()).toEqual(['earlier stroke', 'left 3', 'right 1']);
    undoOnce();
    undoOnce();
    expect(mockNote.page).toEqual([USER, ...els]);
  });

  it('a merge of two own panels into an L: the lasso holds exactly the five old lines, and two undos give the two panels back', async () => {
    const top: Rect = {left: 100, top: 100, right: 700, bottom: 400};
    const below: Rect = {left: 100, top: 448, right: 376, bottom: 900};
    const els = [...ownBox('top', top, writeTag('dddddd', 'p1')), ...ownBox('below', below, writeTag('dddddd', 'p2'))];
    startWith(els);
    const m = mainPage(els);
    const merge = m.merge({x: 400, y: 250}, {x: 238, y: 700});
    const report = await drawPlan(PAGE, [merge], m.opts);
    expect(report).toMatchObject({undo: 'works', oldLines: 5, oldRemoved: 5, lassoHeld: 5, inserted: 3});
    expect(labelsLeft()).toEqual(['earlier stroke', 'top 0', 'top 1', 'below 2']);
    expect(tagged().filter(e => readTag(e.userData)!.id !== 'dddddd').every(e => e.geometry!.penColor === 0)).toBe(true);
    undoOnce();
    expect(labelsLeft()).toEqual(['earlier stroke', 'top 0', 'top 1', 'below 2']);
    expect(tagged()).toHaveLength(3);
    undoOnce();
    expect(mockNote.page).toEqual([USER, ...els]);
    undoOnce();
    expect(mockNote.page).toEqual(els);
  });

  it('a stroke of the user\'s on "Panels" inside the panel: the lasso deletes nothing, the stroke stays, and the Draw takes the file way', async () => {
    const mine = stroke('mine on Panels', [{x: 250, y: 600}, {x: 300, y: 650}], 1);
    const els = [...ownBox('old', P, OLD_TAG), mine];
    startWith(els);
    const m = mainPage(els);
    const report = await drawPlan(PAGE, [m.split({x: 400, y: 500})], m.opts);
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(report).toMatchObject({outcome: 'drawn', undo: 'strokes', lassoHeld: 5, oldRemoved: 4, oldKept: null, inserted: 8, reloaded: true});
    expect(labelsLeft()).toEqual(['earlier stroke', 'mine on Panels']);
    expect(tagged()).toHaveLength(8);
    expect(mockOpen()).toBe(0);
    expect(afterDrawPlanMessage(report)).toContain(noUndoLine('strokes')!);
    expect(logged()).toContain(`CPTIME draw: route file, undo strokes, because the lasso round 4 old lines held 5 items; outcome drawn, 8 inserted, 4 of 4 old lines taken away, left on the chosen layer no, ${report.totalMs} ms`);
  });

  // The narrowest gap the page allows for the widest border (24 px wide, 28 px apart), and the narrowest gap of all
  // with the widest border allowed there (7 px, 12 px apart). Each time the lasso round the left panel's old lines stops
  // short of its neighbour's border, so the Draw keeps undo and the neighbour stays whole.
  for (const {gap, units} of [
    {gap: 28, units: 2304},
    {gap: 12, units: 672},
  ]) {
    describe(`two own panels side by side ${gap} px apart, with borders ${units / 96} px wide`, () => {
      const NARROW_LEFT: Rect = {left: 100, top: 100, right: 376, bottom: 900};
      const NEIGHBOUR: Rect = {left: 376 + gap, top: 100, right: 676, bottom: 900};
      const wide = () => [...ownBox('left', NARROW_LEFT, writeTag('eeeeee', 'p1'), 1, units), ...ownBox('neighbour', NEIGHBOUR, writeTag('eeeeee', 'p2'), 1, units)];

      it("splitting one leaves the neighbour's lines out of the lasso, and the neighbour stays whole", async () => {
        const els = wide();
        startWith(els);
        const m = mainPage(els);
        const split = m.split({x: 238, y: 500}, {gaps: sameGaps(gap), units});
        expect(split.removes).toHaveLength(4);
        const report = await drawPlan(PAGE, [split], m.opts);
        expect(report).toMatchObject({undo: 'works', lassoHeld: 4, oldRemoved: 4});
        expect(labelsLeft()).toEqual(['earlier stroke', 'neighbour 0', 'neighbour 1', 'neighbour 2', 'neighbour 3']);
      });

      it("a stroke of the user's on the same layer across the old border: the Draw takes the file way and the stroke stays", async () => {
        const across = stroke('across the border', [{x: 350, y: 500}, {x: 388, y: 500}], 1);
        const els = [...wide(), across];
        startWith(els);
        const m = mainPage(els);
        const report = await drawPlan(PAGE, [m.split({x: 238, y: 500}, {gaps: sameGaps(gap), units})], m.opts);
        expect(report).toMatchObject({undo: 'strokes', oldRemoved: 4});
        expect(mockNote.calls).not.toContain('deleteLassoElements');
        expect(labelsLeft()).toEqual(['earlier stroke', 'neighbour 0', 'neighbour 1', 'neighbour 2', 'neighbour 3', 'across the border']);
      });
    });
  }

  it("a wide line of the user's that touches an old 24 px line from outside: no lasso can leave it out, so the Draw takes the file way and the line stays", async () => {
    const left: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    // 16 px wide at x 385, so its drawn edge (377) touches the old line's middle (376) plus one pixel.
    const touching = ruled('touching', {x: 385, y: 300}, {x: 385, y: 700}, 1, '', 1536);
    const els = [...ownBox('left', left, writeTag('eeeeee', 'p1'), 1, 2304), touching];
    startWith(els);
    const m = mainPage(els);
    const report = await drawPlan(PAGE, [m.split({x: 238, y: 500}, {gaps: sameGaps(28), units: 2304})], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'neighbours', oldRemoved: 4});
    expect(mockNote.calls).not.toContain('lassoElements');
    expect(labelsLeft()).toEqual(['earlier stroke', 'touching']);
    expect(afterDrawPlanMessage(report)).toContain(noUndoLine('neighbours')!);
    expect(logged().some(l => l.startsWith('CPTIME draw: route file, undo neighbours, because another item on the layer lies too close'))).toBe(true);
  });

  it('old lines on another layer than the chosen one: no lasso, the file way, and the page says why', async () => {
    const els = ownBox('old', P, OLD_TAG, 0);
    startWith(els);
    const m = mainPage(els, [0, 1]);
    const report = await drawPlan(PAGE, [m.split({x: 400, y: 500})], m.opts);
    expect(report).toMatchObject({undo: 'layers', oldRemoved: 4, inserted: 8});
    expect(mockNote.calls).not.toContain('lassoElements');
    expect(mockNote.calls).not.toContain('convertElement2Sticker');
    expect(afterDrawPlanMessage(report)).toContain(noUndoLine('layers')!);
  });

  it.each(['lassoElements', 'getLassoElements', 'deleteLassoElements'])('takes the file way when %s is refused, and the old lines still go', async name => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    mockNote.refuse = [name];
    const report = await drawPlan(PAGE, [m.split({x: 400, y: 500})], m.opts);
    expect(report).toMatchObject({undo: 'refused', oldRemoved: 4, oldKept: null, inserted: 8, reloaded: true});
    expect(labelsLeft()).toEqual(['earlier stroke']);
    expect(tagged()).toHaveLength(8);
    expect(mockOpen()).toBe(0);
  });

  it('deletes nothing by the lasso when the lasso hands over no tags, and takes the file way', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    mockNote.noUserData = true;
    const report = await drawPlan(PAGE, [m.split({x: 400, y: 500})], m.opts);
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(report).toMatchObject({undo: 'refused', lassoHeld: 4, oldRemoved: 4});
    expect(labelsLeft()).toEqual(['earlier stroke']);
  });

  it('says the old lines were taken away when the lasso took them and then the Supernote took no new lines', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    mockNote.refuse = ['insertSticker', 'insertElements'];
    const report = await drawPlan(PAGE, [m.split({x: 400, y: 500})], m.opts);
    expect(report).toMatchObject({outcome: 'not-drawn', undo: 'refused', oldRemoved: 4, inserted: 0});
    expect(afterDrawPlanMessage(report)).toContain('4 old border lines were already taken away');
    expect(mockOpen()).toBe(0);
  });

  it('when the sticker is refused after the lasso took the old lines, the new lines go in by the file and the old lines are not looked for again', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    mockNote.refuse = ['insertSticker'];
    const report = await drawPlan(PAGE, [m.split({x: 400, y: 500})], m.opts);
    expect(report).toMatchObject({undo: 'refused', oldRemoved: 4, oldKept: null, inserted: 8});
    expect(mockNote.calls).not.toContain('deleteElements');
    // The page changed by the lasso is saved before the file is changed.
    const {calls} = mockNote;
    expect(calls.lastIndexOf('saveCurrentNote')).toBeLessThan(calls.indexOf('insertElements'));
    expect(calls.lastIndexOf('saveCurrentNote')).toBeGreaterThan(calls.indexOf('deleteLassoElements'));
    expect(labelsLeft()).toEqual(['earlier stroke']);
    expect(tagged()).toHaveLength(8);
  });
});

describe('the Border colour of new lines (TASK-0029)', () => {
  const HALF_LEFT: Rect = {left: 100, top: 100, right: 376, bottom: 900};
  const HALF_RIGHT: Rect = {left: 424, top: 100, right: 700, bottom: 900};
  const grey = (penColor: number): LineOptions => ({gaps: sameGaps(48), units: 576, penColor});
  const colours = (lines: PlannedLine[]) => [...new Set(lines.filter(l => !l.white).map(l => l.penColor))];

  it('a split in light grey puts every new line on the note with pen colour 201', async () => {
    const els = ownBox('box', {left: 100, top: 100, right: 700, bottom: 900}, writeTag('ffffff', 'p1'));
    startWith(els);
    const m = mainPage(els);
    const split = m.split({x: 400, y: 500}, grey(201));
    expect(colours(split.lines)).toEqual([201]);
    const report = await drawPlan(PAGE, [split], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works'});
    const lines = landed(idOf());
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every(l => l[2] === 201)).toBe(true);
  });

  it('a panel drawn in dark grey is found, and a split in black takes its dark grey lines away', async () => {
    const els = ownBox('grey box', {left: 100, top: 100, right: 700, bottom: 900}, writeTag('ffffff', 'p1'), 1, 576, 157);
    startWith(els);
    const m = mainPage(els);
    const split = m.split({x: 400, y: 500}, grey(0));
    expect(split.removes).toHaveLength(4);
    expect(split.removes!.every(l => l.penColor === 157)).toBe(true);
    expect(colours(split.lines)).toEqual([0]);
    const report = await drawPlan(PAGE, [split], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', oldRemoved: 4});
    expect(labelsLeft()).toEqual(['earlier stroke']);
  });

  it('a merge of dark grey panels planned in black draws the joined outline in dark grey, the colour of the lines it replaces', async () => {
    const els = [...ownBox('left', HALF_LEFT, writeTag('ffffff', 'p1'), 1, 576, 157), ...ownBox('right', HALF_RIGHT, writeTag('ffffff', 'p2'), 1, 576, 157)];
    startWith(els);
    const m = mainPage(els);
    const merge = m.merge({x: 238, y: 500}, {x: 562, y: 500}, grey(0));
    expect(colours(merge.lines)).toEqual([157]);
    await drawPlan(PAGE, [merge], m.opts);
    expect(landed(idOf()).every(l => l[2] === 157)).toBe(true);
  });

  it('a merge of black panels planned in dark grey keeps the joined outline black', () => {
    const els = [...ownBox('left', HALF_LEFT, writeTag('ffffff', 'p1')), ...ownBox('right', HALF_RIGHT, writeTag('ffffff', 'p2'))];
    startWith(els);
    const merge = mainPage(els).merge({x: 238, y: 500}, {x: 562, y: 500}, grey(157));
    expect(merge.lines.filter(l => !l.white).length).toBeGreaterThan(0);
    expect(colours(merge.lines)).toEqual([0]);
  });
});

describe('Remove takes lines away and draws nothing new (TASK-0039)', () => {
  it('Remove of an own panel: the lasso takes the four lines, no sticker goes in, and one undo brings them back', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    const remove = m.remove({x: 400, y: 500});
    expect(remove.lines).toEqual([]);
    expect(remove.removes).toHaveLength(4);
    const report = await drawPlan(PAGE, [remove], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', blackLines: 0, whiteMarks: 0, inserted: 0, oldLines: 4, oldRemoved: 4, lassoHeld: 4, layerName: 'Panels', layerId: 1, layerCreated: false});
    const {calls} = mockNote;
    expect(calls.filter(c => c === 'deleteLassoElements')).toHaveLength(1);
    expect(calls.filter(c => c === 'convertElement2Sticker' || c === 'insertSticker' || c === 'insertLayer')).toEqual([]);
    expect(calls.filter(c => fileCalls.includes(c))).toEqual([]);
    expect(labelsLeft()).toEqual(['earlier stroke']);
    undoOnce();
    expect(mockNote.page).toEqual([USER, ...els]);
  });

  it('with the lasso refused, the file way deletes the four lines by the numbers of a fresh read, and inserts nothing', async () => {
    const els = [...ownBox('old', P, OLD_TAG), ruled('user line', {x: 50, y: 950}, {x: 750, y: 950}, 1)];
    startWith(els);
    mockNote.refuse = ['lassoElements'];
    const m = mainPage(els);
    const report = await drawPlan(PAGE, [m.remove({x: 400, y: 500})], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', inserted: 0, oldLines: 4, oldRemoved: 4, oldKept: null});
    expect(mockNote.calls.filter(c => c === 'insertElements' || c === 'insertSticker')).toEqual([]);
    expect(mockNote.calls.filter(c => c === 'deleteElements')).toHaveLength(1);
    expect(labelsLeft()).toEqual(['earlier stroke', 'user line']);
  });

  it('Start again with lines of this plugin on two layers: the file way takes every line and white mark away, and nothing else', async () => {
    const mark = ruled('own white mark', {x: 300, y: 1000}, {x: 400, y: 1000}, 0, writeTag('eeeeee', 'w1'), 1344, 254);
    const userLine = ruled('user line', {x: 100, y: 100}, {x: 700, y: 100}, 1);
    const els = [...ownBox('old', P, OLD_TAG), ruled('own on Main', {x: 800, y: 100}, {x: 800, y: 900}, 0, writeTag('eeeeee', 'b1')), mark, userLine];
    startWith(els);
    const m = mainPage(els, [0, 1]);
    const remove = m.remove();
    expect(remove.removes).toHaveLength(6);
    const report = await drawPlan(PAGE, [remove], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', inserted: 0, oldLines: 6, oldRemoved: 6, undo: 'spread'});
    expect(labelsLeft()).toEqual(['earlier stroke', 'user line']);
    expect(noUndoLine(report.undo)).toBe("The Supernote's undo can't take this Draw back, because the lines it took away lie on more than one layer.");
  });
});

describe('a new layer that does not open, and a failure after insertLayer (TASK-0089)', () => {
  const NEW: LayerChoice = {kind: 'new', name: 'Panels 2'};
  const draw = () => drawPlan(PAGE, [SPLIT], {layer: NEW, walls: WALLS, edgeLayers: [1]});
  const opens = () => mockNote.sent.filter(s => s.call === 'modifyLayers').map(s => s.open);

  it('opens it once with modifyLayers when insertLayer did not, and then puts the sticker in', async () => {
    startWith([]);
    mockNote.insertLayerOpensNothing = true;
    const report = await draw();
    expect(report).toMatchObject({undo: 'works', landing: 'chosen', leftOnLayer: false});
    expect(tagged().every(e => e.layerNum === 2)).toBe(true);
    expect(opens()).toEqual([2, 0]);
    // Not inside the load that insertLayer starts.
    expect(mockNote.sent[1].at - mockNote.sent[0].at).toBeGreaterThanOrEqual(1000);
    expect(mockOpen()).toBe(0);
  });

  it('sends no sticker when the layer still does not open, goes the file way, and leaves the user on their layer', async () => {
    startWith([]);
    mockNote.insertLayerOpensNothing = true;
    mockNote.cannotOpen = 2;
    const report = await draw();
    expect(mockNote.calls).not.toContain('insertSticker');
    expect(report).toMatchObject({outcome: 'drawn', undo: 'refused', refusedStep: 'modifyLayers', inserted: 4, leftOnLayer: false});
    expect(tagged().every(e => e.layerNum === 2)).toBe(true);
    expect(mockOpen()).toBe(0);
    expect(afterDrawPlanMessage(report)).toContain('because the Supernote refused a step of the way that keeps undo');
  });

  it.each([0, 1])('when the Supernote takes no sticker and no lines, the user is back on layer %i', async home => {
    startWith([], home);
    mockNote.refuse = ['insertSticker', 'insertElements'];
    const report = await draw();
    expect(report).toMatchObject({outcome: 'not-drawn', leftOnLayer: false});
    expect(mockOpen()).toBe(home);
  });

  it('when a call throws after insertLayer, the user is back on their layer', async () => {
    startWith([], 1);
    mockNote.refuse = ['insertSticker'];
    mockNote.throws = ['insertElements'];
    await expect(draw()).rejects.toThrow('insertElements threw');
    expect(mockOpen()).toBe(1);
  });

  it('when insertLayer itself throws, the user\'s layer is opened again only after the load', async () => {
    startWith([]);
    const push = mockNote.calls.push.bind(mockNote.calls);
    mockNote.calls.push = (name: string) => {
      if (name === 'insertLayer') {
        // It opens the layer and then throws, so the answer never comes.
        mockNote.layers = [{layerId: 2, name: 'Panels 2', isCurrentLayer: true, isVisible: true}, ...mockNote.layers.map(l => ({...l, isCurrentLayer: false}))];
        mockNote.loadUntil = mockNote.clock + 135;
        mockNote.throws = ['insertLayer'];
      }
      return push(name);
    };
    await expect(draw()).rejects.toThrow('insertLayer threw');
    expect(mockOpen()).toBe(0);
  });
});

describe('Draw checks the layer its new lines landed on (TASK-0089)', () => {
  const NEW_PANELS: LayerChoice = {kind: 'new', name: 'Panels 2'};
  const afterSticker = () => mockNote.calls.slice(mockNote.calls.lastIndexOf('insertSticker'));
  const deletes = ['deleteElements', 'deleteLassoElements', 'deletePageElements'];

  it('as on the tablet with 0.0.20: the lines land on Main Layer although every step answered success, and the page says so', async () => {
    startWith([]);
    mockNote.stickerLandsOn = 0;
    const report = await drawPlan(PAGE, [SPLIT], {layer: NEW_PANELS, walls: WALLS, edgeLayers: [1]});
    // The lines really are on Main Layer, as the tablet read them at 15:00.
    expect(tagged().every(e => e.layerNum === 0)).toBe(true);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', layerCreated: true, layerName: 'Panels 2', landing: 'other', landedOn: {layerId: 0, name: 'Main Layer'}});
    expect(templateMayFollow(report)).toBe(false);
    const said = afterDrawPlanMessage(report);
    expect(said).toBe("The 4 new lines went onto Main Layer, not onto Panels 2. Close this screen and tap the Supernote's undo to take them away, then open Comic Panels and draw them again.");
    expect(said).not.toMatch(/^Drew/);
    // Nothing is deleted to repair it, and nothing goes through the file.
    expect(mockNote.calls.filter(c => deletes.includes(c) || fileCalls.includes(c))).toEqual([]);
    // The selection said layer 0, which a sticker's lines name anyway, so the page was read once more to tell.
    expect(afterSticker().filter(c => c === 'getElements')).toHaveLength(1);
    expect(logged().some(l => /route sticker.*new lines on layer 0 \(Main Layer\), not the chosen layer/.test(l))).toBe(true);
    // One undo takes the misplaced lines away.
    undoOnce();
    expect(tagged()).toEqual([]);
  });

  it('takes the layer from the selection when it names the chosen layer; the one read of the page is for the place (TASK-0150)', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.landing).toBe('chosen');
    expect(logged().some(l => /new lines on layers .* read from the selection/.test(l))).toBe(true);
    expect(afterSticker().filter(c => c === 'getElements')).toHaveLength(1);
  });

  it('reads the page when the selection gives no layer, and finds the lines on the chosen layer', async () => {
    startWith([]);
    mockNote.noLayerNum = true;
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report).toMatchObject({landing: 'chosen', landedOn: null});
    expect(afterSticker()).toContain('getElements');
  });

  it('says it could not tell the layer when neither the selection nor the page tells, and the plugin stays open', async () => {
    startWith([]);
    mockNote.noLayerNum = true;
    mockNote.refuse = ['getElements'];
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(report.landing).toBe('unknown');
    expect(templateMayFollow(report)).toBe(false);
    expect(afterDrawPlanMessage(report)).toContain("Comic Panels could not check which layer the new lines are on. Look in the Supernote's layer list: they belong on Panels.");
  });

  it('with newLayerByFile on, a Draw that makes its layer goes the file way and lands on the new layer', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: NEW_PANELS, walls: WALLS, edgeLayers: [1], newLayerByFile: true});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'new-layer', layerId: 2, layerCreated: true});
    expect(tagged().every(e => e.layerNum === 2)).toBe(true);
    expect(mockNote.calls).not.toContain('insertSticker');
    expect(mockNote.calls).toContain('insertElements');
    expect(afterDrawPlanMessage(report)).toContain("The Supernote's undo can't take this drawing away, because the lines went onto a new layer through the note's file.");
  });

  it('with newLayerByFile on, a Draw on a layer that exists still goes as one sticker', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1], newLayerByFile: true});
    expect(report.undo).toBe('works');
  });
});

describe('the mark that remembers the shape of panels without a border (TASK-0117, part 2)', () => {
  const SHAPE: KeptShape = {
    corners: [
      {x: P.left, y: P.top},
      {x: P.right, y: P.top},
      {x: P.right, y: P.bottom},
      {x: P.left, y: P.bottom},
    ],
    widths: {top: 6, right: 6, bottom: 6, left: 6},
  };
  const markEl = (counter: number, shapes: KeptShape[], layerNum = 1): El =>
    ruled('mark ' + counter, {x: 2, y: 2}, {x: 10, y: 10}, layerNum, writeTag('dddddd', 's1') + '|' + shapeMarkSettings(counter, SIZE, shapes), 100, 254);
  const marksOn = () => mockNote.page.filter(e => readTag(e.userData)?.part === 's1');
  const fresh = () => marksOn().filter(e => readTag(e.userData)!.id !== 'dddddd');
  const keptOn = () => readShapeMark(mockNote.page, SIZE)!;

  it('goes in as the one sticker of a Draw that only turns borders off, in the top left corner, white and 100 wide', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    const report = await drawPlan(PAGE, [m.remove({x: 400, y: 500})], {...m.opts, kept: {elements: els, shapes: [SHAPE]}});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 0, blackLines: 0, oldLines: 4, oldRemoved: 4, oldKept: null});
    expect(report.landing).toBeUndefined();
    expect(marksOn()).toHaveLength(1);
    expect(marksOn()[0]).toMatchObject({layerNum: 1, geometry: {points: [{x: 2, y: 2}, {x: 10, y: 10}], penColor: 254, penWidth: 100}});
    expect(keptOn()).toMatchObject({shapes: [SHAPE], counter: 1});
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(1);
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
  });

  it('goes in the same sticker as new lines, and the lines still land exactly', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1], kept: {elements: [], shapes: [SHAPE]}});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 4, landing: 'chosen'});
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(1);
    const id = readTag(fresh()[0].userData)!.id;
    expect(landed(id).slice(1)).toEqual(planned([SPLIT]));
    expect(landed(id)[0]).toEqual([{x: 2, y: 2}, {x: 10, y: 10}, 254, 100]);
    undoOnce();
    expect(mockNote.page).toEqual([USER]);
  });

  it('is not put in again when the list has not changed, or for a page that never had such a panel', async () => {
    for (const [marks, shapes] of [[[markEl(1, [SHAPE])], [SHAPE]], [[], []]] as [El[], KeptShape[]][]) {
      const els = [...ownBox('old', P, OLD_TAG), ...marks];
      startWith(els);
      const m = mainPage(els);
      await drawPlan(PAGE, [m.remove({x: 400, y: 500})], {...m.opts, kept: {elements: els, shapes}});
      expect(mockNote.calls.filter(c => c === 'convertElement2Sticker' || c === 'insertSticker')).toEqual([]);
      expect(marksOn()).toHaveLength(marks.length);
    }
  });

  it('is taken away by Start again with a lasso of its own, and an empty newer one goes in', async () => {
    const els = [...ownBox('old', P, OLD_TAG), markEl(1, [SHAPE])];
    startWith(els);
    const m = mainPage(els);
    const start = planRemove(WALLS, [], 'all', {walls: WALLS, changes: [], page: everyOwnLine(SIZE, asRead(els), LAYERS_HERE)}).change as LineChange;
    const report = await drawPlan(PAGE, [start], {...m.opts, kept: {elements: els, shapes: []}});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', oldLines: 4, oldRemoved: 4, oldKept: null, lassoHeld: 4});
    expect(mockNote.calls.filter(c => c === 'deleteLassoElements')).toHaveLength(2);
    expect(marksOn()).toHaveLength(1);
    expect(keptOn()).toMatchObject({shapes: [], counter: 2});
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
  });

  it('is left out, and nothing goes in by the file, when the Supernote makes no sticker for it alone', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    mockNote.refuse = ['convertElement2Sticker'];
    const m = mainPage(els);
    const report = await drawPlan(PAGE, [m.remove({x: 400, y: 500})], {...m.opts, kept: {elements: els, shapes: [SHAPE]}});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', oldRemoved: 4});
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
    expect(marksOn()).toEqual([]);
  });

  it('goes in with the new lines by the file when the sticker is refused, and old lines still go', async () => {
    startWith([]);
    mockNote.refuse = ['convertElement2Sticker'];
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1], kept: {elements: [], shapes: [SHAPE]}});
    expect(report).toMatchObject({outcome: 'drawn', inserted: 4});
    expect(mockNote.calls.filter(c => c === 'insertElements')).toHaveLength(1);
    expect(marksOn()).toHaveLength(1);
  });
});

describe('the panel layer lies on top with white gaps (TASK-0121)', () => {
  const panelOf = (r: Rect) => ({
    corners: [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
    widths: [6, 6, 6, 6],
  });
  const TWO = {panels: [panelOf(LEFT), panelOf(RIGHT)], userBorders: [], lay: true};
  const ONE = {panels: [panelOf(P)], userBorders: [], lay: true};
  const twoBoxes = () => [...ownBox('left', LEFT, writeTag('dddddd', 'b1')), ...ownBox('right', RIGHT, writeTag('dddddd', 'b2'))];
  const partOf = (e: El) => readTag(e.userData)?.part ?? '';
  const gaps = () => tagged().filter(e => /^g[0-9]+$/.test(partOf(e)));
  const opts = (request: typeof TWO, layer: LayerChoice = PANELS) => ({layer, walls: WALLS, edgeLayers: [1], white: request});
  /** Panels is under Main Layer. */
  const under = () => (mockNote.layers = [mockNote.layers[1], mockNote.layers[0]]);
  const inside = (r: Rect) => gaps().filter(e => mockTouches(e, {left: r.left + 40, top: r.top + 40, right: r.right - 40, bottom: r.bottom - 40}));

  it('puts the white in the same sticker before the borders, and one undo takes both away', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], opts(TWO));
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 4, landing: 'chosen', onTop: 'already', sharedLayer: false});
    expect(report.whiteGaps).toBeGreaterThan(3);
    const parts = tagged().map(partOf);
    const lastGap = parts.map(p => p[0]).lastIndexOf('g');
    expect(parts.findIndex(p => p[0] === 'b' || p[0] === 'w')).toBeGreaterThan(lastGap);
    expect(gaps().every(e => e.geometry!.penColor === 254 && e.layerNum === 1)).toBe(true);
    expect(mockNote.calls).not.toContain('sortLayers');
    undoOnce();
    expect(tagged()).toEqual([]);
  });

  it('puts the layer on top with one call that names every layer, top first, and no reload', async () => {
    startWith([], 0);
    under();
    const report = await drawPlan(PAGE, [SPLIT], opts(TWO));
    expect(report).toMatchObject({outcome: 'drawn', onTop: 'raised'});
    expect(mockNote.sorted).toEqual([[1, 0]]);
    expect(mockNote.layers.map(l => l.layerId)).toEqual([1, 0]);
    expect(mockNote.calls).not.toContain('reloadFile');
    expect(mockNote.calls.lastIndexOf('saveCurrentNote')).toBeGreaterThan(mockNote.calls.indexOf('insertSticker'));
    expect(mockNote.calls.indexOf('sortLayers')).toBeGreaterThan(mockNote.calls.indexOf('insertSticker'));
  });

  it('a layer that did not move is said, and nothing is taken back', async () => {
    startWith([], 0);
    under();
    mockNote.refuse = ['sortLayers'];
    const report = await drawPlan(PAGE, [SPLIT], opts(TWO));
    expect(report).toMatchObject({outcome: 'drawn', onTop: 'failed'});
    expect(tagged().length).toBeGreaterThan(4);
    expect(afterDrawPlanMessage(report)).toContain("Move it to the top in the Supernote's layer list.");
  });

  it('with nothing planned, a missing white is drawn, and a second Draw does nothing', async () => {
    startWith(twoBoxes(), 1);
    const report = await drawPlan(PAGE, [], opts(TWO));
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 0});
    expect(gaps().length).toBeGreaterThan(3);
    expect(inside(LEFT)).toEqual([]);
    mockNote.calls = [];
    const again = await drawPlan(PAGE, [], opts(TWO));
    expect(again.outcome).toBe('nothing');
    expect(mockNote.calls).not.toContain('insertSticker');
    under();
    const moved = await drawPlan(PAGE, [], opts(TWO));
    expect(moved).toMatchObject({outcome: 'drawn', onTop: 'raised', whiteGaps: 0});
    expect(mockNote.calls).not.toContain('insertSticker');
    expect(mockNote.calls).not.toContain('modifyLayers');
  });

  it('a layer that also holds the user\'s drawing gets no white and stays where it is', async () => {
    const mine = stroke('mine on Panels', [{x: 250, y: 600}, {x: 300, y: 650}], 1);
    startWith([mine]);
    under();
    const report = await drawPlan(PAGE, [SPLIT], opts(TWO));
    expect(report).toMatchObject({outcome: 'drawn', inserted: 4, whiteGaps: 0, sharedLayer: true, onTop: null});
    expect(gaps()).toEqual([]);
    expect(mockNote.calls).not.toContain('sortLayers');
  });

  it('a new layer gets the white too', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [SPLIT], opts(TWO, {kind: 'new', name: 'Panels 2'}));
    expect(report).toMatchObject({outcome: 'drawn', layerCreated: true, onTop: 'already'});
    expect(gaps().length).toBeGreaterThan(3);
  });

  it('white that no longer fits goes, the rest stays, and no white is left inside a panel', async () => {
    startWith([]);
    await drawPlan(PAGE, [SPLIT], opts(TWO));
    const before = gaps();
    const report = await drawPlan(PAGE, [], opts(ONE));
    expect(report.outcome).toBe('drawn');
    expect(report.oldRemoved).toBeGreaterThan(0);
    expect(report.oldKept).toBeNull();
    // The lasso round an old white line would catch the white that stays, so the whole layer is lassoed and laid again.
    expect(report.undo).toBe('works');
    expect(inside(P)).toEqual([]);
    expect(gaps().length).toBeLessThan(before.length + 8);
  });

  it('with no panel left, every white gap line goes', async () => {
    startWith([]);
    await drawPlan(PAGE, [SPLIT], opts(TWO));
    const report = await drawPlan(PAGE, [], opts({panels: [], userBorders: [], lay: true}));
    expect(report.outcome).toBe('drawn');
    expect(gaps()).toEqual([]);
  });
});

describe('Layer on top puts every border on the panel layer (TASK-0126)', () => {
  const panelOf = (r: Rect) => ({
    corners: [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
    widths: [6, 6, 6, 6],
  });
  /** The four sides of a panel whose borders the template holds. */
  const sidesOf = (r: Rect) => {
    const c = panelOf(r).corners;
    return c.map((a, i) => ({a, b: c[(i + 1) % 4], widthPx: 6, exact: true}));
  };
  const request = {panels: [panelOf(LEFT), panelOf(RIGHT)], userBorders: [], lay: true, sides: [...sidesOf(LEFT), ...sidesOf(RIGHT)]};
  const opts = () => ({layer: PANELS, walls: WALLS, edgeLayers: [1], white: request});
  const partOf = (e: El) => readTag(e.userData)?.part ?? '';
  const borderLines = () => tagged().filter(e => partOf(e)[0] === 'b');

  it('adds every border with nothing planned, in the sticker with the white, and a second Draw adds nothing', async () => {
    startWith([], 0);
    const report = await drawPlan(PAGE, [], opts());
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 0, landing: 'chosen'});
    expect(report.coverLines).toBe(borderLines().length);
    expect(borderLines().length).toBeGreaterThanOrEqual(6);
    expect(borderLines().every(e => e.layerNum === 1 && e.geometry!.penColor === 0 && e.geometry!.penWidth === 576)).toBe(true);
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(1);
    expect(new Set(tagged().map(e => e.userData)).size).toBe(tagged().length);
    expect(afterDrawPlanMessage(report)).toContain('border lines on Panels');
    mockNote.calls = [];
    const again = await drawPlan(PAGE, [], opts());
    expect(again.outcome).toBe('nothing');
    expect(mockNote.calls).not.toContain('insertSticker');
    undoOnce();
    expect(tagged()).toEqual([]);
  });

  it('adds nothing on a layer that also holds the user\'s drawing', async () => {
    startWith([stroke('mine on Panels', [{x: 250, y: 600}, {x: 300, y: 650}], 1)], 0);
    const report = await drawPlan(PAGE, [SPLIT], opts());
    expect(report).toMatchObject({outcome: 'drawn', coverLines: 0, inserted: 4});
  });
});

describe('with Template the panel layer goes just above the background (TASK-0127)', () => {
  const layer = (layerId: number, current = false) => ({layerId, name: layerId === 1 ? 'Panels' : 'Layer ' + layerId, isCurrentLayer: current, isVisible: true});
  const opts = () => ({layer: PANELS, walls: WALLS, edgeLayers: [1], lower: true});
  /** The layers top first, the background last as getLayers lists it. */
  const layersTop = (...ids: number[]) => (mockNote.layers = [...ids.map((id, i) => layer(id, i === 0)), {layerId: -1, name: 'Background', isCurrentLayer: false, isVisible: true}]);
  const order = () => mockNote.layers.map(l => l.layerId).filter(id => id >= 0);

  it.each([
    ['two layers', [1, 0], [0, 1]],
    ['four layers', [3, 1, 2, 0], [3, 2, 0, 1]],
  ])('moves it to the bottom after the lines are saved: %s', async (_n, before, after) => {
    startWith([], 0);
    layersTop(...before);
    const report = await drawPlan(PAGE, [SPLIT], opts());
    expect(report).toMatchObject({outcome: 'drawn', onBottom: 'lowered'});
    expect(mockNote.sorted).toEqual([after]);
    expect(order()).toEqual(after);
    expect(mockNote.calls.indexOf('sortLayers')).toBeGreaterThan(mockNote.calls.lastIndexOf('saveCurrentNote', mockNote.calls.indexOf('sortLayers')));
    expect(mockNote.calls.indexOf('sortLayers')).toBeGreaterThan(mockNote.calls.indexOf('insertSticker'));
    expect(mockNote.calls).not.toContain('reloadFile');
  });

  it('makes no call when the page has one layer, or it is the lowest already', async () => {
    for (const before of [[1], [0, 1]]) {
      startWith([], 0);
      layersTop(...before);
      mockNote.layers[0].isCurrentLayer = true;
      const report = await drawPlan(PAGE, [SPLIT], opts());
      expect(report.outcome).toBe('drawn');
      expect(mockNote.sorted).toEqual([]);
    }
  });

  it('with nothing planned it moves a layer that holds border lines, and leaves one that holds the drawing', async () => {
    startWith(ownBox('left', LEFT, writeTag('dddddd', 'b1')), 0);
    layersTop(1, 0);
    mockNote.layers[0].isCurrentLayer = false;
    mockNote.layers[1].isCurrentLayer = true;
    expect(await drawPlan(PAGE, [], opts())).toMatchObject({outcome: 'drawn', onBottom: 'lowered'});
    expect(order()).toEqual([0, 1]);
    startWith([...ownBox('left', LEFT, writeTag('dddddd', 'b1')), stroke('mine', [{x: 250, y: 600}, {x: 300, y: 650}], 1)], 0);
    layersTop(1, 0);
    expect((await drawPlan(PAGE, [], opts())).outcome).toBe('nothing');
    expect(mockNote.sorted).toEqual([]);
  });

  it('a layer that did not move is said, and nothing is taken back', async () => {
    startWith([], 0);
    layersTop(1, 0);
    mockNote.refuse = ['sortLayers'];
    const report = await drawPlan(PAGE, [SPLIT], opts());
    expect(report).toMatchObject({outcome: 'drawn', onBottom: 'failed'});
    expect(tagged()).toHaveLength(4);
    expect(afterDrawPlanMessage(report)).toContain("Move it to the bottom in the Supernote's layer list.");
  });
});

describe('undo stays when an old line must go from a page with white (TASK-0121)', () => {
  const panelOf = (r: Rect) => ({
    corners: [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
    widths: [6, 6, 6, 6],
  });
  const WHITE = {panels: [panelOf(LEFT), panelOf(RIGHT)], userBorders: [], lay: true};
  const partOf = (e: El) => readTag(e.userData)?.part ?? '';
  const of = (letter: string) => tagged().filter(e => partOf(e)[0] === letter);
  const shapeOf = (e: El) => [e.geometry!.points, e.geometry!.penColor, e.geometry!.penWidth];
  /** A white gap line that reaches into both panels: it has to go, and the lasso round it catches their borders. */
  const stale = () => ruled('stale', {x: 150, y: 500}, {x: 750, y: 500}, 1, writeTag('dddddd', 'g1'), 4000, 254);
  const scene = () => [...ownBox('left', LEFT, writeTag('dddddd', 'b1')), ...ownBox('right', RIGHT, writeTag('dddddd', 'b2')), stale()];
  const NEW_LINE: LineChange = {kind: 'split', points: [{x: 200, y: 700}], lines: [black({x: 100, y: 700}, {x: 250, y: 700})]};
  const opts = () => ({layer: PANELS, walls: WALLS, edgeLayers: [1], white: WHITE});
  const inserted = () => mockNote.calls.filter(c => c === 'insertElements' || c === 'deleteElements');
  const borders = () => of('b').map(e => JSON.stringify(shapeOf(e))).sort();

  it('lassoes the whole layer and puts what stays back with the new lines in one sticker', async () => {
    const mine = stroke('mine elsewhere', [{x: 250, y: 600}, {x: 300, y: 650}], 0);
    startWith([...scene(), mine]);
    const before = mockNote.page;
    const kept = borders();
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 1, redrawn: 8, oldRemoved: 1, landing: 'chosen'});
    expect(inserted()).toEqual([]);
    expect(mockNote.calls).not.toContain('reloadFile');
    expect(mockNote.calls.indexOf('convertElement2Sticker')).toBeLessThan(mockNote.calls.indexOf('deleteLassoElements'));
    expect(of('b')).toHaveLength(9);
    expect(borders()).toEqual(expect.arrayContaining(kept));
    expect(of('g').length).toBeGreaterThan(3);
    // White first, then the lines that stayed, then the new one.
    const letters = tagged().map(e => partOf(e)[0]).join('');
    expect(letters).toMatch(/^g+b+$/);
    expect(shapeOf(of('b')[8])[0]).toEqual([{x: 100, y: 700}, {x: 250, y: 700}]);
    expect(mockNote.page).toContain(mine);
    expect(new Set(tagged().map(e => e.userData)).size).toBe(tagged().length);
    // The sticker, then the lasso.
    undoOnce();
    undoOnce();
    expect(mockNote.page).toEqual(before);
  });

  it('takes the whole layer at once when the read shows a line that stays inside the lasso round the old lines', async () => {
    // Two white gap lines that must go, and between them a line of this plugin that stays.
    const second = ruled('stale2', {x: 150, y: 800}, {x: 750, y: 800}, 1, writeTag('dddddd', 'g2'), 4000, 254);
    const between = ruled('between', {x: 200, y: 650}, {x: 300, y: 650}, 1, writeTag('dddddd', 'b3'), 600, 0);
    startWith([...scene(), second, between]);
    const report = await drawPlan(PAGE, [], opts());
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works'});
    expect(mockNote.calls.filter(c => c === 'lassoElements')).toHaveLength(1);
    expect(mockNote.calls.filter(c => c === 'convertElement2Sticker')).toHaveLength(1);
    expect(logged().filter(l => l.startsWith('CPTIME lasso: holds'))).toHaveLength(1);
  });

  it('keeps one mark of the panels without a border, its counter above every other', async () => {
    const shape: KeptShape = {corners: [{x: 800, y: 950}, {x: 950, y: 950}, {x: 950, y: 1100}, {x: 800, y: 1100}], widths: {top: 6, right: 6, bottom: 6, left: 6}};
    const mark = ruled('mark', {x: 2, y: 2}, {x: 10, y: 10}, 1, writeTag('dddddd', 's1') + '|' + shapeMarkSettings(4, SIZE, [shape]), 100, 254);
    startWith([...scene(), mark]);
    const report = await drawPlan(PAGE, [], {...opts(), kept: {elements: [mark], shapes: [shape]}});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works'});
    expect(tagged().filter(e => partOf(e) === 's1')).toHaveLength(1);
    expect(readShapeMark(mockNote.page, SIZE)).toMatchObject({counter: 5, shapes: [shape]});
  });

  it('ten Draws in a row leave a border that stays at the same points, colour and width', async () => {
    const size = {width: 1404, height: 1872};
    const page = {filePath: '/Note/a.note', page: 0, size};
    const down = (y: number) => Math.round((Math.round((y * 15819) / 1871) * 1872) / 15819);
    const across = (x: number) => 1403 - Math.round((Math.round(((1403 - x) * 11864) / 1403) * 1404) / 11864);
    const trip = (p: Point) => ({x: across(p.x), y: down(p.y)});
    // Some pixels move when written: without the correction a line laid again would wander.
    expect(Array.from({length: 1000}, (_v, i) => i).some(i => trip(trip({x: i, y: i})).y !== trip({x: i, y: i}).y || trip({x: i, y: i}).x !== i)).toBe(true);
    const rects: Rect[] = [{left: 101, top: 203, right: 601, bottom: 1307}, {left: 733, top: 203, right: 1259, bottom: 1307}];
    startWith([...ownBox('left', rects[0], writeTag('dddddd', 'b1')), ...ownBox('right', rects[1], writeTag('dddddd', 'b2'))]);
    mockNote.drift = trip;
    mockNote.selRead = p => ({x: 1403 - Math.round(((1403 - p.x) * 1404) / 1403), y: Math.round((p.y * 1872) / 1871)});
    const request = {panels: rects.map(panelOf), userBorders: [], lay: true};
    let first: string[] = [];
    for (let i = 0; i < 10; i++) {
      mockNote.page = [...mockNote.page, ruled('stale ' + i, {x: 150, y: 703}, {x: 1200, y: 703}, 1, writeTag('eeeeee', 'g' + (i + 1)), 4000, 254)];
      const report = await drawPlan(page, [], {layer: PANELS, walls: WALLS, edgeLayers: [1], white: request});
      expect(report).toMatchObject({outcome: 'drawn', undo: 'works', redrawn: 8});
      first = i === 0 ? borders() : first;
      expect(borders()).toEqual(first);
    }
  });

  const onlyNew = () => {
    expect(of('b')).toHaveLength(9);
    expect(of('b').filter(e => readTag(e.userData)!.id === 'dddddd')).toHaveLength(8);
    expect(of('g').map(e => e.label)).not.toContain('stale');
  };

  it('a sticker file that is not written: nothing is lassoed, and only the new lines go in by the file', async () => {
    startWith(scene());
    mockNote.refuse = ['convertElement2Sticker'];
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', undo: 'refused', inserted: 1, redrawn: 0, oldRemoved: 1, oldKept: null});
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    onlyNew();
  });

  it.each([
    ['the lasso does not hold exactly the layer', () => (mockNote.lassoMisses = true)],
    ['the Supernote refuses the delete', () => (mockNote.refuse = ['deleteLassoElements'])],
    ['the layer cannot be opened', () => (mockNote.refuse = ['modifyLayers'])],
    ['the Supernote refuses the lasso', () => (mockNote.refuse = ['lassoElements'])],
  ])('%s: nothing is deleted by the lasso, and only the new lines go in by the file', async (_name, set) => {
    startWith(scene());
    set();
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', inserted: 1, redrawn: 0, oldRemoved: 1, oldKept: null});
    expect(report.undo).not.toBe('works');
    onlyNew();
  });

  it('a sticker that is not placed after the lasso: the file way puts in every line, also those that stayed', async () => {
    startWith(scene());
    const kept = borders();
    mockNote.refuse = ['insertSticker'];
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', undo: 'refused', inserted: 1, redrawn: 8, oldRemoved: 1, oldKept: null});
    expect(report.linesMissing).toBeFalsy();
    expect(of('b')).toHaveLength(9);
    expect(borders()).toEqual(expect.arrayContaining(kept));
    expect(of('g').length).toBeGreaterThan(3);
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
    expect(afterDrawPlanMessage(report)).toContain('Drew 1 line on Panels.');
  });

  it('a sticker that cannot be moved to its place is taken away, and the file way puts in every line', async () => {
    startWith(scene());
    mockNote.refuse = ['resizeLassoRect'];
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', redrawn: 8});
    expect(of('b')).toHaveLength(9);
  });

  it('when the file way is refused too, nothing is reloaded and undo brings the lines back', async () => {
    startWith(scene());
    const before = mockNote.page;
    mockNote.refuse = ['insertSticker', 'insertElements'];
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'not-drawn', redrawn: 8});
    expect(mockNote.calls).not.toContain('reloadFile');
    expect(afterDrawPlanMessage(report)).toBe(
      "The Supernote did not take the lines, but the lines on Panels were already taken away. Close this screen and tap the Supernote's undo to bring them back.",
    );
    undoOnce();
    expect(mockNote.page).toEqual(before);
  });

  it('when no selection box comes for the sticker after the lasso, the page says that lines may be missing and how to get them back', async () => {
    startWith(scene());
    mockNote.dropStickers = 2;
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', undo: 'lost', redrawn: 8});
    expect(afterDrawPlanMessage(report)).toContain('Panel lines may be missing or in the wrong place.');
  });

  it('a line missing after the file way is said', async () => {
    startWith(scene());
    mockNote.refuse = ['insertSticker'];
    mockNote.insertLoses = true;
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', linesMissing: true});
    expect(afterDrawPlanMessage(report)).toContain('Not every line was found on the note afterwards');
  });

  it('a sticker on another layer names every line it holds and both undo taps', async () => {
    startWith(scene());
    mockNote.stickerLandsOn = 0;
    const report = await drawPlan(PAGE, [NEW_LINE], opts());
    expect(report).toMatchObject({outcome: 'drawn', landing: 'other'});
    const all = 1 + 8 + report.whiteGaps!;
    expect(afterDrawPlanMessage(report)).toContain('The ' + all + ' lines of Panels went onto Main Layer, not onto Panels.');
    expect(afterDrawPlanMessage(report)).toContain('once more to bring back the lines that were there');
  });
});

describe('a Draw that only takes lines away from another layer keeps the lasso (TASK-0121)', () => {
  const onMain = () => ownBox('main', LEFT, writeTag('dddddd', 'b1'), 0);
  const request = {panels: [], userBorders: [], lay: true};
  const take = (els: El[]) => mainPage(els, [0]).remove();

  it.each([
    ['is empty', [] as El[]],
    ['holds the user\'s drawing', [stroke('mine on Panels', [{x: 850, y: 600}, {x: 900, y: 650}], 1)]],
  ])('when the chosen layer %s', async (_name, more) => {
    const lines = onMain();
    startWith([...lines, ...more], 0);
    const report = await drawPlan(PAGE, [take(lines)], {layer: PANELS, walls: WALLS, edgeLayers: [0], white: request});
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', oldRemoved: 4, layerName: 'Main Layer'});
    expect(mockNote.calls).not.toContain('insertElements');
    expect(mockNote.calls).not.toContain('sortLayers');
    expect(tagged()).toEqual([]);
  });
});

describe('"Layer on top" lays no white inside a panel (TASK-0131)', () => {
  const panel = {corners: [{x: P.left, y: P.top}, {x: P.right, y: P.top}, {x: P.right, y: P.bottom}, {x: P.left, y: P.bottom}], widths: [6, 6, 6, 6]};
  /** A merge inside the template panel: white over an old border that runs across it, and a white mark out in the margin. */
  const MERGE: LineChange = {kind: 'split', points: [{x: 400, y: 500}], lines: [white({x: 100, y: 500}, {x: 700, y: 500}), white({x: 800, y: 100}, {x: 800, y: 900})]};
  const marks = () => tagged().filter(e => /^w[0-9]+$/.test(readTag(e.userData)?.part ?? ''));
  const opts = (lay: boolean) => ({layer: PANELS, walls: WALLS, edgeLayers: [1], white: {panels: [panel], userBorders: [], lay}});

  it('leaves out the white mark that crosses the panel and keeps the one outside it', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [MERGE], opts(true));
    expect(report).toMatchObject({outcome: 'drawn', whiteMarks: 1});
    expect(marks().map(e => e.geometry!.points![0].x)).toEqual([800]);
  });

  it('keeps every white mark with "Template"', async () => {
    startWith([]);
    const report = await drawPlan(PAGE, [MERGE], opts(false));
    expect(report).toMatchObject({outcome: 'drawn', whiteMarks: 2});
    expect(marks()).toHaveLength(2);
  });

  it('takes a white mark of an earlier version inside the panel with the lasso, and undo brings it back', async () => {
    const old = ruled('old mark', {x: 100, y: 500}, {x: 700, y: 500}, 1, writeTag('dddddd', 'w1'), 1344, 254);
    startWith([old]);
    const report = await drawPlan(PAGE, [], opts(true));
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', oldRemoved: 1});
    expect(marks()).toEqual([]);
    undoOnce();
    undoOnce();
    expect(mockNote.page).toContain(old);
  });
});

describe('Draw checks where its lines ended (TASK-0150)', () => {
  const draw = async (slip: Point | null = null, afterMove: typeof mockNote.afterMove = null) => {
    startWith([]);
    Object.assign(mockNote, {slip, afterMove});
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    return {report, log: jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.includes('sticker: the lines'))};
  };
  const inPlace = () => expect(landed(idOf())).toEqual(planned([SPLIT]));

  it('lines in their place give no dialog, although the selection still says they lie where they were before the move', async () => {
    const {report, log} = await draw();
    inPlace();
    expect(mockNote.resizes).toHaveLength(1);
    expect(mockNote.calls.filter(c => c === 'getLassoElements')).toHaveLength(1);
    expect(report.misplaced).toBeUndefined();
    expect(drawUnfinished(report)).toBeNull();
    expect(templateMayFollow(report)).toBe(true);
    expect(log).toEqual([expect.stringContaining('0 px right and 0 px down')]);
  });

  it('lines 4 px off are taken as in their place', async () => {
    const {report, log} = await draw({x: 4, y: -4});
    expect(report.misplaced).toBeUndefined();
    expect(log).toEqual([expect.stringContaining('4 px right and -4 px down')]);
  });

  // As on the owner's page: everything 32 px right and 34 px down.
  it.each([{x: 32, y: 34}, {x: 0, y: 5}])('lines off by $x, $y stay, no second move, no template, and the dialog points to undo', async slip => {
    const {report, log} = await draw(slip);
    expect(mockNote.resizes).toHaveLength(1);
    expect(tagged()).toHaveLength(4);
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(mockNote.calls).not.toContain('deleteElements');
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', misplaced: true});
    expect(drawUnfinished(report)).toBe(PANELS_MISPLACED_TEXT);
    expect(templateMayFollow(report)).toBe(false);
    // Read twice before anything is said.
    expect(log).toHaveLength(2);
    expect(mockNote.calls.slice(mockNote.calls.lastIndexOf('saveCurrentNote')).filter(c => c === 'getElements')).toHaveLength(2);
    undoOnce();
    expect(mockNote.page).toEqual([USER]);
  });

  // A first read after the save can give the list as it was a moment before.
  const shifted = (by: number) => (page: unknown[]) => (page as El[]).map(e => (e.userData === USER.userData ? e : mockMove(e, p => ({x: p.x + by, y: p.y}))));
  const oldList = () => [USER];
  it.each([
    ['without the new lines', [oldList]],
    ['with the lines off', [shifted(30)]],
    ['off both times, but by another distance', [shifted(30), shifted(12)]],
    ['without the new lines, twice', [oldList, oldList]],
  ])('a first read %s gives no dialog when the second does not say the same', async (_, lists) => {
    startWith([]);
    mockNote.oldLists = [...lists];
    const report = await drawPlan(PAGE, [SPLIT], {layer: PANELS, walls: WALLS, edgeLayers: [1]});
    expect(mockNote.oldLists).toEqual([]);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works'});
    expect(report.misplaced).toBeUndefined();
    expect(mockNote.calls).toContain('wait ' + READ_BACK_WAIT_MS);
  });

  it.each(['refused', 'never'] as const)('a page read after the sticker that is %s changes nothing', async afterMove => {
    const {report, log} = await draw(null, afterMove);
    inPlace();
    expect(report).toMatchObject({outcome: 'drawn', undo: 'works', inserted: 4});
    expect(report.misplaced).toBeUndefined();
    expect(log).toEqual([expect.stringContaining('could not be read')]);
  });
});

describe('nothing goes in when another page is open after an interruption (TASK-0156)', () => {
  const draw = (changes: PlannedChange[] = [SPLIT]) => drawPlan(PAGE, changes, {layer: PANELS, walls: WALLS, edgeLayers: [1]});
  const sent = (name: string) => mockNote.calls.filter(c => c === name).length;

  it.each([
    ['another page', {page: 1}],
    ['another note', {note: '/Note/b.note'}],
  ])('puts no sticker in when %s is open after the wait for the layer', async (_what, to) => {
    startWith([]);
    mockNote.turn = {on: 'modifyLayers', ...to};
    const report = await draw();
    expect(sent('insertSticker')).toBe(0);
    expect(mockNote.page).toEqual([USER]);
    expect(report).toMatchObject({outcome: 'turned', turned: 'other', stickerSent: false, inserted: 0, oldRemoved: 0});
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
    expect(drawUnfinished(report)).toBe('Draw stopped because another page was open. Nothing new was drawn on the page you started on.');
  });

  it('does not send the sticker a second time when the page was turned', async () => {
    startWith([]);
    mockNote.dropStickers = 1;
    mockNote.turn = {on: 'insertSticker', page: 1};
    const report = await draw();
    expect(sent('insertSticker')).toBe(1);
    expect(report).toMatchObject({outcome: 'turned', stickerSent: true});
    expect(drawUnfinished(report)).toContain('undo');
  });

  it('moves no selection on the page that is open now', async () => {
    startWith([]);
    mockNote.turn = {on: 'getLassoRect', page: 1};
    const report = await draw();
    expect(sent('resizeLassoRect')).toBe(0);
    expect(report).toMatchObject({outcome: 'turned', stickerSent: true});
  });

  it('names undo when the old lines were already taken away', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    const split = m.split({x: 400, y: 500});
    mockNote.turn = {on: 'deleteLassoElements', page: 1};
    const report = await drawPlan(PAGE, [split], m.opts);
    expect(sent('insertSticker')).toBe(0);
    expect(report).toMatchObject({outcome: 'turned', oldRemoved: 4, stickerSent: false});
    expect(sent('reloadFile')).toBe(0);
    expect(drawUnfinished(report)).toBe('Draw stopped because another page was open. Old lines are gone from the page you started on: tap undo there to get them back.');
  });

  it('takes no old line away when the page was turned before the lasso', async () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    const split = m.split({x: 400, y: 500});
    mockNote.turn = {on: 'modifyLayers', page: 1};
    const report = await drawPlan(PAGE, [split], m.opts);
    expect(sent('lassoElements') + sent('insertSticker')).toBe(0);
    expect(mockNote.page).toEqual([USER, ...els]);
    expect(report).toMatchObject({outcome: 'turned', oldRemoved: 0});
  });

  it.each([
    ['before the delete', 'saveCurrentNote', 0, 'Nothing new was drawn on the page you started on.'],
    ['after the delete', 'deleteElements', 1, 'Drawing was removed from the page you started on, but no lines were drawn.'],
  ])('the file way writes nothing more when the page is turned %s', async (_when, on, removed, said) => {
    startWith([stroke('ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0)]);
    const clear = {kind: 'clear' as const, point: {x: 250, y: 250}, layerIds: [0], across: 'keep' as const, count: 1};
    mockNote.turn = {on, page: 1};
    const report = await draw([SPLIT, clear]);
    expect(sent('deleteElements')).toBe(removed);
    expect(sent('insertElements')).toBe(0);
    expect(report).toMatchObject({outcome: 'turned', removed, inserted: 0});
    expect(drawUnfinished(report)).toBe('Draw stopped because another page was open. ' + said);
  });

  it('puts nothing in when the Supernote does not say which page is open', async () => {
    startWith([]);
    mockNote.noOpenAnswer = true;
    const report = await draw();
    expect(sent('insertSticker')).toBe(0);
    expect(report).toMatchObject({outcome: 'turned', turned: 'unknown'});
    expect(drawUnfinished(report)).toContain('did not say which page is open');
  });

  it('finishes as before when the same page is open again at the insert', async () => {
    startWith([]);
    mockNote.turn = {on: 'modifyLayers', page: 0};
    const report = await draw();
    expect(report).toMatchObject({outcome: 'drawn', inserted: 4});
  });
});

describe('nothing is deleted that cannot be proven to be what Draw meant (TASK-0177)', () => {
  const draw = (changes: PlannedChange[] = [SPLIT]) => drawPlan(PAGE, changes, {layer: PANELS, walls: WALLS, edgeLayers: [1]});
  const sent = (name: string) => mockNote.calls.filter(c => c === name).length;

  it.each([
    [
      'holds an item of the user',
      () =>
        jest.spyOn(PluginCommAPI, 'resizeLassoRect').mockImplementationOnce((async () => {
          mockNote.held = [...mockNote.held!, USER];
          return {success: false};
        }) as never),
    ],
    [
      'misses a new line',
      () =>
        jest.spyOn(PluginCommAPI, 'resizeLassoRect').mockImplementationOnce((async () => {
          mockNote.held = mockNote.held!.slice(1);
          return {success: false};
        }) as never),
    ],
    ['cannot be read', () => (mockNote.refuse = ['resizeLassoRect', 'getLassoElements'])],
  ])('a sticker that cannot be moved stays when the selection %s', async (_what, set) => {
    startWith([]);
    set();
    const report = await draw();
    expect(sent('deleteLassoElements')).toBe(0);
    expect(mockNote.calls.filter(c => fileCalls.includes(c))).toEqual([]);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'lost'});
    expect(afterDrawPlanMessage(report)).toBe(UNDO_LOST_MESSAGE);
    expect(drawUnfinished(report)).not.toBeNull();
    expect(mockNote.page).toContain(USER);
  });

  /** Four lines of one panel to be taken away by the note's file, with nothing new to draw. */
  const onlyDelete = () => {
    const els = ownBox('old', P, OLD_TAG);
    startWith(els);
    const m = mainPage(els);
    const remove = m.remove({x: 400, y: 500});
    mockNote.refuse = ['lassoElements'];
    return {els, run: () => drawPlan(PAGE, [remove], m.opts)};
  };

  it('keeps every old line when one has no number in the page', async () => {
    const {els, run} = onlyDelete();
    delete (els[2] as Partial<El>).numInPage;
    const report = await run();
    expect(sent('deleteElements')).toBe(0);
    expect(mockNote.page).toEqual([USER, ...els]);
    expect(report).toMatchObject({oldRemoved: 0, oldKept: 'refused'});
    expect(drawUnfinished(report)).not.toBeNull();
  });

  it('takes no old line by the file when another page was opened, with nothing to draw', async () => {
    const {els, run} = onlyDelete();
    mockNote.turn = {on: 'lassoElements', page: 1};
    const report = await run();
    expect(sent('deleteElements')).toBe(0);
    expect(mockNote.page).toEqual([USER, ...els]);
    expect(report).toMatchObject({outcome: 'turned', turned: 'other', oldRemoved: 0});
    expect(drawUnfinished(report)).toBe('Draw stopped because another page was open. Nothing new was drawn on the page you started on.');
  });

  it('clears nothing by the file when another page was opened, with nothing to draw', async () => {
    const ink = stroke('ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0);
    startWith([ink]);
    mockNote.turn = {on: 'getElements', page: 1};
    const report = await draw([{kind: 'clear', point: {x: 250, y: 250}, layerIds: [0], across: 'keep', count: 1}]);
    expect(sent('deleteElements')).toBe(0);
    expect(mockNote.page).toContain(ink);
    expect(report).toMatchObject({outcome: 'turned', turned: 'other', removed: 0});
    expect(drawUnfinished(report)).toContain('another page was open');
  });
});

/**
 * A border that is drawn again lies on the pixel rows and columns it was asked for, also after several Draws (TASK-0182).
 * The stand-in is in its `device` form, on a page of 1920 x 2560.
 */
describe('TASK-0182 the pieces of a moved border lie where they were planned', () => {
  const BIG = {filePath: '/Note/a.note', page: 0, size: {width: 1920, height: 2560}};
  type Spot = [Point, Point];
  // A level line runs a little past the uprights, so a lasso round it takes hold of them too.
  const level = (y: number, a = 150, b = 1841): Spot => [{x: a, y}, {x: b, y}];
  const upright = (x: number, a: number, b: number): Spot => [{x, y: a}, {x, y: b}];
  const onPage = () => mockNote.page.filter(e => readTag(e.userData)).map(e => e.geometry!.points);
  const key = (s: Point[]) => s.map(p => p.x + ',' + p.y).join(' ');
  /** One Draw on the main page as it reads the page now: the lines at `gone` are taken away, and `add` are drawn. */
  const drawAgain = async (gone: Spot[], add: Spot[]) => {
    const reads = mockAsRead(mockNote.page.filter(e => e.geometry));
    const read: ReadElement[] = reads.map((el, ref) => ({ref, el: el as unknown as ReadElement['el'], points: el.geometry!.points, white: false, order: ref, straight: true, widthPx: el.geometry!.penWidth / 96}));
    const layers = [
      {layerId: 1, name: 'Panels'},
      {layerId: 0, name: 'Main Layer'},
    ];
    const pageLines = pageLinesFor(null, BIG.size, read, new Set([1]), layers);
    const removes = gone.map(spot => {
      const want = key(spot.map(mockPageRead));
      const found = pageLines.lines.find(l => key([l.a, l.b]) === want || key([l.b, l.a]) === want);
      expect(found).toBeDefined();
      return found!;
    });
    const change: LineChange = {kind: 'move', points: [], lines: add.map(s => black(s[0], s[1])), removes};
    const report = await drawPlan(BIG, [change], {layer: PANELS, walls: pageLines.without(new Set()), edgeLayers: [1], pageLines});
    expect(report.outcome).toBe('drawn');
    return report;
  };
  const start = () => {
    startWith([]);
    mockNote.device = true;
  };

  it('draws pieces that are drawn once on the rows and columns of the plan, at the top and at the foot', async () => {
    start();
    const spots: Spot[] = [level(300), level(1298), level(1867), level(2471), upright(160, 1867, 2471), upright(1831, 1867, 2471)];
    const report = await drawAgain([], spots);
    expect(onPage().map(key)).toEqual(spots.map(key));
    expect(report.written?.map(l => key([l.a, l.b]))).toEqual(spots.map(key));
  });

  it('never moves the lines that stay, through five Draws that lay the whole layer again', async () => {
    start();
    const stay: Spot[] = [level(300), level(2471), upright(160, 300, 2471), upright(1831, 300, 2471)];
    await drawAgain([], [...stay, level(1867)]);
    expect(onPage().map(key).sort()).toEqual([...stay, level(1867)].map(key).sort());
    const rows = [1867, 1905, 1700, 1905, 1867, 2100];
    for (let i = 1; i < rows.length; i++) {
      // The moved border meets both uprights, so the lasso cannot take it alone: every line is laid again.
      const report = await drawAgain([level(rows[i - 1])], [level(rows[i])]);
      expect(report.redrawn).toBe(stay.length);
      expect(onPage().map(key).sort()).toEqual([...stay, level(rows[i])].map(key).sort());
    }
  });
});
