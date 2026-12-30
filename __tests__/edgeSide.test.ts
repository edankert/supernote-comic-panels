/**
 * A side at the page edge can be held near the edge and dragged back inward (TASK-0116): a side that was just dragged out,
 * and a side on a page read from the note again, of this plugin, of the template and of the user's own drawing.
 */
import type {Point, Rect} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import {plannedLines, removedPageLines, type Side} from '../src/edits';
import type {ReadElement} from '../src/panels';
import {EDGE_SIDE_MESSAGE, LINE_REACH_PX, SNAP_WORDS, pageLinesFor, writeTag} from '../src/plan';
import {
  addRequest,
  changeLine,
  emptyPlan,
  heldLine,
  heldLineAt,
  isOuterBorder,
  measureOneMore,
  panelsAt,
  planChanges,
  planWalls,
  pressed,
  removeHeld,
  selectionOf,
  undoPress,
  whyNoSlant,
  type Plan,
  type PlanPage,
} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, SIZE, templatePanels} from '../testing/templatePage';

const MARGIN = sameMargins(120);
const SIDES: Side[] = ['left', 'right', 'top', 'bottom'];
const ONE: Rect = {left: 120, top: 120, right: 1800, bottom: 2440};
const RECTS = templatePanels();
const middle = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});
const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
const LAYERS = [{layerId: 0, name: 'Main Layer'}];
const element = (ref: number, a: Point, b: Point, userData: string, white = false, widthPx = 8): ReadElement => ({
  ref,
  el: {layerNum: 0, numInPage: ref, userData, geometry: {points: [a, b], penColor: white ? 254 : 0, penWidth: widthPx * 100}},
  points: [a, b],
  white,
  order: ref,
  straight: true,
  widthPx,
});
const tag = (ref: number) => writeTag('aaaaaa', 'b' + ref);
const boxes = (rects: Rect[], own: boolean) => rects.flatMap(sidesOf).map(([a, b], ref) => element(ref, a, b, own ? tag(ref + 1) : ''));
function pageOf(elements: ReadElement[]): PlanPage {
  const lines = pageLinesFor(null, SIZE, elements, new Set([0]), LAYERS);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN, planOn: 'outlines'};
}

type Kind = 'plugin' | 'template' | 'user';
type Case = {name: string; page: () => PlanPage; read: (plan: Plan) => PlanPage};
/** The page as it is read after a Draw of these planned lines: the page's lines that stay, then the white marks and lines. */
const drawn = (elements: ReadElement[], plan: Plan): ReadElement[] => {
  const gone = removedPageLines(planChanges(plan));
  const stay = elements.filter(e => !gone.some(l => l.ref === e.ref));
  return [...stay, ...plannedLines(planChanges(plan)).map((l, i) => element(100 + i, l.a, l.b, tag(100 + i), l.white, l.widthPx))];
};
function casesFor(rects: Rect[]): [Kind, Case][] {
  const one = (kind: 'plugin' | 'user'): Case => ({
    name: kind,
    page: () => pageOf(boxes(rects, kind === 'plugin')),
    read: plan => pageOf(drawn(boxes(rects, kind === 'plugin'), plan)),
  });
  const template = (): Case => {
    const elements = boxes(rects, false);
    const grid = pageOf(elements).walls;
    const make = (extra: ReadElement[]): PlanPage => {
      const lines = pageLinesFor(grid, SIZE, extra, new Set([0]), LAYERS);
      return {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN, planOn: 'outlines'};
    };
    return {name: 'template', page: () => make([]), read: plan => make(drawn([], plan))};
  };
  return [
    ['plugin', one('plugin')],
    ['template', template()],
    ['user', one('user')],
  ];
}

describe('a side goes to the page edge past a line that leaves a side at its end (TASK-0176)', () => {
  // A panel over two panels with no gap between: its lower side is their two upper sides, and the line between those two
  // leaves it downward in the middle, where the side is measured.
  const top: [Point, Point][] = sidesOf({left: 120, top: 120, right: 1800, bottom: 1200}).filter(([a, b]) => !(a.y === 1200 && b.y === 1200));
  const lines = [...top, ...sidesOf({left: 120, top: 1200, right: 960, bottom: 2440}), ...sidesOf({left: 960, top: 1200, right: 1800, bottom: 2440})];
  const page = () => pageOf(lines.map(([a, b], ref) => element(ref, a, b, tag(ref + 1))));

  it.each(['outlines', 'cells'] as const)('draws every side on to the edge as wide as it was, on %s', planOn => {
    const r: Rect = {left: 120, top: 120, right: 1800, bottom: 1200};
    const plan = drag(emptyPlan({...page(), planOn}), onSide(r, 'right'), near(r, 'right', 4), false, [middle(r)]).plan;
    const planned = plannedLines(planChanges(plan));
    expect(planned.length).toBeGreaterThan(1);
    expect(planned.map(l => l.widthPx).filter(w => w > 12)).toEqual([]);
  });
});

describe('a space that sides at the page edge close off is a panel both ways (TASK-0176)', () => {
  // Two panels, one on the other with no gap. The upper one's left side goes to the page edge, then the lower one's lower side: the
  // margin left of the lower panel now has a border or the page edge on every side.
  const A: Rect = {left: 120, top: 120, right: 1800, bottom: 1200};
  const B: Rect = {left: 120, top: 1200, right: 1800, bottom: 2320};

  it.each(['outlines', 'cells'] as const)('a tap there finds it, on %s', planOn => {
    let plan = emptyPlan({...pageOf(boxes([A, B], true)), planOn});
    const look = () => {
      // What the working page asks while it waits for a tap.
      panelsAt(plan, [middle(A)]);
      while (measureOneMore(plan)) {}
      heldLineAt(plan, onSide(B, 'bottom'), LINE_REACH_PX);
    };
    look();
    plan = toEdge(plan, A, 'left');
    look();
    plan = toEdge(plan, B, 'bottom');
    look();
    expect(panelsAt(plan, [{x: 60, y: 1800}]).map(p => p.bounds.right <= 120)).toEqual([true]);
  });
});

const upright = (side: Side) => side === 'left' || side === 'right';
const edgeOf = (side: Side) => (side === 'left' || side === 'top' ? 0 : upright(side) ? SIZE.width - 1 : SIZE.height - 1);
const inward = (side: Side) => (side === 'left' || side === 'top' ? 1 : -1);
/** A point `px` in from the page edge, level with the middle of the panel. */
const near = (r: Rect, side: Side, px: number): Point => {
  const v = edgeOf(side) + inward(side) * px;
  return upright(side) ? {x: v, y: middle(r).y} : {x: middle(r).x, y: v};
};
const onSide = (r: Rect, side: Side): Point => ({...middle(r), ...(upright(side) ? {x: r[side]} : {y: r[side]})});

function drag(plan: Plan, from: Point, to: Point, snap = false, together: Point[] = []) {
  const held = heldLineAt(plan, from, LINE_REACH_PX);
  if (!held) {
    throw new Error('no line at ' + JSON.stringify(from));
  }
  const done = changeLine(plan, {line: held.ref, grip: 'middle', to, snap, together});
  if (!done.plan) {
    throw new Error(done.message);
  }
  return {...done, plan: done.plan, held};
}
const toEdge = (plan: Plan, r: Rect, side: Side, together: Point[] = [middle(r)]) => drag(plan, onSide(r, side), near(r, side, 4), false, together).plan;

/** True when the pixel cell at a point is a wall. */
const wall = (plan: Plan, p: Point) => {
  const w = planWalls(plan);
  return w.cells[Math.floor(p.y / w.cell) * w.cols + Math.floor(p.x / w.cell)] === 1;
};
/** The panel at its middle is closed by four borders where the rectangle's are, and the margin beside it is white. */
function expectBorders(plan: Plan, r: Rect, margins: Side[] = SIDES) {
  const [panel] = selectionOf(plan, [middle(r)]).panels;
  expect(panel).toBeDefined();
  for (const side of SIDES) {
    expect(Math.abs(panel.bounds[side] - r[side])).toBeLessThanOrEqual(12);
    expect(wall(plan, onSide(r, side))).toBe(true);
    if (!margins.includes(side)) {
      continue;
    }
    // Halfway between the side and the edge nothing is left, on the side nor along the sides at its ends.
    const half = Math.round((r[side] + edgeOf(side)) / 2);
    const beyond = upright(side) ? [{x: half, y: middle(r).y}, {x: half, y: r.top}, {x: half, y: r.bottom}] : [{x: middle(r).x, y: half}, {x: r.left, y: half}, {x: r.right, y: half}];
    for (const p of beyond) {
      expect([side, p, wall(plan, p)]).toEqual([side, p, false]);
    }
  }
}

describe('a side that was dragged to the page edge is held near the edge', () => {
  for (const [kind, c] of casesFor([ONE])) {
    for (const side of SIDES) {
      for (const planOn of ['outlines', 'cells'] as const) {
        test(`${kind} ${side}, on ${planOn}: held, dragged back to where it was, on the same page and on a page read again`, () => {
          const start = emptyPlan(pageOn(c.page(), planOn));
          const out = toEdge(start, ONE, side);
          for (const plan of [out, emptyPlan(pageOn(c.read(out), planOn))]) {
            const held = heldLineAt(plan, near(ONE, side, 8), LINE_REACH_PX);
            expect(held?.atEdge).toBe(true);
            expect(held?.direction).toBe(upright(side) ? 'sideBySide' : 'stacked');
            expect(whyNoSlant(plan, held!.ref)).toBe(EDGE_SIDE_MESSAGE);
            const back = drag(plan, near(ONE, side, 8), onSide(ONE, side)).plan;
            const moved = heldLineAt(back, onSide(ONE, side), LINE_REACH_PX);
            expect(moved?.atEdge).toBeUndefined();
            expectBorders(back, ONE);
          }
        });
      }
    }
  }

  test('a drag back to the old place of a planned move takes the move out again', () => {
    const [[, c]] = casesFor([ONE]);
    const out = toEdge(emptyPlan(c.page()), ONE, 'left');
    expect(drag(out, near(ONE, 'left', 8), {x: 130, y: middle(ONE).y}, true).plan.steps).toEqual([]);
  });

  test('a drag to another place changes that request, and Undo takes it back in one press', () => {
    const [[, c]] = casesFor([ONE]);
    const out = toEdge(emptyPlan(c.page()), ONE, 'left');
    const done = drag(out, near(ONE, 'left', 8), {x: 400, y: middle(ONE).y});
    expect(done.plan.steps).toHaveLength(1);
    expect(heldLine(done.plan, done.line)?.ends[0].x).toBeCloseTo(400, -1);
    const store = pressed({plan: out, undo: []}, done.plan, {selection: [], ticks: {}} as never);
    expect(undoPress(store)?.store.plan).toBe(out);
  });

  test('Snap takes the side to the margin on a page read again', () => {
    const [[, c]] = casesFor([ONE]);
    const read = emptyPlan(c.read(toEdge(emptyPlan(c.page()), ONE, 'left')));
    const done = drag(read, near(ONE, 'left', 8), {x: 135, y: middle(ONE).y}, true);
    expect(done.snapped).toBe('margin');
    expect(SNAP_WORDS.margin).toBeTruthy();
    expectBorders(done.plan, ONE);
  });

  test('the new border has the width of the other sides', () => {
    const elements = boxes([ONE], true);
    const out = toEdge(emptyPlan(pageOf(elements)), ONE, 'left');
    const done = drag(emptyPlan(pageOf(drawn(elements, out))), near(ONE, 'left', 8), {x: 400, y: middle(ONE).y});
    const upright400 = plannedLines(planChanges(done.plan)).filter(l => !l.white && l.a.x === l.b.x);
    expect(upright400).toHaveLength(1);
    expect(upright400[0].widthPx).toBe(8);
  });

  test('a tap 32 px in from the edge takes the side, a tap further in selects the panel', () => {
    const [[, c]] = casesFor([ONE]);
    const out = toEdge(emptyPlan(c.page()), ONE, 'left');
    expect(heldLineAt(out, near(ONE, 'left', 32), LINE_REACH_PX)?.atEdge).toBe(true);
    expect(heldLineAt(out, near(ONE, 'left', 40), LINE_REACH_PX)).toBeNull();
  });

  test('a press that is no move leaves the plan as it is, and Merge says what to do', () => {
    const [[, c]] = casesFor([ONE]);
    const read = emptyPlan(c.read(toEdge(emptyPlan(c.page()), ONE, 'left')));
    const stay = drag(read, near(ONE, 'left', 8), {x: 20, y: middle(ONE).y});
    expect(stay.plan).toBe(read);
    expect(isOuterBorder(read, stay.held.ref)).toBe(false);
    expect(removeHeld(read, stay.held.ref, OPTIONS)).toMatchObject({plan: null, message: EDGE_SIDE_MESSAGE});
  });

  test('a drag past the other side is refused', () => {
    const [[, c]] = casesFor([ONE]);
    const read = emptyPlan(c.read(toEdge(emptyPlan(c.page()), ONE, 'left')));
    const held = heldLineAt(read, near(ONE, 'left', 8), LINE_REACH_PX)!;
    expect(changeLine(read, {line: held.ref, grip: 'middle', to: {x: 1790, y: middle(ONE).y}, snap: false}).plan).toBeNull();
  });
});

describe('after a Draw as template, which bakes the lines and marks into the template', () => {
  for (const [kind, c] of casesFor([ONE])) {
    for (const sides of [['left'], ['right'], ['top'], ['bottom'], ['left', 'top'], ['right', 'bottom']] as Side[][]) {
      test(`${kind} ${sides.join(' and ')}: dragged back`, () => {
        let out = emptyPlan(c.page());
        for (const side of sides) {
          out = toEdge(out, ONE, side);
        }
        const shows = c.read(out);
        const grid = shows.walls;
        const lines = pageLinesFor(grid, SIZE, [], new Set([0]), LAYERS);
        let plan = emptyPlan({walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN, planOn: 'outlines'});
        for (const side of [...sides].reverse()) {
          const panel = selectionOf(plan, [middle(ONE)]).panels[0].bounds;
          plan = drag(plan, near(panel, side, 8), onSide(ONE, side)).plan;
        }
        expectBorders(plan, ONE);
      });
    }
  }
});

describe('the sides in line at the edge go along (TASK-0107)', () => {
  const lefts = [RECTS[0], RECTS[2], RECTS[4]];
  for (const [kind, c] of casesFor(RECTS)) {
    test(`${kind}: all three left sides come back, after the drag out and on a page read again`, () => {
      const out = toEdge(emptyPlan(c.page()), RECTS[0], 'left', []);
      for (const plan of [out, emptyPlan(c.read(out))]) {
        const back = drag(plan, near(RECTS[0], 'left', 8), onSide(RECTS[0], 'left'), false, []).plan;
        lefts.forEach(r => expectBorders(back, r, ['left']));
      }
    });
    test(`${kind}: with one panel selected only its side comes back`, () => {
      const out = toEdge(emptyPlan(c.page()), RECTS[0], 'left', []);
      const back = drag(out, near(RECTS[0], 'left', 8), onSide(RECTS[0], 'left'), false, [middle(RECTS[0])]).plan;
      expectBorders(back, RECTS[0], ['left']);
      expect(heldLineAt(back, near(RECTS[2], 'left', 8), LINE_REACH_PX)?.atEdge).toBe(true);
    });
  }
});

/**
 * The three drags of 2026-12-27 19:52 that were refused on the tablet. The page there cannot be rebuilt from the log: this is
 * a page of seven panels, one wide in the second row, whose left side was dragged out and put back with its button. The grip
 * moved left by 83, 95 and 15 page pixels.
 */
describe('the drags of 19:52 on a left side put back beside sides at the edge', () => {
  const rows = [[120, 664], [712, 1256], [1304, 1848], [1896, 2440]];
  const seven = rows.flatMap(([top, bottom], i) => (i === 1 ? [{left: 120, top, right: 1800, bottom}] : [{left: 120, top, right: 936, bottom}, {left: 984, top, right: 1800, bottom}]));
  const [first, , wide] = seven;
  for (const [kind, c] of casesFor(seven).filter(x => x[0] !== 'plugin')) {
    test(`${kind}: all three work`, () => {
      let plan = drag(emptyPlan(c.page()), onSide(first, 'left'), near(first, 'left', 4), true, [middle(first), middle(wide)]).plan;
      for (const press of [{kind: 'remove', side: 'top'}, {kind: 'add', side: 'top', options: OPTIONS}, {kind: 'add', side: 'left', options: OPTIONS}] as const) {
        const a = addRequest(plan, {...press, panels: [middle(wide)]});
        expect(a.message).toBe('');
        plan = a.plan!;
      }
      for (const by of [-83, -95, -15]) {
        const held = heldLineAt(plan, {x: 116, y: 985}, LINE_REACH_PX)!;
        const done = changeLine(plan, {line: held.ref, grip: 'middle', to: {x: held.ends[0].x + by, y: 985}, snap: true, together: []});
        expect([by, done.message, done.plan !== null]).toEqual([by, '', true]);
      }
    });
  }
});
