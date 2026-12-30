/**
 * The white straight lines that cover everything outside the panels of a panel layer (TASK-0121): the gaps and the margin.
 * A pure geometry file with no device calls.
 *
 * The page is given as panels (four corners on the middle of the border and the width of each side), places that stay open
 * and borders. Two sets of polygons come from them: `outer`, the outer edge of every border, outside which every pixel
 * must turn white, and `keep`, where no white may go. `keep` is the outer edge of a border already on the page and the
 * middle of a border that goes in after the white in the same sticker, so the white runs under a new border and no
 * hairline can stay open beside it.
 *
 * Candidate lines lie along every side of `keep` and the page edges, as wide as the free space there. The greedy pick takes
 * the line that covers the most uncovered pixels until nothing but specks is left. All pixel counting is exact, by rows of
 * pixel centres, with the Supernote's pixel rule (`coversPixel` in edits.ts) and the widths it was seen to draw.
 */
import type {Point, Size} from './geometry';
import {PEN_UNITS_PER_PX} from './pixels';

/** Asked width to drawn width, in px, seen on a Supernote on 2026-12-28 (probe TST-0024). Past 200 it stops at about 216. */
const DRAWN: [number, number][] = [
  [0, 0],
  [12, 11],
  [24, 22],
  [48, 45],
  [100, 96],
  [200, 191],
];
/** The widest width Draw asks for. Wider spaces take lines that overlap. */
export const GAP_ASK_MAX = 200;

/** The width in px a white line of this asked width comes out with. */
export function drawnWidth(asked: number): number {
  const a = Math.min(asked, GAP_ASK_MAX);
  const at = DRAWN.findIndex(([x]) => x >= a);
  const [x0, y0] = DRAWN[at - 1] ?? DRAWN[0];
  const [x1, y1] = DRAWN[at];
  return Math.max(1, Math.round(y0 + ((y1 - y0) * (a - x0)) / (x1 - x0)));
}

/** The widest asked width, in whole px, that comes out no wider than this. */
export function askedWidth(target: number): number {
  let lo = 1;
  let hi = GAP_ASK_MAX;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (drawnWidth(mid) <= target) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}

/** The narrowest asked width, in whole px, that comes out at least this wide: what a white mark over an old border asks for. */
export function askedAtLeast(target: number): number {
  let a = Math.max(1, Math.floor(target));
  while (a < GAP_ASK_MAX && drawnWidth(a) < target) {
    a++;
  }
  return a;
}

/** A convex panel: corners on the middle of the border, clockwise, and the width of the side from corner i to i + 1 (0: none). */
export type GapPanel = {corners: Point[]; widths: number[]};
/** A straight line as the Supernote draws it. */
export type GapBorder = {a: Point; b: Point; widthPx: number};
/** A white line: its end points and its pen width in pen units. */
export type GapLine = {a: Point; b: Point; units: number};

export type GapInput = {
  page: Size;
  panels: GapPanel[];
  /** Borders that go in after the white in the same sticker. */
  newBorders: GapBorder[];
  /** Borders on the page that stay: this plugin's lines and the user's straight border lines. */
  oldBorders: GapBorder[];
  /** White gap lines on the layer. Those that still fit are kept and count as cover. */
  existing: GapLine[];
};

export type GapPlan = {
  /** The white lines to draw, in the order Draw puts them in. */
  add: GapLine[];
  /** Indices into `existing` of the lines that no longer fit: they reach into a panel. */
  stale: number[];
};

/** How far past the middle of a border an old white line may reach and still count as fitting, in px. */
const STALE_TOL_PX = 3;
/** A piece left uncovered that is thinner than this, or has fewer pixels, is a speck no line is laid for. */
const SPECK_PX = 2;
const SPECK_AREA = 24;
/** A side whose middle lies within this of a border line, along its whole length, is that line. */
const ALONG_SIDE_PX = 4;
/** A corner this close to the page edge lies on it. */
const EDGE_SNAP_PX = 6;

type Poly = Point[];

const sub = (p: Point, q: Point) => ({x: p.x - q.x, y: p.y - q.y});
const len = (v: Point) => Math.hypot(v.x, v.y);
const unit = (v: Point) => {
  const l = len(v) || 1;
  return {x: v.x / l, y: v.y / l};
};
const along = (p: Point, u: Point, t: number): Point => ({x: p.x + u.x * t, y: p.y + u.y * t});
/** The outward normal of the side a to b of a polygon that goes clockwise on the screen (y down). */
const outward = (a: Point, b: Point): Point => {
  const u = unit(sub(b, a));
  return {x: u.y, y: -u.x};
};

/** Moves every side of a convex polygon outwards by its own distance. */
export function offsetPoly(corners: Point[], dist: number[]): Poly {
  const n = corners.length;
  const sides = corners.map((a, i) => {
    const b = corners[(i + 1) % n];
    const nm = outward(a, b);
    return {p: along(a, nm, dist[i]), d: sub(b, a)};
  });
  return sides.map((s, i) => {
    const r = sides[(i + n - 1) % n];
    const det = r.d.x * s.d.y - r.d.y * s.d.x;
    if (Math.abs(det) < 1e-9) {
      return s.p;
    }
    const t = ((s.p.x - r.p.x) * s.d.y - (s.p.y - r.p.y) * s.d.x) / det;
    return along(r.p, r.d, t);
  });
}

/** A line as a polygon: its drawn pixels, with square ends, placed as the Supernote places a line of this width. */
export function linePoly({a, b, widthPx}: GapBorder): Poly {
  const w = Math.max(1, Math.round(widthPx));
  const o = penShift(w);
  const p = {x: a.x + o, y: a.y + o};
  const q = {x: b.x + o, y: b.y + o};
  const u = len(sub(q, p)) < 0.01 ? {x: 1, y: 0} : unit(sub(q, p));
  const nm = {x: u.y, y: -u.x};
  const h = w / 2;
  return [along(along(p, u, -h), nm, h), along(along(q, u, h), nm, h), along(along(q, u, h), nm, -h), along(along(p, u, -h), nm, -h)];
}

/** How far a line of a whole width is drawn from its points (`coversPixel`). */
const penShift = (w: number) => w / 2 - Math.floor((w - 1) / 2);

// ---- Rows of pixels ---------------------------------------------------------------------------------------------------

/** Pixel spans of one row as [from, to) pairs, ascending and apart. */
type Spans = number[];

/** The span of pixels whose centre lies in [x0, x1], or null. */
function pixelSpan(x0: number, x1: number, width: number): [number, number] | null {
  const s = Math.max(0, Math.ceil(x0 - 0.5));
  const e = Math.min(width, Math.floor(x1 - 0.5) + 1);
  return e > s ? [s, e] : null;
}

function polyRow(poly: Poly, yc: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if ((a.y <= yc && b.y >= yc) || (b.y <= yc && a.y >= yc)) {
      if (Math.abs(b.y - a.y) < 1e-9) {
        lo = Math.min(lo, a.x, b.x);
        hi = Math.max(hi, a.x, b.x);
      } else {
        const x = a.x + ((b.x - a.x) * (yc - a.y)) / (b.y - a.y);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
    }
  }
  return lo <= hi ? [lo, hi] : null;
}

/** Takes [s, e) out of the spans. */
function cut(spans: Spans, s: number, e: number): Spans {
  const out: Spans = [];
  for (let i = 0; i < spans.length; i += 2) {
    const [a, b] = [spans[i], spans[i + 1]];
    if (e <= a || s >= b) {
      out.push(a, b);
      continue;
    }
    if (a < s) {
      out.push(a, s);
    }
    if (e < b) {
      out.push(e, b);
    }
  }
  return out;
}

const overlap = (spans: Spans, s: number, e: number): number => {
  let n = 0;
  for (let i = 0; i < spans.length; i += 2) {
    n += Math.max(0, Math.min(e, spans[i + 1]) - Math.max(s, spans[i]));
  }
  return n;
};

/** The pixels a white line covers, on every `step`th row from `top`; an empty row holds [0, 0]. */
type Cover = {top: number; step: number; rows: Int32Array};

/** `step` above 1 gives a quick sample of the rows, used to order the candidate lines. */
function coverOfLine({a, b, units}: GapLine, page: Size, step: number = 1): Cover {
  const w = drawnWidth(units / PEN_UNITS_PER_PX);
  const o = penShift(w);
  const p = {x: a.x + o, y: a.y + o};
  const q = {x: b.x + o, y: b.y + o};
  const r = w / 2 - 1e-7;
  const u = len(sub(q, p)) < 0.01 ? null : unit(sub(q, p));
  const nm = u ? {x: u.y * r, y: -u.x * r} : null;
  const body = nm ? [{x: p.x + nm.x, y: p.y + nm.y}, {x: q.x + nm.x, y: q.y + nm.y}, {x: q.x - nm.x, y: q.y - nm.y}, {x: p.x - nm.x, y: p.y - nm.y}] : null;
  const first = Math.max(0, Math.floor(Math.min(p.y, q.y) - r - 1));
  // Sampled rows are the same rows of the page for every line, so two samples can be set beside each other.
  const top = Math.ceil(first / step) * step;
  const bottom = Math.min(Math.round(page.height), Math.ceil(Math.max(p.y, q.y) + r + 1));
  const rows = new Int32Array(Math.max(0, Math.ceil((bottom - top) / step)) * 2);
  const width = Math.round(page.width);
  // An upright line covers the same pixels on every row between its ends, which is most of the rows of a long one.
  const upright = Math.abs(p.x - q.x) < 1e-6 ? pixelSpan(p.x - r, p.x + r, width) : null;
  const [y0, y1] = [Math.min(p.y, q.y), Math.max(p.y, q.y)];
  for (let y = top, at = 0; y < bottom; y += step, at += 2) {
    const yc = y + 0.5;
    if (upright && yc >= y0 && yc <= y1) {
      rows[at] = upright[0];
      rows[at + 1] = upright[1];
      continue;
    }
    let lo = Infinity;
    let hi = -Infinity;
    const dp = r * r - (yc - p.y) * (yc - p.y);
    if (dp > 0) {
      const half = Math.sqrt(dp);
      lo = p.x - half;
      hi = p.x + half;
    }
    const dq = r * r - (yc - q.y) * (yc - q.y);
    if (dq > 0) {
      const half = Math.sqrt(dq);
      lo = Math.min(lo, q.x - half);
      hi = Math.max(hi, q.x + half);
    }
    const mid = body ? polyRow(body, yc) : null;
    if (mid) {
      lo = Math.min(lo, mid[0]);
      hi = Math.max(hi, mid[1]);
    }
    const span = lo < hi ? pixelSpan(lo, hi, width) : null;
    if (span) {
      rows[at] = span[0];
      rows[at + 1] = span[1];
    }
  }
  return {top, step, rows};
}

function gain(left: Spans[], c: Cover): number {
  let n = 0;
  for (let i = 0; i < c.rows.length; i += 2) {
    const s = c.rows[i];
    const e = c.rows[i + 1];
    if (e > s) {
      n += overlap(left[c.top + (i / 2) * c.step], s, e);
    }
  }
  return n * c.step;
}

function paint(left: Spans[], c: Cover): void {
  for (let i = 0; i < c.rows.length; i += 2) {
    if (c.rows[i + 1] > c.rows[i]) {
      left[c.top + i / 2] = cut(left[c.top + i / 2], c.rows[i], c.rows[i + 1]);
    }
  }
}

/** Every pixel outside the outer edges. */
function outsideRows(page: Size, outer: Poly[]): Spans[] {
  const width = Math.round(page.width);
  const out: Spans[] = [];
  for (let y = 0; y < Math.round(page.height); y++) {
    let spans: Spans = [0, width];
    for (const poly of outer) {
      const x = polyRow(poly, y + 0.5);
      // A pixel whose centre lies on the edge is outside the border.
      const span = x ? pixelSpan(x[0] + 1e-6, x[1] - 1e-6, width) : null;
      if (span) {
        spans = cut(spans, span[0], span[1]);
      }
    }
    out.push(spans);
  }
  return out;
}

/** The pieces left uncovered that are more than specks, each as its box and its pixel count. */
function pieces(left: Spans[]): {left: number; top: number; right: number; bottom: number; area: number}[] {
  type Piece = {left: number; top: number; right: number; bottom: number; area: number; up?: Piece};
  const root = (p: Piece): Piece => (p.up ? (p.up = root(p.up)) : p);
  const all: Piece[] = [];
  let above: {s: number; e: number; p: Piece}[] = [];
  for (let y = 0; y < left.length; y++) {
    const here: {s: number; e: number; p: Piece}[] = [];
    for (let i = 0; i < left[y].length; i += 2) {
      const [s, e] = [left[y][i], left[y][i + 1]];
      let p: Piece = {left: s, top: y, right: e, bottom: y + 1, area: 0};
      all.push(p);
      for (const a of above) {
        if (a.s < e && a.e > s) {
          const q = root(a.p);
          if (q !== p) {
            q.left = Math.min(q.left, p.left);
            q.top = Math.min(q.top, p.top);
            q.right = Math.max(q.right, p.right);
            q.bottom = Math.max(q.bottom, p.bottom);
            q.area += p.area;
            p.up = q;
            p = q;
          }
        }
      }
      p.left = Math.min(p.left, s);
      p.right = Math.max(p.right, e);
      p.bottom = y + 1;
      p.area += e - s;
      here.push({s, e, p});
    }
    above = here;
  }
  return all.filter(p => !p.up && p.area >= SPECK_AREA && p.right - p.left > SPECK_PX && p.bottom - p.top > SPECK_PX);
}

// ---- Candidate lines --------------------------------------------------------------------------------------------------

function insidePoly(p: Point, poly: Poly): boolean {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) < 0) {
      return false;
    }
  }
  return true;
}

function segmentDistance(p: Point, a: Point, b: Point): number {
  const d = sub(b, a);
  const l = d.x * d.x + d.y * d.y;
  const t = l > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / l)) : 0;
  return Math.hypot(p.x - a.x - t * d.x, p.y - a.y - t * d.y);
}

/** A polygon with a box round it, so far ones are passed over quickly. */
type Solid = {poly: Poly; left: number; top: number; right: number; bottom: number};
const solid = (poly: Poly): Solid => ({
  poly,
  left: Math.min(...poly.map(p => p.x)),
  top: Math.min(...poly.map(p => p.y)),
  right: Math.max(...poly.map(p => p.x)),
  bottom: Math.max(...poly.map(p => p.y)),
});

function clearOf(p: Point, r: number, keep: Solid[]): boolean {
  for (const s of keep) {
    if (p.x < s.left - r || p.x > s.right + r || p.y < s.top - r || p.y > s.bottom + r) {
      continue;
    }
    if (insidePoly(p, s.poly)) {
      return false;
    }
    for (let i = 0; i < s.poly.length; i++) {
      if (segmentDistance(p, s.poly[i], s.poly[(i + 1) % s.poly.length]) < r - 0.02) {
        return false;
      }
    }
  }
  return true;
}

/** How far from a point, going along `n`, the free space reaches: to the first polygon or the page edge. */
function freeAlong(p: Point, n: Point, page: Size, keep: Solid[]): number {
  let best = Infinity;
  if (n.x > 1e-9) {
    best = Math.min(best, (page.width - p.x) / n.x);
  } else if (n.x < -1e-9) {
    best = Math.min(best, -p.x / n.x);
  }
  if (n.y > 1e-9) {
    best = Math.min(best, (page.height - p.y) / n.y);
  } else if (n.y < -1e-9) {
    best = Math.min(best, -p.y / n.y);
  }
  for (const {poly} of keep) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const e = sub(poly[(i + 1) % poly.length], a);
      const det = n.x * e.y - n.y * e.x;
      if (Math.abs(det) < 1e-9) {
        continue;
      }
      const t = ((a.x - p.x) * e.y - (a.y - p.y) * e.x) / det;
      const s = ((a.x - p.x) * n.y - (a.y - p.y) * n.x) / det;
      // Only a side met from outside counts: its outward normal points against n.
      const nm = outward(a, poly[(i + 1) % poly.length]);
      if (t > 0.01 && t < best && s >= 0 && s <= 1 && nm.x * n.x + nm.y * n.y < 0) {
        best = t;
      }
    }
  }
  return Math.max(0, best);
}

const onPage = (p: Point, page: Size) => p.x >= -0.01 && p.y >= -0.01 && p.x <= page.width + 0.01 && p.y <= page.height + 0.01;

/** Walks from `start` along `u` while a line of radius `r` stays clear, and gives the last place it does. */
function reach(start: Point, u: Point, r: number, shift: number, page: Size, keep: Solid[]): Point {
  const ok = (t: number) => {
    const c = along(start, u, t);
    // `c` is where the line is drawn; its end point, which must lie on the page, is `shift` before it.
    return onPage({x: c.x - shift, y: c.y - shift}, page) && clearOf(c, r, keep);
  };
  let t = 0;
  let step = 64;
  while (step >= 0.5) {
    if (ok(t + step)) {
      t += step;
    } else {
      step /= 2;
    }
  }
  return along(start, u, t);
}

/**
 * The line of this width through `at` (where it is drawn) along `u`, as long as it can be, or null when not even `at` is
 * clear. `at` is taken back to the page when the shift puts its end point off it.
 */
function lineThrough(at: Point, u: Point, width: number, page: Size, keep: Solid[]): GapLine | null {
  const asked = askedWidth(width);
  const w = drawnWidth(asked);
  const shift = penShift(w);
  const r = w / 2;
  if (!onPage({x: at.x - shift, y: at.y - shift}, page) || !clearOf(at, r, keep)) {
    return null;
  }
  const p = reach(at, {x: -u.x, y: -u.y}, r, shift, page, keep);
  const q = reach(at, u, r, shift, page, keep);
  // Not rounded to half pixels: a quarter pixel would take white onto a slanted border beside it.
  const round = (v: number) => Math.round(v * 100) / 100;
  return {
    a: {x: round(p.x - shift), y: round(p.y - shift)},
    b: {x: round(q.x - shift), y: round(q.y - shift)},
    units: asked * PEN_UNITS_PER_PX,
  };
}

/** Where along a side the free space is looked at. */
const SAMPLES = [0.5, 0.15, 0.85, 0.02, 0.98];

/** Lines beside the side from a to b, on its outward side `n`, as wide as the free space there. */
function besideSide(a: Point, b: Point, n: Point, page: Size, keep: Solid[], out: GapLine[]): void {
  const u = unit(sub(b, a));
  const widest = drawnWidth(GAP_ASK_MAX);
  const seen = new Set<number>();
  for (const t of SAMPLES) {
    const from = {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t};
    if (!onPage(from, page)) {
      continue;
    }
    const free = freeAlong(along(from, n, 0.001), n, page, keep) + 0.01;
    if (free < 2 || seen.has(Math.floor(free))) {
      continue;
    }
    seen.add(Math.floor(free));
    // The line lies against the side it was made from, so the lines of both sides of a gap close it, whatever its width.
    const width = drawnWidth(askedWidth(Math.min(free, widest)));
    // A space wider than the widest line takes lines side by side, which overlap by a few pixels.
    const count = free <= widest + 1 ? 1 : Math.ceil((free - 8) / (widest - 8));
    for (let k = 0; k < count; k++) {
      const c = count === 1 ? width / 2 : width / 2 + ((free - 0.01 - width) * k) / (count - 1);
      const line = lineThrough(along(from, n, c), u, width, page, keep);
      if (line) {
        out.push(line);
      }
    }
  }
}

function candidates(page: Size, keep: Solid[]): GapLine[] {
  const out: GapLine[] = [];
  for (const {poly} of keep) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      besideSide(a, b, outward(a, b), page, keep, out);
    }
  }
  const [w, h] = [page.width, page.height];
  const edges: [Point, Point, Point][] = [
    [{x: 0, y: 0}, {x: w, y: 0}, {x: 0, y: 1}],
    [{x: w, y: 0}, {x: w, y: h}, {x: -1, y: 0}],
    [{x: w, y: h}, {x: 0, y: h}, {x: 0, y: -1}],
    [{x: 0, y: h}, {x: 0, y: 0}, {x: 1, y: 0}],
  ];
  for (const [a, b, n] of edges) {
    besideSide(a, b, n, page, keep, out);
  }
  const unique = new Map(out.map(l => [[l.a.x, l.a.y, l.b.x, l.b.y, l.units].join(), l]));
  return [...unique.values()];
}

/** Small lines for a piece no side's line covers: level and upright ones through it, each narrower than the one before. */
function forPiece(p: {left: number; top: number; right: number; bottom: number}, page: Size, keep: Solid[]): GapLine[] {
  const out: GapLine[] = [];
  const size = Math.min(p.right - p.left, p.bottom - p.top, drawnWidth(GAP_ASK_MAX));
  for (let width = size; width >= 3; width = Math.floor(width / 2)) {
    for (const fx of [0.5, 0, 1]) {
      for (const fy of [0.5, 0, 1]) {
        const at = {
          x: p.left + width / 2 + (p.right - p.left - width) * fx,
          y: p.top + width / 2 + (p.bottom - p.top - width) * fy,
        };
        for (const u of [{x: 1, y: 0}, {x: 0, y: 1}]) {
          const line = lineThrough(at, u, width, page, keep);
          if (line) {
            out.push(line);
          }
        }
      }
    }
  }
  return out;
}

/** Every how many rows a candidate is first looked at. */
const SAMPLE_ROWS = 8;

/**
 * Picks candidates, most newly covered pixels first, and paints them off `left`. A candidate is ordered by a sample of its
 * rows and counted on every row only when it leads. It stops at the first leader whose sample covers no more than a speck;
 * what is then still open is looked for as pieces.
 */
function pick(lines: GapLine[], left: Spans[], page: Size): {line: GapLine; cover: Cover}[] {
  const open: {line: GapLine; sample: Cover; cover: Cover | null; gain: number}[] = lines.map(line => {
    const sample = coverOfLine(line, page, SAMPLE_ROWS);
    return {line, sample, cover: null, gain: gain(left, sample)};
  });
  open.sort((a, b) => b.gain - a.gain);
  const out: {line: GapLine; cover: Cover}[] = [];
  while (open.length > 0 && open[0].gain >= SPECK_AREA) {
    // Gains only fall, so the best one is found by counting the leader again until it stays the leader.
    const best = open.shift()!;
    best.cover = best.cover ?? coverOfLine(best.line, page);
    best.gain = gain(left, best.cover);
    if (best.gain < SPECK_AREA) {
      continue;
    }
    if (open.length > 0 && best.gain < open[0].gain) {
      // Back in its place, so the list stays in order without a new sort.
      let lo = 0;
      let hi = open.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (open[mid].gain >= best.gain) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      open.splice(lo, 0, best);
      continue;
    }
    paint(left, best.cover);
    out.push({line: best.line, cover: best.cover});
  }
  return out;
}

/** Leaves out every line whose pixels the others cover altogether, the last picked looked at first. */
function dropCovered(picked: {line: GapLine; cover: Cover}[], start: Spans[]): void {
  for (let i = picked.length - 1; i >= 0; i--) {
    const {top, rows} = picked[i].cover;
    let own = 0;
    for (let k = 0; k < rows.length && own < SPECK_AREA; k += 2) {
      const [s, e] = [rows[k], rows[k + 1]];
      if (e <= s) {
        continue;
      }
      const y = top + k / 2;
      let spans: Spans = [s, e];
      for (let j = 0; j < picked.length && spans.length > 0; j++) {
        const c = picked[j].cover;
        const at = (y - c.top) * 2;
        if (j !== i && at >= 0 && at < c.rows.length && c.rows[at + 1] > c.rows[at]) {
          spans = cut(spans, c.rows[at], c.rows[at + 1]);
        }
      }
      own += spanOverlap(start[y], spans);
    }
    if (own < SPECK_AREA) {
      picked.splice(i, 1);
    }
  }
}

const spanOverlap = (a: Spans, b: Spans): number => {
  let n = 0;
  for (let i = 0; i < b.length; i += 2) {
    n += overlap(a, b[i], b[i + 1]);
  }
  return n;
};

/** The corners on the page edge, when they lie within a few px of it: a panel that runs to the edge stays open there. */
function onEdge(corners: Point[], page: Size): Point[] {
  const snap = (v: number, max: number) => (v < EDGE_SNAP_PX ? 0 : v > max - EDGE_SNAP_PX ? max : v);
  return corners.map(p => ({x: snap(p.x, page.width), y: snap(p.y, page.height)}));
}

/** True when a border line lies along the whole of this side. */
function liesAlong(a: Point, b: Point, borders: GapBorder[]): boolean {
  const at = (t: number) => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
  return [0.04, 0.25, 0.5, 0.75, 0.96].every(t =>
    borders.some(l => {
      const o = penShift(Math.max(1, Math.round(l.widthPx)));
      return segmentDistance(at(t), {x: l.a.x + o, y: l.a.y + o}, {x: l.b.x + o, y: l.b.y + o}) <= ALONG_SIDE_PX;
    }),
  );
}

/**
 * The white lines this page still needs, and the old ones that reach into a panel. With no panel there is no white, and
 * every old line is stale. `lay` false only tells which old lines are stale (Draw with "Template", or a layer that also
 * holds the user's drawing).
 */
export function planGaps({page, panels, newBorders, oldBorders, existing}: GapInput, lay: boolean = true): GapPlan {
  if (panels.length === 0) {
    return {add: [], stale: existing.map((_l, i) => i)};
  }
  const shaped = panels.map(p => ({corners: onEdge(p.corners, page), widths: p.widths}));
  // A side a border line lies along is left to that line, which says exactly where the border is: a width measured from
  // the page's cells can be a few px too large, and would leave a strip of the gap without white.
  const lines = [...newBorders, ...oldBorders];
  const measured = shaped.map(p => p.widths.map((w, i) => (liesAlong(p.corners[i], p.corners[(i + 1) % p.corners.length], lines) ? 0 : w / 2)));
  const outer = shaped.map((p, i) => offsetPoly(p.corners, measured[i]));
  const keepPanels = outer;
  const old = oldBorders.map(linePoly);
  const keep = [...keepPanels, ...old].map(solid);
  // What an old white line may reach: the middle of any border.
  const inner = shaped.map(p => solid(offsetPoly(p.corners, p.widths.map(() => 0))));
  const stale: number[] = [];
  existing.forEach((l, i) => {
    const w = drawnWidth(l.units / PEN_UNITS_PER_PX);
    const o = penShift(w);
    const d = sub(l.b, l.a);
    const steps = Math.max(1, Math.ceil(len(d) / 4));
    for (let s = 0; s <= steps; s++) {
      if (!clearOf({x: l.a.x + o + (d.x * s) / steps, y: l.a.y + o + (d.y * s) / steps}, w / 2 - STALE_TOL_PX, inner)) {
        stale.push(i);
        return;
      }
    }
  });
  if (!lay) {
    return {add: [], stale};
  }
  const left = outsideRows(page, [...outer, ...old]);
  const gone = new Set(stale);
  existing.forEach((l, i) => {
    if (!gone.has(i)) {
      paint(left, coverOfLine(l, page));
    }
  });
  if (pieces(left).length === 0) {
    return {add: [], stale};
  }
  const start = left.map(r => r);
  let picked = pick(candidates(page, keep), left, page);
  for (let round = 0; round < 3; round++) {
    const rest = pieces(left);
    if (rest.length === 0) {
      break;
    }
    picked = picked.concat(pick(rest.flatMap(p => forPiece(p, page, keep)), left, page));
  }
  dropCovered(picked, start);
  return {add: picked.map(p => p.line), stale};
}
