/**
 * A slanted line snaps to the slanted gap of the row or column beside it, to the end of a gap or a corner, and pulls
 * from 12 px only at its old place; a straight line beside a slanted panel finds the whole gap (TASK-0148). The pages are
 * two panels drawn by this plugin.
 */
import {plannedLines, removedPageLines} from '../src/edits';
import {gripAtPen} from '../src/lineAtPen';
import type {Point} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {
  addLine,
  changeLine,
  emptyPlan,
  heldLineAt,
  outlinesOf,
  planChanges,
  heldSnapTargets,
  wholeLine,
  pressed,
  undoPress,
  type Plan,
  type PlanPage,
  type HeldRef,
  heldLine,
} from '../src/requests';
import type {SplitDirection} from '../src/layouts';

const SIZE = {width: 1920, height: 2560};
type El = {a: Point; b: Point; w: number; white: boolean};
const box = (l: number, t: number, r: number, b: number): El[] =>
  [
    [l, t, r, t],
    [l, b, r, b],
    [l, t, l, b],
    [r, t, r, b],
  ].map(([x0, y0, x1, y1]) => ({a: {x: x0, y: y0}, b: {x: x1, y: y1}, w: 8, white: false}));

function pageOf(els: El[]): PlanPage {
  const elements = els.map(
    (e, ref): ReadElement => ({
      ref,
      el: {layerNum: 0, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [e.a, e.b], penColor: e.white ? 254 : 0, penWidth: e.w * 100}},
      points: [e.a, e.b],
      white: e.white,
      order: ref,
      straight: true,
      widthPx: e.w,
    }),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([0]), [{layerId: 0, name: 'Main Layer'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(120), planOn: 'outlines'};
}
const open = (els: El[]): Plan => {
  const plan = emptyPlan(pageOf(els));
  outlinesOf(plan);
  return plan;
};
/** The page as Draw leaves it and a new opening reads it. */
function drawn(els: El[], plan: Plan): El[] {
  const changes = planChanges(plan);
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  return [...els.filter((_e, i) => !gone.has(i)), ...plannedLines(changes).map(l => ({a: l.a, b: l.b, w: l.units / 100, white: !!l.white}))];
}

const OPTIONS = {gaps: {sideBySide: 48, stacked: 48}, units: 800, penColor: 0};
/** Two panels side by side hold the cut: the rows of an upright cut, or the columns of a level one. */
const PAGES: Record<SplitDirection, El[]> = {
  sideBySide: [...box(120, 120, 1800, 1100), ...box(120, 1148, 1800, 2440)],
  stacked: [...box(120, 120, 936, 2440), ...box(984, 120, 1800, 2440)],
};
/** A point at `across` the cut and `along` it: x and y for an upright cut, y and x for a level one. */
const pt = (d: SplitDirection, across: number, along: number): Point => (d === 'sideBySide' ? {x: across, y: along} : {x: along, y: across});
const across = (d: SplitDirection, p: Point) => (d === 'sideBySide' ? p.x : p.y);
type Turned = SplitDirection;
/** Where along the cut each row's piece lies, and the far edges of the rows. */
const ROWS: Record<Turned, [[number, number], [number, number]]> = {sideBySide: [[120, 1100], [1148, 2440]], stacked: [[120, 936], [984, 1800]]};
const START = 900;
/** How far the line of the first row goes across over the whole of that row. */
const LEAN = 150;
/** Where the first row's slanted gap, carried on, lies at a place along it. */
const carried = (d: Turned, along: number) => START + (LEAN * (along - ROWS[d][0][0])) / (ROWS[d][0][1] - ROWS[d][0][0]);
const must = <T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
};
const row = (d: Turned, i: 0 | 1) => pt(d, 400, (ROWS[d][i][0] + ROWS[d][i][1]) / 2);

/** A line cut in one row only, its two ends at these places across the page. */
function cutRow(plan: Plan, d: Turned, i: 0 | 1, from: number, to: number, gap = 48) {
  const line = must(addLine(plan, [row(d, i)], {at: pt(d, (from + to) / 2, (ROWS[d][i][0] + ROWS[d][i][1]) / 2), direction: d, options: {...OPTIONS, gaps: {sideBySide: gap, stacked: gap}}, snap: false}));
  let done: {plan: Plan; line: typeof line.line} = line;
  for (const [grip, at, end] of [['from', from, ROWS[d][i][0]], ['to', to, ROWS[d][i][1]]] as const) {
    const next = must(changeLine(done.plan, {line: done.line, grip, to: pt(d, at, end), snap: false}));
    done = next;
  }
  return done;
}
/** The gap of the first row, slanted by LEAN, and a line of the second row `off` px beside where that gap would run on. */
function twoRows(d: Turned, off: number, onPage: boolean) {
  const first = cutRow(open(PAGES[d]), d, 0, START, START + LEAN);
  const [from, to] = ROWS[d][1].map(v => Math.round(carried(d, v)) + off);
  const second = cutRow(first.plan, d, 1, from, to);
  if (!onPage) {
    return {plan: second.plan, ref: second.line};
  }
  const plan = open(drawn(PAGES[d], second.plan));
  return {plan, ref: heldLineAt(plan, pt(d, (from + to) / 2, (ROWS[d][1][0] + ROWS[d][1][1]) / 2), 24)!.ref};
}
const heldIn = (plan: Plan, ref: HeldRef, d: Turned) => wholeLine(plan, ref, [row(d, 1)])!;
const ends = (d: Turned, l: {ends: [Point, Point]}) => l.ends.map(e => across(d, e));
const near = (got: number[], wanted: number[]) => got.map((v, i) => (Math.abs(v - wanted[i]) <= 4 ? wanted[i] : Math.round(v)));
const middleAt = (l: {ends: [Point, Point]}): Point => ({x: (l.ends[0].x + l.ends[1].x) / 2, y: (l.ends[0].y + l.ends[1].y) / 2});
/** The middle grip let go `by` across from where it is. */
function drag(plan: Plan, ref: HeldRef, d: Turned, by: number, snap: boolean) {
  const m = middleAt(heldIn(plan, ref, d));
  const to = pt(d, across(d, m) + by, d === 'sideBySide' ? m.y : m.x);
  return must(changeLine(plan, {line: ref, together: [row(d, 1)], grip: 'middle', to, snap}));
}

const CASES = (['sideBySide', 'stacked'] as const).flatMap(d => [[d, 'planned', false] as const, [d, 'on the page', true] as const]);

describe.each(CASES)('a slanted %s line, %s', (d, _name, onPage) => {
  const onGap = ROWS[d][1].map(v => carried(d, v));

  it('moves onto the slanted gap beside it from 64 px, and not with Snap off', () => {
    const {plan, ref} = twoRows(d, 100, onPage);
    const snapped = drag(plan, ref, d, -50, true);
    expect(snapped.snapped).toBe('gap');
    expect(near(ends(d, heldLine(snapped.plan, snapped.line)!), onGap)).toEqual(onGap);
    const off = drag(plan, ref, d, -50, false);
    expect(off.snapped).toBeNull();
    expect(near(ends(d, heldLine(off.plan, off.line)!), onGap.map(v => v + 50))).toEqual(onGap.map(v => v + 50));
    expect(drag(plan, ref, d, -20, true).snapped).toBeNull();
  });

  it('shows the snapped line with a slanted thin line on the gap, at the pen', () => {
    const {plan, ref} = twoRows(d, 100, onPage);
    const held = heldIn(plan, ref, d);
    const m = middleAt(held);
    const at = pt(d, across(d, m) - 50, d === 'sideBySide' ? m.y : m.x);
    const shown = gripAtPen(held, 'middle', at, true, heldSnapTargets(plan, ref, [row(d, 1)]));
    expect(shown.snapped).toBe('gap');
    const [a, b] = shown.across!;
    expect(Math.abs(across(d, b) - across(d, a))).toBeGreaterThan(100);
    expect(gripAtPen(held, 'middle', at, false, heldSnapTargets(plan, ref, [row(d, 1)])).snapped).toBeNull();
  });

  it('puts an end on the end of the gap beside it from 24 px', () => {
    const {plan, ref} = twoRows(d, 200, onPage);
    const held = heldIn(plan, ref, d);
    // The end of the first row's gap, at the edge that faces this row.
    const corner = START + LEAN;
    const end = held.ends[0];
    const to = pt(d, corner + 16, d === 'sideBySide' ? end.y : end.x);
    const snapped = must(changeLine(plan, {line: ref, together: [row(d, 1)], grip: 'from', to, snap: true}));
    expect(snapped.snapped).toBe('corner');
    expect(near([ends(d, heldLine(snapped.plan, snapped.line)!)[0]], [corner])).toEqual([corner]);
    const far = must(changeLine(plan, {line: ref, together: [row(d, 1)], grip: 'from', to: pt(d, corner + 40, d === 'sideBySide' ? end.y : end.x), snap: true}));
    expect(far.snapped).toBeNull();
  });

  it('puts an end on the corner beside it with the middle grip, when the gap there leans the other way', () => {
    const first = cutRow(open(PAGES[d]), d, 0, START, START + LEAN);
    const corner = START + LEAN;
    const second = cutRow(first.plan, d, 1, corner + 200, corner + 80);
    const plan = onPage ? open(drawn(PAGES[d], second.plan)) : second.plan;
    const ref = onPage ? heldLineAt(plan, pt(d, corner + 140, (ROWS[d][1][0] + ROWS[d][1][1]) / 2), 24)!.ref : second.line;
    const end = heldIn(plan, ref, d).ends[0];
    const moved = drag(plan, ref, d, corner + 16 - across(d, end), true);
    expect(moved.snapped).toBe('corner');
    expect(near([ends(d, heldLine(moved.plan, moved.line)!)[0]], [corner])).toEqual([corner]);
  });

  it('leaves its old place from 12 px', () => {
    // It starts 40 px beside the carried gap, inside the gap's reach.
    const {plan, ref} = twoRows(d, 40, onPage);
    const small = drag(plan, ref, d, 16, true);
    expect(small.snapped).toBe('gap');
    const on = twoRows(d, 0, onPage);
    const left = drag(on.plan, on.ref, d, 20, true);
    expect(left.snapped).toBeNull();
  });
});

describe('a straight line beside a slanted panel', () => {
  const d = 'sideBySide';
  /** The first row is cut by a slanted line and, to the right of it, by an upright one; the second by nothing yet. */
  const page = () => {
    const slanted = cutRow(open(PAGES[d]), d, 0, 600, 750);
    const straight = must(addLine(slanted.plan, [pt(d, 1400, 600)], {at: {x: 1300, y: 600}, direction: d, options: OPTIONS, snap: false}));
    return open(drawn(PAGES[d], straight.plan));
  };

  it('finds the whole gap of the other row when its own panel has a slanted side', () => {
    const slantedBelow = cutRow(page(), d, 1, 600, 500);
    const line = must(addLine(slantedBelow.plan, [{x: 1400, y: 1800}], {at: {x: 1350, y: 1800}, direction: d, options: OPTIONS, snap: true}));
    expect(line.snapped).toBe('gap');
    expect(heldLine(line.plan, line.line)!.ends[0].x).toBeCloseTo(1300, -1);
  });
});

describe.each((['sideBySide', 'stacked'] as const).flatMap(d => [[d, 'one by one'] as const, [d, 'in one go'] as const]))('a slanted %s cut over two rows made %s, after Draw (TASK-0147)', (d, way) => {
  const along = (i: 0 | 1) => (ROWS[d][i][0] + ROWS[d][i][1]) / 2;
  const made = () => {
    if (way === 'one by one') {
      return open(drawn(PAGES[d], twoRows(d, 0, false).plan));
    }
    const added = must(addLine(open(PAGES[d]), [], {at: pt(d, START, along(0)), direction: d, options: OPTIONS, snap: false}));
    const turned = must(changeLine(added.plan, {line: added.line, together: [], grip: 'to', to: pt(d, START + 2 * LEAN, ROWS[d][1][1]), snap: false}));
    return open(drawn(PAGES[d], turned.plan));
  };

  it('is held as one from each row and from the space between, moves as one, and one Undo takes it back', () => {
    const plan = made();
    const at = (i: 0 | 1, l: {ends: [Point, Point]}) => {
      const [a, b] = l.ends;
      const [from, to] = d === 'sideBySide' ? [a.y, b.y] : [a.x, b.x];
      return across(d, a) + ((across(d, b) - across(d, a)) * (along(i) - from)) / (to - from);
    };
    const first = wholeLine(plan, heldIn0(plan, 0), [])!;
    const on = [at(0, first), at(1, first)];
    for (const tap of [pt(d, on[0], along(0)), pt(d, on[1], along(1)), pt(d, (on[0] + on[1]) / 2, (ROWS[d][0][1] + ROWS[d][1][0]) / 2)]) {
      const held = heldLineAt(plan, tap, 24)!;
      expect(wholeLine(plan, held.ref, [])!.pieces).toHaveLength(2);
    }
    const m = middleAt(first);
    const moved = must(changeLine(plan, {line: first.ref, together: [], grip: 'middle', to: pt(d, across(d, m) + 40, d === 'sideBySide' ? m.y : m.x), snap: false}));
    for (const i of [0, 1] as const) {
      const held = heldLineAt(moved.plan, pt(d, on[i] + 40, along(i)), 24)!;
      expect(Math.abs(at(i, held) - on[i] - 40)).toBeLessThanOrEqual(3);
    }
    const store = pressed({plan, undo: []}, moved.plan, {selection: [], ticks: new Map() as never});
    expect(undoPress(store)!.store.plan).toBe(plan);
  });

  /** The piece of the cut in one row: a tap on it where it crosses the middle of the row. */
  function heldIn0(plan: Plan, i: 0 | 1): HeldRef {
    for (let x = START - 40; x <= START + 2 * LEAN + 40; x += 16) {
      const held = heldLineAt(plan, pt(d, x, along(i)), 24);
      if (held && Math.abs(across(d, held.ends[0]) - across(d, held.ends[1])) > 20) {
        return held.ref;
      }
    }
    throw new Error('no slanted line in this row');
  }
});

describe.each((['sideBySide', 'stacked'] as const).flatMap(d => [[d, 'both planned', 48] as const, [d, 'one on the page and one planned', 48] as const, [d, 'with gaps of 48 and 24 px', 24] as const]))('a slanted %s line over two rows, %s', (d, way, gap) => {
  const along = (i: 0 | 1) => (ROWS[d][i][0] + ROWS[d][i][1]) / 2;
  const onRow = (i: 0 | 1) => carried(d, along(i));
  const made = (narrow = false) => {
    let first = cutRow(open(PAGES[d]), d, 0, START, START + LEAN);
    let plan = way === 'one on the page and one planned' ? open(drawn(PAGES[d], first.plan)) : first.plan;
    const [from, to] = ROWS[d][1].map(v => Math.round(carried(d, v)));
    plan = cutRow(plan, d, 1, from, to, gap).plan;
    if (narrow) {
      // A second cut in the lower row only, not far beside the line.
      plan = must(addLine(plan, [pt(d, 1600, along(1))], {at: pt(d, Math.round(onRow(1)) + 200, along(1)), direction: d, options: OPTIONS, snap: false})).plan;
    }
    return plan;
  };
  const pieceAt = (plan: Plan, i: 0 | 1, beside: number) => heldLineAt(plan, pt(d, beside, along(i)), 24)!;
  const whole = (plan: Plan) => wholeLine(plan, pieceAt(plan, 0, onRow(0)).ref, [])!;
  /** Where the piece near `beside` crosses the middle of its row. */
  const placeOf = (plan: Plan, i: 0 | 1, beside: number) => {
    const [a, b] = pieceAt(plan, i, beside).ends;
    const [from, to] = d === 'sideBySide' ? [a.y, b.y] : [a.x, b.x];
    return across(d, a) + ((across(d, b) - across(d, a)) * (along(i) - from)) / (to - from);
  };
  const step = (plan: Plan, nudge: 'across' | 'from' | 'to' | 'angle') => must(changeLine(plan, {line: whole(plan).ref, together: [], nudge, by: 1})).plan;

  it('is held as one, and X or Y moves both pieces', () => {
    const plan = made();
    expect(whole(plan).pieces).toHaveLength(2);
    const after = step(plan, 'across');
    for (const i of [0, 1] as const) {
      expect(Math.abs(placeOf(after, i, onRow(i) + 4) - placeOf(plan, i, onRow(i)) - 1)).toBeLessThanOrEqual(1.5);
    }
  });

  it.each(['from', 'to', 'angle'] as const)('keeps both pieces in one line with + on %s', nudge => {
    const plan = made();
    const before = whole(plan);
    const after = step(plan, nudge);
    const places = ([0, 1] as const).map(i => placeOf(after, i, onRow(i)));
    expect(places.some((v, i) => Math.abs(v - onRow(i as 0 | 1)) >= 0.5)).toBe(true);
    const held = wholeLine(after, pieceAt(after, 0, places[0]).ref, [])!;
    expect(held.pieces).toHaveLength(2);
    expect(Math.abs(across(d, held.ends[0]) - across(d, before.ends[0])) + Math.abs(across(d, held.ends[1]) - across(d, before.ends[1]))).toBeGreaterThan(0.5);
  });

  it('moves nothing when one piece cannot follow, and says why', () => {
    const plan = made(true);
    const line = whole(plan);
    const m = middleAt(line);
    const done = changeLine(plan, {line: line.ref, together: [], grip: 'middle', to: pt(d, across(d, m) + 300, d === 'sideBySide' ? m.y : m.x), snap: false});
    expect(done.plan).toBeNull();
    expect(done.message).not.toBe('');
    expect(whole(plan).ends).toEqual(line.ends);
  });
});

describe.each(['sideBySide', 'stacked'] as const)('Snap off with a slanted %s line', d => {
  it('takes neither a corner nor a round angle', () => {
    const {plan, ref} = twoRows(d, 200, false);
    const held = heldIn(plan, ref, d);
    const end = held.ends[0];
    const along = d === 'sideBySide' ? end.y : end.x;
    const corner = START + LEAN;
    const loose = must(changeLine(plan, {line: ref, together: [row(d, 1)], grip: 'from', to: pt(d, corner + 16, along), snap: false}));
    expect(loose.snapped).toBeNull();
    expect(near([across(d, heldLine(loose.plan, loose.line)!.ends[0])], [corner + 16])).toEqual([corner + 16]);
    // 2 degrees off straight: Snap would make it straight.
    const far = across(d, held.ends[1]);
    const length = Math.abs((d === 'sideBySide' ? held.ends[1].y : held.ends[1].x) - along);
    const at = pt(d, Math.round(far - length * Math.tan((2 * Math.PI) / 180)), along);
    expect(must(changeLine(plan, {line: ref, together: [row(d, 1)], grip: 'from', to: at, snap: false})).degrees).toBeNull();
    expect(must(changeLine(plan, {line: ref, together: [row(d, 1)], grip: 'from', to: at, snap: true})).degrees).toBe(0);
  });
});
