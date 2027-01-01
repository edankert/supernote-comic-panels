/**
 * Draw on the main page by way of the note's file (the file way), against a stand-in Supernote. The stand-in keeps the note
 * as a list; `deleteElements` removes by the numbers in that list, so a second delete with numbers read before the first
 * would remove the wrong items, as on the device. `getElements` gives the list as it was at the last `reloadFile`. This
 * stand-in refuses to write a sticker file, so every Draw with lines takes the file way; the sticker way and the lasso are
 * tested against the stand-in in draw.test.ts.
 */
import {recountClears, toItem, type RawElement} from '../src/clear';
import {sameGaps} from '../src/layouts';
import {
  EMPTY_PAGE_MARGIN,
  clearPanels,
  panelAtPoint,
  penUnits,
  planMerge,
  planSplit,
  plannedLines,
  removedPageLines,
  spanOf,
  wallsWithPlan,
  type ClearChange,
  type LineChange,
  type PlannedChange,
  type PlannedLine,
  type SelectedPanel,
} from '../src/edits';
import type {ReadElement} from '../src/panels';
import {countedClears} from '../src/outlineClear';
import type {Point, Rect} from '../src/geometry';
import {applyPageStrokes, emptyGrid, type CellGrid} from '../src/pixels';
import {
  DRAW_LINE_MOVED_MESSAGE,
  DRAW_PAGE_CHANGED_MESSAGE,
  DRAW_NOT_REMOVED_MESSAGE,
  NOTHING_PLANNED_MESSAGE,
  afterDrawPlanMessage,
  everyOwnLine,
  findOwnLine,
  oldLinesLasso,
  placementShift,
  pageLinesFor,
  plannedLineLogLine,
  readTag,
  writeTag,
  type LayerChoice,
} from '../src/plan';

type El = RawElement & {label: string};

const mockDevice = {
  /** What the note file holds. */
  file: [] as El[],
  /** What getElements gives: the file as it was at the last reload. */
  shown: [] as El[],
  calls: [] as string[],
  inserted: [] as Record<string, any>[],
  deleteFails: false,
  insertFails: false,
  /** When true, reloadFile leaves getElements on the old list, so the new lines are never found. */
  reloadStale: false,
  /** The read that never answers. */
  hangs: '' as string,
};

const copy = (els: El[]): El[] => els.map((el, i) => ({...el, numInPage: i}));

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1, getDeviceType: async () => 5, getPluginDirPath: async () => '/plugin'},
  PluginNoteAPI: {
    saveCurrentNote: async () => {
      mockDevice.calls.push('saveCurrentNote');
      if (mockDevice.hangs === 'saveCurrentNote') {
        await new Promise(() => {});
      }
      return {success: true, result: true};
    },
  },
  PluginCommAPI: {
    getCurrentFilePath: async () => ({success: true, result: '/Note/a.note'}),
    getCurrentPageNum: async () => ({success: true, result: 0}),
    createElement: async (type: number) => ({success: true, result: {type}}),
    // Refused, as the device refuses a sticker it cannot write: every Draw here takes the file way.
    convertElement2Sticker: async () => {
      mockDevice.calls.push('convertElement2Sticker');
      return {success: true, result: false};
    },
    reloadFile: async () => {
      mockDevice.calls.push('reloadFile');
      if (!mockDevice.reloadStale) {
        mockDevice.shown = copy(mockDevice.file);
      }
      return {success: true, result: true};
    },
  },
  PluginFileAPI: {
    getLayers: async () => {
      mockDevice.calls.push('getLayers');
      if (mockDevice.hangs === 'getLayers') {
        await new Promise(() => {});
      }
      return {
        success: true,
        result: [
          {layerId: 1, name: 'Panels'},
          {layerId: 0, name: 'Main Layer'},
          {layerId: -1, name: 'Background Layer'},
        ],
      };
    },
    insertLayer: async (_path: string, _page: number, layer: {layerId: number; name: string}) => {
      mockDevice.calls.push('insertLayer ' + layer.layerId + ' ' + layer.name);
      return {success: true, result: true};
    },
    getElements: async () => {
      mockDevice.calls.push('getElements');
      if (mockDevice.hangs === 'getElements') {
        await new Promise(() => {});
      }
      return {success: true, result: copy(mockDevice.shown)};
    },
    insertElements: async (_path: string, _page: number, els: El[]) => {
      mockDevice.calls.push('insertElements ' + els.length);
      if (mockDevice.insertFails) {
        return {success: false, error: {code: 9, message: 'refused'}};
      }
      mockDevice.inserted.push(...els);
      mockDevice.file = copy([...mockDevice.file, ...els.map(el => ({...el, label: 'new ' + String(el.userData)}))]);
      return {success: true, result: true};
    },
    deleteElements: async (_path: string, _page: number, nums: number[]) => {
      mockDevice.calls.push('deleteElements ' + [...nums].sort((a, b) => a - b).join(','));
      if (mockDevice.deleteFails) {
        return {success: false, error: {code: 9, message: 'refused'}};
      }
      mockDevice.file = copy(mockDevice.file.filter((_el, i) => !nums.includes(i)));
      return {success: true, result: true};
    },
  },
  FileUtils: {},
}));

import {addRequest, emptyPlan, planChanges, selectionAfter, type Plan, type PlanPage, type RequestDraft} from '../src/requests';
import {fixed} from '../testing/fixed';
import {drawPlan, readOwnElements} from '../src/supernote';

const SIZE = {width: 800, height: 1000};
const page = {filePath: '/Note/a.note', page: 0, size: SIZE};
/** The panel on the page: ruled lines on the layer "Panels" (id 1), along x 100 to 700 and y 100 to 900. */
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};
const PANELS: LayerChoice = {kind: 'existing', layerId: 1};

const boxLines = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];

/** The walls the main page finds panels on: the panel's four ruled lines, 6 px wide. */
const WALLS: CellGrid = applyPageStrokes(
  emptyGrid(SIZE),
  boxLines(P).map((points, order) => ({points, white: false, order, straight: true, widthPx: 6})),
).walls;

const ruled = (label: string, a: Point, b: Point, layerNum: number, userData = '', penColor = 0): El => ({
  label,
  type: 700,
  layerNum,
  userData,
  geometry: {type: 'straightLine', points: [a, b], penColor},
});
/** A freehand stroke; the device gives its points through an accessor. */
const stroke = (label: string, points: Point[], layerNum: number, penColor = 0): El => ({
  label,
  type: 0,
  layerNum,
  userData: '',
  stroke: {penColor, points: {size: async () => points.length, getRange: async (a: number, b: number) => points.slice(a, b)}},
} as unknown as El);

/** The page: the panel's ruled lines, the user's drawing in it and around it, and things Clear always keeps. */
function pageItems(): El[] {
  return [
    ...boxLines(P).map((l, i) => ruled('border ' + i, l[0], l[1], 1)),
    stroke('left ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0),
    stroke('right ink', [{x: 500, y: 500}, {x: 600, y: 600}], 0),
    stroke('ink on Panels', [{x: 250, y: 700}, {x: 300, y: 750}], 1),
    stroke('across the border', [{x: 650, y: 400}, {x: 750, y: 400}], 0),
    stroke('outside', [{x: 740, y: 950}, {x: 780, y: 980}], 0),
    stroke('white stroke', [{x: 300, y: 400}, {x: 350, y: 450}], 0, 254),
    ruled('own white mark', {x: 300, y: 150}, {x: 400, y: 150}, 0, writeTag('aaaaaa', 'w1'), 254),
  ];
}

function startWith(els: El[]): void {
  mockDevice.file = copy(els);
  mockDevice.shown = copy(els);
  mockDevice.calls = [];
  mockDevice.inserted = [];
  mockDevice.deleteFails = false;
  mockDevice.insertFails = false;
  mockDevice.reloadStale = false;
}

const labels = () => mockDevice.file.map(el => el.label);

const black = (a: Point, b: Point): PlannedLine => ({a, b, white: false, widthPx: 6, units: 576, penColor: 0});
const white = (a: Point, b: Point, widthPx = 14): PlannedLine => ({a, b, white: true, widthPx, units: Math.round(widthPx * 96), penColor: 254});

/** A split of the panel into a left and a right half with a gap of 48: two new borders, and white over the old border in the gap. */
const SPLIT: LineChange = {
  kind: 'split',
  points: [{x: 400, y: 500}],
  lines: [
    black({x: 376, y: 97}, {x: 376, y: 903}),
    black({x: 424, y: 97}, {x: 424, y: 903}),
    white({x: 386, y: 100}, {x: 414, y: 100}),
    white({x: 386, y: 900}, {x: 414, y: 900}),
  ],
};
/** A merge of the two halves: white over both facing borders, black lines closing the gap at both ends. */
const MERGE: LineChange = {
  kind: 'merge',
  points: [{x: 250, y: 500}, {x: 550, y: 500}],
  lines: [
    white({x: 376, y: 110}, {x: 376, y: 890}),
    white({x: 424, y: 110}, {x: 424, y: 890}),
    black({x: 376, y: 100}, {x: 424, y: 100}),
    black({x: 376, y: 900}, {x: 424, y: 900}),
  ],
};
/** One cut through the middle of the panel, with no gap: one black line, so the clears below see two panels. */
const CUT: LineChange = {kind: 'split', points: [{x: 400, y: 500}], lines: [black({x: 400, y: 97}, {x: 400, y: 903})]};

const clearAt = (point: Point, layerIds: number[], count: number, across: 'keep' | 'remove' = 'keep'): ClearChange => ({kind: 'clear', point, layerIds, across, count});
const opts = (layer: LayerChoice = PANELS) => ({layer, walls: WALLS, edgeLayers: [1]});

/** The device log, kept out of the test output; the last test reads it. */
let log: jest.SpyInstance;
beforeEach(() => {
  log = jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => log.mockRestore());

describe('second review of 2026-12-28: a read before Draw writes has a time limit', () => {
  afterEach(() => {
    mockDevice.hangs = '';
    jest.useRealTimers();
  });

  it.each(['saveCurrentNote', 'getLayers'])('stops when %s never answers, with nothing written', async call => {
    jest.useFakeTimers();
    mockDevice.calls = [];
    mockDevice.hangs = call;
    const ended = drawPlan(page, [SPLIT], opts()).then(
      () => 'drew',
      (e: {nothingChanged?: boolean}) => (e.nothingChanged ? 'nothing changed' : 'threw'),
    );
    await jest.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(await ended).toBe('nothing changed');
    expect(mockDevice.calls.filter(c => /^(insert|delete|convert)/.test(c))).toEqual([]);
  });
});

describe('second review of 2026-12-28: the read of the page before Draw writes has a time limit', () => {
  afterEach(() => {
    mockDevice.hangs = '';
    jest.useRealTimers();
  });

  it('stops when the read of the page never answers, with nothing written', async () => {
    jest.useFakeTimers();
    mockDevice.calls = [];
    mockDevice.hangs = 'getElements';
    const ended = drawPlan(page, [clearAt({x: 400, y: 500}, [0], 2)], opts()).then(
      () => 'drew',
      (e: {nothingChanged?: boolean}) => (e.nothingChanged ? 'nothing changed' : 'threw'),
    );
    await jest.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(await ended).toBe('nothing changed');
    expect(mockDevice.calls.filter(c => /^(insert|delete|convert)/.test(c))).toEqual([]);
  });
});

describe('Draw on the main page', () => {
  it('puts in the lines and marks of a split and a merge with one insertElements, and deletes nothing', async () => {
    startWith(pageItems());
    const changes: PlannedChange[] = [SPLIT, MERGE];
    const report = await drawPlan(page, changes, opts());
    expect(report.outcome).toBe('drawn');
    expect(report).toMatchObject({blackLines: 4, whiteMarks: 4, inserted: 8, clears: 0, removed: 0, layerName: 'Panels', layerId: 1, layerCreated: false, reloaded: true});
    // The sticker was refused, so the page stays open and says that undo can't take the drawing away.
    expect(report).toMatchObject({undo: 'refused', refusedStep: 'convertElement2Sticker'});
    expect(mockDevice.calls.some(c => c.startsWith('deleteElements'))).toBe(false);
    expect(mockDevice.calls.filter(c => c.startsWith('insertElements'))).toEqual(['insertElements 8']);
    expect(mockDevice.calls[0]).toBe('saveCurrentNote');
    expect(mockDevice.calls[mockDevice.calls.length - 1]).toBe('reloadFile');
    // The user's drawing is all still there.
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(pageItems().map(el => el.label));
    // In draw order: per change, the white marks first. One drawing id; parts w1, w2… and b1, b2….
    const tags = mockDevice.inserted.map(el => readTag(el.userData));
    expect(tags.map(t => t?.part)).toEqual(['w1', 'w2', 'b1', 'b2', 'w3', 'w4', 'b3', 'b4']);
    expect(new Set(tags.map(t => t?.id)).size).toBe(1);
    expect(tags.every(t => t?.mark === 'cp1')).toBe(true);
    const expected = plannedLines(changes);
    mockDevice.inserted.forEach((el, i) => {
      expect(el.layerNum).toBe(1);
      expect(el.pageNum).toBe(0);
      expect(el.geometry.type).toBe('straightLine');
      expect(el.geometry.points).toEqual([expected[i].a, expected[i].b]);
      expect(el.geometry.penColor).toBe(expected[i].white ? 254 : 0);
      expect(el.geometry.penWidth).toBe(expected[i].units);
    });
  });

  it('makes a new layer first and puts every line on it', async () => {
    startWith(pageItems());
    const report = await drawPlan(page, [SPLIT], opts({kind: 'new', name: 'Panels 2'}));
    expect(report).toMatchObject({outcome: 'drawn', layerId: 2, layerName: 'Panels 2', layerCreated: true});
    const made = mockDevice.calls.indexOf('insertLayer 2 Panels 2');
    expect(made).toBeGreaterThan(-1);
    expect(made).toBeLessThan(mockDevice.calls.indexOf('insertElements 4'));
    expect(mockDevice.inserted.every(el => el.layerNum === 2)).toBe(true);
    expect(afterDrawPlanMessage(report)).toBe("Drew 2 lines and 2 white marks on Panels 2, a new layer. The Supernote's undo can't take this drawing away, because the Supernote refused a step of the way that keeps undo. Close this screen to see the page.");
  });

  it('deletes exactly the items the planned clear showed, and keeps the rest', async () => {
    startWith(pageItems());
    const report = await drawPlan(page, [clearAt({x: 400, y: 500}, [0], 2)], opts());
    expect(report).toMatchObject({outcome: 'drawn', clears: 1, removed: 2, inserted: 0, layerName: null, recounts: [{shown: 2, now: 2}]});
    expect(mockDevice.calls.filter(c => c.startsWith('deleteElements'))).toEqual(['deleteElements 4,5']);
    expect(mockDevice.calls.some(c => c.startsWith('insertElements') || c === 'getLayers')).toBe(false);
    expect(labels()).toEqual(pageItems().map(el => el.label).filter(l => l !== 'left ink' && l !== 'right ink'));
    expect(afterDrawPlanMessage(report)).toBe("Removed 2 items to clear. The Supernote's undo can't take this Draw back, because it removed drawing to clear. Close this screen to see the page.");
  });

  it('takes the panel of a clear from its outline when the plan is one on outlines (TASK-0199)', async () => {
    startWith(pageItems());
    // The panel of the other tests: its border of 6 px has its middle on 100, 700, 100 and 900.
    const corners = [{x: 100, y: 100}, {x: 700, y: 100}, {x: 700, y: 900}, {x: 100, y: 900}];
    const panel = {id: 'p0', corners, sides: corners.map(() => ({state: 'drawn' as const, units: 576, penColor: 0, by: 'own' as const}))};
    const clears = countedClears([{request: {id: 1, kind: 'clear', panels: ['p0'], layerIds: [0], across: 'keep', counts: [2]}, panels: [panel]}], page.size);
    const report = await drawPlan(page, [], {...opts(), clears});
    expect(report).toMatchObject({outcome: 'drawn', clears: 1, removed: 2, inserted: 0, recounts: [{shown: 2, now: 2}]});
    expect(mockDevice.calls.filter(c => c.startsWith('deleteElements'))).toEqual(['deleteElements 4,5']);
  });

  it('runs several clears in one delete, each in the panel a split planned before it made, then puts the lines in', async () => {
    startWith(pageItems());
    const changes: PlannedChange[] = [CUT, clearAt({x: 250, y: 300}, [0], 1, 'remove'), clearAt({x: 550, y: 500}, [0, 1], 2, 'remove')];
    const report = await drawPlan(page, changes, opts());
    expect(report).toMatchObject({outcome: 'drawn', removed: 3, inserted: 1, recounts: [{shown: 1, now: 1}, {shown: 2, now: 2}]});
    // One call with every number, read before anything was deleted; then the lines.
    expect(mockDevice.calls.filter(c => c.startsWith('deleteElements'))).toEqual(['deleteElements 4,5,7']);
    expect(mockDevice.calls.indexOf('deleteElements 4,5,7')).toBeLessThan(mockDevice.calls.indexOf('insertElements 1'));
    expect(labels()).toEqual(['border 0', 'border 1', 'border 2', 'border 3', 'ink on Panels', 'outside', 'white stroke', 'own white mark', 'new ' + mockDevice.inserted[0].userData]);
  });

  it('changes nothing when a recount differs from what the main page showed, and gives the new counts', async () => {
    startWith([...pageItems(), stroke('drawn after the count', [{x: 450, y: 700}, {x: 480, y: 720}], 0)]);
    const changes: PlannedChange[] = [SPLIT, clearAt({x: 250, y: 300}, [0], 1), clearAt({x: 550, y: 500}, [0], 1)];
    // The second clear's panel now holds two items on Main Layer: the right ink and the new stroke.
    const report = await drawPlan(page, changes, opts({kind: 'new', name: 'Panels 2'}));
    expect(report.outcome).toBe('changed');
    expect(report.recounts).toEqual([{shown: 1, now: 1}, {shown: 1, now: 2}]);
    expect(mockDevice.calls.filter(c => /^(deleteElements|insertElements|insertLayer|reloadFile)/.test(c))).toEqual([]);
    expect(labels()).toEqual([...pageItems().map(el => el.label), 'drawn after the count']);
    expect(afterDrawPlanMessage(report)).toBe(DRAW_PAGE_CHANGED_MESSAGE);
  });

  it('changes nothing when a planned clear no longer lies in a panel', async () => {
    startWith(pageItems());
    const report = await drawPlan(page, [clearAt({x: 50, y: 50}, [0], 0), SPLIT], opts());
    expect(report).toMatchObject({outcome: 'changed', recounts: [{shown: 0, now: null}]});
    expect(mockDevice.calls.some(c => /^(deleteElements|insertElements)/.test(c))).toBe(false);
  });

  it('draws nothing when the Supernote refuses the delete', async () => {
    startWith(pageItems());
    mockDevice.deleteFails = true;
    const report = await drawPlan(page, [clearAt({x: 400, y: 500}, [0], 2), SPLIT], opts());
    expect(report).toMatchObject({outcome: 'not-removed', removed: 0, inserted: 0});
    expect(mockDevice.calls.some(c => c.startsWith('insertElements'))).toBe(false);
    expect(labels()).toEqual(pageItems().map(el => el.label));
    expect(afterDrawPlanMessage(report)).toBe(DRAW_NOT_REMOVED_MESSAGE);
  });

  it('says what was removed when the Supernote refuses the lines after the clears ran', async () => {
    startWith(pageItems());
    mockDevice.insertFails = true;
    const report = await drawPlan(page, [clearAt({x: 400, y: 500}, [0], 2), SPLIT], opts());
    expect(report).toMatchObject({outcome: 'not-drawn', removed: 2, inserted: 0});
    expect(afterDrawPlanMessage(report)).toBe(
      'Removed 2 items to clear, but the Supernote did not take the lines, so nothing was drawn. Close the plugin and open it again before you plan more.',
    );
    startWith(pageItems());
    mockDevice.insertFails = true;
    const linesOnly = await drawPlan(page, [SPLIT], opts());
    expect(afterDrawPlanMessage(linesOnly)).toBe('The Supernote did not take the lines, so nothing was drawn.');
  });

  it('makes no device call when nothing is planned', async () => {
    startWith(pageItems());
    const report = await drawPlan(page, [], opts());
    expect(report.outcome).toBe('nothing');
    expect(mockDevice.calls).toEqual([]);
    expect(afterDrawPlanMessage(report)).toBe(NOTHING_PLANNED_MESSAGE);
  });

  it('logs every device call with its answer and its time, with the prefix CPTIME', async () => {
    startWith(pageItems());
    await drawPlan(page, [clearAt({x: 400, y: 500}, [0], 2), SPLIT], opts({kind: 'new', name: 'Panels 2'}));
    const lines = log.mock.calls.map(c => String(c[0]));
    for (const call of ['saveCurrentNote', 'getLayers', 'insertLayer 2', 'deleteElements 2', 'insertElements 4', 'reloadFile']) {
      expect(lines.some(l => new RegExp('^CPTIME draw: ' + call + ': ok(, \\d+ items)?, \\d+ ms$').test(l))).toBe(true);
    }
    expect(lines.some(l => /^CPTIME page: getElements: ok, \d+ items, \d+ ms$/.test(l))).toBe(true);
  });

  it('logs every planned line with the tag it goes on the page with, before the first device call', async () => {
    startWith(pageItems());
    await drawPlan(page, [SPLIT], opts());
    const lines = log.mock.calls.map(c => String(c[0]));
    const planned = lines.filter(l => l.startsWith('CPTIME plan: '));
    const id = readTag(mockDevice.inserted[0].userData)!.id;
    expect(planned).toEqual(
      plannedLines([SPLIT]).map(l => plannedLineLogLine(l, writeTag(id, l.part))),
    );
    expect(planned[0]).toBe(`CPTIME plan: white mark cp1|${id}|w1 (386,100)-(414,100), 14 px, 1344 units, colour 254`);
    expect(lines.indexOf(planned[planned.length - 1])).toBeLessThan(lines.findIndex(l => l.startsWith('CPTIME draw: saveCurrentNote')));
  });

  it('logs each white line with the width it is sent with, so the tablet log shows the widest width the Supernote keeps (TASK-0044)', async () => {
    startWith(pageItems());
    const whites: LineChange = {
      kind: 'remove',
      points: [],
      lines: [
        {a: {x: -2, y: 23}, b: {x: 1920, y: 23}, white: true, widthPx: 48, units: penUnits(48), penColor: 254},
        {a: {x: 22, y: 1396}, b: {x: 22, y: 1404}, white: true, widthPx: 1, units: penUnits(1), penColor: 254},
      ],
    };
    await drawPlan(page, [whites], opts());
    const lines = log.mock.calls.map(c => String(c[0]));
    const id = readTag(mockDevice.inserted[0].userData)!.id;
    expect(lines.filter(l => l.startsWith('CPTIME plan: '))).toEqual([
      `CPTIME plan: white mark cp1|${id}|w1 (-2,23)-(1920,23), 48 px, ${penUnits(48)} units, colour 254`,
      `CPTIME plan: white mark cp1|${id}|w2 (22,1396)-(22,1404), 1 px, ${penUnits(1)} units, colour 254`,
    ]);
    expect(mockDevice.inserted.map(el => readTag(el.userData)!.part)).toEqual(['w1', 'w2']);
  });

  it('logs the lines a change takes away', async () => {
    const own = writeTag('aaaaaa', 'b1');
    startWith([ruled('own line', {x: 400, y: 100}, {x: 400, y: 900}, 1, own)]);
    const change: LineChange = {...CUT, removes: [{kind: 'page', ref: 0, tag: own, a: {x: 400, y: 100}, b: {x: 400, y: 900}, widthPx: 6, units: 576}]};
    await drawPlan(page, [change], opts());
    const lines = log.mock.calls.map(c => String(c[0]));
    expect(lines).toContain('CPTIME plan: line taken away cp1|aaaaaa|b1 (400,100)-(400,900), 6 px, 576 units');
  });
});

describe('reading this plugin\'s elements when the main page opens', () => {
  it('logs each element with this plugin\'s tag as the device holds it, and nothing for the user\'s drawing', async () => {
    const mark = {...ruled('own mark', {x: 786, y: 710.5}, {x: 800, y: 710.5}, 1, writeTag('k3x9a2', 'w1'), 254), thickness: 1344};
    (mark.geometry as {penWidth?: number}).penWidth = 1344;
    startWith([...pageItems(), mark]);
    const own = await readOwnElements(page);
    expect(own.map(el => el.userData)).toEqual([writeTag('aaaaaa', 'w1'), writeTag('k3x9a2', 'w1')]);
    const lines = log.mock.calls.map(c => String(c[0])).filter(l => l.startsWith('CPTIME on page: '));
    expect(lines).toEqual([
      'CPTIME on page: cp1|aaaaaa|w1 (300,150)-(400,150), penWidth none, thickness none, penColor 254, numInPage 10, layerNum 0',
      'CPTIME on page: cp1|k3x9a2|w1 (786,710.5)-(800,710.5), penWidth 1344, thickness 1344, penColor 254, numInPage 11, layerNum 1',
    ]);
  });
});

/** The page of these elements as the main page reads it when it opens: the walls and this plugin's lines on layer 1. */
function mainPage(els: El[]) {
  const read: ReadElement[] = copy(els).map((el, ref) => {
    const pts = el.geometry?.points ?? null;
    return {ref, el: el as ReadElement['el'], points: pts, white: el.geometry?.penColor === 254, order: ref, straight: !!pts, widthPx: 6};
  });
  const pageLines = pageLinesFor(null, SIZE, read, new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = pageLines.without(new Set());
  const select = (changes: PlannedChange[], p: Point) => panelAtPoint(wallsWithPlan(walls, changes, pageLines), SIZE, EMPTY_PAGE_MARGIN, p) as SelectedPanel;
  return {pageLines, walls, select, ctx: (changes: PlannedChange[] = []) => ({walls, changes, page: pageLines}), opts: {layer: PANELS, walls, edgeLayers: [1], pageLines}};
}
/** Lines of this plugin around a box, on layer 1. As before version 0.0.8, all four carry one tag. */
const ownBox = (label: string, r: Rect, tag: string): El[] => boxLines(r).map((l, i) => ruled(label + ' ' + i, l[0], l[1], 1, tag));
const OLD_TAG = writeTag('cccccc', 'p1');
const LEFT: Rect = {left: 100, top: 100, right: 376, bottom: 900};
const RIGHT: Rect = {left: 424, top: 100, right: 700, bottom: 900};
const newOnes = () => labels().filter(l => l.startsWith('new'));

describe('Draw takes away the lines of panels this plugin drew', () => {
  it('a split of an own panel: the new boxes go in, then the old four lines go, found again after the reload; no white mark', async () => {
    // The user's ink comes first in the list, so the clear's delete shifts the numbers of the old lines.
    const els = [
      stroke('left ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0),
      stroke('right ink', [{x: 500, y: 500}, {x: 600, y: 600}], 0),
      ...ownBox('old', P, OLD_TAG),
      ruled('user line', {x: 50, y: 950}, {x: 750, y: 950}, 0),
    ];
    startWith(els);
    const m = mainPage(els);
    const split = fixed<LineChange>('drawPlan', () => planSplit(m.walls, [m.select([], {x: 400, y: 500})], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, m.ctx()).change as LineChange);
    expect(split.removes).toHaveLength(4);
    const changes: PlannedChange[] = [split, clearAt({x: 200, y: 250}, [0], 1)];
    const report = await drawPlan(page, changes, m.opts);
    expect(report).toMatchObject({outcome: 'drawn', whiteMarks: 0, blackLines: 8, inserted: 8, removed: 1, oldLines: 4, oldRemoved: 4, oldKept: null, reloaded: true});
    // Read once before anything changes; the clear's delete; the insert; reload; read back; the old lines by the numbers of that read; reload.
    expect(mockDevice.calls.filter(c => c !== 'getLayers' && c !== 'saveCurrentNote')).toEqual([
      'getElements',
      'deleteElements 0',
      'insertElements 8',
      'reloadFile',
      'getElements',
      // Numbers 2 to 5 in the first read; after the clear removed the left ink they are 1 to 4.
      'deleteElements 1,2,3,4',
      'reloadFile',
    ]);
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(['right ink', 'user line']);
    expect(newOnes()).toHaveLength(8);
    expect(report.undo).toBe('clears');
    expect(afterDrawPlanMessage(report)).toBe(
      "Drew 8 lines on Panels. Took away 4 old border lines. Removed 1 item to clear. The Supernote's undo can't take this Draw back, because it removed drawing to clear. Close this screen to see the page.",
    );
  });

  it('a merge of two own panels into one rectangle: the facing lines and the split tops and bottoms go, two whole lines come in', async () => {
    const els = [...ownBox('left', LEFT, writeTag('dddddd', 'p1')), ...ownBox('right', RIGHT, writeTag('dddddd', 'p2'))];
    startWith(els);
    const m = mainPage(els);
    const r = fixed<{change: PlannedChange}>('drawPlan', () => {
      const made = planMerge(m.walls, [m.select([], {x: 200, y: 500}), m.select([], {x: 600, y: 500})], {gaps: sameGaps(48), units: 576}, m.ctx());
      if ('message' in made) {
        throw new Error(made.message);
      }
      return made;
    });
    const report = await drawPlan(page, [r.change], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', whiteMarks: 0, inserted: 2, oldLines: 6, oldRemoved: 6, oldKept: null});
    // Left: the left panel's left line and the right panel's right line, and the two new lines.
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(['left 3', 'right 1']);
    expect(mockDevice.inserted.map(el => el.geometry.points)).toEqual([
      [{x: 100, y: 100}, {x: 700, y: 100}],
      [{x: 100, y: 900}, {x: 700, y: 900}],
    ]);
  });

  it('a merge of two own panels into an L: the outline of the L is plain lines, and no white mark goes in', async () => {
    const top: Rect = {left: 100, top: 100, right: 700, bottom: 400};
    const below: Rect = {left: 100, top: 448, right: 376, bottom: 900};
    const els = [...ownBox('top', top, writeTag('dddddd', 'p1')), ...ownBox('below', below, writeTag('dddddd', 'p2'))];
    startWith(els);
    const m = mainPage(els);
    const r = fixed<{change: PlannedChange}>('drawPlan', () => {
      const made = planMerge(m.walls, [m.select([], {x: 400, y: 250}), m.select([], {x: 238, y: 700})], {gaps: sameGaps(48), units: 576}, m.ctx());
      if ('message' in made) {
        throw new Error(made.message);
      }
      return made;
    });
    const report = await drawPlan(page, [r.change], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', whiteMarks: 0, inserted: 3, oldLines: 5, oldRemoved: 5});
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(['top 0', 'top 1', 'below 2']);
    expect(mockDevice.inserted.every(el => el.geometry.penColor === 0)).toBe(true);
  });

  it('keeps every old line when the new lines are not found after the reload, and says so', async () => {
    const els = [...ownBox('old', P, OLD_TAG), stroke('left ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0)];
    startWith(els);
    mockDevice.reloadStale = true;
    const m = mainPage(els);
    const split = fixed<LineChange>('drawPlan', () => planSplit(m.walls, [m.select([], {x: 400, y: 500})], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, m.ctx()).change as LineChange);
    const report = await drawPlan(page, [split], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', inserted: 8, oldLines: 4, oldRemoved: 0, oldKept: 'not-found'});
    expect(mockDevice.calls.some(c => c.startsWith('deleteElements'))).toBe(false);
    // Four reads after the reload, then nothing more.
    expect(mockDevice.calls.filter(c => c === 'getElements')).toHaveLength(5);
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(['old 0', 'old 1', 'old 2', 'old 3', 'left ink']);
    expect(afterDrawPlanMessage(report)).toBe(
      "Drew 8 lines on Panels. The new lines were not found on the note afterwards, so 4 old border lines were left under them. The Supernote's undo can't take this drawing away, because the Supernote refused a step of the way that keeps undo. Close this screen to see the page.",
    );
  });

  it('changes nothing when an old line is no longer where the plan saw it', async () => {
    const els = [...ownBox('old', P, OLD_TAG), stroke('left ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0)];
    startWith(els);
    const m = mainPage(els);
    const split = fixed<LineChange>('drawPlan', () => planSplit(m.walls, [m.select([], {x: 400, y: 500})], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, m.ctx()).change as LineChange);
    // The user moved the old top line after the main page read the page.
    const moved = copy(els).map(el => (el.label === 'old 0' ? {...el, geometry: {...el.geometry, points: [{x: 100, y: 120}, {x: 700, y: 120}]}} : el));
    startWith(moved);
    const report = await drawPlan(page, [split, clearAt({x: 200, y: 250}, [0], 1)], m.opts);
    expect(report.outcome).toBe('moved');
    expect(mockDevice.calls.filter(c => /^(deleteElements|insertElements|insertLayer|reloadFile)/.test(c))).toEqual([]);
    expect(labels()).toEqual(moved.map(el => el.label));
    expect(afterDrawPlanMessage(report)).toBe(DRAW_LINE_MOVED_MESSAGE);
  });

  it("never deletes a line without this plugin's tag, even one of the user's in the same place", async () => {
    const els = [ruled('user top', {x: 100, y: 100}, {x: 700, y: 100}, 1), ...ownBox('old', P, OLD_TAG)];
    startWith(els);
    const top = {kind: 'page' as const, ref: 1, tag: OLD_TAG, a: {x: 100, y: 100}, b: {x: 700, y: 100}, widthPx: 6, units: 576};
    const change: LineChange = {kind: 'split', points: [{x: 400, y: 500}], lines: [black({x: 100, y: 100}, {x: 700, y: 100})], removes: [top]};
    const report = await drawPlan(page, [change], opts());
    expect(report).toMatchObject({outcome: 'drawn', oldRemoved: 1});
    expect(mockDevice.calls.filter(c => c.startsWith('deleteElements'))).toEqual(['deleteElements 1']);
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(['user top', 'old 1', 'old 2', 'old 3']);
  });
});

describe('Draw after Start again (TASK-0062)', () => {
  const LAYERS = [{layerId: 1, name: 'Panels'}, {layerId: 0, name: 'Main Layer'}];
  /** The user's drawing, with one of this plugin's panels on each of two layers, and a white mark. */
  const els: El[] = [
    stroke('ink', [{x: 200, y: 200}, {x: 300, y: 300}], 0),
    ruled('user line', {x: 50, y: 950}, {x: 750, y: 950}, 0),
    ...ownBox('left', LEFT, OLD_TAG),
    ...boxLines(RIGHT).map((l, i) => ruled('right ' + i, l[0], l[1], 0, OLD_TAG)),
    ruled('mark', {x: 300, y: 150}, {x: 400, y: 150}, 0, writeTag('aaaaaa', 'w1'), 254),
  ];
  const OWN = els.filter(el => el.userData !== '').map(el => el.label);
  /** Start again as the main page plans it, with nothing ticked, and then these requests on the area inside the margins. */
  function planned(...ways: ((points: Point[]) => RequestDraft)[]) {
    const read = copy(els).map((el, ref): ReadElement => {
      const pts = el.geometry?.points ?? null;
      return {ref, el: el as ReadElement['el'], points: pts, white: el.geometry?.penColor === 254, order: ref, straight: !!pts, widthPx: 6};
    });
    const lines = pageLinesFor(null, SIZE, read, new Set(), LAYERS);
    const bare: PlanPage = {walls: lines.without(new Set()), lines, size: SIZE, margin: EMPTY_PAGE_MARGIN};
    const changes = fixed<PlannedChange[]>('drawPlan', () => {
      let plan = addRequest(emptyPlan(bare), {kind: 'start', lines: everyOwnLine(SIZE, read, LAYERS), panels: []}).plan as Plan;
      for (const way of ways) {
        plan = addRequest(plan, way(selectionAfter(plan))).plan as Plan;
      }
      return planChanges(plan);
    });
    return {changes, opts: {layer: PANELS, walls: bare.walls, edgeLayers: [], margin: EMPTY_PAGE_MARGIN, pageLines: lines}};
  }
  const grid = (panels: Point[]): RequestDraft => ({kind: 'grid', across: 2, down: 1, options: {gaps: sameGaps(48), units: 576}, panels});

  it('takes the old lines of both layers and the white mark away, finds the new ones, and keeps the drawing', async () => {
    startWith(els);
    const p = planned(grid);
    const report = await drawPlan(page, p.changes, p.opts);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'layers', whiteMarks: 0, inserted: 8, removed: 0, oldLines: 9, oldRemoved: 9, oldKept: null});
    expect(labels().filter(l => !l.startsWith('new'))).toEqual(['ink', 'user line']);
    expect(newOnes()).toHaveLength(8);
  });

  it('with nothing planned after it, only takes the old lines away and puts nothing in', async () => {
    startWith(els);
    const p = planned();
    const report = await drawPlan(page, p.changes, p.opts);
    expect(report).toMatchObject({outcome: 'drawn', undo: 'spread', inserted: 0, oldRemoved: 9});
    expect(labels()).toEqual(['ink', 'user line']);
    expect(mockDevice.calls.some(c => /^(insert|convert)/.test(c))).toBe(false);
  });

  it('changes nothing when an old line has moved, also one on a layer that was not ticked', async () => {
    const moved = els.map(el => (el.label === 'right 0' ? {...el, geometry: {...el.geometry, points: [{x: 424, y: 130}, {x: 700, y: 130}]}} : el));
    startWith(moved);
    const p = planned(grid);
    expect(OWN).toContain('right 0');
    const report = await drawPlan(page, p.changes, p.opts);
    expect(report.outcome).toBe('moved');
    expect(mockDevice.calls.filter(c => /^(deleteElements|insertElements|insertLayer|reloadFile)/.test(c))).toEqual([]);
    expect(labels()).toEqual(els.map(el => el.label));
  });
});

describe('recountClears', () => {
  it('lists a number once when two clears take the same item', () => {
    const points: Record<string, Point[]> = {'left ink': [{x: 200, y: 200}, {x: 300, y: 300}], 'right ink': [{x: 500, y: 500}, {x: 600, y: 600}]};
    const items = copy(pageItems()).map(el => toItem(el, points[el.label] ?? (el.type === 0 ? [] : null), new Set()));
    const clears = [clearAt({x: 400, y: 500}, [0], 2), clearAt({x: 300, y: 600}, [0], 2)];
    const regions = clearPanels(WALLS, SIZE, EMPTY_PAGE_MARGIN, clears).map(p => p?.region ?? null);
    const out = recountClears(items, clears, regions, [1]);
    expect(out.same).toBe(true);
    expect(out.recounts.map(r => r.nums)).toEqual([[4, 5], [4, 5]]);
    expect(out.all).toEqual([4, 5]);
  });
});

describe('slanted cuts at Draw (TASK-0025)', () => {
  const SLANT = {kind: 'tap' as const, cuts: [{direction: 'sideBySide' as const, from: 0.3, to: 0.6}]};
  const isSlanted = (l: {a: Point; b: Point}) => l.a.x !== l.b.x && l.a.y !== l.b.y;
  /** True when some point of the line lies inside the rectangle, as the lasso takes an item that lies partly inside it. */
  const crosses = (l: {a: Point; b: Point}, r: Rect) =>
    Array.from({length: 101}, (_v, k) => ({x: l.a.x + ((l.b.x - l.a.x) * k) / 100, y: l.a.y + ((l.b.y - l.a.y) * k) / 100})).some(
      q => q.x > r.left && q.x < r.right && q.y > r.top && q.y < r.bottom,
    );

  it('a slanted split of an own panel: the slanted lines go in with their two points, and the old four lines go', async () => {
    const els = [...ownBox('old', P, OLD_TAG)];
    startWith(els);
    const m = mainPage(els);
    const split = fixed<LineChange>('drawPlan', () => planSplit(m.walls, [m.select([], {x: 400, y: 500})], SLANT, {gaps: sameGaps(48), units: 576}, m.ctx()).change as LineChange);
    const slanted = split.lines.filter(isSlanted);
    expect(slanted).toHaveLength(2);
    // Only level and upright lines are ever old lines that Draw finds and deletes.
    expect(split.removes).toHaveLength(4);
    expect(removedPageLines([split]).every(l => spanOf(l) !== null)).toBe(true);
    const report = await drawPlan(page, [split], m.opts);
    expect(report).toMatchObject({outcome: 'drawn', blackLines: 8, whiteMarks: 0, oldLines: 4, oldRemoved: 4, oldKept: null});
    for (const l of slanted) {
      expect(mockDevice.inserted.some(el => JSON.stringify(el.geometry?.points) === JSON.stringify([l.a, l.b]))).toBe(true);
    }
    expect(labels().filter(l => !l.startsWith('new'))).toEqual([]);
    // Read again when the main page opens next: the slanted lines are listed apart, and either half can be split again
    // (TASK-0037). The half's slanted side is one of the old lines Draw takes away, and the page then holds the other half's
    // slanted line, the half's slanted side drawn again and the two slanted lines of the new cut.
    const next = mainPage(mockDevice.file);
    expect(next.pageLines.slanted).toHaveLength(2);
    expect(next.pageLines.lines.every(l => spanOf(l) !== null)).toBe(true);
    const half = next.select([], {x: 200, y: 500});
    const again = fixed<ReturnType<typeof planSplit>>('drawPlan', () => planSplit(next.walls, [half], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, next.ctx()));
    expect(again.refused).toEqual([]);
    expect(again.slanted).toBe(1);
    const second = again.change as LineChange;
    // The first Draw gave its lines new tags, which differ each time, so the recorded lines take those of the page as it is now.
    const onPage = [...next.pageLines.lines, ...(next.pageLines.slanted ?? [])] as {ref: number; tag: string}[];
    second.removes = second.removes?.map(l => ({...l, tag: onPage.find(o => o.ref === (l as unknown as {ref: number}).ref)!.tag}));
    const oldSlanted = (second.removes ?? []).filter(isSlanted);
    expect(oldSlanted).toHaveLength(1);
    expect(oldSlanted[0].kind).toBe('page');
    const report2 = await drawPlan(page, [second], next.opts);
    expect(report2).toMatchObject({outcome: 'drawn', oldLines: (second.removes ?? []).length, oldRemoved: (second.removes ?? []).length, oldKept: null});
    expect(mainPage(mockDevice.file).pageLines.slanted).toHaveLength(4);
  });

  it('findOwnLine finds a slanted line by its tag and both ends, in either order, and not the other line of the same cut', () => {
    const tag = writeTag('eeeeee', 'b3');
    const el = (a: Point, b: Point, userData = tag, penColor = 0) => ({numInPage: 7, userData, geometry: {points: [a, b], penColor}});
    const a = {x: 276, y: 97};
    const b = {x: 461, y: 903};
    const other = [{x: 324, y: 97}, {x: 509, y: 903}] as const;
    expect(findOwnLine([el(a, b)], {tag, a, b})).toBe(0);
    expect(findOwnLine([el(b, a)], {tag, a, b})).toBe(0);
    expect(findOwnLine([el(other[0], other[1]), el(a, b)], {tag, a, b})).toBe(1);
    expect(findOwnLine([el({x: a.x + 2, y: a.y - 2}, b)], {tag, a, b})).toBe(0);
    expect(findOwnLine([el({x: a.x + 3, y: a.y}, b)], {tag, a, b})).toBe(-1);
    // The user's slanted line in the same place, or a white line, is never found.
    expect(findOwnLine([el(a, b, '')], {tag, a, b})).toBe(-1);
    expect(findOwnLine([el(a, b, tag, 254)], {tag, a, b})).toBe(-1);
  });

  it('the lasso is never asked for a slanted line: round the old lines of a slanted split it is the box of a straight split', () => {
    const els = [...ownBox('old', P, OLD_TAG)];
    const m = mainPage(els);
    const panel = m.select([], {x: 400, y: 500});
    const slantedSplit = fixed<LineChange>('drawPlan', () => planSplit(m.walls, [panel], SLANT, {gaps: sameGaps(48), units: 576}, m.ctx()).change as LineChange);
    const straightSplit = fixed<LineChange>('drawPlan', () => planSplit(m.walls, [panel], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, m.ctx()).change as LineChange);
    const box = oldLinesLasso(removedPageLines([slantedSplit]), SIZE);
    expect(box).toEqual(oldLinesLasso(removedPageLines([straightSplit]), SIZE));
    expect(box).toEqual({left: 95, top: 95, right: 705, bottom: 905});
    // Why it must never be asked: round one slanted line every side is pulled in, and the box still crosses the other line
    // of the cut, which would be deleted with it.
    const [first, second] = slantedSplit.lines.filter(isSlanted);
    const round = oldLinesLasso([first], SIZE) as Rect;
    expect(crosses(first, round)).toBe(true);
    expect(crosses(second, round)).toBe(true);
  });

  it('the sticker way reads one shift from slanted lines too, so their box is moved and not resized', () => {
    const planned = [
      {tag: 'cp1|aaaaaa|b1', a: {x: 276, y: 97}, b: {x: 461, y: 903}},
      {tag: 'cp1|aaaaaa|b2', a: {x: 324, y: 97}, b: {x: 509, y: 903}},
    ];
    const held = planned.map(l => ({userData: l.tag, geometry: {points: [{x: l.b.x + 120, y: l.b.y - 40}, {x: l.a.x + 120, y: l.a.y - 40}]}}));
    expect(placementShift(planned, held)).toEqual({x: 120, y: -40});
  });
});
