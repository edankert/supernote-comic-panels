/**
 * The places a line snaps to, read from the outlines (TASK-0199): the fractions of its panels, the gaps beside them, and for
 * an outer border the margins and the outer borders of other panels. No device calls.
 * @format
 */
import {FRACTION_SNAP_REACH_PX, GAP_SNAP_REACH_PX, MIN_PANEL_PX, onePerPlace, OWN_PLACE_REACH_PX, SNAP_REACH_PX, type EndPlace, type SlantPlaces, type SnapKind, type SnapPoint, type SnapTarget} from './edits';
import type {Point} from './geometry';
import type {SplitDirection} from './layouts';
import {acrossAt, acrossOf, alongOf, distanceTo, lengthOf, rectOf, sideOf, widthOf, type Outline, type OutlinePage, type Through} from './outlineShape';
import {borderSidesOf, facingAt, isLevel, leanOf, middleOf, placedSide, type Facing, type PlacedSide} from './outlineSides';

/**
 * One border of the page: the sides on both sides of its gap, its middle line and the width of the gap. `empty` when every
 * side was taken off: no tap holds it, but it goes with the borders in line with it.
 */
export type PageBorder = {d: SplitDirection; low: PlacedSide[]; high: PlacedSide[]; line: Through; gap: number; level: boolean; empty?: true};

const known = new WeakMap<Outline[], PageBorder[]>();

/** The sides whose border was taken off. */
const offSides = (panels: Outline[]): PlacedSide[] => panels.flatMap(o => o.sides.flatMap((s, i) => (s.state === 'off' && !o.area ? [placedSide(o, i)] : [])));
/** A side without a border that a planned line made still belongs to that line, any other one to no line. */
const isLoose = (s: PlacedSide) => s.o.sides[s.side].state === 'off' && s.o.sides[s.side].request === undefined;

/**
 * A border with the emptied places beside it: such a place counts as a panel only where it lies in a row with one, so that the
 * row ends level. Anywhere else the border is an outer one, and the place follows when it moves (`withBorders`).
 */
function withoutLoose(f: Facing): Facing[] {
  const all = [...f.low, ...f.high];
  const alone = [f.low, f.high].some(list => list.length && list.every(isLoose));
  if (!all.some(isLoose) || (!alone && isLevel(f))) {
    return [f];
  }
  const rest = all.filter(s => !isLoose(s));
  const seen = new Set<PlacedSide>();
  return rest.flatMap(s => {
    if (seen.has(s)) {
      return [];
    }
    const g = facingAt(rest, s);
    [...g.low, ...g.high].forEach(t => seen.add(t));
    return [g];
  });
}

/** Every border of the panels, each once. */
export function bordersOf(panels: Outline[]): PageBorder[] {
  const before = known.get(panels);
  if (before) {
    return before;
  }
  const all = [...borderSidesOf(panels), ...offSides(panels)];
  const seen = new Set<PlacedSide>();
  const out: PageBorder[] = [];
  for (const s of all) {
    if (!seen.has(s)) {
      const row = facingAt(all, s);
      [...row.low, ...row.high].forEach(t => seen.add(t));
      for (const f of withoutLoose(row)) {
        const empty = [...f.low, ...f.high].every(t => t.o.sides[t.side].state === 'off');
        out.push({...f, ...middleOf(f), level: isLevel(f), ...(empty ? {empty: true as const} : {})});
      }
    }
  }
  known.set(panels, out);
  return out;
}

/** The fractions of a panel a line snaps to, from the low side to the high one. */
const FRACTIONS: [SnapKind, number][] = [
  ['quarter', 1 / 4],
  ['third', 1 / 3],
  ['middle', 1 / 2],
  ['two-thirds', 2 / 3],
  ['three-quarters', 3 / 4],
];

/** The fractions between two borders. Each pulls from at most a third of the way to the next. */
function fractions(lo: number, hi: number): SnapTarget[] {
  return FRACTIONS.map(([kind, share], i) => {
    const next = Math.min(...[FRACTIONS[i - 1], FRACTIONS[i + 1]].filter(f => f).map(f => Math.abs(f[1] - share)));
    return {kind, at: lo + (hi - lo) * share, reach: Math.min(FRACTION_SNAP_REACH_PX, (next * (hi - lo)) / 3)};
  });
}

const STRAIGHT_LEAN = 0.02;
export const isLeaning = (b: {d: SplitDirection; line: Through}): boolean => Math.abs(leanOf(b.line, b.d)) > STRAIGHT_LEAN;

/** How far a straight gap must run on past the end of a panel to be beside it. */
const PAST_PX = 16;
/** How much a slanted gap may lie over the end of a panel and still end beside it. */
const OVER_PX = 24;

/**
 * The stretch along the page a line lies in, and the room across it, inside the borders. `from` and `to` are the farthest
 * reach of the stretch; `at` gives where it begins and ends at one place across, for borders that are slanted (TASK-0210).
 */
export type LineRoom = {from: number; to: number; lo: number; hi: number; at: Ends};
type Ends = (across: number) => [number, number];

const otherWay = (d: SplitDirection): SplitDirection => (d === 'sideBySide' ? 'stacked' : 'sideBySide');

/** Where a panel begins and ends along `d` at a place across: on its side there, or on the line of the nearest one. */
function endsOf(o: Outline, d: SplitDirection, from: number, to: number): Ends {
  return across => {
    const sides = o.sides.map((_s, i) => placedSide(o, i)).filter(p => p.d !== d);
    const reach = (first: boolean): number => {
      const half = sides.filter(p => (alongOf(d, p.line[0]) + alongOf(d, p.line[1]) < from + to) === first);
      const off = (p: PlacedSide) => Math.max(p.from - across, across - p.to, 0);
      const near = Math.min(...half.map(off));
      const there = half.filter(p => off(p) === near).map(p => acrossAt(p.d, p.line, across));
      return there.length ? (first ? Math.min(...there) : Math.max(...there)) : first ? from : to;
    };
    return [reach(true), reach(false)];
  };
}

/** The stretch of a line between the two borders its ends lie on. */
const between = (d: SplitDirection, [first, last]: [Through, Through], from: number, to: number): LineRoom => ({
  from,
  to,
  lo: -Infinity,
  hi: Infinity,
  at: across => [acrossAt(otherWay(d), first, across), acrossAt(otherWay(d), last, across)],
});

/** The reach of several stretches together. */
const together = (rooms: LineRoom[]): Pick<LineRoom, 'from' | 'to' | 'at'> => ({
  from: Math.min(...rooms.map(r => r.from)),
  to: Math.max(...rooms.map(r => r.to)),
  at: across => {
    const all = rooms.map(r => r.at(across));
    return [Math.min(...all.map(e => e[0])), Math.max(...all.map(e => e[1]))];
  },
});

/** The room of a panel for a line that runs this way: between its borders, or halfway along slanted sides from middle to middle. */
export function roomOf(o: Outline, d: SplitDirection): LineRoom {
  const along = o.corners.map(p => alongOf(d, p));
  const [from, to] = [Math.min(...along), Math.max(...along)];
  const ends = endsOf(o, d, from, to);
  if (o.corners.length === 4 && !rectOf(o)) {
    const mids = [0, 1, 2, 3].map(i => placedSide(o, i)).filter(p => p.d === d).map(({line: [a, b]}) => (acrossOf(d, a) + acrossOf(d, b)) / 2);
    return {from, to, at: ends, lo: Math.min(...mids), hi: Math.max(...mids)};
  }
  const at = (from + to) / 2;
  const across = o.sides
    .map((s, i) => ({s, p: placedSide(o, i)}))
    .filter(({p}) => p.d === d && p.from <= at && p.to >= at)
    .map(({s, p}) => ({v: acrossAt(d, p.line, at), half: widthOf(s) / 2}))
    .sort((a, b) => a.v - b.v);
  const [low, high] = [across[0], across[across.length - 1]];
  return low && high ? {from, to, at: ends, lo: low.v + low.half, hi: high.v - high.half} : {from, to, at: ends, lo: 0, hi: 0};
}

type Where = NonNullable<SnapTarget['where']>;
/**
 * On which side of a stretch a border lies along the page, however far off, or null when it lies beside the stretch itself.
 * Each end of the border is compared with where the stretch begins or ends at that same place across (TASK-0210).
 */
function whereOf(b: PageBorder, room: LineRoom): Where | null {
  const [a, c] = [alongOf(b.d, b.line[0]), alongOf(b.d, b.line[1])];
  const upright = b.d === 'sideBySide';
  const from = (p: Point) => room.at(acrossOf(b.d, p))[0];
  const to = (p: Point) => room.at(acrossOf(b.d, p))[1];
  const [before, after] = isLeaning(b) ? [c <= from(b.line[1]) + OVER_PX, a >= to(b.line[0]) - OVER_PX] : [a < from(b.line[0]) - PAST_PX, c > to(b.line[1]) + PAST_PX];
  return before ? (upright ? 'above' : 'left') : after ? (upright ? 'below' : 'right') : null;
}

/** The middles of the gaps beside a stretch: of a slanted gap the end that faces the line. A border two panels share is no gap. */
function gapsBeside(borders: PageBorder[], d: SplitDirection, room: LineRoom, reach: number): SnapTarget[] {
  return borders.flatMap(b => {
    const where = b.d === d && b.gap >= 1 && b.low.length && b.high.length ? whereOf(b, room) : null;
    const at = where && acrossOf(d, b.line[where === 'above' || where === 'left' ? 1 : 0]);
    return where && at !== null && at > room.lo && at < room.hi ? [{kind: 'gap' as const, at, where, reach}] : [];
  });
}

/** Marks the places that would leave less than MIN_PANEL_PX beside the line. */
const refusedIn = (targets: SnapTarget[], rooms: Pick<LineRoom, 'lo' | 'hi'>[], gap: number, every: boolean): SnapTarget[] =>
  onePerPlace(targets).map(t => {
    const fails = (r: Pick<LineRoom, 'lo' | 'hi'>) => t.at - gap / 2 - r.lo < MIN_PANEL_PX || r.hi - t.at - gap / 2 < MIN_PANEL_PX;
    return rooms.length && (every ? rooms.some(fails) : rooms.every(fails)) ? {...t, refused: true as const} : t;
  });

/** Where a new straight line snaps: the fractions of the panels it crosses and the gaps beside them. */
export function linePlaces(panels: Outline[], crossed: Outline[], d: SplitDirection, _at: Point, gap: number): SnapTarget[] {
  const rooms = crossed.map(o => roomOf(o, d));
  const borders = bordersOf(panels).filter(b => !b.empty);
  return refusedIn(rooms.flatMap(r => [...fractions(r.lo, r.hi), ...gapsBeside(borders, d, r, GAP_SNAP_REACH_PX)]), rooms, gap, false);
}

/** A place this near where a held border stood is its own place: beside a place without borders the two lie a few pixels apart. */
const OWN_PLACE_PX = 4;

/**
 * Where a held straight border snaps: the fractions of the panels on both sides together, and the gaps beside them. The place
 * where it `stood` pulls less, so a small drag can leave it.
 */
export function borderPlaces(panels: Outline[], held: PageBorder[], page: Pick<OutlinePage, 'size' | 'margin'>, stood = -Infinity): SnapTarget[] {
  const mine = new Set(held.flatMap(b => [...b.low, ...b.high]).map(s => s.panel + ':' + s.side));
  const others = bordersOf(panels).filter(b => !b.empty && ![...b.low, ...b.high].some(s => mine.has(s.panel + ':' + s.side)));
  const rooms: LineRoom[] = [];
  const out: SnapTarget[] = [];
  for (const b of held) {
    const {d} = b;
    const [low, high] = [b.low.map(s => roomOf(s.o, d)), b.high.map(s => roomOf(s.o, d))];
    const both = [...low, ...high];
    const stretch = together(both);
    if (b.low.length && b.high.length) {
      const room = {...stretch, lo: Math.max(...low.map(r => r.lo)), hi: Math.min(...high.map(r => r.hi))};
      rooms.push(room);
      out.push(...fractions(room.lo, room.hi), ...gapsBeside(others, d, room, GAP_SNAP_REACH_PX));
      continue;
    }
    // An outer border has no gap: the margin, and the gaps and outer borders of the other panels.
    const far = d === 'sideBySide' ? page.size.width : page.size.height;
    const margins = d === 'sideBySide' ? [page.margin.left, far - page.margin.right] : [page.margin.top, far - page.margin.bottom];
    const margin = b.low.length ? margins[1] : margins[0];
    const room = {...stretch, lo: b.low.length ? Math.max(...low.map(r => r.lo)) : -Infinity, hi: b.high.length ? Math.min(...high.map(r => r.hi)) : Infinity};
    rooms.push(room);
    out.push({kind: 'margin', at: margin, reach: SNAP_REACH_PX});
    for (const t of others) {
      if (t.d === d && !isLeaning(t)) {
        const kind = t.low.length && t.high.length ? ('gap' as const) : ('border' as const);
        const where = whereOf(t, room);
        out.push({kind, at: acrossOf(d, t.line[0]), reach: SNAP_REACH_PX, ...(where ? {where} : {})});
      }
    }
  }
  return refusedIn(out, rooms, 0, true).map(t => (Math.abs(t.at - stood) <= OWN_PLACE_PX ? {...t, reach: Math.min(t.reach ?? SNAP_REACH_PX, OWN_PLACE_REACH_PX)} : t));
}

/** How near the end of a gap a corner is part of it. */
const GAP_END_PX = 64;

/** The border an end of a line slides on: it runs through the end as the side of the panel there does. */
export function slideOn(sides: PlacedSide[], end: Point, last: boolean): Through {
  const s = last ? sides.reduce((a, b) => (b.to > a.to ? b : a)) : sides.reduce((a, b) => (b.from < a.from ? b : a));
  const n = s.o.corners.length;
  const meets = [(s.side + n - 1) % n, (s.side + 1) % n];
  const at = s.line[last ? 1 : 0];
  const next = meets.map(i => sideOf(s.o, i)).find(([a, b]) => lengthOf([a, at]) < 0.01 || lengthOf([b, at]) < 0.01) ?? s.line;
  return [end, {x: end.x + next[1].x - next[0].x, y: end.y + next[1].y - next[0].y}];
}

/**
 * The space across the line at one end of a piece: inside the far border of the panel there on each side of the line, or
 * open where there is none.
 */
function spaceAt(piece: PageBorder, end: Point, last: boolean): [number, number] {
  const {d} = piece;
  const along = alongOf(d, end);
  const far = (sides: PlacedSide[], low: boolean): number => {
    if (!sides.length) {
      return low ? -Infinity : Infinity;
    }
    const mine = last ? sides.reduce((a, b) => (b.to > a.to ? b : a)) : sides.reduce((a, b) => (b.from < a.from ? b : a));
    const inner = mine.o.sides
      .map((s, i) => ({s, i, p: placedSide(mine.o, i)}))
      .filter(({i, p}) => p.d === d && i !== mine.side)
      .map(({s, p}) => acrossAt(d, p.line, Math.min(p.to, Math.max(p.from, along))) + ((low ? 1 : -1) * widthOf(s)) / 2);
    return inner.length ? (low ? Math.min(...inner) : Math.max(...inner)) : low ? -Infinity : Infinity;
  };
  return [far(piece.low, true), far(piece.high, false)];
}

/** Every end of every piece of a held line; the two ends of the whole line lie on `borders` and take the parts of their side. */
function endPlaces(held: PageBorder[], borders: [Through, Through], gap: number): EndPlace[] {
  return held.flatMap((piece, i) =>
    ([false, true] as const).map((last): EndPlace => {
      const outer = last ? i === held.length - 1 : i === 0;
      const at = piece.line[last ? 1 : 0];
      const room = spaceAt(piece, at, last);
      if (!outer) {
        return {border: slideOn([...piece.low, ...piece.high], at, last), room, fractions: []};
      }
      // An outer border has no space of its own, and takes no parts.
      const [lo, hi] = room;
      const parts = Number.isFinite(lo) && Number.isFinite(hi) ? refusedIn(fractions(lo, hi), [{lo, hi}], gap, false).filter(t => !t.refused) : [];
      return {border: borders[last ? 1 : 0], room, end: last ? 'to' : 'from', fractions: parts};
    }),
  );
}

/**
 * What a slanted border may snap to: the slanted gaps beside it, the ends of gaps and corners of panels there, and the
 * ends of its pieces with what each may take.
 */
export function slantPlaces(panels: Outline[], held: PageBorder[], line: Through, borders: [Through, Through], gap: number): SlantPlaces {
  const {d} = held[0];
  const mine = new Set(held.flatMap(b => [...b.low, ...b.high]).map(s => s.panel + ':' + s.side));
  const room = between(d, borders, alongOf(d, line[0]), alongOf(d, line[1]));
  const beside = bordersOf(panels).filter(b => b.d === d && !b.empty && b.low.length && b.high.length && ![...b.low, ...b.high].some(s => mine.has(s.panel + ':' + s.side)));
  const gaps = beside.flatMap(b => {
    const where = whereOf(b, room);
    return where ? [{ends: b.line, where, leaning: isLeaning(b)}] : [];
  });
  // The ends of the gaps above or below any piece, not of the whole line alone: a gap of another row can lie beside the line.
  const pieceRooms = held.map(p => {
    const sides = [...p.low, ...p.high];
    return between(d, [slideOn(sides, p.line[0], false), slideOn(sides, p.line[1], true)], alongOf(d, p.line[0]), alongOf(d, p.line[1]));
  });
  const ends = beside.filter(b => pieceRooms.some(r => whereOf(b, r))).flatMap(b => b.line.map((p): SnapPoint => ({...p, on: b.line})));
  const corners = panels.flatMap(o => o.corners).filter(c => distanceTo(line, c) > GAP_END_PX / 2 && !ends.some(e => lengthOf([e, c]) <= GAP_END_PX));
  return {gaps: gaps.filter(g => g.leaning).map(({ends: e, where}) => ({ends: e, where})), points: [...ends, ...corners], ends: endPlaces(held, borders, gap)};
}

/** The slants of the other slanted borders that run the same way, in degrees from straight. */
export function slantsOf(panels: Outline[], held: PageBorder[]): number[] {
  const mine = new Set(held.flatMap(b => [...b.low, ...b.high]).map(s => s.panel + ':' + s.side));
  const out: number[] = [];
  for (const o of panels) {
    o.sides.forEach((s, i) => {
      const p = placedSide(o, i);
      const degrees = (Math.atan(leanOf(p.line, p.d)) * 180) / Math.PI;
      if (s.state === 'drawn' && !o.ink && p.d === held[0].d && !mine.has(o.id + ':' + i) && Math.abs(degrees) >= 0.5 && lengthOf(sideOf(o, i)) > MIN_PANEL_PX && !out.some(v => Math.abs(v - degrees) < 0.1)) {
        out.push(degrees);
      }
    });
  }
  return out;
}
