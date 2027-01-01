/**
 * TASK-0032: thin template lines are not panel borders (rule R1, the owner 2026-12-20). Template ink counts as a wall only where
 * it is at least TEMPLATE_WALL_MIN_THICKNESS_PX (4) thick and TEMPLATE_WALL_MIN_LENGTH_PX (48) long. Each test draws a
 * template picture of a page (RGBA rows, as a PNG holds them once inflated), reads it as the template read does
 * (`inkMapFromRaw` at one cell per pixel, then `templateWalls`), and asks which cells are walls and what a tap finds.
 * "Today" is the read before this task: every ink pixel pooled into 4 px cells (`poolCells`).
 */
import {firstDifference} from '../testing/bothWays';
import {areaOf, recountClears, removalNumbers, sortPage, toItem, type Item, type RawElement} from '../src/clear';
import {EMPTY_PAGE_MARGIN, clearPanels, emptyPageArea, emptyPagePanel, panelAtPoint, planSplit, type ClearChange, type LineChange, type SelectedPanel} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import {sameGaps} from '../src/layouts';
import {findPanel} from '../src/panels';
import {
  CELL,
  TEMPLATE_WALL_MIN_LENGTH_PX,
  TEMPLATE_WALL_MIN_THICKNESS_PX,
  applyPageStrokes,
  inkMapFromRaw,
  templateWallPixels,
  templateWalls,
  type CellGrid,
  type PageStroke,
} from '../src/pixels';
import {templateWallsLine} from '../src/plan';

const PAGE = {width: 1404, height: 1872};
const MARGIN = EMPTY_PAGE_MARGIN;
/** The page inside the 120 px margins: the empty-page panel. */
const INSIDE: Rect = {left: 120, top: 120, right: 1284, bottom: 1752};
const MIDDLE: Point = {x: 700, y: 900};

type Paint = (x0: number, y0: number, x1: number, y1: number, grey?: number) => void;

/** A template picture of the page: paper, with rectangles x0 until x1, y0 until y1 painted in a grey (0 is black). */
function picture(draw: (paint: Paint) => void, size = PAGE): Uint8Array {
  const stride = size.width * 4 + 1;
  const raw = new Uint8Array(size.height * stride).fill(255);
  for (let y = 0; y < size.height; y++) {
    raw[y * stride] = 0;
  }
  draw((x0, y0, x1, y1, grey = 0) => {
    for (let y = Math.max(0, y0); y < Math.min(size.height, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(size.width, x1); x++) {
        const i = y * stride + 1 + x * 4;
        raw[i] = raw[i + 1] = raw[i + 2] = grey;
      }
    }
  });
  return raw;
}

/** The template read: the pixels (kept whole, for trueBorder), the walls with R1, and the walls as they were before it. */
function read(raw: Uint8Array, size = PAGE): {fine: CellGrid; walls: CellGrid; today: CellGrid} {
  const fine = inkMapFromRaw(raw, size.width, size.height, 1);
  return {fine, walls: templateWalls(fine, CELL), today: poolCells(fine, CELL)};
}

const wallCount = (g: CellGrid) => g.cells.reduce((n, v) => n + v, 0);
const wallAt = (g: CellGrid, x: number, y: number) => g.cells[Math.floor(y / g.cell) * g.cols + Math.floor(x / g.cell)] === 1;

/** The three answers of an empty page: the finder sees the whole page, the dashed rectangle shows, a tap selects it. */
function expectEmptyPage(walls: CellGrid): void {
  expect(wallCount(walls)).toBe(0);
  expect(findPanel(walls, MIDDLE)).toEqual({kind: 'none', reason: 'whole-page'});
  expect(emptyPageArea(walls, PAGE, MARGIN)).toEqual(INSIDE);
  const tap = panelAtPoint(walls, PAGE, MARGIN, MIDDLE) as SelectedPanel;
  expect(tap.emptyPage).toBe(true);
  expect(tap.bounds).toEqual(INSIDE);
  expect(emptyPagePanel(walls, PAGE, MARGIN, {x: 300, y: 1500})?.bounds).toEqual(INSIDE);
}

/** A ruled page: lines across the page every 32 to 40 px, 1 and 2 px thick, black and dark grey (still ink). */
const RULED = picture(paint => {
  const gaps = [32, 36, 40];
  for (let y = 150, i = 0; y < PAGE.height - 60; y += gaps[i % 3], i++) {
    paint(0, y, PAGE.width, y + 1 + (i % 2), i % 2 === 0 ? 0 : 90);
  }
});
const ruled = read(RULED);

describe('the two limits', () => {
  it('are 4 px thick and 48 px long, as the owner chose', () => {
    expect([TEMPLATE_WALL_MIN_THICKNESS_PX, TEMPLATE_WALL_MIN_LENGTH_PX]).toEqual([4, 48]);
  });
});

describe('a panel template with borders 8 and 9 px thick', () => {
  // A frame (8 px sides, 8 px top, 9 px bottom), a level border 9 px thick, and an upright one 8 px thick in the top half.
  const t = read(
    picture(paint => {
      paint(100, 100, 108, 1773);
      paint(1296, 100, 1304, 1773);
      paint(100, 100, 1304, 108);
      paint(100, 1764, 1304, 1773);
      paint(100, 900, 1304, 909);
      paint(700, 100, 708, 909);
    }),
  );
  it('keeps every wall cell under the borders', () => {
    expect(wallCount(t.walls)).toBeGreaterThan(1000);
    expect(firstDifference(t.walls.cells, t.today.cells)).toBeNull();
  });
  it('finds the same three panels as today, and the page is not empty', () => {
    for (const p of [{x: 400, y: 500}, {x: 1000, y: 500}, {x: 700, y: 1300}]) {
      const now = findPanel(t.walls, p);
      expect(now.kind).toBe('panel');
      expect(now).toEqual(findPanel(t.today, p));
    }
    expect(emptyPageArea(t.walls, PAGE, MARGIN)).toBeNull();
  });
});

describe('a ruled page (lines 1 and 2 px, black and dark grey, every 32 to 40 px)', () => {
  it('had walls, and a tap found the strip between two lines', () => {
    expect(wallCount(ruled.today)).toBeGreaterThan(1000);
    const strip = findPanel(ruled.today, MIDDLE);
    expect(strip.kind === 'panel' && strip.bounds.bottom - strip.bounds.top < 48).toBe(true);
  });
  it('has no walls now: the page counts as empty, the dashed rectangle shows, and a tap selects the page inside the margins', () => {
    expectEmptyPage(ruled.walls);
  });
});

describe('a dotted page (dots 2 and 6 px across)', () => {
  const t = read(
    picture(paint => {
      for (let y = 140, i = 0; y < PAGE.height - 20; y += 40) {
        for (let x = 20; x < PAGE.width - 20; x += 40, i++) {
          const d = i % 2 === 0 ? 2 : 6;
          paint(x, y, x + d, y + d);
        }
      }
    }),
  );
  it('had walls, and has none now: the same three answers as an empty page', () => {
    expect(wallCount(t.today)).toBeGreaterThan(1000);
    expectEmptyPage(t.walls);
  });
});

describe('a grid page (lines 1 px)', () => {
  const t = read(
    picture(paint => {
      for (let y = 20; y < PAGE.height; y += 40) {
        paint(0, y, PAGE.width, y + 1);
      }
      for (let x = 22; x < PAGE.width; x += 40) {
        paint(x, 0, x + 1, PAGE.height);
      }
    }),
  );
  it('found one square, and now has no walls, not even a dot where two lines cross', () => {
    expect(findPanel(t.today, MIDDLE).kind).toBe('panel');
    expect(wallAt(t.today, 22, 20)).toBe(true);
    expectEmptyPage(t.walls);
  });
  it('a tap outside the margins selects nothing', () => {
    expect(panelAtPoint(t.walls, PAGE, MARGIN, {x: 60, y: 60})).toEqual({kind: 'none', reason: 'whole-page'});
    expect(panelAtPoint(t.walls, PAGE, MARGIN, {x: 1340, y: 900})).toEqual({kind: 'none', reason: 'whole-page'});
  });
});

describe('a ruled page with 4 px rulings', () => {
  const t = read(
    picture(paint => {
      for (let y = 160; y < PAGE.height - 60; y += 80) {
        paint(0, y, PAGE.width, y + 4);
      }
    }),
  );
  it('keeps the rulings as walls, so a tap finds the strip between two rulings, as today', () => {
    expect(firstDifference(t.walls.cells, t.today.cells)).toBeNull();
    const strip = findPanel(t.walls, {x: 700, y: 900});
    expect(strip.kind).toBe('panel');
    expect(strip).toEqual(findPanel(t.today, {x: 700, y: 900}));
    if (strip.kind === 'panel') {
      expect([strip.bounds.top, strip.bounds.bottom]).toEqual([884, 960]);
    }
    expect(emptyPageArea(t.walls, PAGE, MARGIN)).toBeNull();
  });
});

describe('grey, smoothed edges at the limits', () => {
  // Grey 160 is lighter than the ink threshold of isInkPixel (luminance below 128), so it is no ink.
  const raw = picture(paint => {
    paint(200, 299, 800, 300, 160); // 4 px dark with a grey pixel row each side: stays
    paint(200, 300, 800, 304);
    paint(200, 304, 800, 305, 160);
    paint(200, 599, 800, 600, 160); // 3 px dark with grey edges: goes
    paint(200, 600, 800, 603);
    paint(200, 603, 800, 604, 160);
    paint(200, 900, 247, 906); // a dark run 47 px long: goes
    paint(200, 1100, 248, 1106); // 48 px long: stays
    paint(1000, 900, 1006, 947); // the same upright
    paint(1000, 1100, 1006, 1148);
  });
  const t = read(raw);
  const kept = templateWallPixels(t.fine);
  const keptAt = (x: number, y: number) => kept.cells[y * PAGE.width + x] === 1;
  it('keeps a border 4 px dark with grey edges and drops a line 3 px dark with grey edges', () => {
    expect([keptAt(500, 300), keptAt(500, 303), keptAt(500, 299)]).toEqual([true, true, false]);
    expect([keptAt(500, 600), keptAt(500, 602)]).toEqual([false, false]);
    expect([wallAt(t.walls, 500, 302), wallAt(t.walls, 500, 601)]).toEqual([true, false]);
  });
  it('drops a dark run 47 px long and keeps one 48 px long, level or upright', () => {
    expect([keptAt(220, 902), keptAt(220, 1102)]).toEqual([false, true]);
    expect([keptAt(1002, 920), keptAt(1002, 1120)]).toEqual([false, true]);
    expect([wallAt(t.walls, 220, 902), wallAt(t.walls, 220, 1102)]).toEqual([false, true]);
  });
});

/** The four sides of a box as dark straight lines `widthPx` wide on a ticked layer, as this plugin draws a panel. */
function boxLines(r: Rect, widthPx: number, order = 1): PageStroke[] {
  const c = [
    {x: r.left, y: r.top},
    {x: r.right, y: r.top},
    {x: r.right, y: r.bottom},
    {x: r.left, y: r.bottom},
  ];
  return c.map((p, i) => ({points: [p, c[(i + 1) % 4]], white: false, order: order + i, straight: true, widthPx, layer: 1}));
}

describe("this plugin's 3 px lines (Border width 0.2) on a ticked layer, over a ruled template", () => {
  it('stay walls, so the panel they close is found whole', () => {
    const box = {left: 200, top: 300, right: 1200, bottom: 1000};
    const walls = applyPageStrokes(ruled.walls, boxLines(box, 3)).walls;
    const found = findPanel(walls, MIDDLE);
    expect(found.kind).toBe('panel');
    if (found.kind === 'panel') {
      expect(found.bounds.left).toBeGreaterThanOrEqual(box.left);
      expect(found.bounds.right).toBeLessThanOrEqual(box.right);
      expect(found.bounds.right - found.bounds.left).toBeGreaterThan(980);
      expect(found.bounds.bottom - found.bounds.top).toBeGreaterThan(680);
    }
    // Before, the rulings cut the same box into strips.
    const before = findPanel(applyPageStrokes(ruled.today, boxLines(box, 3)).walls, MIDDLE);
    expect(before.kind === 'panel' && before.bounds.bottom - before.bounds.top < 48).toBe(true);
  });
});

describe('a blank page', () => {
  it('has no walls and is an empty page, as today', () => {
    const t = read(picture(() => {}));
    expect(wallCount(t.today)).toBe(0);
    expectEmptyPage(t.walls);
  });
});

describe('the pixels trueBorder reads', () => {
  it('still hold a thin ruling, where the walls hold none', () => {
    const pixels = inkPixelsFromGrid(ruled.fine);
    expect(pixels.ink(700, 150)).toBe(true);
    expect(wallAt(ruled.walls, 700, 150)).toBe(false);
  });

  it('a split of a template panel with 8 and 9 px borders plans the same lines and marks as before', () => {
    // Page 19 of the owner's note (1920 x 2560), as in whiteMarks.test.ts: upright borders x 157..165 and 1724..1732, top border
    // y 688..696, bottom border y 1255..1262.
    const size = {width: 1920, height: 2560};
    const t = read(
      picture(paint => {
        paint(157, 688, 166, 1263);
        paint(1724, 688, 1733, 1263);
        paint(157, 688, 1733, 697);
        paint(157, 1255, 1733, 1263);
      }, size),
      size,
    );
    expect(firstDifference(t.walls.cells, t.today.cells)).toBeNull();
    const ink = inkPixelsFromGrid(t.fine);
    const plan = (walls: CellGrid) => {
      const panel = panelAtPoint(walls, size, MARGIN, {x: 900, y: 1000}) as SelectedPanel;
      return (planSplit(walls, [panel], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, {walls, changes: [], page: null, ink}).change as LineChange).lines;
    };
    const now = plan(t.walls);
    expect(now.filter(l => l.white).length).toBeGreaterThan(0);
    expect(now).toEqual(plan(t.today));
  });
});

describe('Clear drawing on a ruled page', () => {
  let counter = 0;
  const stroke = (points: Point[], extra: Partial<RawElement> = {}, layerNum = 0): Item =>
    toItem({type: 0, numInPage: ++counter, layerNum, userData: '', stroke: {penColor: 0}, ...extra}, points, new Set());
  const ownLine = (a: Point, b: Point, layerNum: number): Item =>
    toItem({type: 700, numInPage: ++counter, layerNum, userData: 'cp1|aaaaaa|p1', geometry: {type: 'straightLine', points: [a, b], penColor: 0}}, null, new Set());
  // The user's own drawing on Main Layer (0): three strokes inside the margins, in different strips between rulings, and one
  // in the margin. This plugin's line, on a layer that is not ticked (2), and a white stroke lie inside the margins too.
  const mine = [
    stroke([{x: 300, y: 300}, {x: 360, y: 320}]),
    stroke([{x: 700, y: 900}, {x: 760, y: 910}]),
    stroke([{x: 1000, y: 1500}, {x: 1100, y: 1520}]),
  ];
  const items = [...mine, stroke([{x: 20, y: 900}, {x: 80, y: 910}]), ownLine({x: 400, y: 600}, {x: 900, y: 600}, 2), stroke([{x: 500, y: 700}, {x: 600, y: 700}], {stroke: {penColor: 254}})];

  it("selects the page inside the margins and counts the user's own drawing there and nothing else", () => {
    const panel = panelAtPoint(ruled.walls, PAGE, MARGIN, MIDDLE) as SelectedPanel;
    expect(panel.emptyPage).toBe(true);
    const sorted = sortPage(items, {kind: 'region', region: panel.region, edgeLayers: [0]});
    expect(sorted.entries.map(e => e.num)).toEqual(mine.map(m => m.num));
    expect(sorted.kept).toEqual({panel: 1, edge: 0, white: 1, heading: 0});
    // The rulings are template pixels, not elements: nothing to count. Before, the tap found one strip across the whole page
    // width, and counted the one stroke inside it and the stroke in the margin beside it.
    const strip = findPanel(ruled.today, MIDDLE);
    if (strip.kind !== 'panel') {
      throw new Error('no strip');
    }
    expect(sortPage(items, {kind: 'region', region: strip.region, edgeLayers: [0]}).entries.map(e => e.num)).toEqual([mine[1].num, items[3].num]);
    expect(areaOf({kind: 'region', region: panel.region, edgeLayers: [0]}).inside({x: 60, y: 900})).toBe(false);
  });

  it('Draw counts the same number again from the same walls', () => {
    const panel = panelAtPoint(ruled.walls, PAGE, MARGIN, MIDDLE) as SelectedPanel;
    const shown = removalNumbers(sortPage(items, {kind: 'region', region: panel.region, edgeLayers: [0]}).entries, [0], false);
    const change: ClearChange = {kind: 'clear', point: MIDDLE, layerIds: [0], across: 'keep', count: shown.length};
    const regions = clearPanels(ruled.walls, PAGE, MARGIN, [change]).map(p => p?.region ?? null);
    const again = recountClears(items, [change], regions, [0]);
    expect(again.same).toBe(true);
    expect(again.all).toEqual(mine.map(m => m.num as number).sort((a, b) => a - b));
  });
});

describe('the timing lines', () => {
  it('say how long leaving out thin template lines took, for the native reader and the JavaScript one', () => {
    expect(templateWallsLine('native', 1404, 1872, 38.4)).toBe('CPTIME template walls: native 1404x1872, 38 ms');
    expect(templateWallsLine('JavaScript', 1920, 2560, 912)).toBe('CPTIME template walls: JavaScript 1920x2560, 912 ms');
  });
});
