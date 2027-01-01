/**
 * TASK-0162: "Use for new pages" takes the margins and the gaps from the panels on the page, to the pixel. No Supernote needed.
 * @format
 */
import '../testing/plainGrids';
import {linePixels} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {inkPixelsFromGrid} from '../src/inkPixels';
import {layoutPanels, sameGaps, sameMargins, type Gaps, type Margins} from '../src/layouts';
import {takeFromPage, widthChoice} from '../src/pageNumbers';
import {CELL, templateWalls, type CellGrid} from '../src/pixels';
import {BORDER_COLOURS, BORDER_WIDTHS, SAME_AS_TEMPLATE, pageLinesFor, writeTag} from '../src/plan';
import type {ReadElement} from '../src/panels';
import {addRequest, borderOffDraft, emptyPlan, outlinesOf, pressWay, selectionOf, type Plan, type PlanPage} from '../src/requests';

const SIZE = {width: 1404, height: 1872};
const LAYERS = [{layerId: 0, name: 'Main Layer'}];
const START = {margins: sameMargins(120), gaps: sameGaps(48)};
type Line = {a: Point; b: Point; w: number; user?: boolean};

const boxLines = (r: Rect, w: number): Line[] => {
  const c = [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}];
  return c.map((a, i) => ({a, b: c[(i + 1) % 4], w}));
};

/** A page whose lines lie on a ticked layer: this plugin's lines, or the user's own straight lines. */
function layerPage(lines: Line[], margins: Margins = START.margins): PlanPage {
  const elements = lines.map(
    (l, ref): ReadElement => ({
      ref,
      el: {layerNum: 0, numInPage: ref, userData: l.user ? '' : writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [l.a, l.b], penColor: 0, penWidth: l.w * 100}},
      points: [l.a, l.b],
      white: false,
      order: ref,
      straight: true,
      widthPx: l.w,
    }),
  );
  const page = pageLinesFor(null, SIZE, elements, new Set([0]), LAYERS);
  return {walls: page.without(new Set()), lines: page, size: SIZE, margin: margins, planOn: 'outlines'};
}

/** A template picture with these lines in it, each as the Supernote draws it (`linePixels`), read as the plugin reads one. */
function templatePage(lines: Line[]): PlanPage {
  const fine = new Uint8Array(SIZE.width * SIZE.height);
  const paint = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      fine.fill(1, y * SIZE.width + x0, y * SIZE.width + x1 + 1);
    }
  };
  for (const {a, b, w} of lines) {
    const half = w / 2;
    if (a.y === b.y) {
      const [p, q] = linePixels(a.y, w);
      paint(Math.round(Math.min(a.x, b.x) - half), p, Math.round(Math.max(a.x, b.x) + half) - 1, q);
    } else if (a.x === b.x) {
      const [p, q] = linePixels(a.x, w);
      paint(p, Math.round(Math.min(a.y, b.y) - half), q, Math.round(Math.max(a.y, b.y) + half) - 1);
    } else {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const len2 = dx * dx + dy * dy;
      for (let y = Math.floor(Math.min(a.y, b.y) - half); y <= Math.ceil(Math.max(a.y, b.y) + half); y++) {
        for (let x = Math.floor(Math.min(a.x, b.x) - half); x <= Math.ceil(Math.max(a.x, b.x) + half); x++) {
          const t = Math.max(0, Math.min(1, ((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / len2));
          if (Math.hypot(x + 0.5 - a.x - t * dx, y + 0.5 - a.y - t * dy) <= half) {
            fine[y * SIZE.width + x] = 1;
          }
        }
      }
    }
  }
  const grid: CellGrid = {cols: SIZE.width, rows: SIZE.height, cell: 1, cells: fine};
  const page = pageLinesFor(templateWalls(grid, CELL), SIZE, [], new Set([0]), LAYERS);
  return {walls: page.without(new Set()), lines: page, ink: inkPixelsFromGrid(grid), size: SIZE, margin: START.margins, planOn: 'outlines'};
}

const opened = (page: PlanPage): Plan => {
  const plan = emptyPlan(page);
  outlinesOf(plan);
  return plan;
};
const taken = (page: PlanPage) => takeFromPage(opened(page), START);
const layoutLines = (margins: Margins, gaps: Gaps, w: number, layout: 'grid2x2' | 'rows2' = 'grid2x2') => layoutPanels(SIZE, margins, gaps, layout).flatMap(r => boxLines(r, w));

const MARGINS: Margins = {top: 87, left: 101, bottom: 143, right: 64};
const GAPS: Gaps = {sideBySide: 37, stacked: 51};

describe('"Use for new pages" gives back the margins and gaps the page was made with', () => {
  it.each(BORDER_WIDTHS.map(w => [w.label, w.units / 100] as const))('a template of border width %s', (_l, w) => {
    const got = taken(templatePage(layoutLines(MARGINS, GAPS, w)));
    expect([got.margins, got.gaps, got.missing, got.outside]).toEqual([MARGINS, GAPS, [], []]);
  });

  it.each([['this plugin', false], ['the user', true]] as const)('lines of %s on a layer', (_n, user) => {
    for (const w of [4, 7, 10]) {
      const got = taken(layerPage(layoutLines(MARGINS, GAPS, w).map(l => ({...l, user}))));
      expect([got.margins, got.gaps]).toEqual([MARGINS, GAPS]);
    }
  });

  it('a planned Grid', () => {
    const blank = layerPage([], MARGINS);
    const done = pressWay(emptyPlan(blank), [{x: 700, y: 900}], {kind: 'layout', layout: 'grid2x2'}, {gaps: GAPS, units: 576, penColor: 0});
    const got = takeFromPage(done.plan!, START);
    expect([got.margins, got.gaps]).toEqual([MARGINS, GAPS]);
  });

  it('takes the gap that occurs most, and the smaller one when two occur as often', () => {
    const rows = (gaps: number[]) => {
      let top = 100;
      return gaps.concat(0).flatMap(g => {
        const r = {left: 100, top, right: 1300, bottom: top + 200};
        top = r.bottom + g;
        return boxLines(r, 6);
      });
    };
    expect(taken(templatePage(rows([20, 40, 40]))).gaps.stacked).toBe(40);
    expect(taken(templatePage(rows([40, 20]))).gaps.stacked).toBe(20);
  });

  it('a page with one panel names the gaps it does not show, and leaves them', () => {
    const got = taken(templatePage(boxLines({left: 90, top: 70, right: 1300, bottom: 1800}, 6)));
    expect(got.margins).toEqual({left: 90, top: 70, right: 104, bottom: 72});
    expect(got.gaps).toEqual(START.gaps);
    expect(got.missing).toEqual(['horizontal gap', 'vertical gap']);
  });

  it('a slanted gap counts only when there is no straight one of that way', () => {
    // Two panels on top of each other with a slanted gap of 40 px measured straight down.
    const quad = (c: Point[]) => c.map((a, i) => ({a, b: c[(i + 1) % 4], w: 8}));
    const lines = [
      ...quad([{x: 100, y: 100}, {x: 1300, y: 100}, {x: 1300, y: 600}, {x: 100, y: 1100}]),
      ...quad([{x: 100, y: 1140}, {x: 1300, y: 640}, {x: 1300, y: 1772}, {x: 100, y: 1772}]),
    ];
    const got = taken(templatePage(lines));
    expect(Math.abs(got.gaps.stacked - 40)).toBeLessThanOrEqual(1);
    expect(got.missing).toEqual(['vertical gap']);
  });

  it('a page without panels keeps everything and names it', () => {
    const got = taken(layerPage([]));
    expect([got.margins, got.gaps]).toEqual([START.margins, START.gaps]);
    expect(got.missing).toEqual(['top margin', 'left margin', 'bottom margin', 'right margin', 'horizontal gap', 'vertical gap', 'border width']);
  });

  it('a value outside the limits stays and is named', () => {
    const got = taken(templatePage(layoutLines({top: 650, bottom: 650, left: 50, right: 50}, sameGaps(120), 6, 'rows2')));
    expect(got.margins.top).toBe(START.margins.top);
    expect(got.outside).toEqual(expect.arrayContaining(['top margin', 'horizontal gap']));
    expect(got.gaps.stacked).toBe(START.gaps.stacked);
  });

  it('a Grid drawn after Start again with the taken numbers lies on the old borders to the pixel', () => {
    for (const w of [4, 9, 12]) {
      const old = layoutPanels(SIZE, MARGINS, GAPS, 'grid2x2');
      const page = templatePage(old.flatMap(r => boxLines(r, w)));
      const got = takeFromPage(opened(page), START);
      expect(layoutPanels(SIZE, got.margins, got.gaps, 'grid2x2')).toEqual(old);
    }
  });
});

describe('TASK-0163: the border width and colour of the panels on the page', () => {
  const panels = () => layoutPanels(SIZE, MARGINS, GAPS, 'grid2x2');

  it.each(BORDER_WIDTHS.map(w => [w.label, w] as const))('a template of border width %s gives that width, and no colour', (_l, width) => {
    const got = taken(templatePage(panels().flatMap(r => boxLines(r, width.units / 96))));
    expect([got.width, got.colour]).toEqual([width, null]);
  });

  it('a template border of 8 px, which is no width of the list, gives "Same as template"', () => {
    expect(taken(templatePage(panels().flatMap(r => boxLines(r, 8)))).width).toBe(SAME_AS_TEMPLATE);
  });

  it('two widths on a page: the one most sides have; a tie, the thinner one', () => {
    const [thin, wide] = BORDER_WIDTHS;
    const page = (wideBoxes: number) => taken(templatePage(panels().flatMap((r, i) => boxLines(r, (i < wideBoxes ? wide : thin).units / 96))));
    expect([page(3).width, page(2).width, page(1).width]).toEqual([wide, thin, thin]);
  });

  it('a width is compared in whole pixels, and null without a side', () => {
    expect([widthChoice([12, 12, 9]), widthChoice([8]), widthChoice([])]).toEqual([BORDER_WIDTHS.find(w => w.units === 1152), SAME_AS_TEMPLATE, null]);
  });

  it('slanted template borders, whose measured width is a fraction, count as the nearest whole pixel', () => {
    const slanted = (w: number) =>
      [
        [{x: 100, y: 100}, {x: 600, y: 100}, {x: 700, y: 900}, {x: 100, y: 900}],
        [{x: 660, y: 100}, {x: 1300, y: 100}, {x: 1300, y: 900}, {x: 760, y: 900}],
      ].flatMap(c => c.map((a, i) => ({a, b: c[(i + 1) % 4], w})));
    expect(taken(templatePage(slanted(12))).width).toEqual(BORDER_WIDTHS.find(w => w.units === 1152));
  });

  it("the colour is that of this plugin's own borders", () => {
    const page = layerPage(panels().flatMap(r => boxLines(r, 9)));
    expect(taken(page).colour).toEqual(BORDER_COLOURS[0]);
    expect(taken(layerPage(panels().flatMap(r => boxLines(r, 9)).map(l => ({...l, user: true})))).colour).toBeNull();
  });

  it('a page without panels shows nothing, so everything stays as set last', () => {
    const got = taken(templatePage([]));
    expect([got.margins, got.gaps, got.width, got.colour, got.missing.length]).toEqual([START.margins, START.gaps, null, null, 7]);
  });
});

describe('a margin the page does not show (TASK-0164, review finding 1)', () => {
  const path = (pts: number[][], close: boolean): Line[] => pts.slice(0, close ? pts.length : -1).map((p, i) => ({a: {x: p[0], y: p[1]}, b: {x: pts[(i + 1) % pts.length][0], y: pts[(i + 1) % pts.length][1]}, w: 8}));
  const lower = [...boxLines({left: 100, top: 440, right: 690, bottom: 1700}, 8), ...boxLines({left: 730, top: 440, right: 1300, bottom: 1700}, 8)];
  const upper: [string, Line[]][] = [
    ['runs to the page edge', path([[100, 0], [100, 400], [1300, 400], [1300, 0]], false)],
    ['is slanted at the top', path([[100, 100], [1300, 160], [1300, 400], [100, 400]], true)],
    ['is an L', path([[100, 100], [1300, 100], [1300, 400], [700, 400], [700, 250], [100, 250]], true)],
  ];

  it.each(upper)('the top row %s: no top margin from the second row', (_n, top) => {
    for (const page of [layerPage([...lower, ...top]), templatePage([...lower, ...top])]) {
      const got = taken(page);
      expect([got.margins.top, got.missing.includes('top margin')]).toEqual([START.margins.top, true]);
      expect(got.missing).not.toContain('bottom margin');
    }
  });

  it('the top row with its border taken off', () => {
    const plan = opened(layerPage([...lower, ...boxLines({left: 100, top: 100, right: 1300, bottom: 400}, 8)]));
    expect(takeFromPage(plan, START).margins.top).toBe(100);
    const options = {gaps: START.gaps, units: BORDER_WIDTHS[1].units};
    const top = [{x: 700, y: 250}];
    // The page asks for a removal when every selected panel has its border (`borderOffDraft` answers null then).
    const off = addRequest(plan, borderOffDraft(selectionOf(plan, top).panels, options) ?? {kind: 'remove', panels: top}).plan!;
    const got = takeFromPage(off, START);
    expect([got.margins.top, got.missing.includes('top margin'), got.margins.bottom]).toEqual([START.margins.top, true, SIZE.height - 1700]);
  });

  it('the same at the other three sides', () => {
    const turned = (lines: Line[], turn: (p: Point) => Point) => lines.map(l => ({...l, a: turn(l.a), b: turn(l.b)}));
    const page = [...lower, ...upper[0][1]];
    expect(taken(templatePage(turned(page, p => ({x: p.x, y: SIZE.height - p.y})))).missing).toContain('bottom margin');
    const side = [...boxLines({left: 440, top: 100, right: 1300, bottom: 1700}, 8), ...path([[0, 100], [400, 100], [400, 1700], [0, 1700]], false)];
    expect(taken(templatePage(side)).missing).toContain('left margin');
    expect(taken(templatePage(turned(side, p => ({x: SIZE.width - p.x, y: p.y})))).missing).toContain('right margin');
  });
});
