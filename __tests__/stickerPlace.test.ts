/**
 * Where a sticker of Draw as "Layer" ends up (TASK-0189), against the five Draws of the log of a Manta with 1.0.1
 * (2026-12-30). The stand-in does what the log shows: the selection box after the insert is the one logged, with the white
 * past the page edge cut on some sides only; the selection reads the lines at full size also while the box is small; on a
 * landscape page it gives x times long side / short side and y times short side / long side; and resizeLassoRect scales
 * the lines from the left and top edges of the box.
 */
import type {Point, Rect, Size} from '../src/geometry';
import {drawnSize, largerRect, lassoSureToHold, whiteReachesPast} from '../src/plan';
import {Dimensions} from 'react-native';

type Line = {tag: string; a: Point; b: Point};

const mock = {
  /** The selection box after the insert, as logged. */
  box: {left: 0, top: 0, right: 0, bottom: 0} as Rect,
  /** The lines of the sticker, at the points it was written with. */
  written: [] as Line[],
  /** How far from their written points the lines lie after the insert, at full size. */
  off: {x: 0, y: 0},
  /** The share of its full size the sticker went in at: 1, or 0.75 with the tablet held the other way. */
  share: 1,
  size: {width: 1920, height: 2560} as Size,
  /** 'manta' as above; 'right' a firmware that reads a landscape page in the right units; 'small' one that reads a small sticker small; null no read. */
  reads: 'manta' as 'manta' | 'right' | 'small' | null,
  /** The lines as they are on the page. */
  page: [] as Line[],
  asked: [] as Rect[],
};

/** The read of the selection, before the units of a landscape page: up to 1 px off the point, as measured (TASK-0182). */
const mockRead = (p: Point): Point => {
  const {width: w, height: h} = mock.size;
  return {x: w - 1 - Math.round(((w - 1 - p.x) * w) / (w - 1)) + mock.off.x, y: Math.round((p.y * h) / (h - 1)) + mock.off.y};
};
const mockAsRead = (p: Point): Point => {
  const full = mockRead(p);
  const {width, height} = mock.size;
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  const at = mock.reads === 'small' ? {x: mock.box.left + (full.x - mock.box.left) * mock.share, y: mock.box.top + (full.y - mock.box.top) * mock.share} : full;
  return width > height && mock.reads === 'manta'
    ? {x: Math.round((at.x * long) / short), y: Math.round((at.y * short) / long)}
    : {x: Math.round(at.x), y: Math.round(at.y)};
};

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1},
  FileUtils: {},
  PluginNoteAPI: {},
  PluginFileAPI: {},
  PluginCommAPI: {
    getCurrentFilePath: async () => ({success: true, result: '/Note/a.note'}),
    getCurrentPageNum: async () => ({success: true, result: 0}),
    insertSticker: async () => {
      mock.page = mock.written.map(l => {
        const at = (p: Point) => ({
          x: mock.box.left + (p.x + mock.off.x - mock.box.left) * mock.share,
          y: mock.box.top + (p.y + mock.off.y - mock.box.top) * mock.share,
        });
        return {tag: l.tag, a: at(l.a), b: at(l.b)};
      });
      return {success: true, result: true};
    },
    getLassoRect: async () => ({success: true, result: mock.box}),
    getStickerSize: async () => ({
      success: true,
      result: {width: Math.round((mock.box.right - mock.box.left) / mock.share), height: Math.round((mock.box.bottom - mock.box.top) / mock.share)},
    }),
    getLassoElements: async () =>
      mock.reads === null
        ? {success: false, error: {code: 1, message: 'refused'}}
        : {success: true, result: mock.written.map(l => ({userData: l.tag, layerNum: 0, geometry: {points: [mockAsRead(l.a), mockAsRead(l.b)]}}))},
    resizeLassoRect: async (to: Rect) => {
      mock.asked.push(to);
      const sx = (to.right - to.left) / (mock.box.right - mock.box.left);
      const sy = (to.bottom - to.top) / (mock.box.bottom - mock.box.top);
      const at = (p: Point) => ({x: to.left + (p.x - mock.box.left) * sx, y: to.top + (p.y - mock.box.top) * sy});
      mock.page = mock.page.map(l => ({tag: l.tag, a: at(l.a), b: at(l.b)}));
      return {success: true, result: true};
    },
    setLassoBoxState: async () => ({success: true, result: true}),
  },
}));

import {placeSticker} from '../src/supernote';

const UPRIGHT = {width: 1920, height: 2560};
const LANDSCAPE = {width: 2560, height: 1920};
const HELD_UPRIGHT = {width: 1024, height: 1365, scale: 1.875, fontScale: 1};
const HELD_SIDEWAYS = {width: 1365, height: 1024, scale: 1.875, fontScale: 1};

const line = (tag: string, ax: number, ay: number, bx: number, by: number): Line => ({tag, a: {x: ax, y: ay}, b: {x: bx, y: by}});
/** The white lines over the margin of a full page, as the log of 13:49 gives them. */
const margins = (height: number, width: number, middle: number): Line[] => [
  line('g1', 79, height, 79, 0),
  line('g2', width, height - 46, 0, height - 46),
  line('g3', 0, 44, width, 44),
  line('g4', width - 46, 0, width - 46, height),
  line('g5', 0, middle, width, middle),
];
/** Four panels inside the margins, as the log of 13:47 gives the first: written 160 px left of their places. */
const panels = (right: number, bottom: number, next: number, far: number): Line[] => [
  line('b1', 0, 90, right, 90),
  line('b2', right, 90, right, bottom),
  line('b3', right, bottom, 0, bottom),
  line('b4', 0, bottom, 0, 90),
  line('b5', next, 90, far, 90),
  line('b6', far, 90, far, 1830),
];
const moved = (lines: Line[], by: number) => lines.map(l => line(l.tag, l.a.x + by, l.a.y, l.b.x + by, l.b.y));

type Row = {
  name: string;
  size: Size;
  held: typeof HELD_UPRIGHT;
  written: Line[];
  by: number;
  box: Rect;
  off: Point;
  share: number;
  /** Reads the log gives, by tag: a and b as x, y. */
  seen: Record<string, number[]>;
};

const G_SEEN = {g1: [171, 1504, 171, 63], g2: [3480, 1469, 65, 1469], g3: [65, 96, 3480, 96], g4: [3419, 63, 3419, 1504]};
/** `off` is worked out from the logged box, the box asked for and how far the lines then lay off. */
const ROWS: Row[] = [
  {
    name: '13:47, landscape note, held sideways',
    size: LANDSCAPE,
    held: HELD_SIDEWAYS,
    written: panels(549, 497, 587, 2310),
    by: 160,
    box: {left: -2, top: 0, right: 2328, bottom: 1760},
    off: {x: 8, y: -80},
    share: 1,
    seen: {b1: [9, 8, 741, 8], b2: [741, 8, 741, 313], b3: [741, 313, 9, 313], b4: [9, 313, 9, 8]},
  },
  {
    name: '13:49, landscape note, held sideways',
    size: LANDSCAPE,
    held: HELD_SIDEWAYS,
    written: margins(1920, 2560, 959),
    by: 0,
    box: {left: 0, top: -1, right: 2616, bottom: 2090},
    off: {x: 50, y: 84},
    share: 1,
    seen: {...G_SEEN, g5: [65, 782, 3480, 782]},
  },
  {
    name: '13:52, landscape note, held upright',
    size: LANDSCAPE,
    held: HELD_UPRIGHT,
    written: margins(1920, 2560, 1255),
    by: 0,
    box: {left: 0, top: -1, right: 1962, bottom: 1568},
    off: {x: 50, y: 84},
    share: 0.75,
    seen: {...G_SEEN, g5: [65, 1004, 3480, 1004]},
  },
  {
    name: '13:55, landscape note, held sideways',
    size: LANDSCAPE,
    held: HELD_SIDEWAYS,
    written: panels(1136, 941, 1174, 2310),
    by: 160,
    box: {left: -2, top: 0, right: 2328, bottom: 1760},
    off: {x: 8, y: -80},
    share: 1,
    seen: {b1: [9, 8, 1525, 8], b2: [1525, 8, 1525, 646], b3: [1525, 646, 9, 646], b4: [9, 646, 9, 8]},
  },
  {
    name: '14:02, upright note, held sideways',
    size: UPRIGHT,
    held: HELD_SIDEWAYS,
    written: margins(2560, 1920, 1255),
    by: 0,
    box: {left: 0, top: -1, right: 1482, bottom: 1986},
    off: {x: 50, y: 83},
    share: 0.75,
    seen: {},
  },
];

let said: string[] = [];
beforeEach(() => {
  jest.useFakeTimers();
  said = [];
  jest.spyOn(console, 'log').mockImplementation(text => void said.push(String(text)));
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Puts the sticker of a row in and returns how far the furthest end of a line then lies from its place, per axis. */
async function place(row: Row, reads: typeof mock.reads = 'manta') {
  Object.assign(mock, {box: row.box, written: row.written, off: row.off, share: row.share, size: row.size, reads, page: [], asked: []});
  jest.spyOn(Dimensions, 'get').mockReturnValue(row.held);
  const planned = moved(row.written, row.by);
  const placing = placeSticker({filePath: '/Note/a.note', page: 0, size: row.size} as never, '/plugin/panels.sticker', planned, [], planned.map(l => l.tag), row.by);
  // The waits for the selection box and for the Supernote to settle pass at once.
  await jest.advanceTimersByTimeAsync(4000);
  const placed = await placing;
  expect(placed).toMatchObject({undo: 'works'});
  const worst = {x: 0, y: 0};
  mock.page.forEach((l, i) => {
    (['a', 'b'] as const).forEach(end => {
      worst.x = Math.max(worst.x, Math.abs(l[end].x - planned[i][end].x));
      worst.y = Math.max(worst.y, Math.abs(l[end].y - planned[i][end].y));
    });
  });
  return worst;
}

describe('the Draws of the log of 2026-12-30', () => {
  it.each(ROWS)('the stand-in reads as the Manta did: $name', row => {
    Object.assign(mock, {box: row.box, off: row.off, share: row.share, size: row.size, reads: 'manta'});
    for (const l of row.written.filter(w => row.seen[w.tag])) {
      const read = [mockAsRead(l.a), mockAsRead(l.b)].flatMap(p => [p.x, p.y]);
      read.forEach((v, i) => expect(Math.abs(v - row.seen[l.tag][i])).toBeLessThanOrEqual(1));
    }
  });

  it.each(ROWS)('$name: the lines end in their place', async row => {
    const worst = await place(row);
    expect(worst.x).toBeLessThanOrEqual(row.share === 1 ? 1 : 3);
    expect(worst.y).toBeLessThanOrEqual(row.share === 1 ? 1 : 3);
    expect(said.join('\n')).not.toContain('placed by its middle');
  });
});

describe('a Supernote that reads another way', () => {
  it.each(ROWS)('in the right units, also on a landscape page: $name', async row => {
    const worst = await place(row, 'right');
    expect(Math.max(worst.x, worst.y)).toBeLessThanOrEqual(3);
  });

  it.each(ROWS.filter(r => r.share !== 1))('a small sticker small: $name', async row => {
    const worst = await place(row, 'small');
    expect(Math.max(worst.x, worst.y)).toBeLessThanOrEqual(3);
  });

  it('nothing at all: only then the box goes by its middle', async () => {
    await place(ROWS[1], null);
    expect(mock.asked).toEqual([{left: -6, top: -85, right: 2610, bottom: 2006}]);
  });
});

describe('a landscape page with lines of one direction only', () => {
  it.each([
    ['upright', (l: Line) => l.a.x === l.b.x],
    ['level', (l: Line) => l.a.y === l.b.y],
  ])('%s lines', async (_, keep) => {
    for (const row of [ROWS[1], ROWS[2]]) {
      const worst = await place({...row, written: row.written.filter(keep)});
      expect(Math.max(worst.x, worst.y)).toBeLessThanOrEqual(3);
    }
  });
});

/**
 * The sticker made larger while the tablet is held the other way (TASK-0191), with the numbers of the two runs of the
 * frames test on a Manta (2026-12-30): the box after the insert, the size of the file, and how far inside the file its
 * points begin, from the farthest points the test read. The wanted places are where that frame landed right.
 */
describe('a larger sticker is placed by its box and its file alone', () => {
  const RUNS = [
    {name: '16:15, landscape note held upright', box: {left: -1, top: 0, right: 2127, bottom: 1488}, file: {width: 2838, height: 1984}, margin: {x: 2827 - 2820, y: 1977 - 1968}, frame: {left: 222, top: 222, right: 2337, bottom: 1698}, right: {left: 217, top: 216}},
    {name: '16:20, upright note held sideways', box: {left: 0, top: 0, right: 1488, bottom: 2127}, file: {width: 1984, height: 2836}, margin: {x: 1977 - 1968, y: 2829 - 2820}, frame: {left: 222, top: 222, right: 1698, bottom: 2337}, right: {left: 215, top: 214}},
  ];

  it.each(RUNS)('lands within 1 px: $name', ({box, file: size, margin, frame, right}) => {
    const rect = largerRect(frame, margin, box, size, 4 / 3);
    expect(Math.abs(rect.left - right.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(rect.top - right.top)).toBeLessThanOrEqual(1);
    // Only moved: the box keeps the size it came in at.
    expect([rect.right - rect.left, rect.bottom - rect.top]).toEqual([box.right - box.left, box.bottom - box.top]);
  });

  it('asks for the size of the page when the sticker came in at another, as after the tablet was turned meanwhile', () => {
    const rect = largerRect(RUNS[0].frame, RUNS[0].margin, {left: -350, top: -240, right: 2488, bottom: 1744}, RUNS[0].file, 4 / 3);
    expect([rect.right - rect.left, rect.bottom - rect.top]).toEqual([2129, 1488]);
  });

  it('keeps a box held at the smallest selection, with the sticker in its middle', () => {
    const rect = largerRect({left: 500, top: 500, right: 620, bottom: 500}, {x: 8, y: 90}, {left: 0, top: 0, right: 180, bottom: 180}, {width: 180, height: 180}, 4 / 3);
    expect([rect.right - rect.left, rect.bottom - rect.top]).toEqual([180, 180]);
    // The middle of the box lies on the middle of the sticker, which starts margin / k before the lines.
    expect(rect.left + 90).toBe(Math.round(500 - 8 / (4 / 3) + 135 / 2 - 90) + 90);
  });
});

/** TASK-0219: what is known before a lasso and before a larger sticker. */
describe('a line the lasso is sure to hold', () => {
  const rect = {left: 100, top: 100, right: 500, bottom: 900};

  it.each([
    ['wholly inside', {x: 200, y: 300}, {x: 400, y: 300}, true],
    ['running out of it', {x: 300, y: 0}, {x: 300, y: 400}, true],
    ['crossing it from side to side', {x: 0, y: 500}, {x: 900, y: 500}, true],
    ['slanted across a corner', {x: 0, y: 200}, {x: 200, y: 0}, false],
    ['slanted into it', {x: 0, y: 300}, {x: 300, y: 0}, true],
    ['beside it', {x: 60, y: 100}, {x: 60, y: 900}, false],
    ['along its edge, where a point read 1 px off could lie outside', {x: 100, y: 100}, {x: 100, y: 900}, false],
    ['ending on its edge', {x: 300, y: 20}, {x: 300, y: 100}, false],
    ['a point inside it', {x: 300, y: 300}, {x: 300, y: 300}, true],
  ])('%s: %s', (_name, a, b, want) => {
    expect(lassoSureToHold(rect, a, b)).toBe(want);
  });
});

describe('how far a white line reaches past the page', () => {
  const page = {width: 2560, height: 3413};
  const line = (a: {x: number; y: number}, b: {x: number; y: number}, width: number, penColor: number) => ({geometry: {points: [a, b], penColor, penWidth: width * 96}});

  it('counts the round ends and sides of white lines, on every side of the page', () => {
    expect(whiteReachesPast([line({x: 1000, y: 0}, {x: 1000, y: 3413}, 55, 254)], page)).toBe(27.5);
    expect(whiteReachesPast([line({x: 20, y: 500}, {x: 20, y: 900}, 100, 254)], page)).toBe(30);
    expect(whiteReachesPast([line({x: 500, y: 500}, {x: 2560, y: 500}, 64, 254)], page)).toBe(32);
    expect(whiteReachesPast([line({x: 500, y: 500}, {x: 900, y: 500}, 64, 254)], page)).toBe(0);
  });

  it('leaves out black and grey lines: a larger file with those past the page was never seen smaller', () => {
    expect(whiteReachesPast([line({x: 0, y: 0}, {x: 2560, y: 0}, 100, 0)], page)).toBe(0);
  });

  /** The sticker of 2240 x 3468 px: white lines down the whole page that reach 27.5 px past its top and bottom. */
  it('is more than the 24 px Draw allows in the three stickers the Manta refused', () => {
    const down = line({x: 300, y: 0}, {x: 300, y: 3413}, 55, 254);
    expect(Math.round(drawnSize([down]).height)).toBe(3468);
    expect(whiteReachesPast([down], page)).toBeGreaterThan(24);
  });
});
