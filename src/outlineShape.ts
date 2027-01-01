/**
 * A panel as its outline (TASK-0199): the corners where the middle lines of its borders meet, and what each border is. The
 * plan is a list of such panels, and every change is worked out on their corners, with no cells and no pixels. This file
 * holds the types and the plain geometry; no device calls.
 *
 * Coordinates are continuous page pixels, as in `draw-panels.ts`: pixel (x, y) covers x to x + 1. A line of this plugin at
 * place `at` and W pixels wide has its middle at `at + penShift(W)`.
 * @format
 */
import {penUnits} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {Margins, SplitDirection} from './layouts';
import {penShift} from './panel-picture';
import {PEN_UNITS_PER_PX} from './pixels';

/** Whether a side has its border: 'off' after Border off, 'edge' for a side at the edge of the page. */
export type SideState = 'drawn' | 'off' | 'edge';
/** Who drew a border that has not been changed since the page was read: 'own' for a line of this plugin and every new border. */
export type DrawnBy = 'template' | 'user' | 'own';
/**
 * One side of a panel. `units` and `penColor` are the border's width and colour, kept while the border is off. `request` is
 * the request whose line the border is, left out for a border of the page.
 */
export type OutlineSide = {state: SideState; units: number; penColor: number; by: DrawnBy; request?: number};

/**
 * A panel. `corners` run clockwise from the top left one, and `sides[i]` runs from `corners[i]` to the next. With four corners the
 * sides are top, right, bottom and left. `id` names the panel for the requests after it: "p3" on the page as read, else
 * the request that made it. `ink` is there for a panel whose border could not be told as straight lines: it is never cut,
 * moved or merged, and `ink` is its inside. `area` marks the area inside the margins, the one place of a page without panels, and `open` an
 * empty place beside other panels that was found at the opening and never was a panel of this plugin.
 */
export type Outline = {id: string; corners: Point[]; sides: OutlineSide[]; ink?: Rect[]; area?: true; open?: true};

/** A border line that is a side of no panel, such as one in the margin. */
export type LooseLine = {a: Point; b: Point; units: number; penColor: number; by: DrawnBy};

/** The page as the plan starts from it: the panels in reading order and the lines that belong to none. */
export type OutlinePage = {size: Size; margin: Margins; panels: Outline[]; loose: LooseLine[]};

/** One side of one panel, by the panel's name and the number of the side. */
export type SideRef = {panel: string; side: number};

/** A line through two points, carried on both ways. */
export type Through = [Point, Point];

/** The four sides of a panel with four corners, by their number. */
export const [TOP, RIGHT, BOTTOM, LEFT] = [0, 1, 2, 3];

/** The width of a border on the page in whole pixels; 0 for a side without one. */
export const widthOf = (s: OutlineSide): number => (s.state === 'drawn' ? Math.max(1, Math.round(s.units / PEN_UNITS_PER_PX)) : 0);
/** The pen units of a width in pixels. */
export const unitsOf = (px: number): number => penUnits(Math.max(1, Math.round(px)));
/** The middle nearest `v` of a border this wide that covers whole pixels. */
export function onPixels(v: number, units: number): number {
  const shift = penShift(Math.max(1, Math.round(units / PEN_UNITS_PER_PX)));
  return Math.round(v - shift) + shift;
}

/** The place of a point across a line that runs this way, and along it: x and y for an upright line ('sideBySide'). */
export const acrossOf = (d: SplitDirection, p: Point): number => (d === 'sideBySide' ? p.x : p.y);
export const alongOf = (d: SplitDirection, p: Point): number => (d === 'sideBySide' ? p.y : p.x);
export const pointAt = (d: SplitDirection, across: number, along: number): Point => (d === 'sideBySide' ? {x: across, y: along} : {x: along, y: across});
/** A point moved across a line that runs this way. */
export const shifted = (d: SplitDirection, p: Point, by: number): Point => (d === 'sideBySide' ? {x: p.x + by, y: p.y} : {x: p.x, y: p.y + by});

/** Which way a line through two points runs: more up and down ('sideBySide') or more from left to right. */
export const directionOf = ([a, b]: Through): SplitDirection => (Math.abs(b.y - a.y) > Math.abs(b.x - a.x) ? 'sideBySide' : 'stacked');

/** The place across a line at a place along it. */
export function acrossAt(d: SplitDirection, [a, b]: Through, along: number): number {
  const length = alongOf(d, b) - alongOf(d, a);
  return length === 0 ? acrossOf(d, a) : acrossOf(d, a) + ((acrossOf(d, b) - acrossOf(d, a)) * (along - alongOf(d, a))) / length;
}

/** The two ends of a side, clockwise. */
export const sideOf = (o: Outline, i: number): Through => [o.corners[i], o.corners[(i + 1) % o.corners.length]];

/** Where two lines meet, or null when they run the same way. */
export function meet([a, b]: Through, [c, d]: Through): Point | null {
  const [dx, dy, ex, ey] = [b.x - a.x, b.y - a.y, d.x - c.x, d.y - c.y];
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < 1e-9 * Math.hypot(dx, dy) * Math.hypot(ex, ey) || det === 0) {
    return null;
  }
  const t = ((c.x - a.x) * ey - (c.y - a.y) * ex) / det;
  return {x: a.x + dx * t, y: a.y + dy * t};
}

export const lengthOf = ([a, b]: Through): number => Math.hypot(b.x - a.x, b.y - a.y);

/** The area inside corners that run clockwise. */
export function areaOf(corners: Point[]): number {
  return corners.reduce((sum, p, i) => {
    const q = corners[(i + 1) % corners.length];
    return sum + (p.x * q.y - q.x * p.y) / 2;
  }, 0);
}

export function boundsOf(corners: Point[]): Rect {
  const [xs, ys] = [corners.map(p => p.x), corners.map(p => p.y)];
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
}

/** True when a point lies inside these corners. */
export function inside(corners: Point[], p: Point): boolean {
  let odd = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [a, b] = [corners[i], corners[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      odd = !odd;
    }
  }
  return odd;
}

/** How far a point lies from a stretch of line. */
export function distanceTo(line: Through, p: Point): number {
  // No array patterns here: this runs tens of thousands of times when a page is read, and the build turns each into a call.
  const a = line[0];
  const b = line[1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** True for a point inside a panel and not on its border. */
export const inPanel = (o: Outline, p: Point): boolean => (o.ink ? o.ink.some(r => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom) : inside(o.corners, p) && o.sides.every((s, i) => distanceTo(sideOf(o, i), p) > widthOf(s) / 2));

/** The stretches of a line that lie inside these corners, as shares of the line from a to b, low to high. */
export function stretchesInside(corners: Point[], [a, b]: Through): [number, number][] {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const cuts = [0, 1];
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % corners.length];
    const det = dx * (d.y - c.y) - dy * (d.x - c.x);
    if (Math.abs(det) > 1e-9) {
      const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / det;
      const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / det;
      if (t > 0 && t < 1 && u >= -1e-9 && u <= 1 + 1e-9) {
        cuts.push(t);
      }
    }
  });
  cuts.sort((p, q) => p - q);
  const out: [number, number][] = [];
  for (let i = 1; i < cuts.length; i++) {
    const mid = (cuts[i - 1] + cuts[i]) / 2;
    if (cuts[i] - cuts[i - 1] > 1e-9 && inside(corners, {x: a.x + dx * mid, y: a.y + dy * mid})) {
      const last = out[out.length - 1];
      if (last && cuts[i - 1] - last[1] < 1e-9) {
        last[1] = cuts[i];
      } else {
        out.push([cuts[i - 1], cuts[i]]);
      }
    }
  }
  return out;
}

/** A panel with some of its sides on other lines: each corner lies where its two sides meet now. Null when two of them no longer meet. */
export function withSides(o: Outline, lines: Map<number, Through>, sides: OutlineSide[] = o.sides): Outline | null {
  const n = o.corners.length;
  const lineAt = (i: number): Through => lines.get(i) ?? sideOf(o, i);
  const corners: Point[] = [];
  for (let i = 0; i < n; i++) {
    const before = (i + n - 1) % n;
    if (!lines.has(i) && !lines.has(before)) {
      corners.push(o.corners[i]);
      continue;
    }
    const p = meet(lineAt(before), lineAt(i));
    if (!p) {
      return null;
    }
    corners.push(p);
  }
  return {...o, corners, sides};
}

/** True when each side still runs the way it ran and is at least `least` px long, its own length or, with `free`, between the borders at its ends. */
export function keepsShape(was: Outline, now: Outline, least: number, free: boolean): boolean {
  const n = now.corners.length;
  return now.sides.every((_s, i) => {
    const [[a, b], [c, d]] = [sideOf(was, i), sideOf(now, i)];
    const length = lengthOf([c, d]);
    const dot = (b.x - a.x) * (d.x - c.x) + (b.y - a.y) * (d.y - c.y);
    if (dot <= 0) {
      return false;
    }
    const same = Math.abs(length - lengthOf([a, b])) < 0.01;
    const borders = free ? (widthOf(now.sides[(i + n - 1) % n]) + widthOf(now.sides[(i + 1) % n])) / 2 : 0;
    return same || length - borders >= least - 1e-6;
  });
}

/** How far a corner may lie from the straight line through its neighbours and be no corner, in page pixels. */
const FLAT_PX = 2;

/**
 * An outline without the corners that are none: two at one place, and one on the straight line between its neighbours. Of two sides that
 * become one, the longer gives the border. The corners start at the top left one again.
 */
export function tidied(corners: Point[], sides: OutlineSide[]): {corners: Point[]; sides: OutlineSide[]} {
  const [cs, ss] = [[...corners], [...sides]];
  const lengthAt = (i: number) => lengthOf([cs[i], cs[(i + 1) % cs.length]]);
  for (let i = 0; i < cs.length && cs.length > 3; ) {
    const n = cs.length;
    const [before, after] = [(i + n - 1) % n, (i + 1) % n];
    if (lengthAt(before) < FLAT_PX) {
      // Two corners at one place: the short side between them goes.
      cs.splice(i, 1);
      ss.splice(before, 1);
      i = 0;
    } else if (distanceTo([cs[before], cs[after]], cs[i]) < FLAT_PX && lengthAt(i) >= FLAT_PX) {
      const keep = lengthAt(before) >= lengthAt(i) ? ss[before] : ss[i];
      ss[before] = keep;
      cs.splice(i, 1);
      ss.splice(i, 1);
      i = 0;
    } else {
      i++;
    }
  }
  const box = boundsOf(cs);
  const start = cs.reduce((best, p, i) => (p.x - box.left + p.y - box.top < cs[best].x - box.left + cs[best].y - box.top - 1e-6 ? i : best), 0);
  const turn = <T>(list: T[]) => [...list.slice(start), ...list.slice(0, start)];
  return {corners: turn(cs), sides: turn(ss)};
}

/** The rectangle of a panel with four level and upright sides, or null for any other panel. */
export function rectOf(o: Outline): Rect | null {
  const [a, b, c, d] = o.corners;
  const level = (p: Point, q: Point) => Math.abs(p.y - q.y) < 0.6;
  const upright = (p: Point, q: Point) => Math.abs(p.x - q.x) < 0.6;
  return o.corners.length === 4 && level(a, b) && upright(b, c) && level(c, d) && upright(d, a) ? {left: (a.x + d.x) / 2, top: (a.y + b.y) / 2, right: (b.x + c.x) / 2, bottom: (c.y + d.y) / 2} : null;
}

export const cornersOf = ({left, top, right, bottom}: Rect): Point[] => [{x: left, y: top}, {x: right, y: top}, {x: right, y: bottom}, {x: left, y: bottom}];

/** True for an empty place: a panel without all of its borders. */
export const isSpot = (o: Outline): boolean => o.sides.some(s => s.state === 'off');
