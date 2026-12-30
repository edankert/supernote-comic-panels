/**
 * The border lines that "Layer on top" puts over every border of the page that is not yet one of this plugin's lines on the
 * panel layer (TASK-0126): a border of the template or of the user's own straight lines. Each has the place, width and
 * colour of the border it lies on. Pure geometry, no device calls.
 */
import {continuation, endAtPixel, linePixels, type BorderCut} from './edits';
import type {Point} from './geometry';
import type {InkPixels} from './inkPixels';
import {BORDER_PEN_COLOR, isOwnMark, isShapeMark, isGapPart, isWhiteMarkPart, readTag, WHITE_PEN} from './plan';
import {PEN_UNITS_PER_PX, TEMPLATE_WALL_MIN_THICKNESS_PX} from './pixels';
import {offsetPoly, type GapPanel} from './whiteGaps';

/** A side of a panel as measured: a border on the middle of which the line lies, from one corner to the other. */
export type BorderSide = {
  a: Point;
  b: Point;
  widthPx: number;
  /** True when the width and place are known to the pixel. */
  exact: boolean;
};

/** A line Draw adds over a border. */
export type CoverLine = {a: Point; b: Point; widthPx: number; units: number; penColor: number};

/** A straight line of the user's, with the colour of its pen. */
export type UserLine = {a: Point; b: Point; widthPx: number; penColor: number};

/** The pen colours this plugin has: black, dark grey and light grey. */
const PEN_COLOURS = [0, 157, 201];
export const nearestPenColour = (c: number): number => PEN_COLOURS.reduce((best, p) => (Math.abs(p - c) < Math.abs(best - c) ? p : best));

/** How far, in px, a slanted line may lie off a border measured on cells and still be on it. */
const SHORT_CELLS_PX = 4;

const isLevelLine = (l: {a: Point; b: Point}) => Math.abs(l.a.y - l.b.y) <= 1;
const isUprightLine = (l: {a: Point; b: Point}) => Math.abs(l.a.x - l.b.x) <= 1;

/** A level or upright side or line along one axis: the pixel row or column it lies on, and where it runs. */
type Run = {level: boolean; at: number; from: number; to: number; widthPx: number; penColor: number; exact: boolean};

const runOf = (l: {a: Point; b: Point}, widthPx: number, penColor: number, exact: boolean): Run | null => {
  const level = isLevelLine(l);
  if (!level && !isUprightLine(l)) {
    return null;
  }
  const p = level ? [l.a.x, l.b.x] : [l.a.y, l.b.y];
  return {level, at: Math.round(level ? (l.a.y + l.b.y) / 2 : (l.a.x + l.b.x) / 2), from: Math.min(...p), to: Math.max(...p), widthPx: Math.max(1, Math.round(widthPx)), penColor, exact};
};

const lineOfRun = (r: Run): CoverLine => {
  const at = (v: number) => (r.level ? {x: v, y: r.at} : {x: r.at, y: v});
  return {a: at(r.from), b: at(r.to), widthPx: r.widthPx, units: Math.round(r.widthPx * PEN_UNITS_PER_PX), penColor: r.penColor};
};

/** The colour of the user's line that lies along a level or upright run, black when there is none (a template border). */
function colourAlong(r: Run, users: UserLine[]): number {
  const [p, q] = linePixels(r.at, r.widthPx);
  for (const u of users) {
    const v = runOf(u, u.widthPx, u.penColor, true);
    if (v && v.level === r.level && v.to > r.from && v.from < r.to) {
      const [s, t] = linePixels(v.at, v.widthPx);
      if (s <= q && t >= p) {
        return nearestPenColour(u.penColor);
      }
    }
  }
  return BORDER_PEN_COLOR;
}

/**
 * The parts of a run that no line in `lines` lies on, as runs; parts shorter than the run is wide are dropped. A line lies
 * on the run when half of its width, or of the run's, is within the run's pixels: the line is then this border. The run is
 * often measured wider than the line, since the template's border or a line of the user's lies a few px beside it.
 */
function uncovered(r: Run, lines: Run[]): Run[] {
  const [first, last] = linePixels(r.at, r.widthPx);
  let parts: [number, number][] = [[r.from, r.to]];
  for (const l of lines) {
    if (l.level !== r.level) {
      continue;
    }
    const [s, t] = linePixels(l.at, l.widthPx);
    if (Math.min(t, last) - Math.max(s, first) + 1 < Math.min(l.widthPx, r.widthPx) / 2) {
      continue;
    }
    // Its round ends reach half its width past its points, and a corner is its neighbour's to cover.
    const reach = Math.max(l.widthPx, r.widthPx);
    parts = parts.flatMap(([a, b]): [number, number][] => {
      if (l.to + reach <= a || l.from - reach >= b) {
        return [[a, b]];
      }
      const out: [number, number][] = [];
      if (l.from - reach > a) {
        out.push([a, l.from]);
      }
      if (l.to + reach < b) {
        out.push([l.to, b]);
      }
      return out;
    });
  }
  return parts.filter(([a, b]) => b - a > r.widthPx).map(([a, b]) => ({...r, from: a, to: b}));
}

/** True when a slanted side lies wholly within one of the slanted lines. */
function slantCovered(side: BorderSide, lines: {a: Point; b: Point; widthPx: number}[]): boolean {
  return lines.some(l => {
    const dx = l.b.x - l.a.x;
    const dy = l.b.y - l.a.y;
    const length = Math.hypot(dx, dy);
    if (length === 0) {
      return false;
    }
    // Within half the wider of the two: the line is then on this border (`uncovered`).
    const room = Math.max(l.widthPx / 2, side.widthPx / 2, side.exact ? 2 : SHORT_CELLS_PX);
    return [side.a, side.b].every(p => {
      const off = Math.abs((p.x - l.a.x) * dy - (p.y - l.a.y) * dx) / length;
      const along = ((p.x - l.a.x) * dx + (p.y - l.a.y) * dy) / length;
      return off <= room && along >= -l.widthPx - 4 && along <= length + l.widthPx + 4;
    });
  });
}

/**
 * Joins runs on one row or column, of one width and colour, that overlap or touch, or that the old border runs on between
 * (`dark`): the panels share a straight border there, so one line covers both.
 */
function joinRuns(runs: Run[], dark: (x: number, y: number) => boolean): Run[] {
  const sorted = [...runs].sort((p, q) => Number(p.level) - Number(q.level) || p.at - q.at || p.widthPx - q.widthPx || p.penColor - q.penColor || p.from - q.from);
  const out: Run[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && last.level === r.level && last.at === r.at && last.widthPx === r.widthPx && last.penColor === r.penColor) {
      let joins = r.from <= last.to + 1;
      if (!joins) {
        joins = true;
        for (let v = Math.ceil(last.to); v <= r.from && joins; v++) {
          joins = r.level ? dark(v, r.at) : dark(r.at, v);
        }
      }
      if (joins) {
        out[out.length - 1] = {...last, to: Math.max(last.to, r.to)};
        continue;
      }
    }
    out.push(r);
  }
  return out;
}

/** Whether a point is inside one of the panels, its borders counted: outside them all, Draw lays white (TASK-0121). */
function inPanels(panels: GapPanel[]): (p: Point) => boolean {
  const polys = panels.map(p => offsetPoly(p.corners, p.widths.map(w => w / 2 + 1)));
  // The corners run clockwise, so a point inside lies on the same side of every side.
  return p => polys.some(poly => poly.every((a, i) => {
    const b = poly[(i + 1) % poly.length];
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= 0;
  }));
}

/**
 * The lines Draw adds: every side that no line of `own` (this plugin's black lines on the panel layer, those that stay and
 * the planned ones) covers, level and upright sides joined where the border runs on. A side that a line covers in part gets
 * a line over the rest. With the `panels` of the Draw, the template's ink between them does not join two sides: the same
 * Draw covers that ink in white, so a line along it would run over the new gap (TASK-0146).
 */
export function coverLines(sides: BorderSide[], own: {a: Point; b: Point; widthPx: number}[], users: UserLine[], ink: InkPixels | null | undefined, panels?: GapPanel[]): CoverLine[] {
  const ownRuns = own.map(l => runOf(l, l.widthPx, 0, true)).filter((r): r is Run => r !== null);
  const slantedOwn = own.filter(l => !isLevelLine(l) && !isUprightLine(l));
  // With no panels no white is laid, so all the ink stays.
  const inside = panels?.length ? inPanels(panels) : null;
  const dark = (x: number, y: number) =>
    (!!ink?.ink(x, y) && (!inside || inside({x, y}))) ||
    users.some(u => {
      const r = runOf(u, u.widthPx, u.penColor, true);
      if (!r) {
        return false;
      }
      const [p, q] = linePixels(r.at, r.widthPx);
      const [across, v] = r.level ? [y, x] : [x, y];
      return across >= p && across <= q && v >= r.from && v <= r.to;
    });
  const runs: Run[] = [];
  const slants: CoverLine[] = [];
  for (const side of sides) {
    const run = runOf(side, side.widthPx, 0, side.exact);
    if (run) {
      runs.push({...run, penColor: colourAlong(run, users)});
      continue;
    }
    if (slantCovered(side, [...slantedOwn, ...slants])) {
      continue;
    }
    const widthPx = Math.max(1, Math.round(side.widthPx));
    const user = users.find(u => slantCovered(side, [u]));
    slants.push({a: side.a, b: side.b, widthPx, units: Math.round(widthPx * PEN_UNITS_PER_PX), penColor: user ? nearestPenColour(user.penColor) : BORDER_PEN_COLOR});
  }
  const level = joinRuns(runs, dark).flatMap(r => uncovered(r, ownRuns)).map(lineOfRun);
  return [...level, ...slants];
}

/**
 * A level or upright side as a line: `cut` is the border it lies on and `low` and `high` the borders it meets at its ends,
 * where the line's round end reaches that border's outer edge. `from` and `to` are used where no border is met.
 */
export function flatSide(level: boolean, cut: BorderCut & {exact?: boolean}, from: number, to: number, low: BorderCut | null, high: BorderCut | null): BorderSide {
  const {at, widthPx} = continuation(cut);
  const end = (met: BorderCut | null, dir: -1 | 1, otherwise: number) => {
    if (!met || met.thickness <= 0) {
      return Math.round(otherwise);
    }
    const outer = dir < 0 ? Math.round(met.centre - met.thickness / 2) : Math.round(met.centre + met.thickness / 2) - 1;
    return endAtPixel(outer, widthPx, dir);
  };
  const [a, b] = [end(low, -1, from), end(high, 1, to)];
  return {a: level ? {x: a, y: at} : {x: at, y: a}, b: level ? {x: b, y: at} : {x: at, y: b}, widthPx, exact: !!cut.exact};
}

/** How far across a slanted side its ink is looked for past its measured width, and at how many places along it. */
const SLANT_SEARCH_PX = 6;
const SLANT_SAMPLES = 24;

/**
 * A slanted side of the template to the pixel: at places along it the ink across it is read, and the line takes the middle
 * and width of what most of them show. Left as measured with no ink or where too few places show ink.
 */
export function slantOnInk(side: BorderSide, ink: InkPixels | null | undefined): BorderSide {
  const dx = side.b.x - side.a.x;
  const dy = side.b.y - side.a.y;
  const length = Math.hypot(dx, dy);
  if (!ink || length === 0) {
    return side;
  }
  const n = {x: -dy / length, y: dx / length};
  const reach = side.widthPx / 2 + SLANT_SEARCH_PX;
  const found: [number, number][] = [];
  for (let i = 0; i < SLANT_SAMPLES; i++) {
    const t = 0.05 + (0.9 * (i + 0.5)) / SLANT_SAMPLES;
    const p = {x: side.a.x + dx * t, y: side.a.y + dy * t};
    // Pixel middles lie half a pixel on from the whole coordinates (`coversPixel`).
    const dark = (s: number) => ink.ink(Math.floor(p.x + n.x * s), Math.floor(p.y + n.y * s));
    let lo: number | null = null;
    let hi = 0;
    for (let s = -reach; s <= reach; s += 0.5) {
      if (dark(s)) {
        lo = lo ?? s;
        hi = s;
      } else if (lo !== null) {
        break;
      }
    }
    if (lo !== null && lo > -reach && hi < reach) {
      found.push([lo, hi + 0.5]);
    }
  }
  if (found.length < SLANT_SAMPLES / 3) {
    return side;
  }
  const median = (v: number[]) => v.sort((p, q) => p - q)[Math.floor(v.length / 2)];
  const lo = median(found.map(f => f[0]));
  const hi = median(found.map(f => f[1]));
  const shift = (lo + hi) / 2;
  // One px wider, since a slanted line ends on whole pixels.
  const widthPx = Math.round(hi - lo) + 1;
  const move = (p: Point) => ({x: Math.round(p.x + n.x * shift), y: Math.round(p.y + n.y * shift)});
  return {a: move(side.a), b: move(side.b), widthPx, exact: true};
}

/** The part of a page item this file reads. */
type Item = {userData?: unknown; layerNum?: unknown; status?: unknown; geometry?: {points?: Point[] | null; penWidth?: unknown; penColor?: unknown} | null};

const itemEnds = (el: Item): [Point, Point] | null => {
  const pts = el.geometry?.points;
  return Array.isArray(pts) && pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
};

/** This plugin's black border lines on this layer, those in `removed` left out. */
export function ownBlackLines(items: Item[], layerId: number, removed: ReadonlySet<string>): {a: Point; b: Point; widthPx: number}[] {
  return items.flatMap(el => {
    const tag = readTag(el.userData);
    const e = itemEnds(el);
    const units = el.geometry?.penWidth;
    if (el.layerNum !== layerId || !tag || !isOwnMark(tag.mark) || !e || typeof units !== 'number' || removed.has(el.userData as string)) {
      return [];
    }
    if (isShapeMark(el.userData) || isGapPart(tag.part) || isWhiteMarkPart(tag.part) || el.geometry?.penColor === WHITE_PEN) {
      return [];
    }
    return [{a: e[0], b: e[1], widthPx: units / PEN_UNITS_PER_PX}];
  });
}

/** The user's straight dark lines of two points that are wide enough to be a border, with their colour. */
export function userLinesOf(items: Item[]): UserLine[] {
  return items.flatMap(el => {
    const tag = readTag(el.userData);
    const e = itemEnds(el);
    const units = el.geometry?.penWidth;
    const colour = el.geometry?.penColor;
    if ((tag && isOwnMark(tag.mark)) || !e || el.geometry?.points?.length !== 2 || typeof units !== 'number' || typeof colour !== 'number' || colour === WHITE_PEN || units / PEN_UNITS_PER_PX < TEMPLATE_WALL_MIN_THICKNESS_PX) {
      return [];
    }
    return [{a: e[0], b: e[1], widthPx: units / PEN_UNITS_PER_PX, penColor: colour}];
  });
}
