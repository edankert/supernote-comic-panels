/**
 * The rules of the clean-up press: which of the user's strokes it deletes, which it cuts at the panel borders and into
 * which pieces, which it leaves alone and why, and the sentences of its message. Pure functions with no device calls, so
 * they are unit-tested (__tests__/cleanup.test.ts); the device calls that carry out a plan belong in supernote.ts.
 *
 * Coordinates are page pixels, origin top left. A stroke point (x, y) names the pixel whose middle is (x + 0.5, y + 0.5),
 * and the ink of a stroke is measured from those middles. A panel's outline runs on the edges between pixels: a border on
 * the pixels 707 to 714 has its edges at 707 and 715.
 *
 * What the Supernote does when a stroke is cut, and why a stroke the user partly erased is never cut, is measured in the
 * notes: RISK-0006, and REF-0004 ("Cutting or trimming a stroke") in the shared reference notes.
 */
import type {Point, Rect} from './geometry';
import {PEN_UNITS_PER_PX} from './pixels';
import {BACKGROUND_LAYER_ID} from './plan';
import {TYPE_GEO, TYPE_STROKE, headingNumbers, protectionOf, toItem, whereIs, type Item, type PanelArea, type RawElement} from './clear';

// ---- Panels ---------------------------------------------------------------------------------------------------------

/**
 * A panel the clean-up keeps ink inside: the inner edges of its borders as a closed outline, corners in order, on the
 * pixels' edges. Any simple outline works: a rectangle, four sides with a slanted one, or an L shape.
 */
export type CleanPanel = {outline: Point[]};

/**
 * The middle of a straight line that this plugin plans at page coordinate `at` and draws `widthPx` wide, on the pixels'
 * edges. A line at 710 that is 8 px wide covers the pixels 707 to 714 (`linePixels` in edits.ts), so its middle is 711.
 */
export function lineMiddle(at: number, widthPx: number): number {
  const w = Math.max(1, Math.round(widthPx));
  return at + w / 2 - Math.floor((w - 1) / 2);
}

const sub = (p: Point, q: Point): Point => ({x: p.x - q.x, y: p.y - q.y});
const dot = (p: Point, q: Point): number => p.x * q.x + p.y * q.y;
const len = (p: Point): number => Math.hypot(p.x, p.y);
const unit = (p: Point): Point => {
  const l = len(p);
  return l === 0 ? {x: 0, y: 0} : {x: p.x / l, y: p.y / l};
};

/** True when the point lies inside the outline (even-odd rule). */
export function insideOutline(outline: Point[], p: Point): boolean {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i];
    const b = outline[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * The panel's inside from the middle lines of its borders. `middles` are the corners on the middle lines, on the pixels'
 * edges (a border measured to the pixel gives its middle that way; a line this plugin planned gets it from `lineMiddle`).
 * Side i runs from corner i to corner i + 1 and its border is `thickness[i]` pixels thick. Each side moves inward by half its
 * thickness, and the new corners are where the moved sides meet.
 */
export function insideOfBorders(middles: Point[], thickness: number[]): CleanPanel {
  const n = middles.length;
  const lines = middles.map((a, i) => {
    const b = middles[(i + 1) % n];
    const u = unit(sub(b, a));
    let normal = {x: -u.y, y: u.x};
    const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    if (!insideOutline(middles, {x: mid.x + normal.x * 0.01, y: mid.y + normal.y * 0.01})) {
      normal = {x: -normal.x, y: -normal.y};
    }
    const h = (thickness[i] ?? 0) / 2;
    return {p: {x: a.x + normal.x * h, y: a.y + normal.y * h}, u};
  });
  const outline = lines.map((cur, i) => {
    const prev = lines[(i + n - 1) % n];
    const d = prev.u.x * cur.u.y - prev.u.y * cur.u.x;
    if (Math.abs(d) < 1e-9) {
      return cur.p;
    }
    const w = sub(cur.p, prev.p);
    const t = (w.x * cur.u.y - w.y * cur.u.x) / d;
    return {x: prev.p.x + t * prev.u.x, y: prev.p.y + t * prev.u.y};
  });
  return {outline};
}

/**
 * How far a point lies inside a panel, in pixels: the distance to the nearest edge of its outline, below 0 outside it.
 * `away` is the unit vector from the nearest point of the outline towards the point (inward when the point is inside).
 */
export function clearanceAt(outline: Point[], p: Point): {clearance: number; away: Point} {
  let best = Infinity;
  let near: Point = p;
  let edge: Point = {x: 1, y: 0};
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const ab = sub(b, a);
    const l2 = dot(ab, ab);
    const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, dot(sub(p, a), ab) / l2));
    const q = {x: a.x + t * ab.x, y: a.y + t * ab.y};
    const d = len(sub(p, q));
    if (d < best) {
      best = d;
      near = q;
      edge = ab;
    }
  }
  const inside = insideOutline(outline, p);
  let away = unit(sub(p, near));
  if (away.x === 0 && away.y === 0) {
    const e = unit(edge);
    away = {x: -e.y, y: e.x};
  } else if (!inside) {
    away = {x: -away.x, y: -away.y};
  }
  return {clearance: inside ? best : -best, away};
}

const middleOf = (p: Point): Point => ({x: p.x + 0.5, y: p.y + 0.5});

// ---- Pens -----------------------------------------------------------------------------------------------------------

/** The marker's pen type. Its ends are flat; every other pen's are round. */
export const MARKER_PEN_TYPE = 11;

/**
 * How a pen's ink runs on past its last point, from its `thickness` in width units (96 to a page pixel). A round end runs on
 * half the drawn width in every direction. The marker's flat end runs on half a width along the stroke and half a width to
 * each side, so towards a border it reaches `flatReach`. The pressure pen is counted at its full width.
 */
export function penReach(penType: unknown, thickness: number): {shape: 'round' | 'flat'; widthPx: number; reach: number} {
  const widthPx = thickness / PEN_UNITS_PER_PX;
  return {shape: penType === MARKER_PEN_TYPE ? 'flat' : 'round', widthPx, reach: widthPx / 2};
}

/**
 * How far a flat end reaches towards a border: a corner of the end lies half a width along the stroke and half a width
 * across it, so it reaches half × (|cos a| + |sin a|), where a is the angle between the stroke and the square to the
 * border. Straight at the border: half the width; at 45 degrees: about 0.71 of the width.
 */
export function flatReach(widthPx: number, direction: Point, square: Point): number {
  const half = widthPx / 2;
  return half * (Math.abs(direction.x * square.x + direction.y * square.y) + Math.abs(direction.x * square.y - direction.y * square.x));
}

/** The reach of an end that leaves its last point in `direction`, towards a border whose square is `square`. */
function endReach(shape: 'round' | 'flat', widthPx: number, direction: Point, square: Point): number {
  return shape === 'flat' ? flatReach(widthPx, direction, square) : widthPx / 2;
}

// ---- Cutting one stroke ---------------------------------------------------------------------------------------------

/** The shortest last stretch of a cut end, in pixels. The Supernote draws an end square to its last stretch. */
export const MIN_LAST_STRETCH_PX = 8;
/** How far back the last stretch may reach while points are given up to make it run the way the stroke runs. */
export const MAX_LAST_STRETCH_PX = 3 * MIN_LAST_STRETCH_PX;
/** How many degrees the last stretch may lean from the way the stroke runs at the cut. */
export const MAX_LEAN_DEG = 3;
/** How far back along the stroke its direction at a cut is measured, in pixels: one step of whole pixels is too rough. */
export const DIRECTION_SPAN_PX = 12;

/** One end of a piece that was cut: the new point, which kept point the last stretch starts at, and what it reaches. */
export type CutEnd = {
  at: 'head' | 'tail';
  point: Point;
  /** The kept point next to the new one, and the dropped point beyond the cut: the new point's other lists come from them. */
  near: number;
  from: number;
  /** How far from `near` to `from` the new point lies, 0 to 1. */
  t: number;
  /** The first (head) or last (tail) old point the piece keeps. */
  kept: number;
  reach: number;
  /** How far the ink of the new end stops short of the border, in pixels. */
  white: number;
};

/** A piece of a cut stroke: the old points from `start` to `end` (end not included) and the new end points. */
export type PieceShape = {panel: number; start: number; end: number; head: CutEnd | null; tail: CutEnd | null; points: Point[]; length: number; reach: number};

/** Why a stretch of a stroke inside a panel became no piece. */
export type DroppedStretch = {panel: number; start: number; end: number; why: 'too-short' | 'shorter-than-reach'};

/** How a stroke's points fall into pieces: 'whole' when it needs no cut, else the pieces and the stretches dropped. */
export type StrokeCut = {kind: 'whole'; panel: number} | {kind: 'cut'; pieces: PieceShape[]; dropped: DroppedStretch[]};

/** The way a stroke runs at a cut, out of the kept part: from about DIRECTION_SPAN_PX back to the dropped point. */
function directionAt(points: Point[], kept: number, dropped: number): Point {
  const back = kept < dropped ? -1 : 1;
  const b = points[dropped];
  let k = kept;
  while (k + back >= 0 && k + back < points.length && len(sub(b, points[k])) < DIRECTION_SPAN_PX) {
    k += back;
  }
  return unit(sub(b, points[k]));
}

const degreesBetween = (u: Point, v: Point): number => (Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * 180) / Math.PI;

type Pen = {shape: 'round' | 'flat'; widthPx: number};

/** How far the ink of an end at point p (a stroke point), leaving in direction dir, stops short of the outline. */
function endWhite(outline: Point[], pen: Pen, p: Point, dir: Point): {white: number; reach: number} {
  const c = clearanceAt(outline, middleOf(p));
  const reach = endReach(pen.shape, pen.widthPx, dir, c.away);
  return {white: c.clearance - reach, reach};
}

/**
 * The new end of a piece cut between kept point k and dropped point d. `inward` is +1 for a head (the piece goes on to
 * higher numbers) and -1 for a tail; `limit` is the last point the end may give up. Kept points are given up until one lies
 * far enough in for the end's reach; the new point goes on the stroke where its ink just stops at the border, then moves
 * to a whole pixel whose ink still stops short. Its last stretch is at least MIN_LAST_STRETCH_PX long, and points are given
 * up, up to MAX_LAST_STRETCH_PX, until it leans at most MAX_LEAN_DEG from the stroke. Null when the stretch is too short.
 */
function placeEnd(points: Point[], outline: Point[], pen: Pen, k0: number, d0: number, inward: 1 | -1, limit: number, at: 'head' | 'tail'): CutEnd | null {
  let k = k0;
  let d = d0;
  const before = (i: number) => (inward > 0 ? i <= limit : i >= limit);
  let dir = directionAt(points, k, d);
  while (endWhite(outline, pen, points[k], dir).white < 0) {
    d = k;
    k += inward;
    if (!before(k)) {
      return null;
    }
    dir = directionAt(points, k, d);
  }
  // The point on the stretch from k to d where the ink just reaches the border, found by halving.
  const a = middleOf(points[k]);
  const b = middleOf(points[d]);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const t = (lo + hi) / 2;
    const p = {x: a.x + t * (b.x - a.x) - 0.5, y: a.y + t * (b.y - a.y) - 0.5};
    if (endWhite(outline, pen, p, dir).white >= 0) {
      lo = t;
    } else {
      hi = t;
    }
  }
  const exact = {x: points[k].x + lo * (points[d].x - points[k].x), y: points[k].y + lo * (points[d].y - points[k].y)};
  let fallback: (CutEnd & {lean: number}) | null = null;
  for (let kept = k; before(kept); kept += inward) {
    const from = points[kept];
    const stretch = len(sub(exact, from));
    if (stretch < MIN_LAST_STRETCH_PX - 2) {
      continue;
    }
    if (fallback !== null && stretch > MAX_LAST_STRETCH_PX) {
      break;
    }
    let best: (CutEnd & {lean: number; off: number}) | null = null;
    for (let x = Math.floor(exact.x) - 2; x <= Math.ceil(exact.x) + 2; x++) {
      for (let y = Math.floor(exact.y) - 2; y <= Math.ceil(exact.y) + 2; y++) {
        const p = {x, y};
        const off = len(sub(p, exact));
        const last = len(sub(p, from));
        if (off > 2 || last < MIN_LAST_STRETCH_PX) {
          continue;
        }
        const seg = unit(sub(p, from));
        const fit = endWhite(outline, pen, p, seg);
        if (fit.white < 0) {
          continue;
        }
        const ab = sub(points[d], points[k]);
        const l2 = dot(ab, ab);
        const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, dot(sub(p, points[k]), ab) / l2));
        const cand = {at, point: p, near: k, from: d, t, kept, reach: fit.reach, white: fit.white, lean: degreesBetween(seg, dir), off};
        const okC = cand.lean <= MAX_LEAN_DEG;
        const okB = best !== null && best.lean <= MAX_LEAN_DEG;
        const better =
          best === null ||
          (okC !== okB ? okC : okC ? cand.white < best.white - 1e-9 || (Math.abs(cand.white - best.white) <= 1e-9 && cand.off < best.off) : cand.lean < best.lean - 1e-9);
        if (better) {
          best = cand;
        }
      }
    }
    if (best === null) {
      continue;
    }
    if (best.lean <= MAX_LEAN_DEG) {
      return endOf(best);
    }
    if (fallback === null || best.lean < fallback.lean) {
      fallback = best;
    }
  }
  if (fallback === null) {
    return null;
  }
  return endOf(fallback);
}

/** A placed end without the working figures of its search. */
function endOf(e: CutEnd): CutEnd {
  return {at: e.at, point: e.point, near: e.near, from: e.from, t: e.t, kept: e.kept, reach: e.reach, white: e.white};
}

function pathLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += len(sub(points[i], points[i - 1]));
  }
  return total;
}

/**
 * Where a stroke's points fall against the panels, and the pieces it is cut into. A point belongs to a panel when its ink
 * stays inside it (half the drawn width in; at the stroke's own two ends, the end's reach). Each run of points in one
 * panel is a piece, so a stroke that crosses a gap becomes one piece on each side, and one that leaves a panel and comes
 * back becomes two pieces in it. At each cut the new end is placed by `placeEnd`. A piece shorter than its reach is dropped.
 * 'whole' when every point lies in one panel.
 */
export function cutStroke(points: Point[], penType: unknown, thickness: number, panels: CleanPanel[]): StrokeCut {
  const {shape, widthPx} = penReach(penType, thickness);
  const pen: Pen = {shape, widthPx};
  const n = points.length;
  const owner = points.map((p, i) => {
    const endDir = n < 2 ? null : i === 0 ? directionAt(points, 1, 0) : i === n - 1 ? directionAt(points, n - 2, n - 1) : null;
    return panels.findIndex(pl => (endDir ? endWhite(pl.outline, pen, p, endDir).white : clearanceAt(pl.outline, middleOf(p)).clearance - widthPx / 2) >= 0);
  });
  if (n > 0 && owner[0] >= 0 && owner.every(o => o === owner[0])) {
    return {kind: 'whole', panel: owner[0]};
  }
  const pieces: PieceShape[] = [];
  const dropped: DroppedStretch[] = [];
  let i = 0;
  while (i < n) {
    const panel = owner[i];
    if (panel < 0) {
      i += 1;
      continue;
    }
    let end = i + 1;
    while (end < n && owner[end] === panel) {
      end += 1;
    }
    const outline = panels[panel].outline;
    let first = i;
    let last = end - 1;
    const head = i > 0 ? placeEnd(points, outline, pen, i, i - 1, 1, last, 'head') : null;
    if (i > 0 && head === null) {
      dropped.push({panel, start: i, end, why: 'too-short'});
      i = end;
      continue;
    }
    first = head ? head.kept : first;
    const tail = end < n ? placeEnd(points, outline, pen, last, end, -1, first, 'tail') : null;
    if (end < n && tail === null) {
      dropped.push({panel, start: i, end, why: 'too-short'});
      i = end;
      continue;
    }
    last = tail ? tail.kept : last;
    const path = [...(head ? [head.point] : []), ...points.slice(first, last + 1), ...(tail ? [tail.point] : [])];
    const length = pathLength(path);
    const reach = Math.max(widthPx / 2, ...[head, tail].filter((e): e is CutEnd => e !== null).map(e => e.reach));
    if (first > last || length < reach) {
      dropped.push({panel, start: i, end, why: first > last ? 'too-short' : 'shorter-than-reach'});
      i = end;
      continue;
    }
    pieces.push({panel, start: first, end: last + 1, head, tail, points: path, length, reach});
    i = end;
  }
  return {kind: 'cut', pieces, dropped};
}

// ---- The lists of a piece -------------------------------------------------------------------------------------------

/** A stroke's lists other than its points, by their SDK names (`pressures`, `flagDraw`, `markPenDirection`, ...). */
export type StrokeLists = Record<string, unknown[] | null | undefined>;

/** The outline list. It is never cut: a cut stroke keeps it as read (REF-0004). */
export const OUTLINE_LIST = 'contoursSrc';

/** The box of a list of points, or null when it is empty. */
export function boxOfPoints(points: Point[]): Rect | null {
  if (points.length === 0) {
    return null;
  }
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
}

/**
 * A stroke's `recognizeResult` with its box set to the box of the new points. The Supernote keeps the box a plugin sends and
 * does not fit it to the points itself (REF-0004). Its other fields stay as read.
 */
export function withBox(recognizeResult: unknown, box: Rect): Record<string, unknown> {
  const base = typeof recognizeResult === 'object' && recognizeResult !== null ? (recognizeResult as Record<string, unknown>) : {};
  return {...base, up_left_point_x: box.left, up_left_point_y: box.top, down_right_point_x: box.right, down_right_point_y: box.bottom};
}

/**
 * The lists of one piece. A list as long as the points is cut the same way: the piece's old entries, and for each new end
 * point one more entry. That entry is the kept point's, except that a pressure is taken between the kept point's and the
 * dropped point's, and an entry with its own `x` and `y` (as in `recognPoints`) gets the new point's. A list of another length
 * is left as read and named in `asRead`; contoursSrc always is.
 */
export function pieceLists(lists: StrokeLists, count: number, piece: PieceShape): {lists: Record<string, unknown[]>; asRead: string[]} {
  const out: Record<string, unknown[]> = {};
  const asRead: string[] = [];
  for (const [name, read] of Object.entries(lists)) {
    if (name === OUTLINE_LIST || !Array.isArray(read) || read.length !== count) {
      asRead.push(name);
      continue;
    }
    const kept = read.slice(piece.start, piece.end);
    const extra = (e: CutEnd): unknown => {
      const base = read[e.near];
      const beyond = read[e.from];
      if (name === 'pressures' && typeof base === 'number' && typeof beyond === 'number') {
        return Math.round(base + e.t * (beyond - base));
      }
      const own = read[e.kept];
      if (typeof own === 'object' && own !== null && 'x' in own && 'y' in own) {
        return {...(own as Record<string, unknown>), x: e.point.x, y: e.point.y};
      }
      return own;
    };
    if (piece.head) {
      kept.unshift(extra(piece.head));
    }
    if (piece.tail) {
      kept.push(extra(piece.tail));
    }
    out[name] = kept;
  }
  return {lists: out, asRead};
}

// ---- The plan of a clean-up -----------------------------------------------------------------------------------------

/** What happens to a stroke across a border: cut at the border (the start value) or deleted whole. */
export type AcrossBorder = 'cut' | 'remove';

/** The settings of a clean-up: the layers it cleans, and what happens to a stroke across a border. */
export type CleanUpSettings = {layerIds: number[]; across: AcrossBorder};

/** The part of a device element the clean-up reads, beside what Clear reads. */
export type CleanElement = RawElement & {thickness?: number; stroke?: {penColor?: number; penType?: number} | null; recognizeResult?: unknown};

/**
 * One element of the page as read. `points` are a stroke's points (null when they could not be read; empty for a stroke the
 * user partly erased). `lists` are its other lists, by their SDK names; `contours` is its outline, `contoursSrc`.
 */
export type CleanRead = {el: CleanElement; points: Point[] | null; lists?: StrokeLists; contours?: Point[][] | null};

/** Why a stroke is left as it is. */
export type LeaveReason =
  /** On a layer the clean-up does not clean, or the template. */
  | 'layer'
  /** A picture, a text box, a heading or link itself, or anything else that is not a stroke. */
  | 'not-a-stroke'
  /** A straight line or shape. It may be a panel border the user drew with Smart Straight Line. */
  | 'line-or-shape'
  /** One of this plugin's lines or white marks. */
  | 'own'
  | 'white'
  /** A stroke of a heading or a link. */
  | 'heading'
  /** A stroke the user partly erased that reaches into a panel (RISK-0006). */
  | 'partly-erased'
  /** No number, layer, points or width to work with. */
  | 'unreadable'
  /** Wholly inside one panel. */
  | 'inside';

/** A piece of a cut stroke as it is written: its points, its other lists, and the box for its `recognizeResult`. */
export type CutPiece = {
  panel: number;
  points: Point[];
  /** Every list as long as the old points, cut the same way. */
  lists: Record<string, unknown[]>;
  /** The lists of another length, contoursSrc among them: left as read. A new stroke gets them as read. */
  asRead: string[];
  box: Rect;
  recognizeResult: Record<string, unknown>;
};

/**
 * What happens to one element. 'cut': the first piece takes the stroke's place (its lists shortened), and each further
 * piece is a new stroke with the old one's pen, colour, width and layer.
 */
export type StrokeAction =
  | {action: 'leave'; why: LeaveReason}
  | {action: 'delete'; why: 'outside' | 'across' | 'nothing-inside' | 'partly-erased-outside'}
  | {action: 'cut'; pieces: CutPiece[]; marker: boolean};

/** The plan for one element read, by its place in the list read, its number on the page and its layer. */
export type StrokePlan = StrokeAction & {index: number; num: number | null; layerId: number | null};

export type CleanUpCounts = {
  /** Strokes deleted whole, partly erased ones among them. */
  deleted: number;
  /** Strokes cut, and the pieces they became. */
  cut: number;
  pieces: number;
  markerCut: number;
  partlyErasedLeft: number;
  partlyErasedDeleted: number;
  unreadable: number;
};

export type CleanUpPlan = {
  /** One entry for each element read, in the same order. */
  strokes: StrokePlan[];
  /** The page numbers of the strokes deleted whole, ascending. */
  deletes: number[];
  counts: CleanUpCounts;
  /** The sentences of the message; empty when there is nothing to say. */
  message: string[];
};

/** A partly erased stroke: a stroke whose points list is empty while its outline is not (RISK-0006). */
export function isPartlyErased(read: CleanRead): boolean {
  return read.el?.type === TYPE_STROKE && Array.isArray(read.points) && read.points.length === 0 && Array.isArray(read.contours) && read.contours.some(c => Array.isArray(c) && c.length >= 3);
}

/**
 * How close to a panel's inside a partly erased stroke's outline may come and still count as wholly outside, in pixels.
 * The outline is the edge of the ink, so 1 px keeps a stroke that touches the inside.
 */
export const OUTLINE_KEEP_PX = 1;

/** True when no part of the outline (its contours) reaches into any panel, nor holds a panel's corner. */
function outlineOutside(contours: Point[][], panels: CleanPanel[]): boolean {
  const polygons = contours.filter(c => Array.isArray(c) && c.length >= 3);
  return polygons.every(c => {
    const item: Item = {num: 0, layerId: 0, kind: 'polygon', own: false, white: false, heading: false, points: c, ellipse: null};
    return panels.every(pl => {
      const area: PanelArea = {inside: p => clearanceAt(pl.outline, p).clearance > -OUTLINE_KEEP_PX, near: () => false};
      return whereIs(item, area) === 'outside' && !pl.outline.some(corner => insideOutline(c, corner));
    });
  });
}

/** The area of a panel as Clear's `whereIs` reads it: inside is past the inner edge; near is where the ink stays inside. */
function areaFor(panel: CleanPanel, widthPx: number): PanelArea {
  return {
    inside: p => clearanceAt(panel.outline, middleOf(p)).clearance > 0,
    near: p => clearanceAt(panel.outline, middleOf(p)).clearance >= widthPx / 2,
  };
}

/**
 * The plan of a clean-up. Strokes on the cleaned layers are sorted against every panel as Clear sorts them against one
 * (`protectionOf` and `whereIs` in clear.ts). Wholly inside a panel: left. Wholly outside every panel: deleted. Across a
 * border: cut at the border's inner edge (`cutStroke`), or deleted whole when `across` is 'remove'. A cut that leaves no piece
 * deletes the stroke. A stroke the user partly erased is never cut: deleted when wholly outside, else left and counted.
 * This plugin's lines and white marks, white strokes, the strokes of headings and links, straight lines and shapes,
 * pictures and text are never touched. With no panel at all nothing changes.
 */
export function planCleanUp(reads: CleanRead[], panels: CleanPanel[], settings: CleanUpSettings): CleanUpPlan {
  const headings = headingNumbers(reads.map(r => r.el));
  const counts: CleanUpCounts = {deleted: 0, cut: 0, pieces: 0, markerCut: 0, partlyErasedLeft: 0, partlyErasedDeleted: 0, unreadable: 0};
  const strokes = reads.map((read, index): StrokePlan => {
    const el = read.el ?? {};
    const num = typeof el.numInPage === 'number' ? el.numInPage : null;
    const layerId = typeof el.layerNum === 'number' ? el.layerNum : null;
    const plan = (a: StrokeAction): StrokePlan => ({...a, index, num, layerId});
    if (layerId === null || layerId === BACKGROUND_LAYER_ID || !settings.layerIds.includes(layerId)) {
      return plan({action: 'leave', why: layerId === null && el.type === TYPE_STROKE ? 'unreadable' : 'layer'});
    }
    const item = toItem(el, read.points, headings);
    const why = protectionOf(item);
    if (why === 'other') {
      return plan({action: 'leave', why: 'not-a-stroke'});
    }
    if (why === 'panel') {
      return plan({action: 'leave', why: 'own'});
    }
    if (why === 'white' || why === 'heading') {
      return plan({action: 'leave', why});
    }
    if (el.type === TYPE_GEO || item.kind !== 'stroke') {
      return plan({action: 'leave', why: 'line-or-shape'});
    }
    if (num !== null && isPartlyErased(read)) {
      if (panels.length > 0 && outlineOutside(read.contours as Point[][], panels)) {
        counts.deleted += 1;
        counts.partlyErasedDeleted += 1;
        return plan({action: 'delete', why: 'partly-erased-outside'});
      }
      counts.partlyErasedLeft += 1;
      return plan({action: 'leave', why: 'partly-erased'});
    }
    const thickness = el.thickness;
    if (why === 'unreadable' || typeof thickness !== 'number' || !(thickness > 0)) {
      counts.unreadable += 1;
      return plan({action: 'leave', why: 'unreadable'});
    }
    if (panels.length === 0) {
      return plan({action: 'leave', why: 'inside'});
    }
    const widthPx = thickness / PEN_UNITS_PER_PX;
    const wheres = panels.map(pl => whereIs(item, areaFor(pl, widthPx)));
    if (wheres.includes('inside')) {
      return plan({action: 'leave', why: 'inside'});
    }
    if (wheres.every(w => w === 'outside')) {
      counts.deleted += 1;
      return plan({action: 'delete', why: 'outside'});
    }
    if (settings.across === 'remove') {
      counts.deleted += 1;
      return plan({action: 'delete', why: 'across'});
    }
    const points = item.points;
    const penType = el.stroke?.penType;
    const cut = cutStroke(points, penType, thickness, panels);
    if (cut.kind === 'whole') {
      return plan({action: 'leave', why: 'inside'});
    }
    if (cut.pieces.length === 0) {
      counts.deleted += 1;
      return plan({action: 'delete', why: 'nothing-inside'});
    }
    const pieces = cut.pieces.map((p): CutPiece => {
      const {lists, asRead} = pieceLists(read.lists ?? {}, points.length, p);
      const box = boxOfPoints(p.points) as Rect;
      return {panel: p.panel, points: p.points, lists, asRead, box, recognizeResult: withBox(el.recognizeResult, box)};
    });
    const marker = penType === MARKER_PEN_TYPE;
    counts.cut += 1;
    counts.pieces += pieces.length;
    counts.markerCut += marker ? 1 : 0;
    return plan({action: 'cut', pieces, marker});
  });
  const deletes = [...new Set(strokes.filter(s => s.action === 'delete' && s.num !== null).map(s => s.num as number))].sort((a, b) => a - b);
  return {strokes, deletes, counts, message: cleanUpMessage(counts, panels.length > 0)};
}

// ---- The message ----------------------------------------------------------------------------------------------------

export const MARKER_ENDS_MESSAGE = 'Marker ends may be uneven where they were cut.';
export const NO_PANELS_MESSAGE = 'No panels were found on this page, so nothing was cleaned up.';
/** For the press: the page changed between the plan and the change, so nothing was changed. */
export const PAGE_CHANGED_MESSAGE = 'The page changed while cleaning up. Nothing was changed.';

/** "3 strokes you partly erased were left as they are." */
export function partlyErasedLine(n: number): string {
  return n === 1 ? '1 stroke you partly erased was left as it is.' : n + ' strokes you partly erased were left as they are.';
}

/** "2 strokes could not be read and were left as they are." */
export function unreadableLine(n: number): string {
  return n === 1 ? '1 stroke could not be read and was left as it is.' : n + ' strokes could not be read and were left as they are.';
}

/** The sentences of the message, one per thing to say; none when there is nothing to say. */
export function cleanUpMessage(counts: CleanUpCounts, panelsFound: boolean): string[] {
  if (!panelsFound) {
    return [NO_PANELS_MESSAGE];
  }
  return [
    counts.partlyErasedLeft > 0 ? partlyErasedLine(counts.partlyErasedLeft) : '',
    counts.unreadable > 0 ? unreadableLine(counts.unreadable) : '',
    counts.markerCut > 0 ? MARKER_ENDS_MESSAGE : '',
  ].filter(Boolean);
}
