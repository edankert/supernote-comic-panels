/**
 * A cut over two rows of panels is held as one line, upright, level or slanted, however it was made (TASK-0147). The pages
 * are two panels drawn by this plugin, one above the other.
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {LineGrips} from '../src/LineGrips';
import {heldNumbers, plannedLines, removedPageLines} from '../src/edits';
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
  pressed,
  removeHeld,
  undoPress,
  wholeLine,
  type Plan,
  type PlanPage,
  type WholeLine,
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
/** A place in each of the two panels, and in the space between them, along the cut. */
/** The third is 8 px off the middle of the other gap there, so the cut is the nearer of the two lines that cross. */
const ALONG: Record<SplitDirection, [number, number, number]> = {sideBySide: [600, 1800, 1116], stacked: [500, 1400, 952]};
const CUT = 900;

const must = <T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
};
const cut = (plan: Plan, d: SplitDirection, at: number, along: number, selected: Point[] = [], gap = 48) =>
  must(addLine(plan, selected, {at: pt(d, at, along), direction: d, options: {...OPTIONS, gaps: {sideBySide: gap, stacked: gap}}, snap: false}));
const rowPanel = (d: SplitDirection, row: 0 | 1) => pt(d, 400, ALONG[d][row]);
const tap = (plan: Plan, d: SplitDirection, at: number, along: number, selected: Point[] = []) => heldLineAt(plan, pt(d, at, along), 24, selected);
const whole = (plan: Plan, d: SplitDirection, at = CUT, selected: Point[] = [], row = 0): WholeLine => {
  const held = tap(plan, d, at, ALONG[d][row], selected);
  if (!held) {
    throw new Error('nothing to hold');
  }
  return wholeLine(plan, held.ref, selected)!;
};
/** Where the cut lies across the page in each panel. */
const places = (plan: Plan, d: SplitDirection, at = CUT) => ([0, 1] as const).map(row => {
  const held = tap(plan, d, at, ALONG[d][row])!;
  return Math.round(across(d, {x: (held.ends[0].x + held.ends[1].x) / 2, y: (held.ends[0].y + held.ends[1].y) / 2}));
});
const middle = (l: WholeLine): Point => ({x: (l.ends[0].x + l.ends[1].x) / 2, y: (l.ends[0].y + l.ends[1].y) / 2});
const moveBy = (plan: Plan, line: WholeLine, by: number, selected: Point[] = []) => {
  const m = middle(line);
  const to = line.direction === 'sideBySide' ? {x: m.x + by, y: m.y} : {x: m.x, y: m.y + by};
  return changeLine(plan, {line: line.ref, together: selected, grip: 'middle', to, snap: false});
};
const turn = (plan: Plan, line: WholeLine, by: number, selected: Point[] = []) => {
  const end = line.ends[1];
  const to = line.direction === 'sideBySide' ? {x: end.x + by, y: end.y} : {x: end.x, y: end.y + by};
  return changeLine(plan, {line: line.ref, together: selected, grip: 'to', to, snap: false});
};

type Made = (d: SplitDirection) => Plan;
const MADE: [string, Made][] = [
  ['cut in one go and drawn', d => open(drawn(PAGES[d], cut(open(PAGES[d]), d, CUT, ALONG[d][0]).plan))],
  [
    'cut one by one 6 px apart and drawn',
    d => {
      const one = cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)]);
      return open(drawn(PAGES[d], cut(one.plan, d, CUT + 6, ALONG[d][1], [rowPanel(d, 1)]).plan));
    },
  ],
  [
    'cut one by one, one on the page and one planned',
    d => {
      const page = open(drawn(PAGES[d], cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)]).plan));
      return cut(page, d, CUT, ALONG[d][1], [rowPanel(d, 1)]).plan;
    },
  ],
  ['cut one by one, both planned', d => cut(cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)]).plan, d, CUT, ALONG[d][1], [rowPanel(d, 1)]).plan],
  [
    'cut one by one with gaps of 48 and 24 px and drawn',
    d => {
      const one = cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)]);
      return open(drawn(PAGES[d], cut(one.plan, d, CUT, ALONG[d][1], [rowPanel(d, 1)], 24).plan));
    },
  ],
];
const CASES = (['sideBySide', 'stacked'] as const).flatMap(d => MADE.map(([name, made]) => [d, name, made] as const));

describe.each(CASES)('a %s cut over two panels, %s', (d, _name, made) => {
  const start = () => made(d);

  it('is held as one by a tap in each panel and between them', () => {
    const plan = start();
    for (const along of ALONG[d]) {
      const held = tap(plan, d, CUT, along)!;
      const line = wholeLine(plan, held.ref, [])!;
      expect(line.pieces).toHaveLength(2);
      expect(line.ends.map(e => Math.round(d === 'sideBySide' ? e.y : e.x))).toEqual(d === 'sideBySide' ? [120, 2440] : [120, 1800]);
      expect(heldNumbers(line).degrees).toBe(0);
    }
  });

  it('moves every piece by the same amount with the middle grip, and − or + on the place', () => {
    const plan = start();
    const before = places(plan, d);
    const moved = must(moveBy(plan, whole(plan, d), 100));
    expect(places(moved.plan, d, CUT + 100).map((v, i) => Math.round((v - before[i]) / 4) * 4)).toEqual([100, 100]);
    const nudged = must(changeLine(plan, {line: whole(plan, d).ref, together: [], nudge: 'across', by: 1}));
    expect(places(nudged.plan, d).every((v, i) => v > before[i])).toBe(true);
  });

  it('turns as one line with an end grip, then moves as one and is straightened by the angle buttons', () => {
    const plan = start();
    const turned = must(turn(plan, whole(plan, d), 200));
    // The line now crosses the first panel a fifth of the way along the turn and the second four fifths.
    const at = ALONG[d].map(along => CUT + (200 * (along - 120)) / (d === 'sideBySide' ? 2320 : 1680));
    const line = wholeLine(turned.plan, tap(turned.plan, d, at[0], ALONG[d][0])!.ref, [])!;
    expect(line.pieces).toHaveLength(2);
    expect(Math.abs(heldNumbers(line).degrees)).toBeGreaterThan(3);
    expect(tap(turned.plan, d, at[1], ALONG[d][1])).not.toBeNull();
    const betweenThem = tap(turned.plan, d, at[2], ALONG[d][2])!;
    expect(wholeLine(turned.plan, betweenThem.ref, [])!.pieces).toHaveLength(2);
    const moved = must(moveBy(turned.plan, line, 80));
    for (const row of [0, 1]) {
      expect(tap(moved.plan, d, at[row] + 80, ALONG[d][row])).not.toBeNull();
    }
    const after = wholeLine(moved.plan, tap(moved.plan, d, at[0] + 80, ALONG[d][0])!.ref, [])!;
    expect(after.pieces).toHaveLength(2);
    expect(Math.abs(heldNumbers(after).degrees - heldNumbers(line).degrees)).toBeLessThan(1);
    const stepped = must(changeLine(turned.plan, {line: line.ref, together: [], nudge: 'angle', by: -1}));
    expect(wholeLine(stepped.plan, stepped.line, [])!.pieces).toHaveLength(2);
  });

  it('holds only one piece with the panels of one row selected', () => {
    const plan = start();
    const selected = [rowPanel(d, 0)];
    const line = whole(plan, d, CUT, selected);
    expect(line.pieces).toBeUndefined();
    const before = places(plan, d);
    const moved = must(moveBy(plan, line, 100, selected));
    expect(tap(moved.plan, d, CUT + 100, ALONG[d][0])).not.toBeNull();
    const other = tap(moved.plan, d, CUT, ALONG[d][1])!;
    expect(Math.round(across(d, other.ends[0]))).toBe(before[1]);
  });

  it('takes the whole move back with one Undo', () => {
    const plan = start();
    const moved = must(turn(plan, whole(plan, d), 200));
    const store = pressed({plan, undo: []}, moved.plan, {selection: [], ticks: new Map() as never});
    expect(undoPress(store)!.store.plan).toBe(plan);
  });

  it('is taken off as one by Merge', () => {
    const plan = start();
    const gone = must(removeHeld(plan, whole(plan, d).ref, OPTIONS, []));
    for (const along of ALONG[d].slice(0, 2)) {
      expect(tap(gone.plan, d, CUT, along)).toBeNull();
    }
  });
});

describe('what a line held as one does not do', () => {
  const d = 'sideBySide';

  it('moves nothing when one piece cannot follow, and says why', () => {
    // The second row is cut a second time, close to where the line would go.
    const both = cut(open(PAGES[d]), d, CUT, ALONG[d][0]);
    const close = cut(both.plan, d, 1200, ALONG[d][1], [pt(d, 1400, ALONG[d][1])]);
    const answer = moveBy(close.plan, whole(close.plan, d), 280);
    expect(answer.plan).toBeNull();
    expect(answer.message).not.toBe('');
    const turned = turn(close.plan, whole(close.plan, d), 600);
    expect(turned.plan).toBeNull();
    expect(turned.message).not.toBe('');
  });

  it('keeps a line 20 px beside it apart', () => {
    const one = cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)]);
    const plan = open(drawn(PAGES[d], cut(one.plan, d, CUT + 20, ALONG[d][1], [rowPanel(d, 1)]).plan));
    expect(whole(plan, d).pieces).toBeUndefined();
  });

  it('leaves out a thin strip that is no panel: the move goes through', () => {
    // In the second row an old border stands 32 px left of the cut's left border, so a strip lies between them.
    const cutOnce = drawn(PAGES[d], cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)]).plan);
    const strip = [...cutOnce, {a: {x: 844, y: 1148}, b: {x: 844, y: 2440}, w: 8, white: false}];
    const plan = open(strip);
    const answer = moveBy(plan, whole(plan, d), 100);
    expect(answer.message).toBe('');
    expect(answer.plan).not.toBeNull();
  });

  it('shows dashes on every piece, one grip at each outer end and one in the middle', () => {
    const plan = open(drawn(PAGES[d], cut(open(PAGES[d]), d, CUT, ALONG[d][0]).plan));
    const line = whole(plan, d);
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<LineGrips held={line} page={SIZE} scale={0.5} slants working={false} snap={false} onMoved={() => true} />);
    });
    const styles = (id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type === 'string').map(n => Object.assign({}, ...[n.props.style].flat()));
    const tops = () => styles('line-dash').map(s => s.top as number);
    expect([Math.min(...tops()) * 2, Math.max(...tops()) * 2 > 2400, tops().some(t => t * 2 > 1102 && t * 2 < 1146)]).toEqual([120, true, false]);
    expect(styles('line-grip').map(s => Math.round((s.top + 28) * 2))).toEqual([120, 2440, 1280]);
    const grip = tree.root.findAll(n => n.props.accessibilityLabel === 'Bottom end' && typeof n.props.onResponderGrant === 'function')[0];
    const at = (x: number) => ({nativeEvent: {pageX: x, pageY: 100, locationX: 28, locationY: 28}});
    act(() => grip.props.onResponderGrant(at(100)));
    act(() => grip.props.onResponderMove(at(200)));
    // The grey line turns both pieces, and leaves the row between them free.
    const grey = styles('pen-dash').map(s => (s.top as number) * 2);
    expect([grey.some(t => t < 900), grey.some(t => t > 1600)]).toEqual([true, true]);
    act(() => tree.unmount());
  });
});
