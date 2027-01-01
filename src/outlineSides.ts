/**
 * Which sides of the panels face each other across a gap (TASK-0199). A border the user holds is such a pair, or a row of
 * them when several panels lie on one side of it; a side with no panel across it is an outer border. No device calls.
 * @format
 */
import {GAP_MAX, type SplitDirection} from './layouts';
import {acrossAt, alongOf, directionOf, pointAt, sideOf, type Outline, type SideRef, type Through} from './outlineShape';

/** A side at its place. `low` is true for the right or bottom side of a panel: the panel lies left of the border or above it. */
export type PlacedSide = SideRef & {o: Outline; d: SplitDirection; low: boolean; line: Through; from: number; to: number};

/** Two sides end level when their ends lie this near, and lie on one line when they are this near, in page pixels. */
export const LEVEL_PX = 12;
/** The widest gap between two borders of one line, straight and slanted. */
const GAP_REACH_PX = GAP_MAX + 8;
const SLANTED_REACH_PX = GAP_REACH_PX + 32;
/** Two sides run the same way when one leans at most this much more than the other, across for each pixel along. */
const SAME_LEAN = 0.026;

/** One side as it lies, its line from its left or top end. */
export function placedSide(o: Outline, side: number): PlacedSide {
  const [a, b] = sideOf(o, side);
  const d = directionOf([a, b]);
  // Clockwise, a right side runs down and a bottom side runs to the left.
  const down = alongOf(d, b) > alongOf(d, a);
  const line: Through = down ? [a, b] : [b, a];
  return {panel: o.id, side, o, d, low: d === 'sideBySide' ? down : !down, line, from: alongOf(d, line[0]), to: alongOf(d, line[1])};
}

/** Every border there is, side by side: no side that is off or at the page edge, and none of a panel known by its ink only. */
export const borderSidesOf = (panels: Outline[]): PlacedSide[] => panels.filter(o => !o.ink).flatMap(o => o.sides.flatMap((s, i) => (s.state === 'drawn' ? [placedSide(o, i)] : [])));

export const leanOf = (l: Through, d: SplitDirection): number => acrossAt(d, l, alongOf(d, l[0]) + 1) - acrossAt(d, l, alongOf(d, l[0]));

/** How far `b` lies past `a`, at the middle of the stretch both have; null when they have less than LEVEL_PX together. */
function between(a: PlacedSide, b: PlacedSide): number | null {
  const [from, to] = [Math.max(a.from, b.from), Math.min(a.to, b.to)];
  return to - from > LEVEL_PX ? acrossAt(a.d, b.line, (from + to) / 2) - acrossAt(a.d, a.line, (from + to) / 2) : null;
}

/** The sides that face `s` across a gap at most `reach` wide, with no other panel between. */
export function facingSides(all: PlacedSide[], s: PlacedSide, reach?: number, anyLean = false): PlacedSide[] {
  const out = (t: PlacedSide) => {
    const gap = between(s, t);
    return gap === null ? null : s.low ? gap : -gap;
  };
  const most = reach ?? (Math.abs(leanOf(s.line, s.d)) > SAME_LEAN ? SLANTED_REACH_PX : GAP_REACH_PX);
  const near = all.filter(t => t.d === s.d && t.low !== s.low && t.panel !== s.panel && (out(t) ?? -9) >= -2 && (out(t) as number) <= most);
  return near.filter(t => {
    if (!anyLean && Math.abs(leanOf(t.line, t.d) - leanOf(s.line, s.d)) > SAME_LEAN) {
      return false;
    }
    const shared = {...s, from: Math.max(s.from, t.from), to: Math.min(s.to, t.to)};
    return !near.some(u => u !== t && between(shared, u) !== null && (out(u) as number) < (out(t) as number) - 2);
  });
}

/** The sides on both sides of one border. An outer border has one side only. */
export type Facing = {d: SplitDirection; low: PlacedSide[]; high: PlacedSide[]};

/** The border a side belongs to: the sides across it, the sides across those, and so on until none join. */
export function facingAt(all: PlacedSide[], start: PlacedSide): Facing {
  const found = [start];
  for (let i = 0; i < found.length; i++) {
    for (const t of facingSides(all, found[i])) {
      if (!found.some(f => f.panel === t.panel && f.side === t.side)) {
        found.push(t);
      }
    }
  }
  const order = (list: PlacedSide[]) => list.sort((p, q) => p.from - q.from);
  return {d: start.d, low: order(found.filter(s => s.low)), high: order(found.filter(s => !s.low))};
}

/** The line of the sides on one side of a border, from the first end to the last. */
export function groupLine(list: PlacedSide[]): Through {
  return [list[0].line[0], list.reduce((last, s) => (s.to > last.to ? s : last)).line[1]];
}

/** True when the sides of each group lie on one line and both groups end at the same places. */
export function isLevel({d, low, high}: Facing): boolean {
  const onOne = (list: PlacedSide[]) => {
    const line = list.length ? groupLine(list) : null;
    return !line || list.every(s => s.line.every(p => Math.abs(acrossAt(d, line, alongOf(d, p)) - acrossAt(d, s.line, alongOf(d, p))) <= LEVEL_PX));
  };
  if (!onOne(low) || !onOne(high)) {
    return false;
  }
  if (!low.length || !high.length) {
    return low.length + high.length === 1;
  }
  const [a, b] = [groupLine(low), groupLine(high)];
  return [0, 1].every(i => Math.abs(alongOf(d, a[i]) - alongOf(d, b[i])) <= LEVEL_PX);
}

/** The middle line of a border and the width of its gap, measured across at the middle of the line. */
export function middleOf({d, low, high}: Facing): {line: Through; gap: number} {
  if (!low.length || !high.length) {
    return {line: groupLine(low.length ? low : high), gap: 0};
  }
  const [a, b] = [groupLine(low), groupLine(high)];
  const ends = [0, 1].map(i => (alongOf(d, a[i]) + alongOf(d, b[i])) / 2);
  const at = (v: number) => (acrossAt(d, a, v) + acrossAt(d, b, v)) / 2;
  const mid = (ends[0] + ends[1]) / 2;
  return {line: [pointAt(d, at(ends[0]), ends[0]), pointAt(d, at(ends[1]), ends[1])], gap: Math.max(0, acrossAt(d, b, mid) - acrossAt(d, a, mid))};
}
