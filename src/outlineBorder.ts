/**
 * Moving and slanting borders on outlines (TASK-0199). The sides on both sides of a border go to its new line, half the gap
 * away from it, and the corners go to where the sides then meet. No device calls.
 * @format
 */
import {MIN_PANEL_PX} from './edits';
import type {Point, Size} from './geometry';
import {colourOf, gapTooThin} from './outlineCut';
import {
  acrossAt,
  acrossOf,
  alongOf,
  boundsOf,
  distanceTo,
  inside,
  isSpot,
  keepsShape,
  lengthOf,
  onPixels,
  pointAt,
  shifted,
  sideOf,
  stretchesInside,
  widthOf,
  withSides,
  type LooseLine,
  type Outline,
  type OutlineSide,
  type SideRef,
  type Through,
} from './outlineShape';
import {borderSidesOf, facingSides, middleOf, placedSide, type PlacedSide} from './outlineSides';
import {EDGE_PANEL_BETWEEN_MESSAGE, GAP_TOO_NARROW_MESSAGE, MOVE_INTO_PANEL_MESSAGE, MOVE_PAST_EDGE_MESSAGE, PANEL_TOO_SMALL_MESSAGE, moveTooNarrowLine} from './plan';

/**
 * One border at its new place: the sides left of it or above it (`low`) and the sides across it (`high`), and its middle
 * line. Without `gap` it keeps the gap it has. With `edge` the side goes out to the edge of the page.
 */
export type BorderPiece = {low: SideRef[]; high: SideRef[]; line: Through; gap?: number; edge?: true};

export const isStraight = (l: Through): boolean => Math.min(Math.abs(l[0].x - l[1].x), Math.abs(l[0].y - l[1].y)) < 1e-6;

/** The border a side gets that comes back from the page edge: that of the side across the panel, else of a side at its ends. */
export function backFromEdge(o: Outline, side: number): OutlineSide {
  const n = o.sides.length;
  const from = [side + 2, side + 1, side + n - 1].map(i => o.sides[i % n]).find(s => s.state === 'drawn');
  return {state: 'drawn', units: from?.units ?? o.sides[side].units, penColor: from?.penColor ?? colourOf({units: 0, gaps: {sideBySide: 0, stacked: 0}}), by: 'own'};
}

/**
 * Where the borders of a straight gap go, worked out together (TASK-0220). A border covers whole pixels, so its middle lies on
 * a whole pixel or half a pixel off by its width. Between two widths of which one is odd the gap is then half a pixel short of
 * the number asked for, which the rows still show as that number; rounding each side by itself could leave it half a pixel
 * over, and − then changed nothing. The side whose borders are all alike is placed first, and the other side from it.
 */
function bothSides(middle: number, gap: number, low: PlacedSide[], high: PlacedSide[]): (isLow: boolean, units: number) => number {
  const shift = (units: number) => Math.abs(onPixels(0, units) % 1);
  const shifts = (list: PlacedSide[]) => new Set(list.map(s => shift(s.o.sides[s.side].units)));
  const fromHigh = shifts(low).size > 1 && shifts(high).size === 1;
  const [first, other] = fromHigh ? [high, low] : [low, high];
  const units = first[0].o.sides[first[0].side].units;
  const room = (u: number) => (shift(u) === shift(units) ? gap : gap - 0.5);
  const half = (Math.min(...other.map(s => room(s.o.sides[s.side].units))) / 2) * (fromHigh ? 1 : -1);
  const start = onPixels(middle + half, units);
  return (isLow, u) => (isLow === fromHigh ? onPixels(start + (fromHigh ? -room(u) : room(u)), u) : onPixels(start, u));
}

/** The least distance between the borders' middle lines of two panels; 0 when they overlap. */
function apart(a: Outline, b: Outline): number {
  if (inside(b.corners, a.corners[0]) || inside(a.corners, b.corners[0])) {
    return 0;
  }
  let least = Infinity;
  for (let i = 0; i < a.corners.length; i++) {
    const s = sideOf(a, i);
    if (stretchesInside(b.corners, s).some(([from, to]) => (to - from) * lengthOf(s) > 1)) {
      return 0;
    }
    for (let j = 0; j < b.corners.length; j++) {
      const t = sideOf(b, j);
      least = Math.min(least, distanceTo(t, s[0]), distanceTo(t, s[1]), distanceTo(s, t[0]), distanceTo(s, t[1]));
    }
  }
  return least;
}

/** White that must stay between a moved border and another panel's, in page pixels. */
const ROOM_PX = 4;

/** True when a changed panel runs into another one, or nearer to it than its border has room for. That one may have changed too. */
function runsInto(was: Outline, now: Outline, other: Outline, otherWas = other): boolean {
  const widest = (o: Outline) => Math.max(...o.sides.map(widthOf));
  const [b, c] = [boundsOf(now.corners), boundsOf(other.corners)];
  const room = (widest(now) + widest(other)) / 2 + ROOM_PX;
  if (c.left - room > b.right || c.right + room < b.left || c.top - room > b.bottom || c.bottom + room < b.top) {
    return false;
  }
  const near = apart(now, other);
  return near < room && near < apart(was, otherWas) - 0.5;
}

/** A place with none of its borders: it never stands in the way of a border. */
const isEmptied = (o: Outline) => isSpot(o) && !o.sides.some(s => s.state === 'drawn');

/**
 * A place beside borders that moved: its sides across the gap go along, so the gap stays as wide. It stays as it was when it
 * has no room to follow, and is null when there is no room for it at all any more.
 */
function following(place: Outline, panels: Outline[], changed: Map<string, Outline>, moved: Map<string, Map<number, Through>>, straight: boolean): Outline | null {
  const was = (id: string) => panels.find(o => o.id === id) as Outline;
  const off = place.sides.flatMap((s, i) => (s.state === 'off' ? [placedSide(place, i)] : []));
  const lines = new Map<number, Through>();
  for (const [id, sides] of moved) {
    const now = changed.get(id);
    for (const side of now ? sides.keys() : []) {
      const [from, to] = [placedSide(was(id), side), placedSide(now as Outline, side)];
      for (const f of facingSides([...borderSidesOf(panels), ...off], from).filter(t => t.panel === place.id && off.includes(t))) {
        const mid = (f.from + f.to) / 2;
        const gap = acrossAt(f.d, f.line, mid) - acrossAt(f.d, from.line, mid);
        lines.set(f.side, [shifted(f.d, to.line[0], gap), shifted(f.d, to.line[1], gap)]);
      }
    }
  }
  const fits = (o: Outline) => ![...changed].some(([id, now]) => runsInto(was(id), now, o, place)) && !panels.some(t => t !== place && !changed.has(t.id) && !isEmptied(t) && runsInto(place, o, t));
  const next = lines.size ? withSides(place, lines) : null;
  return next && keepsShape(place, next, MIN_PANEL_PX, straight) && fits(next) ? next : fits(place) ? place : null;
}

/** True when a border's pixels would lie past the edge of the page. */
const pastPage = (o: Outline, size: Size): boolean =>
  o.sides.some((s, i) => {
    // Only across: the ends of a side whose neighbour is at the page edge lie on that edge.
    const {d, line} = placedSide(o, i);
    const far = d === 'sideBySide' ? size.width : size.height;
    return s.state === 'drawn' && line.some(p => acrossOf(d, p) - widthOf(s) / 2 < 0 || acrossOf(d, p) + widthOf(s) / 2 > far);
  });

/** Lines in the margin without the parts that now lie inside a panel. */
export function looseOutside(loose: LooseLine[], panels: Outline[]): LooseLine[] {
  return panels.reduce(
    (list, o) =>
      list.flatMap(l => {
        const at = (t: number): Point => ({x: l.a.x + (l.b.x - l.a.x) * t, y: l.a.y + (l.b.y - l.a.y) * t});
        const inner = stretchesInside(o.corners, [l.a, l.b]);
        if (!inner.length) {
          return [l];
        }
        const ends = [0, ...inner.flat(), 1];
        return [...Array(ends.length / 2).keys()].map(i => ({...l, a: at(ends[2 * i]), b: at(ends[2 * i + 1])})).filter(p => lengthOf([p.a, p.b]) > 1);
      }),
    loose,
  );
}

export type Moved = {panels: Outline[]; loose: LooseLine[]};

/**
 * The panels with these borders at their new places, all in one go, or why that cannot be. Null when a side is not there any
 * more. A place without its borders follows the border beside it, and goes when the panels leave no room for it.
 */
export function withBorders(panels: Outline[], loose: LooseLine[], pieces: BorderPiece[], size: Size): Moved | {message: string} | null {
  const byId = new Map(panels.map(o => [o.id, o]));
  const lines = new Map<string, Map<number, Through>>();
  const looks = new Map<string, OutlineSide[]>();
  let straight = true;
  let toEdge = false;
  for (const piece of pieces) {
    const placed = (refs: SideRef[]): PlacedSide[] | null => {
      const out = refs.map(r => ({r, o: byId.get(r.panel)}));
      return out.every(({r, o}) => o && r.side < o.sides.length && !o.ink) ? out.map(({r, o}) => placedSide(o as Outline, r.side)) : null;
    };
    const [low, high] = [placed(piece.low), placed(piece.high)];
    if (!low || !high || low.length + high.length === 0) {
      return null;
    }
    const d = (low[0] ?? high[0]).d;
    const gap = low.length && high.length ? piece.gap ?? middleOf({d, low, high}).gap : 0;
    straight &&= isStraight(piece.line);
    toEdge ||= !!piece.edge;
    const together = low.length && high.length && piece.gap !== undefined && Number.isInteger(piece.gap) && isStraight(piece.line) ? bothSides(acrossOf(d, piece.line[0]), piece.gap, low, high) : null;
    for (const [list, by] of [[low, -gap / 2], [high, gap / 2]] as const) {
      for (const s of list) {
        const was = s.o.sides[s.side];
        const back = was.state === 'edge' && !piece.edge ? backFromEdge(s.o, s.side) : was;
        const look: OutlineSide = piece.edge ? {...was, state: 'edge'} : {...back, by: 'own'};
        if (low.length && high.length && piece.gap !== undefined && gapTooThin(gap, look.units)) {
          return {message: GAP_TOO_NARROW_MESSAGE};
        }
        const [a, b] = piece.line;
        const at = together === null ? onPixels(acrossOf(d, a) + by, look.units) : together(by < 0, look.units);
        const on = (p: Point) => pointAt(d, at, alongOf(d, p));
        const line: Through = piece.edge ? piece.line : isStraight(piece.line) ? [on(a), on(b)] : [shifted(d, a, by), shifted(d, b, by)];
        lines.set(s.panel, (lines.get(s.panel) ?? new Map()).set(s.side, line));
        const sides = looks.get(s.panel) ?? [...s.o.sides];
        sides[s.side] = look;
        looks.set(s.panel, sides);
      }
    }
  }
  // The room between the borders counts, but where a slant only cuts two panels anew it is the length of a side.
  const roomInside = straight || pieces.some(p => p.low.length + p.high.length !== 2);
  const changed = new Map<string, Outline>();
  const gone = new Set<string>();
  for (const [id, moved] of lines) {
    const was = byId.get(id) as Outline;
    const now = withSides(was, moved, looks.get(id));
    if (!now || !keepsShape(was, now, MIN_PANEL_PX, roomInside)) {
      if (isEmptied(was)) {
        gone.add(id);
        continue;
      }
      return {message: roomInside ? moveTooNarrowLine(MIN_PANEL_PX) : PANEL_TOO_SMALL_MESSAGE};
    }
    if (pastPage(now, size)) {
      return {message: MOVE_PAST_EDGE_MESSAGE};
    }
    changed.set(id, now);
  }
  const after = new Map(changed);
  for (const o of panels.filter(t => !changed.has(t.id) && !gone.has(t.id))) {
    const next = isSpot(o) && !o.area ? following(o, panels, changed, lines, roomInside) : [...changed].some(([id, now]) => runsInto(byId.get(id) as Outline, now, o)) ? null : o;
    if (next) {
      after.set(o.id, next);
    } else if (isEmptied(o)) {
      gone.add(o.id);
    } else {
      return {message: toEdge ? EDGE_PANEL_BETWEEN_MESSAGE : MOVE_INTO_PANEL_MESSAGE};
    }
  }
  return {panels: panels.flatMap(o => (gone.has(o.id) ? [] : [after.get(o.id) as Outline])), loose: toEdge ? looseOutside(loose, [...changed.values()]) : loose};
}
