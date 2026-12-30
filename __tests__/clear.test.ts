import {
  SAMPLE_STEP_PX,
  areaOf,
  clearLayers,
  countClear,
  erasedCount,
  erasedStayLine,
  headingNumbers,
  onlyErasedMessage,
  keptLine,
  layerCountLine,
  removalNumbers,
  sameNumbers,
  samplePath,
  sampleEllipse,
  sortPage,
  suggestedTicks,
  toItem,
  whereIs,
  type ClearPanel,
  type Item,
  type RawElement,
} from '../src/clear';
import type {Point} from '../src/geometry';
import {CELL, type CellGrid} from '../src/pixels';
import * as plan from '../src/plan';

/** A panel this plugin drew: the border runs along x 100 to 500 and y 100 to 400, 6 px wide. */
const own: ClearPanel = {kind: 'own', rect: {left: 100, top: 100, right: 500, bottom: 400}, halfBorder: 3};
const NONE = new Set<number>();
const P = (x: number, y: number): Point => ({x, y});

let counter = 0;
const stroke = (points: Point[], extra: Partial<RawElement> = {}, layerNum = 0): [RawElement, Point[]] => [
  {type: 0, numInPage: ++counter, layerNum, userData: '', stroke: {penColor: 0}, ...extra},
  points,
];
const line = (a: Point, b: Point, extra: Partial<RawElement> = {}, layerNum = 0, penColor = 0): RawElement => ({
  type: 700,
  numInPage: ++counter,
  layerNum,
  userData: '',
  geometry: {type: 'straightLine', points: [a, b], penColor},
  ...extra,
});
const item = (pair: [RawElement, Point[]] | RawElement, headings: Set<number> = NONE): Item =>
  Array.isArray(pair) ? toItem(pair[0], pair[1], headings) : toItem(pair, null, headings);
const where = (it: Item, panel: ClearPanel = own) => whereIs(it, areaOf(panel));

/** A found panel: the empty cells of a box from x 104 to 496 and y 104 to 396 on a page 800 wide. */
function region(): CellGrid {
  const cols = 200;
  const rows = 200;
  const cells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * CELL;
      const y = r * CELL;
      if (x >= 104 && x < 496 && y >= 104 && y < 396) {
        cells[r * cols + c] = 1;
      }
    }
  }
  return {cols, rows, cell: CELL, cells};
}
const found: ClearPanel = {kind: 'region', region: region(), edgeLayers: []};

describe('strokes the user partly erased (TASK-0175)', () => {
  /** A piece as the eraser leaves it: no points, and an outline round its ink. */
  const outline = (left: number, top: number, right: number, bottom: number): Point[] => [P(left, top), P(right, top), P(right, bottom), P(left, bottom)];
  const piece = (contours: Point[][] | null, extra: Partial<RawElement> = {}, layer = 0): Item => toItem({type: 0, numInPage: ++counter, layerNum: layer, stroke: {penColor: 0}, ...extra}, [], NONE, contours);

  it('are never removed, and are counted when their outline lies in or across the panel, for both kinds of panel', () => {
    const items = [piece([outline(200, 200, 260, 206)]), piece([outline(450, 200, 560, 206)]), piece([outline(600, 200, 660, 206)]), piece([outline(600, 200, 660, 206), outline(300, 300, 340, 306)])];
    for (const panel of [own, found]) {
      const sorted = sortPage(items, panel);
      expect(sorted.entries).toEqual([]);
      expect(sorted.erased.map(e => e.id)).toEqual([0, 1, 3]);
    }
  });

  it('take their place from the box when there is no outline, and are not counted when there is neither', () => {
    const box = {up_left_point_x: 200, up_left_point_y: 200, down_right_point_x: 260, down_right_point_y: 220};
    const zero = {up_left_point_x: 0, up_left_point_y: 0, down_right_point_x: 0, down_right_point_y: 0};
    const items = [piece(null, {recognizeResult: box}), piece([], {recognizeResult: box}), piece(null), piece([[P(200, 200)]], {recognizeResult: zero}), piece(null, {recognizeResult: {up_left_point_x: 'x'}})];
    expect(sortPage(items, own).erased.map(e => e.id)).toEqual([0, 1]);
  });

  it('are only strokes with no points: not one with points, not one whose points could not be read, and not a heading', () => {
    const c = [outline(200, 200, 260, 206)];
    const whole = toItem({type: 0, numInPage: 1, layerNum: 0, stroke: {penColor: 0}}, [P(200, 200), P(260, 200)], NONE, c);
    const unread = toItem({type: 0, numInPage: 2, layerNum: 0, stroke: {penColor: 0}}, null, NONE, c);
    const heading = toItem({type: 0, numInPage: 3, layerNum: 0, stroke: {penColor: 0}}, [], new Set([3]), c);
    expect(sortPage([whole, unread, heading], own).erased).toEqual([]);
  });

  it('are counted once for several panels, and only on the layers asked', () => {
    const across: ClearPanel = {kind: 'own', rect: {left: 500, top: 100, right: 900, bottom: 400}, halfBorder: 3};
    const items = [piece([outline(450, 200, 560, 206)]), piece([outline(600, 200, 660, 206)], {}, 1)];
    const all = [...sortPage(items, own).erased, ...sortPage(items, across).erased];
    expect(erasedCount(all, [0, 1])).toBe(2);
    expect(erasedCount(all, [0])).toBe(1);
    expect(erasedCount(all, [])).toBe(0);
  });

  it('say so in the sentences of the Clear page', () => {
    expect(erasedStayLine(1)).toBe('1 partly erased stroke stays.');
    expect(erasedStayLine(3)).toBe('3 partly erased strokes stay.');
    expect(onlyErasedMessage(2)).toBe('Nothing to clear. 2 partly erased strokes stay, because Clear cannot remove them.');
    expect(onlyErasedMessage(1)).toBe('Nothing to clear. 1 partly erased stroke stays, because Clear cannot remove it.');
    expect(keptLine({panel: 0, edge: 0, white: 0, heading: 0}, 2)).toContain('Kept: 2 partly erased strokes.');
  });
});

describe('sampling', () => {
  it('never leaves more than 4 px between samples, and keeps the corners', () => {
    const pts = samplePath([P(0, 0), P(100, 0), P(100, 37)]);
    for (let i = 1; i < pts.length; i++) {
      expect(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)).toBeLessThanOrEqual(SAMPLE_STEP_PX + 1e-9);
    }
    expect(pts).toContainEqual(P(100, 0));
    expect(pts[pts.length - 1]).toEqual(P(100, 37));
  });
  it('samples a single point and nothing', () => {
    expect(samplePath([P(5, 5)])).toEqual([P(5, 5)]);
    expect(samplePath([])).toEqual([]);
  });
  it('samples the outline of an ellipse, in both readings of its angle', () => {
    const plain = sampleEllipse({c: P(0, 0), rx: 50, ry: 50, angle: 1});
    const turned = sampleEllipse({c: P(0, 0), rx: 50, ry: 20, angle: 1});
    expect(plain.every(p => Math.abs(Math.hypot(p.x, p.y) - 50) < 1e-6)).toBe(true);
    expect(turned.length).toBe(2 * plain.length);
  });
});

describe('where an item lies in a panel this plugin drew', () => {
  it('is inside when every sample is in the panel', () => {
    expect(where(item(stroke([P(200, 200), P(300, 250), P(400, 300)])))).toBe('inside');
  });
  it('is inside when it only touches the border, within 12 px', () => {
    expect(where(item(stroke([P(200, 200), P(150, 200), P(95, 200)])))).toBe('inside');
  });
  it('is crossing when part of it leaves by more than 12 px', () => {
    expect(where(item(stroke([P(200, 200), P(60, 200)])))).toBe('crossing');
  });
  it('is crossing when both ends are outside and the line passes through', () => {
    expect(where(item(line(P(40, 250), P(560, 250))))).toBe('crossing');
  });
  it('is outside when nothing is in the panel', () => {
    expect(where(item(stroke([P(600, 600), P(700, 700)])))).toBe('outside');
    expect(where(item(line(P(40, 40), P(80, 80))))).toBe('outside');
  });
  it('is outside when it lies only in the border band', () => {
    expect(where(item(line(P(94, 120), P(94, 380))))).toBe('outside');
  });
  it('sorts an ellipse by its outline', () => {
    const ellipse = (c: Point, rx: number, ry: number, angle = 0, type = 'GEO_ellipse'): RawElement => ({
      type: 700,
      numInPage: ++counter,
      layerNum: 0,
      geometry: {type, ellipseCenterPoint: c, ellipseMajorAxisRadius: rx, ellipseMinorAxisRadius: ry, ellipseAngle: angle},
    });
    expect(where(item(ellipse(P(300, 250), 80, 40)))).toBe('inside');
    expect(where(item(ellipse(P(300, 250), 250, 160)))).toBe('crossing');
    expect(where(item(ellipse(P(900, 900), 40, 40)))).toBe('outside');
    expect(where(item(ellipse(P(300, 250), 60, 0, 0, 'GEO_circle')))).toBe('inside');
  });
  it('never calls an ellipse inside when the two readings of its angle disagree', () => {
    const el: RawElement = {
      type: 700,
      numInPage: ++counter,
      layerNum: 0,
      geometry: {type: 'GEO_ellipse', ellipseCenterPoint: P(300, 250), ellipseMajorAxisRadius: 190, ellipseMinorAxisRadius: 10, ellipseAngle: Math.PI / 2},
    };
    expect(where(item(el))).toBe('crossing');
  });
  it('treats a polygon as closed', () => {
    const poly: RawElement = {type: 700, numInPage: ++counter, layerNum: 0, geometry: {type: 'GEO_polygon', points: [P(200, 200), P(300, 200), P(250, 300)]}};
    expect(where(item(poly))).toBe('inside');
  });
});

describe('where an item lies in a panel found from the template', () => {
  it('sorts inside, touching, crossing and outside', () => {
    expect(where(item(stroke([P(200, 200), P(300, 300)])), found)).toBe('inside');
    expect(where(item(stroke([P(200, 200), P(150, 200), P(95, 200)])), found)).toBe('inside');
    expect(where(item(stroke([P(200, 200), P(60, 200)])), found)).toBe('crossing');
    expect(where(item(line(P(40, 250), P(560, 250))), found)).toBe('crossing');
    expect(where(item(stroke([P(600, 600), P(700, 700)])), found)).toBe('outside');
  });
  it('leaves the untagged border of the found panel and the neighbour\'s border alone', () => {
    const border = [line(P(100, 100), P(500, 100)), line(P(500, 100), P(500, 400)), line(P(500, 400), P(100, 400)), line(P(100, 400), P(100, 100))];
    const neighbour = line(P(548, 100), P(548, 400));
    const sorted = sortPage([...border, neighbour].map(e => item(e)), found);
    expect(sorted.entries).toEqual([]);
  });
});

describe('what Clear never removes', () => {
  it('keeps the plugin\'s own lines, white strokes and lines, headings and links', () => {
    const tagged = line(P(200, 150), P(400, 150), {userData: 'cp1|aaaaaa|p1'});
    const white = item(stroke([P(200, 200), P(300, 200)], {stroke: {penColor: 254}}));
    const whiteLine = line(P(200, 220), P(300, 220), {}, 0, 254);
    const heading = stroke([P(200, 250), P(300, 250)]);
    const headings = headingNumbers([{type: 100, title: {controlTrailNums: [heading[0].numInPage as number]}}]);
    const mine = stroke([P(200, 300), P(300, 300)]);
    const sorted = sortPage([item(tagged), white, item(whiteLine), item(heading, headings), item(mine)], own);
    expect(sorted.entries.map(e => e.num)).toEqual([mine[0].numInPage]);
    expect(sorted.kept).toEqual({panel: 1, edge: 0, white: 2, heading: 1});
  });
  it('keeps the panel\'s own border, tagged, and a neighbour\'s tagged border', () => {
    const border = [line(P(100, 100), P(500, 100), {userData: 'cp1|aaaaaa|p1'}), line(P(100, 100), P(100, 400), {userData: 'cp1|aaaaaa|p1'})];
    const neighbour = line(P(548, 100), P(548, 400), {userData: 'cp1|aaaaaa|p2'});
    expect(sortPage([...border, neighbour].map(e => item(e)), own).entries).toEqual([]);
  });
  it('keeps pictures, text boxes, headings, links and stars, and ignores anything without a number or points', () => {
    const others = [200, 500, 100, 600, 800].map(type => item({type, numInPage: ++counter, layerNum: 0}));
    const noNumber = item([{type: 0, layerNum: 0, stroke: {penColor: 0}}, [P(200, 200), P(300, 200)]]);
    const noLayer = item([{type: 0, numInPage: ++counter, stroke: {penColor: 0}}, [P(200, 200), P(300, 200)]]);
    const noPoints = item([{type: 0, numInPage: ++counter, layerNum: 0, stroke: {penColor: 0}}, []]);
    const noGeo = item({type: 700, numInPage: ++counter, layerNum: 0, geometry: {type: 'straightLine', points: null}});
    const sorted = sortPage([...others, noNumber, noLayer, noPoints, noGeo], own);
    expect(sorted.entries).toEqual([]);
    expect(sorted.kept).toEqual({panel: 0, edge: 0, white: 0, heading: 0});
  });
  it('does not count protected items that lie outside the panel', () => {
    const far = line(P(700, 700), P(800, 800), {userData: 'cp1|aaaaaa|p1'});
    expect(sortPage([item(far)], own).kept.panel).toBe(0);
  });
  it('does clear lines tagged by other drawing plugins when their layer is ticked', () => {
    const tags = ['fg1|abc123|x', 'tf1|abc123|x', 'pg1|abc123|x', 'cg1|abc123|x', 'tone-fill'];
    const els = tags.map(userData => line(P(200, 200), P(300, 300), {userData}, 2));
    const sorted = sortPage(els.map(e => item(e)), own);
    expect(sorted.entries).toHaveLength(5);
    expect(removalNumbers(sorted.entries, [2], false)).toHaveLength(5);
    expect(removalNumbers(sorted.entries, [0], false)).toHaveLength(0);
  });
  it('finds the strokes that headings and links hold', () => {
    const nums = headingNumbers([
      {type: 100, title: {controlTrailNums: [3, 4]}},
      {type: 600, link: {controlTrailNums: [9]}},
      {type: 0, numInPage: 5},
    ]);
    expect([...nums].sort()).toEqual([3, 4, 9]);
  });
});

describe('layers, ticks and numbers', () => {
  const layer = (layerId: number, name: string, isCurrentLayer = false) => ({layerId, name, isCurrentLayer});
  const layers = [layer(3, 'Top'), layer(1, 'Pencil'), layer(0, 'Main Layer', true), layer(-1, 'Background')];
  const entries = [
    {num: 1, layerId: 0, where: 'inside' as const},
    {num: 2, layerId: 0, where: 'crossing' as const},
    {num: 3, layerId: 1, where: 'inside' as const},
    {num: 4, layerId: 1, where: 'inside' as const},
    {num: 5, layerId: 3, where: 'crossing' as const},
    {num: 6, layerId: -1, where: 'inside' as const},
  ];
  it('lists the layers that hold something, not the background, top first', () => {
    const rows = clearLayers(entries, layers);
    expect(rows.map(r => [r.name, r.inside, r.crossing])).toEqual([['Top', 0, 1], ['Pencil', 2, 0], ['Main Layer', 1, 1]]);
    expect(clearLayers([], layers)).toEqual([]);
  });
  it('ticks the layer the user was on when it has items inside', () => {
    expect(suggestedTicks(clearLayers(entries, layers))).toEqual([0]);
  });
  it('ticks the layer with the most inside when the current layer has none inside', () => {
    const rows = clearLayers(entries.filter(e => e.num !== 1), layers);
    expect(suggestedTicks(rows)).toEqual([1]);
  });
  it('ticks one layer at most, and none when nothing is listed', () => {
    expect(suggestedTicks(clearLayers(entries, layers))).toHaveLength(1);
    expect(suggestedTicks([])).toEqual([]);
  });
  it('counts what the button says, with and without the strokes across the border', () => {
    expect(removalNumbers(entries, [0], false)).toEqual([1]);
    expect(removalNumbers(entries, [0], true)).toEqual([1, 2]);
    expect(removalNumbers(entries, [0, 1, 3], true)).toEqual([1, 2, 3, 4, 5]);
    expect(removalNumbers(entries, [], true)).toEqual([]);
    expect(removalNumbers(entries, [-1], true)).toEqual([6]);
  });
  it('compares the numbers shown with the numbers found again', () => {
    expect(sameNumbers([3, 1, 2], [1, 2, 3])).toBe(true);
    expect(sameNumbers([1, 2], [1, 2, 3])).toBe(false);
    expect(sameNumbers([1, 2, 4], [1, 2, 3])).toBe(false);
    expect(sameNumbers([], [])).toBe(true);
  });
  it('words the counts', () => {
    expect(layerCountLine(34, 2)).toBe('34 inside, 2 across the border');
    expect(layerCountLine(5, 0)).toBe('5 inside');
    expect(layerCountLine(0, 1)).toBe('1 across the border');
    expect(keptLine({panel: 4, edge: 0, white: 1, heading: 0})).toMatch(/^Kept: 4 lines of Comic Panels panels, 1 white stroke\./);
    expect(keptLine({panel: 0, edge: 0, white: 0, heading: 2})).toMatch(/2 strokes of headings and links/);
    expect(keptLine({panel: 0, edge: 0, white: 0, heading: 0})).toMatch(/Nothing in the panel is protected/);
  });
});

describe('a planned clear counted again on items already read (TASK-0059)', () => {
  it('counts the ticked layers, with and without what crosses the border, and never a line on a ticked Panel layer', () => {
    const items = [
      item(stroke([P(200, 200), P(220, 220)])),
      item(stroke([P(300, 200), P(320, 220)], {}, 1)),
      item(stroke([P(480, 200), P(600, 200)])),
      item(stroke([P(600, 200), P(620, 220)])),
      item(line(P(150, 150), P(150, 300))),
    ];
    expect(countClear(items, region(), [0], 'keep', [0])).toBe(1);
    expect(countClear(items, region(), [0, 1], 'keep', [0])).toBe(2);
    expect(countClear(items, region(), [0], 'remove', [0])).toBe(2);
    expect(countClear(items, region(), [0], 'keep', [])).toBe(2);
    expect(countClear([], region(), [0], 'keep', [0])).toBe(0);
  });
});

describe('refusing', () => {
  it('has no sentence that falls back to the whole page', () => {
    const texts = Object.values(plan).filter((v): v is string => typeof v === 'string');
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) {
      expect(text).not.toMatch(/whole page|fills the page|fill the page/i);
    }
  });
  it('says nothing was cleared when no panel is found', () => {
    for (const text of [plan.TEMPLATE_UNREADABLE_MESSAGE, plan.TEMPLATE_SIZE_MESSAGE, plan.STROKES_UNREADABLE_MESSAGE]) {
      expect(text).toMatch(/nothing can be cleared/);
    }
  });
  it('has no "Panel edges" row: the ticked layers are the edges', () => {
    expect(Object.keys(plan.ROW_NAMES)).not.toContain('edges');
  });
});
