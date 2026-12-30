/**
 * A moved border takes the borders in line with it along (TASK-0107): those of the selected panels, or all of them when none
 * is selected. The pages are two columns and three rows, drawn by this plugin, by the template and by the user.
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {LineGrips} from '../src/LineGrips';
import type {Point, Rect} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import {panelAtPoint} from '../src/edits';
import type {ReadElement} from '../src/panels';
import {moveTooNarrowLine, pageLinesFor, writeTag} from '../src/plan';
import {
  addLine,
  alongWith,
  changeLine,
  emptyPlan,
  heldLine,
  heldLineAt,
  planWalls,
  pressed,
  undoPress,
  wholeLine,
  type HeldRef,
  type Plan,
  type PlanPage,
} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, SIZE, templatePage, templatePanels} from '../testing/templatePage';

const MARGIN = sameMargins(120);
const RECTS = templatePanels();
const [ROW1, ROW2, ROW3] = [0, 2, 4].map(i => (RECTS[i].top + RECTS[i].bottom) / 2);
const ROWS = [ROW1, ROW2, ROW3];
const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
/** The six panels as straight lines of 8 px: this plugin's (tagged) or the user's own. */
function drawnPage(own: boolean): PlanPage {
  const elements = RECTS.flatMap(sidesOf).map(
    ([a, b], ref): ReadElement => ({
      ref,
      el: {layerNum: 0, numInPage: ref, userData: own ? writeTag('aaaaaa', 'b' + (ref + 1)) : '', geometry: {points: [a, b], penColor: 0, penWidth: 800}},
      points: [a, b],
      white: false,
      order: ref,
      straight: true,
      widthPx: 8,
    }),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([0]), [{layerId: 0, name: 'Main Layer'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN, planOn: 'outlines'};
}
const PAGES: [string, () => PlanPage][] = [
  ['this plugin', () => drawnPage(true)],
  ['the template', () => templatePage('panels')],
  ['the user', () => drawnPage(false)],
];
const WAYS = ['cells', 'outlines'] as const;
const CASES = PAGES.flatMap(([name, page]) => WAYS.map(way => [name, way, () => pageOn(page(), way)] as const));

const boundsAt = (plan: Plan, p: Point): Rect => {
  const found = panelAtPoint(planWalls(plan), SIZE, MARGIN, p);
  if ('kind' in found) {
    throw new Error('no panel at ' + p.x + ',' + p.y);
  }
  return found.bounds;
};
/** For each row, a side of the panel at x. */
const sidesAt = (plan: Plan, x: number, side: keyof Rect) => ROWS.map(y => boundsAt(plan, {x, y})[side]);
const moved = (before: number[], after: number[]) => after.map((v, i) => v - before[i]);
/** A border of the template or the user's drawing is measured in cells of 4 px: a move may show up to that much off. */
const about = (values: number[], wanted: number[]) => values.map((v, i) => (Math.abs(v - wanted[i]) <= 4 ? wanted[i] : v));
const held = (plan: Plan, at: Point): HeldRef => {
  const line = heldLineAt(plan, at, 12);
  if (!line) {
    throw new Error('nothing to hold at ' + at.x + ',' + at.y);
  }
  return line.ref;
};
/** The held line moved across itself by `by`, with this selection. */
function drag(plan: Plan, ref: HeldRef, by: number, together: Point[], snap = false) {
  const line = heldLine(plan, ref)!;
  const mid = {x: (line.ends[0].x + line.ends[1].x) / 2, y: (line.ends[0].y + line.ends[1].y) / 2};
  const to = line.direction === 'sideBySide' ? {x: mid.x + by, y: mid.y} : {x: mid.x, y: mid.y + by};
  return changeLine(plan, {line: ref, grip: 'middle', to, snap, together});
}
const done = (a: {plan: Plan | null; message: string}): Plan => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a.plan;
};
const GAP = {x: 960, y: ROW1};
const inRow = (row: number, x = 500): Point => ({x, y: ROWS[row]});

describe.each(CASES)('the upright gap of 2 columns and 3 rows, drawn by %s, on %s (TASK-0107)', (_name, _way, page) => {
  const run = (together: Point[], by = 40) => {
    const before = emptyPlan(page());
    const [l, r] = [sidesAt(before, 500, 'right'), sidesAt(before, 1400, 'left')];
    const after = done(drag(before, held(before, GAP), by, together));
    return {after, left: moved(l, sidesAt(after, 500, 'right')), right: moved(r, sidesAt(after, 1400, 'left'))};
  };

  it('moves in all three rows with none selected', () => {
    const {left, right} = run([]);
    expect(about(left, [40, 40, 40])).toEqual([40, 40, 40]);
    expect(about(right, [40, 40, 40])).toEqual([40, 40, 40]);
  });

  it('moves in one row only with the panels of that row selected', () => {
    const {left, right} = run([inRow(0), inRow(0, 1400)]);
    expect(about(left, [40, 0, 0])).toEqual([40, 0, 0]);
    expect(about(right, [40, 0, 0])).toEqual([40, 0, 0]);
  });

  it('moves in all three rows when the dragged border lies beside no selected panel, on either side of the gap (TASK-0153)', () => {
    for (const x of [500, 1400]) {
      const {left, right} = run([inRow(2, x)], -40);
      expect(about(left, [-40, -40, -40])).toEqual([-40, -40, -40]);
      expect(about(right, [-40, -40, -40])).toEqual([-40, -40, -40]);
    }
  });
});

describe.each(CASES)('the left outer borders, drawn by %s, on %s (TASK-0107)', (_name, _way, page) => {
  const at = {x: 120, y: ROW1};
  const run = (together: Point[], by: number) => {
    const before = emptyPlan(page());
    const was = sidesAt(before, 500, 'left');
    const after = done(drag(before, held(before, at), by, together));
    return {after, left: moved(was, sidesAt(after, 500, 'left'))};
  };

  it('all move with none selected, and only the selected rows with panels selected', () => {
    expect(about(run([], 40).left, [40, 40, 40])).toEqual([40, 40, 40]);
    expect(about(run([inRow(0)], 40).left, [40, 0, 0])).toEqual([40, 0, 0]);
    // A panel of another row than the dragged border's: the border lies beside no selected panel, so all move (TASK-0153).
    expect(about(run([inRow(1)], 40).left, [40, 40, 40])).toEqual([40, 40, 40]);
    // A panel of the right column is not on this side.
    expect(about(run([inRow(1, 1400)], 40).left, [40, 40, 40])).toEqual([40, 40, 40]);
  });

  it('all go to the edge of the page', () => {
    const {after} = run([], -115);
    for (const y of ROWS) {
      expect(planWalls(after).cells.length).toBeGreaterThan(0);
      expect(boundsAt(after, {x: 60, y}).left).toBeLessThanOrEqual(4);
    }
  });
});

describe.each(WAYS)('what the move does with the rest (%s)', way => {
  const page = () => pageOn(templatePage('panels'), way);

  it('is refused whole when one border in line cannot make the move, and says why', () => {
    // Row 3: the right panel is cut close to the gap, so the border has no room there.
    const cut = done(addLine(emptyPlan(page()), [inRow(2, 1400)], {at: {x: 1100, y: ROW3}, direction: 'sideBySide', options: OPTIONS, snap: false}));
    const answer = drag(cut, held(cut, GAP), 120, []);
    expect(answer.plan).toBeNull();
    expect(answer.message).toBe(moveTooNarrowLine(24));
    // With only row 1 selected it moves.
    expect(drag(cut, held(cut, GAP), 120, [inRow(0)]).message).toBe('');
  });

  it('is one press: one Undo takes all of it back', () => {
    const before = emptyPlan(page());
    const after = done(drag(before, held(before, GAP), 40, []));
    const store = pressed({plan: before, undo: []}, after, {selection: [], ticks: new Map() as never});
    expect(undoPress(store)!.store.plan).toBe(before);
  });

  it('takes the pieces in line along with an end grip too, and only the selected ones with a selection', () => {
    const before = emptyPlan(page());
    const slanted = (together: Point[]) => {
      const line = wholeLine(before, held(before, GAP), together)!;
      return done(changeLine(before, {line: line.ref, grip: 'to', to: {x: line.ends[1].x + 60, y: line.ends[1].y}, snap: false, together}));
    };
    // The whole line turns about its top end, so each row moves more than the one above.
    const all = moved(sidesAt(before, 500, 'right'), sidesAt(slanted([]), 500, 'right'));
    expect(all.every(v => v > 0)).toBe(true);
    const one = slanted([inRow(0)]);
    expect(sidesAt(one, 500, 'right').slice(1)).toEqual(sidesAt(before, 500, 'right').slice(1));
  });

  it('moves a border that was moved before together with the others again', () => {
    const before = emptyPlan(page());
    const once = done(drag(before, held(before, GAP), 40, []));
    const twice = done(drag(once, held(once, {x: 1000, y: ROW2}), 40, []));
    expect(about(moved(sidesAt(before, 500, 'right'), sidesAt(twice, 500, 'right')), [80, 80, 80])).toEqual([80, 80, 80]);
  });

  it('is not held back by Snap at the place of a border that moves along', () => {
    const start = emptyPlan(page());
    // Away from the middle first, where Snap has no place of its own.
    const before = done(drag(start, held(start, GAP), 100, []));
    const answer = drag(before, held(before, {x: 1060, y: ROW1}), 16, [], true);
    expect(about(moved(sidesAt(before, 500, 'right'), sidesAt(done(answer), 500, 'right')), [16, 16, 16])).toEqual([16, 16, 16]);
  });

  it('names the borders that will move, for the grey line', () => {
    const plan = emptyPlan(page());
    const ref = held(plan, GAP);
    const ys = (together: Point[]) => alongWith(plan, ref, together).map(l => Math.round((l.ends[0].y + l.ends[1].y) / 2 / 10));
    expect(ys([])).toEqual([ROW2, ROW3].map(y => Math.round(y / 10)));
    expect(ys([inRow(0)])).toEqual([]);
  });
});

/** A level line added in the left panel of each row, at the same height in its panel: three upright-column lines in line. */
describe.each(WAYS)('planned lines in line (%s)', way => {
  const page = () => pageOn(templatePage('panels'), way);
  const X = 500;
  const threeLines = () =>
    ROWS.reduce((plan, _y, row) => done(addLine(plan, [inRow(row)], {at: {x: X, y: ROWS[row]}, direction: 'sideBySide', options: OPTIONS, snap: false})), emptyPlan(page()));
  const places = (plan: Plan) => [1, 2, 3].map(request => Math.round(heldLine(plan, {request, line: 0})!.ends[0].x));
  const cuts = (plan: Plan) => plan.steps.slice(0, 3).map(s => (s.changes[0].kind === 'split' ? s.changes[0].points.length : 0));

  it('move together, each still cutting its own panel', () => {
    const plan = threeLines();
    const after = done(drag(plan, {request: 1, line: 0}, 60, []));
    expect(places(after)).toEqual(places(plan).map(x => x + 60));
    expect(cuts(after)).toEqual([1, 1, 1]);
    expect(after.steps).toHaveLength(3);
  });

  it('keeps a later change that was built on one of them', () => {
    const plan = done(addLine(threeLines(), [inRow(1, 200)], {at: {x: 200, y: ROW2 + 100}, direction: 'stacked', options: OPTIONS, snap: false}));
    const after = done(drag(plan, {request: 1, line: 0}, 60, []));
    expect(after.steps).toHaveLength(4);
    expect(after.steps[3].changes[0].kind).toBe('split');
    expect(places(after)).toEqual(places(plan).map(x => x + 60));
  });

  it('move only where panels are selected beside the dragged one, and all when it lies beside none (TASK-0153)', () => {
    const plan = threeLines();
    const own = done(drag(plan, {request: 1, line: 0}, 60, [inRow(0, 200)]));
    expect(moved(places(plan), places(own))).toEqual([60, 0, 0]);
    const other = done(drag(plan, {request: 1, line: 0}, 60, [inRow(2, 200)]));
    expect(moved(places(plan), places(other))).toEqual([60, 60, 60]);
  });

  it('a planned line that runs across all three rows moves whole, also with one of its panels selected', () => {
    const plan = done(addLine(emptyPlan(page()), [], {at: {x: X, y: ROW1}, direction: 'sideBySide', options: OPTIONS, snap: false}));
    const after = done(drag(plan, {request: 1, line: 0}, 60, [inRow(1, 200)]));
    expect(after.steps).toHaveLength(1);
    expect(after.steps[0].changes).toHaveLength(1);
    expect(after.steps[0].changes[0].kind === 'split' && after.steps[0].changes[0].points.length).toBe(3);
  });

  it('a border on the page takes a planned line in line with it along, and the other way round', () => {
    // The gap between the columns in rows 2 and 3 is moved away and back, so there it is planned; row 1 is on the page.
    const before = emptyPlan(page());
    const two = done(drag(before, held(before, {x: 960, y: ROW2}), 40, [inRow(1), inRow(2)]));
    const back = done(drag(two, held(two, {x: 1000, y: ROW3}), -40, [inRow(1), inRow(2)]));
    const shift = (plan: Plan) => moved(sidesAt(before, 500, 'right'), sidesAt(plan, 500, 'right'));
    for (const at of [{x: 960, y: ROW1}, {x: 960, y: ROW3}]) {
      const all = done(drag(back, held(back, at), 100, []));
      expect(about(shift(all), [100, 100, 100])).toEqual([100, 100, 100]);
    }
  });
});

/** Three rows with no gap between them: the level borders are shared, and must not stick out past the moved outer border. */
describe.each(WAYS)('rows with no gap between them (%s)', way => {
  const rows: Rect[] = [0, 1, 2].map(i => ({left: 200, top: 200 + i * 600, right: 1700, bottom: 800 + i * 600}));
  const page = () => {
    const lines: [Point, Point][] = [...[200, 800, 1400, 2000].map((y): [Point, Point] => [{x: 200, y}, {x: 1700, y}]), ...rows.flatMap(r => [sidesOf(r)[1], sidesOf(r)[3]])];
    const elements = lines.map(
      ([a, b], ref): ReadElement => ({ref, el: {layerNum: 0, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 800}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 8}),
    );
    const found = pageLinesFor(null, SIZE, elements, new Set([0]), [{layerId: 0, name: 'Main Layer'}]);
    return pageOn({walls: found.without(new Set()), lines: found, size: SIZE, margin: MARGIN}, way);
  };

  it('moving the whole left side in leaves no stub of a shared border', () => {
    const before = emptyPlan(page());
    const after = done(drag(before, held(before, {x: 200, y: 500}), 100, []));
    const walls = planWalls(after);
    for (const y of [200, 800, 1400, 2000]) {
      expect({y, stub: walls.cells[Math.floor(y / walls.cell) * walls.cols + Math.floor(240 / walls.cell)]}).toEqual({y, stub: 0});
    }
  });
});

describe('the grey line while the middle grip is dragged (TASK-0107)', () => {
  it('shows over every border that will move', () => {
    const plan = emptyPlan(templatePage('panels'));
    const ref = held(plan, GAP);
    const line = wholeLine(plan, ref, [])!;
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<LineGrips held={line} page={SIZE} scale={0.5} slants working={false} snap={false} onMoved={() => true} />);
    });
    const grip = tree.root.findAll(n => n.props.accessibilityLabel === 'Middle of the line' && typeof n.props.onResponderGrant === 'function')[0];
    const at = (x: number) => ({nativeEvent: {pageX: x, pageY: 100, locationX: 28, locationY: 28}});
    act(() => grip.props.onResponderGrant(at(100)));
    act(() => grip.props.onResponderMove(at(140)));
    const tops = tree.root.findAll(n => n.props.testID === 'pen-dash' && typeof n.type === 'string').map(n => Object.assign({}, ...n.props.style).top as number);
    expect(Math.max(...tops) * 2).toBeGreaterThan(ROW3);
    act(() => tree.unmount());
  });
});
