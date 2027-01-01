/**
 * Cutting a panel's outline (TASK-0199): one line across it, or the lines of a Grid or a layout. The new borders lie on whole
 * pixels, and each piece takes the sides of the panel it touches. No device calls.
 * @format
 */
import {GAP_BORDER_ROOM_PX, MIN_PANEL_PX, newPanels, THINNEST_BORDER_PX, type EvenWay, type LineOptions} from './edits';
import {layoutById, type Gaps, type SplitDirection} from './layouts';
import {
  BOTTOM,
  LEFT,
  RIGHT,
  TOP,
  acrossOf,
  alongOf,
  cornersOf,
  inPanel,
  lengthOf,
  meet,
  onPixels,
  pointAt,
  rectOf,
  shifted,
  sideOf,
  stretchesInside,
  unitsOf,
  widthOf,
  type Outline,
  type OutlineSide,
  type Through,
} from './outlineShape';
import type {Point} from './geometry';
import {PEN_UNITS_PER_PX} from './pixels';
import {BORDER_PEN_COLOR} from './plan';

/** The pen units of new upright and level borders. */
export type NewUnits = {upright: number; level: number};

export const colourOf = (options: LineOptions): number => options.penColor ?? BORDER_PEN_COLOR;

/**
 * The width of the new borders in a panel. "Same as template" takes the thinner of the template's left and right borders for
 * an upright line and the thinner of its top and bottom borders for a level one, the other two when it has none there, then
 * the thinnest line of this plugin, and at last the width given.
 */
export function newUnits(o: Outline, options: LineOptions): NewUnits {
  if (!options.matchTemplate) {
    return {upright: options.units, level: options.units};
  }
  const thinnest = (sides: OutlineSide[]) => (sides.length ? Math.max(THINNEST_BORDER_PX, Math.min(...sides.map(widthOf))) : null);
  const drawn = (list: number[], by: OutlineSide['by']) => list.map(i => o.sides[i]).filter(s => s.state === 'drawn' && s.by === by);
  const upright = thinnest(drawn([LEFT, RIGHT], 'template'));
  const level = thinnest(drawn([TOP, BOTTOM], 'template'));
  const own = thinnest(drawn([TOP, RIGHT, BOTTOM, LEFT], 'own')) ?? Math.max(THINNEST_BORDER_PX, Math.round(options.units / PEN_UNITS_PER_PX));
  return {upright: unitsOf(upright ?? level ?? own), level: unitsOf(level ?? upright ?? own)};
}

/** True when two borders this wide would touch across the gap. A gap of 0 is one border both panels share. */
export const gapTooThin = (gap: number, units: number): boolean => gap !== 0 && gap < units / PEN_UNITS_PER_PX + GAP_BORDER_ROOM_PX;

/** A panel with its borders put back, in the width and colour chosen, where Border off took them; "Same as template" gives back the old widths. */
export function bordersBack(o: Outline, options: LineOptions): Outline {
  const sides = o.sides.map((s): OutlineSide => (s.state === 'off' ? {state: 'drawn', units: options.matchTemplate && !o.area ? s.units : options.units, penColor: colourOf(options), by: 'own', ...(s.request === undefined ? {} : {request: s.request})} : s));
  return {id: o.id, corners: o.corners, sides};
}

/** A line carried on far past the page both ways. */
export function acrossPage([a, b]: Through): Through {
  const k = 1e5 / Math.max(1e-6, lengthOf([a, b]));
  const [dx, dy] = [(b.x - a.x) * k, (b.y - a.y) * k];
  return [{x: a.x - dx, y: a.y - dy}, {x: b.x + dx, y: b.y + dy}];
}

/** A line runs through a panel when at least this much of it lies inside, in page pixels. */
const CROSSES_PX = 12;

/** True when a line carried across the page runs through the inside of a panel, and not only along its border. */
export function crosses(o: Outline, line: Through): boolean {
  const far = acrossPage(line);
  const [length, at] = [lengthOf(far), (t: number): Point => ({x: far[0].x + (far[1].x - far[0].x) * t, y: far[0].y + (far[1].y - far[0].y) * t})];
  return stretchesInside(o.corners, far).some(([from, to]) => (to - from) * length > CROSSES_PX && [0.25, 0.5, 0.75].some(t => inPanel(o, at(from + (to - from) * t))));
}

/** The two borders of a line's gap: half the gap to each side of its middle line, a straight one on whole pixels. */
export function gapBorders(d: SplitDirection, line: Through, gap: number, units: number): [Through, Through] {
  const [a, b] = line;
  if (Math.abs(acrossOf(d, a) - acrossOf(d, b)) < 1e-6) {
    const low = onPixels(acrossOf(d, a) - gap / 2, units);
    const at = (v: number): Through => [pointAt(d, v, alongOf(d, a)), pointAt(d, v, alongOf(d, b))];
    return [at(low), at(low + gap)];
  }
  const by = (v: number): Through => [shifted(d, a, v), shifted(d, b, v)];
  return [by(-gap / 2), by(gap / 2)];
}

/** True when every side of a panel with four corners runs the way it did in the panel it came from and is long enough. */
function isPiece(was: Outline, corners: Point[]): boolean {
  return corners.every((p, i) => {
    const q = corners[(i + 1) % 4];
    const [a, b] = sideOf(was, i);
    return (b.x - a.x) * (q.x - p.x) + (b.y - a.y) * (q.y - p.y) > 0 && lengthOf([p, q]) >= MIN_PANEL_PX - 1e-6;
  });
}

/** True when a line meets a side between its ends. */
function meetsSide(o: Outline, side: number, line: Through): boolean {
  const s = sideOf(o, side);
  const p = meet(line, s);
  return p !== null && Math.abs(lengthOf([s[0], p]) + lengthOf([p, s[1]]) - lengthOf(s)) < 0.01;
}

/** The new side of a cut. */
export type NewSide = {units: number; penColor: number; request?: number};
const newSide = ({units, penColor, request}: NewSide): OutlineSide => ({state: 'drawn', units, penColor, by: 'own', ...(request === undefined ? {} : {request})});

/**
 * The two pieces of a panel with four sides cut by one line, without ids. 'sides' when the line does not run between
 * two opposite sides, 'narrow' when a piece would be too narrow.
 */
export function cutInTwo(o: Outline, d: SplitDirection, line: Through, gap: number, look: NewSide): [Omit<Outline, 'id'>, Omit<Outline, 'id'>] | 'sides' | 'narrow' {
  const [first, second] = d === 'sideBySide' ? [TOP, BOTTOM] : [LEFT, RIGHT];
  if (!meetsSide(o, first, line) || !meetsSide(o, second, line)) {
    return 'sides';
  }
  const [low, high] = gapBorders(d, line, gap, look.units);
  const at = (l: Through, side: number) => meet(l, sideOf(o, side)) as Point;
  const [tl, tr, br, bl] = o.corners;
  const [top, right, bottom, left] = o.sides;
  const cut = newSide(look);
  const pieces: [Omit<Outline, 'id'>, Omit<Outline, 'id'>] =
    d === 'sideBySide'
      ? [
          {corners: [tl, at(low, TOP), at(low, BOTTOM), bl], sides: [top, cut, bottom, left]},
          {corners: [at(high, TOP), tr, br, at(high, BOTTOM)], sides: [top, right, bottom, cut]},
        ]
      : [
          {corners: [tl, tr, at(low, RIGHT), at(low, LEFT)], sides: [top, right, cut, left]},
          {corners: [at(high, LEFT), at(high, RIGHT), br, bl], sides: [cut, right, bottom, left]},
        ];
  return pieces.every(p => isPiece(o, p.corners)) ? pieces : 'narrow';
}

/** The place at a share of a side, from its left or top end. */
function atShare(o: Outline, side: number, share: number): Point {
  const [a, b] = side === BOTTOM || side === LEFT ? [...sideOf(o, side)].reverse() : sideOf(o, side);
  return {x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share};
}

/** The columns and rows of a Grid or a layout, and the ones each new panel spans. */
function cellsOf(way: EvenWay): {cols: number; rows: number; cells: {c0: number; c1: number; r0: number; r1: number}[]} {
  if (way.kind === 'layout') {
    const l = layoutById(way.layout);
    return {cols: l.cols, rows: l.rows, cells: l.cells.map(c => ({c0: c.col, c1: c.col + c.cols, r0: c.row, r1: c.row + c.rows}))};
  }
  const [cols, rows] = [way.across, way.down];
  return {cols, rows, cells: Array.from({length: cols * rows}, (_, i) => ({c0: i % cols, c1: (i % cols) + 1, r0: Math.floor(i / cols), r1: Math.floor(i / cols) + 1}))};
}

/** The pieces of a panel with four sides split as a Grid or a layout, in reading order and without ids; null when one would be too small. */
export function splitEvenly(o: Outline, way: EvenWay, gaps: Gaps, units: NewUnits, penColor: number, request?: number): Omit<Outline, 'id'>[] | null {
  const {cols, rows, cells} = cellsOf(way);
  const upright = newSide({units: units.upright, penColor, request});
  const level = newSide({units: units.level, penColor, request});
  const sidesOf = (c: (typeof cells)[number]): OutlineSide[] => [c.r0 === 0 ? o.sides[TOP] : level, c.c1 === cols ? o.sides[RIGHT] : upright, c.r1 === rows ? o.sides[BOTTOM] : level, c.c0 === 0 ? o.sides[LEFT] : upright];
  const rect = rectOf(o);
  if (rect) {
    const parts = newPanels(rect, way, gaps);
    return (
      parts &&
      parts.map((r, i) => {
        const c = cells[i];
        return {
          corners: cornersOf({
            left: c.c0 === 0 ? r.left : onPixels(r.left, units.upright),
            right: c.c1 === cols ? r.right : onPixels(r.right, units.upright),
            top: c.r0 === 0 ? r.top : onPixels(r.top, units.level),
            bottom: c.r1 === rows ? r.bottom : onPixels(r.bottom, units.level),
          }),
          sides: sidesOf(c),
        };
      })
    );
  }
  // With a slanted side: every cut runs between equal shares of two opposite sides, and its gap is measured square to it.
  const bound = (d: SplitDirection, k: number, n: number, dir: -1 | 1): Through => {
    const [s0, s1] = d === 'sideBySide' ? [TOP, BOTTOM] : [LEFT, RIGHT];
    const share = (side: number) => {
      const length = lengthOf(sideOf(o, side));
      return ((k * (length + gaps[d])) / n - gaps[d] / 2) / length;
    };
    const [a, b] = [atShare(o, s0, share(s0)), atShare(o, s1, share(s1))];
    const by = (dir * gaps[d] * lengthOf([a, b])) / 2 / Math.abs(alongOf(d, b) - alongOf(d, a));
    return [shifted(d, a, by), shifted(d, b, by)];
  };
  const out: Omit<Outline, 'id'>[] = [];
  for (const c of cells) {
    const lines = [
      c.r0 === 0 ? sideOf(o, TOP) : bound('stacked', c.r0, rows, 1),
      c.c1 === cols ? sideOf(o, RIGHT) : bound('sideBySide', c.c1, cols, -1),
      c.r1 === rows ? sideOf(o, BOTTOM) : bound('stacked', c.r1, rows, -1),
      c.c0 === 0 ? sideOf(o, LEFT) : bound('sideBySide', c.c0, cols, 1),
    ];
    const corners = [meet(lines[LEFT], lines[TOP]), meet(lines[TOP], lines[RIGHT]), meet(lines[RIGHT], lines[BOTTOM]), meet(lines[BOTTOM], lines[LEFT])];
    if (corners.some(p => p === null) || !isPiece(o, corners as Point[])) {
      return null;
    }
    out.push({corners: corners as Point[], sides: sidesOf(c)});
  }
  return out;
}
