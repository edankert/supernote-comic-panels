/**
 * TASK-0100: the Supernote draws a black straight line with round ends that reach half its width past each end point. A
 * border therefore ends on the middle of the border it meets when both are as wide, and its round end reaches that border's
 * outer pixel when they are not: no dot stands out past a corner and the outline is closed.
 */
import {cutFallbacks} from '../src/cutOutlines';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import {sameGaps, sameMargins} from '../src/layouts';
import {CELL, type CellGrid} from '../src/pixels';
import type {ReadElement} from '../src/panels';
import {LINE_REACH_PX, pageLinesFor, writeTag} from '../src/plan';
import {addRequest, changeLine, emptyPlan, heldLineAt, type Plan, type RequestDraft} from '../src/requests';
import type {Point, Rect} from '../src/geometry';
import {
  borderUnder,
  coverOf,
  coversPixel,
  lineBox,
  linePixels,
  panelAtPoint,
  planMerge,
  planMoveBorder,
  planPageLine,
  planRemove,
  planSlantBorder,
  planSplit,
  planStyle,
  planToEdge,
  plannedLines,
  removedPageLines,
  type LineChange,
  type PageLine,
  type PlanContext,
  type PlannedLine,
  type SelectedPanel,
} from '../src/edits';
import {paintHits} from '../testing/coverFast';

const PAGE = {width: 720, height: 760};
const [W, H] = [PAGE.width, PAGE.height];
const MARGIN = sameMargins(60);
const LAYER = [{layerId: 1, name: 'Panels'}];
/** Border width 0.3, 0.5, 0.8 and 2.0. */
const WIDTHS = [4, 6, 10, 24];
/** The width of the border that is met, and of the line that meets it. */
const MIXED: [number, number][] = [
  [10, 10],
  [10, 4],
  [4, 10],
  [4, 4],
  [9, 6],
  [6, 9],
  [4, 24],
];

const line = (a: Point, b: Point, widthPx: number): PlannedLine => ({a, b, widthPx, white: false, units: widthPx * 96, penColor: 0});
const options = (w: number, gap = 48) => ({gaps: sameGaps(gap), units: w * 96, penColor: 0});

/** The lines painted over a page in the order Draw puts them in: true is black. */
function paint(lines: PlannedLine[], page: Uint8Array = new Uint8Array(W * H)): Uint8Array {
  const out = page.slice();
  for (const l of [...lines.filter(q => q.white), ...lines.filter(q => !q.white)]) {
    const r = l.widthPx + 2;
    const [x0, y0] = [Math.max(0, Math.floor(Math.min(l.a.x, l.b.x) - r)), Math.max(0, Math.floor(Math.min(l.a.y, l.b.y) - r))];
    const [x1, y1] = [Math.min(W - 1, Math.max(l.a.x, l.b.x) + r), Math.floor(Math.min(H - 1, Math.max(l.a.y, l.b.y) + r))];
    paintHits(l, x0, x1, y0, y1, (x, y) => (out[y * W + x] = l.white ? 0 : 1));
  }
  return out;
}

/** The pixels reached from a point without crossing black. */
function reached(page: Uint8Array, from: Point): (p: Point) => boolean {
  const seen = new Uint8Array(W * H);
  const todo = [from.y * W + from.x];
  seen[todo[0]] = 1;
  while (todo.length > 0) {
    const k = todo.pop() as number;
    const x = k % W;
    for (const q of [x > 0 ? k - 1 : k, x < W - 1 ? k + 1 : k, k - W, k + W]) {
      if (q >= 0 && q < W * H && !page[q] && !seen[q]) {
        seen[q] = 1;
        todo.push(q);
      }
    }
  }
  return p => seen[p.y * W + p.x] === 1;
}

/** The black pixels for which `may` is false, the first few. */
function stray(page: Uint8Array, may: (x: number, y: number) => boolean): Point[] {
  const out: Point[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (page[y * W + x] && !may(x, y)) {
        out.push({x, y});
      }
    }
  }
  return out.slice(0, 5);
}

/** The outer edge of a panel drawn with lines `w` px wide on this rectangle: its first and last pixels. */
const outer = (r: Rect, w: number): Rect => ({left: linePixels(r.left, w)[0], top: linePixels(r.top, w)[0], right: linePixels(r.right, w)[1], bottom: linePixels(r.bottom, w)[1]});
const inside = (r: Rect) => (x: number, y: number) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

const sidesOf = (r: Rect, w: number): PlannedLine[] => [
  line({x: r.left, y: r.top}, {x: r.right, y: r.top}, w),
  line({x: r.right, y: r.top}, {x: r.right, y: r.bottom}, w),
  line({x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}, w),
  line({x: r.left, y: r.bottom}, {x: r.left, y: r.top}, w),
];

const elementsOf = (lines: PlannedLine[]): ReadElement[] =>
  lines.map((l, i) => ({ref: i, el: {layerNum: 1, numInPage: i, userData: writeTag('aaaaaa', 'b' + (i + 1)), geometry: {points: [l.a, l.b], penColor: 0, penWidth: l.units}}, points: [l.a, l.b], white: false, order: i, straight: true, widthPx: l.widthPx}));

type Page = {walls: CellGrid; ctx: PlanContext; own: PlannedLine[]; ink: Uint8Array};
/** A page with lines of this plugin. */
function ownPage(own: PlannedLine[]): Page {
  const page = pageLinesFor(null, PAGE, elementsOf(own), new Set([1]), LAYER);
  const walls = page.without(new Set());
  return {walls, ctx: {walls, changes: [], page}, own, ink: new Uint8Array(W * H)};
}
/** A page whose template has these bands of ink, first and last pixel included. */
function templatePage(bands: Rect[]): Page {
  const cells = new Uint8Array(W * H);
  for (const b of bands) {
    for (let y = b.top; y <= b.bottom; y++) {
      cells.fill(1, y * W + b.left, y * W + b.right + 1);
    }
  }
  const grid = {cols: W, rows: H, cell: 1, cells};
  const page = pageLinesFor(poolCells(grid, CELL), PAGE, [], new Set([1]), LAYER);
  const walls = page.without(new Set());
  return {walls, ctx: {walls, changes: [], page, ink: inkPixelsFromGrid(grid)}, own: [], ink: cells};
}
/** The bands of a template panel with borders `w` px wide, its outer pixels given. */
const bandsOf = (o: Rect, w: number): Rect[] => [
  {...o, right: o.left + w - 1},
  {...o, left: o.right - w + 1},
  {...o, bottom: o.top + w - 1},
  {...o, top: o.bottom - w + 1},
];

function select(p: Page, at: Point): SelectedPanel {
  const found = panelAtPoint(p.walls, PAGE, MARGIN, at);
  if ('kind' in found) {
    throw new Error('no panel at ' + JSON.stringify(at));
  }
  return found;
}

/** The page after Draw: this plugin's lines that stay, and the new lines over them. */
function after(p: Page, changes: LineChange[]): {page: Uint8Array; kept: PlannedLine[]; news: PlannedLine[]} {
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const kept = p.own.filter((_, i) => !gone.has(i));
  const news = plannedLines(changes);
  return {page: paint([...news], paint(kept, p.ink)), kept, news: news.filter(l => !l.white)};
}
const changeOf = (r: {change: LineChange | null; message?: string}): LineChange => {
  if (!r.change) {
    throw new Error(r.message ?? 'no change');
  }
  return r.change;
};

/**
 * The ends of the level and upright new lines whose round end does not reach exactly to the outer pixel of a line across it,
 * with how many pixels it goes past each line near it (less than 0: it stops short).
 */
function standingOut(news: PlannedLine[], kept: PlannedLine[]): string[] {
  const out: string[] = [];
  const all = [...news, ...kept];
  for (const l of news) {
    const level = l.a.y === l.b.y;
    if (!level && l.a.x !== l.b.x) {
      continue;
    }
    const along = (p: Point) => (level ? p.x : p.y);
    const across = (p: Point) => (level ? p.y : p.x);
    for (const [e, o] of [[l.a, l.b], [l.b, l.a]]) {
      const dir = Math.sign(along(e) - along(o));
      const tip = linePixels(along(e), l.widthPx)[dir < 0 ? 0 : 1];
      const met = all.filter(m => (level ? m.a.x === m.b.x : m.a.y === m.b.y) && Math.abs(along(m.a) - along(e)) <= m.widthPx + l.widthPx && Math.min(across(m.a), across(m.b)) <= across(e) + l.widthPx && Math.max(across(m.a), across(m.b)) >= across(e) - l.widthPx);
      const past = met.map(m => (tip - linePixels(along(m.a), m.widthPx)[dir < 0 ? 0 : 1]) * dir);
      // An end on a slanted line is looked at pixel by pixel in the tests.
      const slanted = all.some(m => m.a.x !== m.b.x && m.a.y !== m.b.y && [m.a, m.b].some(q => Math.hypot(q.x - e.x, q.y - e.y) < 2 * l.widthPx + m.widthPx));
      if (!past.includes(0) && !(slanted && past.length === 0)) {
        out.push(JSON.stringify([l.a, l.b, l.widthPx, past]));
      }
    }
  }
  return out;
}

describe('A black line has round ends (coversPixel)', () => {
  it('b31 of the owner\'s note, 10 px, ends at x 1012: its middle row is dark up to x 1017, and its end is round', () => {
    const b31 = {a: {x: 900, y: 500}, b: {x: 1012, y: 500}, widthPx: 10, white: false};
    const last = (y: number) => {
      let x = 1000;
      while (coversPixel(b31, x + 1, y)) {
        x++;
      }
      return x;
    };
    // b30, the border it meets, is 10 px wide at x 1007: its last pixel is x 1012, so b31 stood out 5 px.
    expect(linePixels(1007, 10)[1]).toBe(1012);
    expect([496, 497, 498, 499, 500, 501, 502, 503, 504, 505].map(last)).toEqual([1014, 1016, 1016, 1017, 1017, 1017, 1017, 1016, 1016, 1014]);
  });

  it('coversPixel and coverOf give one answer, and black covers what white covers, for a line of any length', () => {
    const lines: [Point, Point][] = [
      [{x: 40, y: 40}, {x: 40, y: 40}],
      [{x: 40, y: 40}, {x: 60, y: 40}],
      [{x: 40, y: 40}, {x: 50, y: 63}],
    ];
    for (const [a, b] of lines) {
      for (const widthPx of [1, 4, 9, 10, 24]) {
        const black = coverOf({a, b, widthPx, white: false});
        for (let y = 20; y < 90; y++) {
          for (let x = 20; x < 90; x++) {
            const want = coversPixel({a, b, widthPx, white: true}, x, y);
            if (coversPixel({a, b, widthPx, white: false}, x, y) !== want || black(x, y) !== want) {
              throw new Error(JSON.stringify({a, b, widthPx, x, y}));
            }
          }
        }
      }
    }
  });
});

describe('No border stands out past the border it meets', () => {
  for (const w of WIDTHS) {
    it(`a new page, Grid 2 by 2, ${w} px: four closed panels with nothing past their outer edges`, () => {
      const p = ownPage([]);
      const c = changeOf(planSplit(p.walls, [select(p, {x: 300, y: 300})], {kind: 'grid', across: 2, down: 2}, options(w), p.ctx));
      const {page, news} = after(p, [c]);
      expect(news).toHaveLength(16);
      expect(standingOut(news, [])).toEqual([]);
      const rects = [
        {left: 60, top: 60, right: 336, bottom: 356},
        {left: 384, top: 60, right: 660, bottom: 356},
        {left: 60, top: 404, right: 336, bottom: 700},
        {left: 384, top: 404, right: 660, bottom: 700},
      ];
      const may = rects.map(r => inside(outer(r, w)));
      expect(stray(page, (x, y) => may.some(m => m(x, y)))).toEqual([]);
      const from = reached(page, {x: 200, y: 200});
      expect([{x: 500, y: 200}, {x: 200, y: 500}, {x: 360, y: 380}, {x: 5, y: 5}].map(from)).toEqual([false, false, false, false]);
      // How round a corner is: the pixels of the square corner that stay white.
      const o = outer(rects[0], w);
      let missing = 0;
      for (let y = o.top; y < o.top + w; y++) {
        for (let x = o.left; x < o.left + w; x++) {
          missing += page[y * W + x] ? 0 : 1;
        }
      }
      expect(missing).toBe(({4: 1, 6: 1, 10: 5, 24: 32} as Record<number, number>)[w]);
    });
  }

  for (const [border, w] of MIXED) {
    it(`a T on a template border of ${border} px, the line ${w} px: straight, slanted and both ways`, () => {
      const o = {left: 100, top: 101, right: 620, bottom: 660};
      const p = templatePage(bandsOf(o, border));
      const ways = [
        {kind: 'grid' as const, across: 2, down: 1},
        {kind: 'grid' as const, across: 2, down: 2},
        {kind: 'tap' as const, cuts: [{from: 0.4, to: 0.4, direction: 'sideBySide' as const}]},
        {kind: 'tap' as const, cuts: [{from: 0.3, to: 0.6, direction: 'sideBySide' as const}]},
        {kind: 'tap' as const, cuts: [{from: 0.6, to: 0.4, direction: 'stacked' as const}]},
      ];
      for (const way of ways) {
        const c = changeOf(planSplit(p.walls, [select(p, {x: 200, y: 200})], way, options(w), p.ctx));
        const {page} = after(p, [c]);
        expect(stray(page, inside(o))).toEqual([]);
        // The gap opens into the space outside, and the panel is closed.
        const from = reached(page, {x: 130, y: 135});
        expect(from({x: 5, y: 5})).toBe(false);
        expect(from({x: 590, y: 630})).toBe(false);
      }
    });

    it(`a T on a line of this plugin of ${border} px, the line ${w} px, on a panel whose sides are drawn again`, () => {
      const r = {left: 100, top: 100, right: 620, bottom: 660};
      const p = ownPage(sidesOf(r, border));
      for (const x1 of [360, 440]) {
        const got = planPageLine(p.walls, [select(p, {x: 200, y: 200})], {a: {x: 360, y: 100}, b: {x: x1, y: 660}, direction: 'sideBySide'}, options(w), p.ctx);
        const {page, news, kept} = after(p, [changeOf(got)]);
        expect(standingOut(news, kept)).toEqual([]);
        expect(stray(page, inside(outer(r, w)))).toEqual([]);
        const from = reached(page, {x: 200, y: 300});
        expect([from({x: 5, y: 5}), from({x: 600, y: 300}), from({x: Math.round((360 + x1) / 2), y: 380})]).toEqual([false, false, false]);
      }
    });

    it(`a line ${w} px that meets a longer line of this plugin of ${border} px that stays`, () => {
      // A wall across the page with a panel under it: the wall is longer than the panel's top.
      const wall = line({x: 40, y: 200}, {x: 680, y: 200}, border);
      const r = {left: 200, top: 200, right: 520, bottom: 660};
      const p = ownPage([wall, ...sidesOf(r, border).filter((_, i) => i !== 0)]);
      const got = planPageLine(p.walls, [select(p, {x: 300, y: 400})], {a: {x: 360, y: 200}, b: {x: 360, y: 660}, direction: 'sideBySide'}, options(w), p.ctx);
      const {page, news, kept} = after(p, [changeOf(got)]);
      expect(standingOut(news, kept)).toEqual([]);
      expect(reached(page, {x: 250, y: 400})({x: 5, y: 5})).toBe(false);
    });

    if (border !== w) {
      it(`Border width ${border} px to ${w} px on one panel beside another`, () => {
        const one = {left: 100, top: 100, right: 336, bottom: 660};
        const p = ownPage([...sidesOf(one, border), ...sidesOf({...one, left: 384, right: 620}, border)]);
        const c = planStyle(p.walls, [select(p, {x: 200, y: 300})], {units: w * 96, penColor: 0}, p.ctx);
        const {page, news, kept} = after(p, [changeOf(c)]);
        expect(news).toHaveLength(4);
        expect(standingOut(news, kept)).toEqual([]);
        expect(reached(page, {x: 200, y: 300})({x: 5, y: 5})).toBe(false);
      });
    }

    it(`a merge of three of four panels into an L, borders ${border} px, Border width ${w} px`, () => {
      const xs = [[60, 336], [384, 660]];
      const ys = [[60, 356], [404, 700]];
      const rects = ys.flatMap(([top, bottom]) => xs.map(([left, right]) => ({left, top, right, bottom})));
      const own = ownPage(rects.flatMap(r => sidesOf(r, border)));
      const c = planMerge(own.walls, [{x: 200, y: 200}, {x: 500, y: 200}, {x: 200, y: 500}].map(q => select(own, q)), options(w), own.ctx);
      if ('message' in c) {
        throw new Error(c.message);
      }
      const drawn = after(own, [c.change]);
      expect(standingOut(drawn.news, drawn.kept)).toEqual([]);
      const from = reached(drawn.page, {x: 200, y: 200});
      expect([from({x: 500, y: 200}), from({x: 200, y: 500}), from({x: 500, y: 500}), from({x: 5, y: 5})]).toEqual([true, true, false, false]);
      // On the template: every black pixel lies on a border that stays or on its line on across a gap.
      const bands = rects.map(r => outer(r, border));
      const t = templatePage(bands.flatMap(o => bandsOf(o, border)));
      const d = planMerge(t.walls, [{x: 200, y: 200}, {x: 500, y: 200}, {x: 200, y: 500}].map(q => select(t, q)), options(w), t.ctx);
      if ('message' in d) {
        throw new Error(d.message);
      }
      const {page} = after(t, [d.change]);
      const L = (x: number, y: number) => inside({...bands[0], right: bands[1].right, bottom: bands[1].bottom})(x, y) || inside({...bands[0], bottom: bands[2].bottom})(x, y);
      expect(stray(page, (x, y) => L(x, y) || inside(bands[3])(x, y))).toEqual([]);
      const go = reached(page, {x: 200, y: 200});
      expect([go({x: 500, y: 200}), go({x: 200, y: 500}), go({x: 500, y: 500}), go({x: 5, y: 5})]).toEqual([true, true, false, false]);
    });
  }

  for (const [border, w] of MIXED) {
    it(`lines of ${w} px on borders of ${border} px: worked out on outlines, with the answers of the cells`, () => {
      const size = {width: 700, height: 900};
      const r = {left: 100, top: 100, right: 600, bottom: 800};
      const own = pageLinesFor(null, size, elementsOf(sidesOf(r, border)), new Set([1]), LAYER);
      const o = outer(r, border);
      const cells = new Uint8Array(700 * 900);
      for (const b of bandsOf(o, border)) {
        for (let y = b.top; y <= b.bottom; y++) {
          cells.fill(1, y * 700 + b.left, y * 700 + b.right + 1);
        }
      }
      const grid = {cols: 700, rows: 900, cell: 1, cells};
      const template = pageLinesFor(poolCells(grid, CELL), size, [], new Set([1]), LAYER);
      const draw = {gaps: sameGaps(48), units: w * 96, penColor: 0};
      const drafts: RequestDraft[] = [
        {kind: 'line', line: {a: {x: 350, y: 100}, b: {x: 350, y: 800}, direction: 'sideBySide'}, options: draw, panels: [{x: 200, y: 300}]},
        {kind: 'line', line: {a: {x: 100, y: 400}, b: {x: 350, y: 440}, direction: 'stacked'}, options: draw, panels: [{x: 200, y: 300}]},
        {kind: 'grid', across: 2, down: 2, options: draw, panels: [{x: 500, y: 300}]},
      ];
      for (const [lines, ink] of [[own, null], [template, inkPixelsFromGrid(grid)]] as const) {
        const before = cutFallbacks().total;
        const [onCells, onOutlines] = (['cells', 'outlines'] as const).map(planOn => {
          let plan = emptyPlan({walls: lines.without(new Set()), lines, ink, size, margin: MARGIN, planOn});
          for (const d of drafts) {
            const got = addRequest(plan, d);
            expect(got.message).toBe('');
            plan = got.plan!;
          }
          return plan.steps.map(s => s.changes);
        });
        expect(onOutlines).toEqual(onCells);
        expect(cutFallbacks().total).toBe(before);
      }
    });
  }

  it.each(MIXED)('a T on a straight line the user drew of %s px, the line %s px', (border, w) => {
    const r = {left: 100, top: 100, right: 620, bottom: 660};
    const drawn = sidesOf(r, border);
    const elements = elementsOf(drawn).map(e => ({...e, el: {...e.el, userData: ''}}));
    const page = pageLinesFor(null, PAGE, elements, new Set([1]), LAYER);
    const walls = page.without(new Set());
    const p: Page = {walls, ctx: {walls, changes: [], page}, own: [], ink: paint(drawn)};
    for (const across of [2, 3]) {
      const c = changeOf(planSplit(walls, [select(p, {x: 200, y: 300})], {kind: 'grid', across, down: 1}, options(w), p.ctx));
      const done = after(p, [c]);
      expect(standingOut(done.news, drawn)).toEqual([]);
      expect(stray(done.page, inside(outer(r, border)))).toEqual([]);
      expect(reached(done.page, {x: 180, y: 300})({x: 5, y: 5})).toBe(false);
    }
  });

  it.each(WIDTHS)('the picture of a planned Grid with lines of %s px is closed, and no box goes past the outer edge', w => {
    const p = ownPage([]);
    const c = changeOf(planSplit(p.walls, [select(p, {x: 300, y: 300})], {kind: 'grid', across: 2, down: 1}, options(w), p.ctx));
    const boxes = plannedLines([c]).filter(l => !l.white).map(lineBox);
    const panels = [{left: 60, top: 60, right: 336, bottom: 700}, {left: 384, top: 60, right: 660, bottom: 700}];
    for (const r of panels) {
      const near = boxes.filter(b => b.right > r.left - 24 && b.left < r.right + 24);
      expect(near).toHaveLength(4);
      expect([Math.min(...near.map(b => b.left)), Math.min(...near.map(b => b.top)), Math.max(...near.map(b => b.right)), Math.max(...near.map(b => b.bottom))]).toEqual([r.left - w / 2, r.top - w / 2, r.right + w / 2, r.bottom + w / 2]);
      // Each corner's pixel square lies in the boxes of both sides that meet there.
      for (const q of [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}]) {
        expect(near.filter(b => b.left <= q.x - w / 2 && b.right >= q.x + w / 2 && b.top <= q.y - w / 2 && b.bottom >= q.y + w / 2)).toHaveLength(2);
      }
    }
  });

  for (const w of WIDTHS) {
    it(`a border moved, slanted and pushed to the page edge, ${w} px`, () => {
      const one = {left: 100, top: 100, right: 336, bottom: 660};
      const p = ownPage([...sidesOf(one, w), ...sidesOf({...one, left: 384, right: 620}, w)]);
      const panel = select(p, {x: 200, y: 300});
      for (const [side, d] of [['right', 40], ['right', -40], ['top', -30], ['left', 30]] as const) {
        const {news, kept, page} = after(p, [changeOf(planMoveBorder(p.walls, [panel], side, d, p.ctx, PAGE))]);
        expect([side, d, standingOut(news, kept)]).toEqual([side, d, []]);
        expect(reached(page, {x: 200, y: 300})({x: 5, y: 5})).toBe(false);
      }
      const edge = after(p, [changeOf(planToEdge(p.walls, [panel], 'top', p.ctx, PAGE))]);
      expect(stray(edge.page, (x, y) => inside({...outer(one, w), top: 0})(x, y) || inside(outer({...one, left: 384, right: 620}, w))(x, y))).toEqual([]);
      const held = borderUnder(p.walls, {x: 360, y: 380}, 24, p.ctx)!;
      const [a, b] = held.ends;
      const slant = planSlantBorder(p.walls, held.panel, held.side, {a: {...a, x: a.x - 40}, b: {...b, x: b.x + 40}, direction: 'sideBySide'}, held.options, p.ctx);
      expect(slant.message).toBe('');
      const slanted = after(p, slant.changes);
      expect(stray(slanted.page, inside(outer({...one, right: 620}, w)))).toEqual([]);
      expect(reached(slanted.page, {x: 200, y: 300})({x: 5, y: 5})).toBe(false);
    });
  }

  it.each(['cells', 'outlines'] as const)('a border pushed to the page edge leaves no stub under the wider side it met, planned on %s', planOn => {
    const size = {width: 700, height: 900};
    const lines = pageLinesFor(null, size, [], new Set([1]), LAYER);
    const add = (plan: Plan, l: PageLine, units: number, at: Point, gap = 0): Plan => {
      const got = addRequest(plan, {kind: 'line', line: l, options: {gaps: sameGaps(gap), units, penColor: 0}, panels: [at]});
      return got.plan ?? plan;
    };
    // Two panels side by side with no gap, 6 px; then the left one is cut with a line of 12.5 px, which its sides take too.
    let plan = emptyPlan({walls: lines.without(new Set()), lines, size, margin: MARGIN, planOn});
    plan = add(plan, {a: {x: 592, y: 60}, b: {x: 592, y: 840}, direction: 'sideBySide'}, 576, {x: 300, y: 400}, 48);
    plan = add(plan, {a: {x: 512, y: 60}, b: {x: 512, y: 840}, direction: 'sideBySide'}, 576, {x: 300, y: 400});
    plan = add(plan, {a: {x: 60, y: 222}, b: {x: 512, y: 222}, direction: 'stacked'}, 1200, {x: 300, y: 400});
    expect(plan.steps).toHaveLength(3);
    const held = heldLineAt(plan, {x: 541, y: 842}, LINE_REACH_PX)!;
    const moved = changeLine(plan, {line: held.ref, grip: 'middle', to: {x: 541, y: 879}, snap: false}).plan!;    const last = moved.steps[3].changes.flatMap(c => plannedLines([c]));
    expect(last.filter(l => l.a.y === l.b.y)).toEqual([]);
    expect(last).toHaveLength(2);
  });
});

describe('A page with lines that end where the plugin ended them before', () => {
  // A Grid 2 across on a template panel of 10 px borders, as drawn before: the new lines run to the borders' outer pixels.
  const o = {left: 100, top: 101, right: 620, bottom: 660};
  const old = [336, 384].map(x => line({x, y: 101}, {x, y: 660}, 10));
  function page(): Page {
    const t = templatePage(bandsOf(o, 10).flatMap(b => (b.bottom - b.top < 20 ? [{...b, right: 340}, {...b, left: 380}] : [b])));
    const lines = pageLinesFor(poolCells({cols: W, rows: H, cell: 1, cells: t.ink}, CELL), PAGE, elementsOf(old), new Set([1]), LAYER);
    const walls = lines.without(new Set());
    return {walls, ctx: {walls, changes: [], page: lines, ink: t.ctx.ink}, own: old, ink: t.ink};
  }

  it('they are found, cut, merged, moved, styled and removed, and the new lines keep inside the old outer edge', () => {
    const p = page();
    const panel = select(p, {x: 200, y: 300});
    const cut = after(p, [changeOf(planPageLine(p.walls, [panel], {a: {x: 100, y: 380}, b: {x: 336, y: 380}, direction: 'stacked'}, options(10), p.ctx))]);
    const may = (x: number, y: number) => x >= o.left && x <= o.right && y >= o.top && y <= o.bottom;
    // The old line at x 384 stays and still stands out 5 px, as it did.
    const kept = (x: number, y: number) => old.some(l => x >= linePixels(l.a.x, 10)[0] && x <= linePixels(l.a.x, 10)[1]) && y >= o.top - 5 && y <= o.bottom + 5;
    expect(stray(cut.page, (x, y) => may(x, y) || kept(x, y))).toEqual([]);
    expect(reached(cut.page, {x: 200, y: 200})({x: 200, y: 500})).toBe(false);

    const merge = planMerge(p.walls, [panel, select(p, {x: 500, y: 300})], options(10), p.ctx);
    if ('message' in merge) {
      throw new Error(merge.message);
    }
    const merged = after(p, [merge.change]);
    expect(merged.kept).toEqual([]);
    expect(stray(merged.page, may)).toEqual([]);
    const from = reached(merged.page, {x: 200, y: 200});
    expect([from({x: 500, y: 300}), from({x: 5, y: 5})]).toEqual([true, false]);

    for (const r of [
      planMoveBorder(p.walls, [panel], 'right', 30, p.ctx, PAGE),
      planStyle(p.walls, [panel], {units: 384, penColor: 0}, p.ctx),
      planRemove(p.walls, [panel], 'selected', p.ctx),
    ]) {
      const moved = after(p, [changeOf(r)]);
      expect(stray(moved.page, (x, y) => may(x, y) || kept(x, y))).toEqual([]);
    }
  });
});
