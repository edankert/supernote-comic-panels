/**
 * The sides of the panels measured on the page: from the panel finder's cells, the plan's and the page's lines and the old
 * background's ink, as the middle lines of their borders. The old planner's tests use it for Draw (`testing/panelsFromPlan.ts`), and the
 * plan on outlines when it reads the page (`outlineRead.ts`). No device calls.
 * @format
 */
import {continuation, linePixels, type FrameSide, type Side} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {InkPixels} from './inkPixels';
import type {DrawLine, DrawSide, OutlinedPanel} from './draw-panels';
import {penShift} from './panel-picture';
import type {KeptPanel} from './shapes';

/** A straight line of the page or of the plan, in the coordinates a line is written with. */
export type PageLine = {a: Point; b: Point; widthPx: number; penColor: number};

/** A side on its middle line, in continuous coordinates; width 0 and not there where the panel has no border. */
export type Middle = DrawLine & {there: boolean};

const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];

/** How far past a slanted side's measured width its ink is looked for, at how many places along it, and in what steps. */
const SEARCH_PX = 6;
const SAMPLES = 200;
const STEP_PX = 0.125;
/** A step of the outline of a panel's cells shorter than this is a jag at a corner, and no side. */
const JAG_PX = 14;
/** A panel of more sides than this, or with a side whose border is not found, is taken from the old picture. */
export const MOST_SIDES = 12;
/** How far before and past the edge of a panel's cells its border is looked for. */
const BEFORE_PX = 8;
const PAST_PX = 40;
/** The places along a side where its ink is read, and the share of them that must agree on where it lies. */
const INK_PLACES = 40;
const AGREE_SHARE = 0.75;
/** A side this close to the page edge with no border ends there. */
const EDGE_PX = 12;
export const whole = (v: number) => Math.max(1, Math.round(v));

/** A line's middle line in continuous coordinates, where pixel (x, y) covers x to x + 1. */
export const middleOf = (l: {a: Point; b: Point; widthPx: number}): {a: Point; b: Point; width: number} => {
  const width = whole(l.widthPx);
  const o = penShift(width);
  return {a: {x: l.a.x + o, y: l.a.y + o}, b: {x: l.b.x + o, y: l.b.y + o}, width};
};

/** Where a point lies from the line through a and b: across it, and along it from a. */
export function fromLine(p: Point, a: Point, b: Point): {across: number; along: number; length: number} {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;
  return {across: (p.y - a.y) * ux - (p.x - a.x) * uy, along: (p.x - a.x) * ux + (p.y - a.y) * uy, length};
}

/**
 * The colour of the line that lies along a side: that of the plan's or the page's line there, else the grey most of the
 * old background's ink along its middle has (TASK-0201), else black.
 */
function colourAlong(s: {a: Point; b: Point; width: number}, lines: PageLine[], ink: InkPixels | null): number {
  const mid = {x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2};
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    const room = Math.max(l.widthPx, s.width) / 2 + 1;
    const near = [s.a, mid, s.b].map(p => fromLine(p, l.a, l.b));
    if (near.every(n => Math.abs(n.across) <= room) && near[1].along >= -room && near[1].along <= near[1].length + room) {
      return l.penColor;
    }
  }
  return ink?.grey ? greyAlong(s, ink.grey) : 0;
}

/** The grey that more than half the places along a side's middle have, or 0. */
function greyAlong(s: {a: Point; b: Point}, grey: (x: number, y: number) => number): number {
  const found = new Map<number, number>();
  for (let i = 0; i < INK_PLACES; i++) {
    const t = 0.1 + (0.8 * (i + 0.5)) / INK_PLACES;
    const g = grey(Math.floor(s.a.x + (s.b.x - s.a.x) * t), Math.floor(s.a.y + (s.b.y - s.a.y) * t));
    found.set(g, (found.get(g) ?? 0) + 1);
  }
  return [...found].find(([g, n]) => g !== 0 && n > INK_PLACES / 2)?.[0] ?? 0;
}

/**
 * A slanted side of the old picture to a fraction of a pixel: at places along it the ink across it is read, and the side
 * takes the straight line through the middles found and their width. Without this a side would wander a little with every
 * Draw, since the panel finder reads it on cells. As given where there is no ink.
 */
function slantedInk(s: {a: Point; b: Point; width: number}, ink: InkPixels | null): {a: Point; b: Point; width: number} {
  const length = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
  if (!ink || length === 0) {
    return s;
  }
  const n = {x: -(s.b.y - s.a.y) / length, y: (s.b.x - s.a.x) / length};
  const reach = s.width / 2 + SEARCH_PX;
  /** Where along the side, the middle of the ink there, and its width. */
  const found: {t: number; mid: number; width: number}[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = 0.1 + (0.8 * (i + 0.5)) / SAMPLES;
    const p = {x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t};
    let lo: number | null = null;
    let hi = 0;
    let [px, py, was] = [NaN, NaN, false];
    for (let d = -reach; d <= reach; d += STEP_PX) {
      const x = Math.floor(p.x + n.x * d);
      const y = Math.floor(p.y + n.y * d);
      if (x !== px || y !== py) {
        [px, py, was] = [x, y, ink.ink(x, y)];
      }
      if (was) {
        lo = lo ?? d;
        hi = d;
      } else if (lo !== null) {
        break;
      }
    }
    if (lo !== null && lo > -reach && hi < reach) {
      // The edges lie half a step outside the first and last places that had ink, on the average.
      found.push({t, mid: (lo + hi) / 2, width: hi - lo + STEP_PX});
    }
  }
  if (found.length < SAMPLES / 3) {
    return s;
  }
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const t = mean(found.map(f => f.t));
  const mid = mean(found.map(f => f.mid));
  const spread = mean(found.map(f => (f.t - t) ** 2));
  const slope = spread > 0 ? mean(found.map(f => (f.t - t) * (f.mid - mid))) / spread : 0;
  // To a quarter of a pixel, so that the next reading of the same ink gives the same line.
  const move = (p: Point, at: number) => {
    const d = mid + slope * (at - t);
    return {x: Math.round((p.x + n.x * d) * 4) / 4, y: Math.round((p.y + n.y * d) * 4) / 4};
  };
  return {a: move(s.a, 0), b: move(s.b, 1), width: Math.round(mean(found.map(f => f.width)))};
}

/** Where the lines through two sides meet; `otherwise` when they run the same way. */
function meet(r: DrawLine | Middle, s: DrawLine | Middle, otherwise: Point): Point {
  const [dx, dy] = [r.b.x - r.a.x, r.b.y - r.a.y];
  const [ex, ey] = [s.b.x - s.a.x, s.b.y - s.a.y];
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < 1e-9) {
    return otherwise;
  }
  const t = ((s.a.x - r.a.x) * ey - (s.a.y - r.a.y) * ex) / det;
  return {x: r.a.x + dx * t, y: r.a.y + dy * t};
}

/** The panel with these sides, side i from corner i to the next: each corner where its two sides' middle lines meet. */
export function outline(sides: Middle[]): OutlinedPanel {
  const n = sides.length;
  return {
    kind: 'sides',
    corners: sides.map((s, i) => meet(sides[(i + n - 1) % n], s, s.a)),
    sides: sides.map((s): DrawSide => ({width: s.width, colour: s.colour, there: s.there})),
  };
}

/** True when a side without a border lies at the edge of the page. */
function atEdge(a: Point, b: Point, size: Size): boolean {
  const along = (at: (p: Point) => number, far: number) => [a, b].every(p => at(p) <= EDGE_PX || at(p) >= far - EDGE_PX);
  return along(p => p.x, size.width) || along(p => p.y, size.height);
}

/** The sides of a panel with four straight sides on their middle lines, from the top one and clockwise; null for another shape. */
export function fourMiddles(k: KeptPanel, lines: PageLine[], ink: InkPixels | null): Middle[] | null {
  const s = k.sides;
  if (s.kind === 'other') {
    return null;
  }
  const corners: Point[] =
    s.kind === 'quad'
      ? s.quad.corners
      : [
          {x: s.frame.rect.left, y: s.frame.rect.top},
          {x: s.frame.rect.right, y: s.frame.rect.top},
          {x: s.frame.rect.right, y: s.frame.rect.bottom},
          {x: s.frame.rect.left, y: s.frame.rect.bottom},
        ];
  return SIDES.map((side, i): Middle => {
      const [a, b] = [corners[i], corners[(i + 1) % 4]];
      const q = s.kind === 'quad' ? s.quad.sides[side] : null;
      const f: FrameSide = q ?? (s.kind === 'rect' ? s.frame.sides[side] : q!);
      if (!f.found || f.thickness <= 0) {
        return {a, b, width: 0, colour: 0, there: false};
      }
      // Where the finder has no true width, a line of the page or the plan along the side says it exactly; the cells do not.
      const drawn = !q?.slanted && !f.exact ? borderAt(a, b, lines, null) : null;
      if (drawn) {
        return drawn;
      }
      let m: {a: Point; b: Point; width: number};
      if (q?.slanted) {
        const line = middleOf({a: q.a, b: q.b, widthPx: q.thickness});
        m = q.own ? line : slantedInk(line, ink);
      } else {
        const level = side === 'top' || side === 'bottom';
        const width = f.exact ? whole(f.thickness) : continuation(f).widthPx;
        const at = f.exact ? Math.round(f.centre - f.thickness / 2) - linePixels(0, width)[0] : continuation(f).at;
        m = middleOf(level ? {a: {x: a.x, y: at}, b: {x: b.x, y: at}, widthPx: width} : {a: {x: at, y: a.y}, b: {x: at, y: b.y}, widthPx: width});
      }
      return {...m, colour: colourAlong(m, lines, ink), there: true};
  });
}

/** The outline of these cells' rectangles, clockwise from the top left corner, with the jags at corners taken out. */
export function outlineOfRects(rects: Rect[]): Point[] | null {
  const xs = [...new Set(rects.flatMap(r => [r.left, r.right]))].sort((a, b) => a - b);
  const ys = [...new Set(rects.flatMap(r => [r.top, r.bottom]))].sort((a, b) => a - b);
  const cols = xs.length - 1;
  const full = new Uint8Array(cols * (ys.length - 1));
  const column = new Map(xs.map((x, i) => [x, i]));
  const row = new Map(ys.map((y, i) => [y, i]));
  for (const r of rects) {
    for (let y = row.get(r.top)!; y < row.get(r.bottom)!; y++) {
      full.fill(1, y * cols + column.get(r.left)!, y * cols + column.get(r.right)!);
    }
  }
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < ys.length - 1 && full[y * cols + x] === 1;
  // The boundary's edges, each with the panel on its right hand, by the point they start at.
  const from = new Map<string, {x: number; y: number; to: [number, number]}[]>();
  const edge = (x: number, y: number, to: [number, number]) => {
    const key = x + ',' + y;
    from.set(key, [...(from.get(key) ?? []), {x, y, to}]);
  };
  for (let y = 0; y < ys.length - 1; y++) {
    for (let x = 0; x < cols; x++) {
      if (!at(x, y)) {
        continue;
      }
      if (!at(x, y - 1)) {
        edge(x, y, [x + 1, y]);
      }
      if (!at(x + 1, y)) {
        edge(x + 1, y, [x + 1, y + 1]);
      }
      if (!at(x, y + 1)) {
        edge(x + 1, y + 1, [x, y + 1]);
      }
      if (!at(x - 1, y)) {
        edge(x, y + 1, [x, y]);
      }
    }
  }
  const first = [...from.values()].flat().sort((a, b) => a.y - b.y || a.x - b.x)[0];
  if (!first) {
    return null;
  }
  const points: Point[] = [];
  let [x, y] = [first.x, first.y];
  do {
    const next = from.get(x + ',' + y)?.pop();
    if (!next) {
      return null;
    }
    points.push({x: xs[x], y: ys[y]});
    [x, y] = next.to;
  } while (x !== first.x || y !== first.y);
  return withoutJags(points);
}

/** The polygon of level and upright edges with every edge shorter than `JAG_PX` taken out. */
function withoutJags(points: Point[]): Point[] | null {
  const out = points.map(p => ({...p}));
  const same = (a: number, b: number, c: number) => (a === b && b === c);
  for (;;) {
    const n = out.length;
    if (n < 4) {
      return null;
    }
    // A point in the middle of a straight run.
    const straight = out.findIndex((p, i) => {
      const [q, r] = [out[(i + n - 1) % n], out[(i + 1) % n]];
      return same(q.x, p.x, r.x) || same(q.y, p.y, r.y);
    });
    if (straight >= 0) {
      out.splice(straight, 1);
      continue;
    }
    const length = (i: number) => Math.abs(out[(i + 1) % n].x - out[i].x) + Math.abs(out[(i + 1) % n].y - out[i].y);
    let short = 0;
    for (let i = 1; i < n; i++) {
      short = length(i) < length(short) ? i : short;
    }
    if (length(short) >= JAG_PX) {
      return out;
    }
    // The edge goes: the shorter of its two neighbours moves into line with the longer one.
    const [before, after] = [(short + n - 1) % n, (short + 1) % n];
    const axis = out[short].x === out[after].x ? 'y' : 'x';
    if (length(before) >= length(after)) {
      const v = out[short][axis];
      out[after][axis] = v;
      out[(short + 2) % n][axis] = v;
    } else {
      const v = out[after][axis];
      out[short][axis] = v;
      out[before][axis] = v;
    }
  }
}

/** The border outward of one edge of a panel's outline, from the lines or else from the ink; null when none is found. */
function borderAt(a: Point, b: Point, lines: PageLine[], ink: InkPixels | null): Middle | null {
  const level = a.y === b.y;
  const length = Math.abs(level ? b.x - a.x : b.y - a.y);
  // Outward of a clockwise outline: up on an edge that runs right, right on one that runs down.
  const out = level ? (b.x > a.x ? -1 : 1) : b.y > a.y ? 1 : -1;
  const boundary = level ? a.y : a.x;
  const [lo, hi] = [Math.min(level ? a.x : a.y, level ? b.x : b.y), Math.max(level ? a.x : a.y, level ? b.x : b.y)];
  const side = (at: number, width: number, colour: number): Middle => ({
    ...middleOf({a: level ? {x: a.x, y: at} : {x: at, y: a.y}, b: level ? {x: b.x, y: at} : {x: at, y: b.y}, widthPx: width}),
    colour,
    there: true,
  });
  let best: {away: number; at: number; width: number; penColor: number} | null = null;
  for (const l of lines) {
    const across = level ? [l.a.y, l.b.y] : [l.a.x, l.b.x];
    const along = level ? [l.a.x, l.b.x] : [l.a.y, l.b.y];
    const away = (across[0] - boundary) * out;
    const overlap = Math.min(hi, Math.max(...along)) - Math.max(lo, Math.min(...along));
    if (Math.abs(across[0] - across[1]) <= 1 && away >= -BEFORE_PX && away <= PAST_PX && overlap >= length / 2 && (!best || away < best.away)) {
      best = {away, at: across[0], width: whole(l.widthPx), penColor: l.penColor};
    }
  }
  if (best) {
    return side(best.at, best.width, best.penColor);
  }
  if (!ink) {
    return null;
  }
  const found: [number, number][] = [];
  for (let i = 0; i < INK_PLACES; i++) {
    const along = Math.floor(lo + (hi - lo) * (0.1 + (0.8 * (i + 0.5)) / INK_PLACES));
    const has = (d: number) => {
      const v = out > 0 ? boundary + d : boundary - 1 - d;
      return level ? ink.ink(along, v) : ink.ink(v, along);
    };
    let d = -BEFORE_PX;
    while (d <= PAST_PX && !has(d)) {
      d++;
    }
    if (d > PAST_PX) {
      continue;
    }
    let e = d;
    while (e < PAST_PX && has(e + 1)) {
      e++;
    }
    found.push([d, e]);
  }
  const middle = (i: 0 | 1) => [...found.map(f => f[i])].sort((p, q) => p - q)[found.length >> 1];
  if (found.length < INK_PLACES * AGREE_SHARE) {
    return null;
  }
  const [from, to] = [middle(0), middle(1)];
  if (found.filter(f => Math.abs(f[0] - from) <= 2 && Math.abs(f[1] - to) <= 2).length < INK_PLACES * AGREE_SHARE) {
    return null;
  }
  const width = to - from + 1;
  const first = out > 0 ? boundary + from : boundary - 1 - to;
  const read = side(first - linePixels(0, width)[0], width, 0);
  return {...read, colour: ink.grey ? greyAlong(read, ink.grey) : 0};
}

/** A panel of level and upright sides that is no rectangle, an L for one, by the middle lines of its sides; null when its border is not straight. */
export function manyMiddles(k: KeptPanel, lines: PageLine[], ink: InkPixels | null, size: Size): Middle[] | null {
  const points = outlineOfRects(k.found.rects);
  if (!points || points.length > MOST_SIDES) {
    return null;
  }
  const sides: Middle[] = [];
  for (let i = 0; i < points.length; i++) {
    const [a, b] = [points[i], points[(i + 1) % points.length]];
    const found = borderAt(a, b, lines, ink) ?? (atEdge(a, b, size) ? {a, b, width: 0, colour: 0, there: false} : null);
    if (!found) {
      return null;
    }
    sides.push(found);
  }
  return sides;
}
