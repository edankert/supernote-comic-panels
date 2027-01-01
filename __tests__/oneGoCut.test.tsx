/**
 * A cut made in one go across several panels is held and changed per selected panel, like cuts made one by one (TASK-0158).
 */
import '../testing/plainGrids';
import {plannedLines, removedPageLines} from '../src/edits';
import type {Point} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {
  addLine,
  addRequest,
  changeLine,
  changeSetting,
  emptyPlan,
  heldLineAt,
  heldSnapTargets,
  outlinesOf,
  planChanges,
  pressed,
  removeHeld,
  settingsShown,
  undoPress,
  wholeLine,
  type HeldRef,
  type Plan,
  type PlanPage,
  type WholeLine,
} from '../src/requests';
import type {SplitDirection} from '../src/layouts';

const SIZE = {width: 1920, height: 2560};
type El = {a: Point; b: Point; w: number; white: boolean; colour?: number; user?: boolean};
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
      el: {layerNum: 0, numInPage: ref, userData: e.user ? '' : writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [e.a, e.b], penColor: e.white ? 254 : e.colour ?? 0, penWidth: e.w * 100}},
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
  return [...els.filter((_e, i) => !gone.has(i)), ...plannedLines(changes).map(l => ({a: l.a, b: l.b, w: l.units / 100, white: !!l.white, colour: l.penColor ?? 0}))];
}

const OPTIONS = {gaps: {sideBySide: 48, stacked: 48}, units: 800, penColor: 0};

type D = SplitDirection;
/** A point at `across` the cut and `along` it: x and y for an upright cut, y and x for a level one. */
const pt = (d: D, across: number, along: number): Point => (d === 'sideBySide' ? {x: across, y: along} : {x: along, y: across});
const acrossOf = (d: D, p: Point) => (d === 'sideBySide' ? p.x : p.y);
const alongOf = (d: D, p: Point) => (d === 'sideBySide' ? p.y : p.x);
const other = (d: D): D => (d === 'sideBySide' ? 'stacked' : 'sideBySide');
const must = <T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
};
const CUT = 900;
/** The two rows of an upright cut (the columns of a level one), from and to along the cut. */
const SPANS: [number, number][] = [[120, 1100], [1148, 1780]];
const mid = (row: number) => (SPANS[row][0] + SPANS[row][1]) / 2;
const rowsPage = (d: D) => SPANS.flatMap(([a, b]) => (d === 'sideBySide' ? box(120, a, 1800, b) : box(a, 120, b, 1800)));
const onePage = (d: D) => (d === 'sideBySide' ? box(120, 120, 1800, 1780) : box(120, 120, 1780, 1800));
const line = (plan: Plan, d: D, at: Point, selected: Point[] = []) => must(addLine(plan, selected, {at, direction: d, options: OPTIONS, snap: false}));

/** Each way to make a cut at `CUT` over both rows: the page, the plan, and the rows' own cells. */
const WAYS: Record<string, (d: D) => {els: El[]; plan: Plan}> = {
  'one line across two panels': d => ({els: rowsPage(d), plan: line(open(rowsPage(d)), d, pt(d, CUT, mid(0))).plan}),
  'a line cut across later': d => {
    const first = line(open(onePage(d)), d, pt(d, CUT, mid(0)));
    return {els: onePage(d), plan: line(first.plan, other(d), pt(other(d), 1124, 400)).plan};
  },
  'a Grid over two rows': d => {
    // A box whose middle, where the Grid cuts, lies at `CUT`.
    const els = d === 'sideBySide' ? box(120, 120, 1680, 1780) : box(120, 120, 1780, 1680);
    return {els, plan: must(addRequest(open(els), {kind: 'grid', across: 2, down: 2, options: OPTIONS, panels: [pt(d, 400, 400)]})).plan};
  },
  'cut one by one': d => {
    const first = line(open(rowsPage(d)), d, pt(d, CUT, mid(0)), [pt(d, 400, mid(0))]);
    return {els: rowsPage(d), plan: line(first.plan, d, pt(d, CUT, mid(1)), [pt(d, 400, mid(1))]).plan};
  },
  'borders on the page': d => {
    const plan = line(open(rowsPage(d)), d, pt(d, CUT, mid(0))).plan;
    const els = drawn(rowsPage(d), plan);
    return {els, plan: open(els)};
  },
};

/** The borders that show, each by its place across the cut, for one row. */
function borders(els: El[], plan: Plan, d: D, along: number, near = CUT) {
  return drawn(els, plan)
    .filter(l => !l.white && Math.abs(acrossOf(d, l.a) - acrossOf(d, l.b)) < 2 && Math.abs(acrossOf(d, l.a) - near) <= 60)
    .filter(l => Math.min(alongOf(d, l.a), alongOf(d, l.b)) <= along && Math.max(alongOf(d, l.a), alongOf(d, l.b)) >= along)
    .map(l => Math.round(acrossOf(d, l.a)))
    .sort((p, q) => p - q);
}
const rowsOf = (els: El[], plan: Plan, d: D, near = CUT) => [borders(els, plan, d, mid(0), near), borders(els, plan, d, mid(1), near)];
const piecesOf = (w: WholeLine) => w.pieces ?? [w];
/** The rows the held pieces reach. */
const rowsHeld = (w: WholeLine, d: D) =>
  [0, 1].filter(r => piecesOf(w).some(p => Math.min(alongOf(d, p.ends[0]), alongOf(d, p.ends[1])) < mid(r) && Math.max(alongOf(d, p.ends[0]), alongOf(d, p.ends[1])) > mid(r)));
const hold = (plan: Plan, d: D, row: number, selected: Point[]) => {
  const found = heldLineAt(plan, pt(d, CUT, mid(row)), 24, selected)!;
  return {ref: found.ref, whole: wholeLine(plan, found.ref, selected)!};
};
const move = (plan: Plan, d: D, ref: HeldRef, selected: Point[], by: number) =>
  must(changeLine(plan, {line: ref, together: selected, grip: 'middle', to: pt(d, CUT + by, alongOf(d, {x: heldWhole(plan, ref, selected).ends[0].x, y: heldWhole(plan, ref, selected).ends[0].y})), snap: false}));
const heldWhole = (plan: Plan, ref: HeldRef, selected: Point[]) => wholeLine(plan, ref, selected)!;
const beside = (d: D, row: number) => pt(d, CUT - 300, mid(row));

const sorted = (els: El[], plan: Plan) =>
  drawn(els, plan)
    .map(l => [l.a.x, l.a.y, l.b.x, l.b.y].map(Math.round).join(' ') + ' ' + l.w + ' ' + l.colour + (l.white ? ' white' : ''))
    .sort();

describe.each(['sideBySide', 'stacked'] as D[])('%s, one line across two panels: every change', d => {
  const {els, plan} = WAYS['one line across two panels'](d);
  const selected = [beside(d, 0)];
  const before = rowsOf(els, plan, d);
  const {ref} = hold(plan, d, 0, selected);
  const untouched = (next: Plan) => expect(rowsOf(els, next, d)[1]).toEqual(before[1]);

  it('gives the other row its own borders still, after − and + and a slant', () => {
    const nudged = must(changeLine(plan, {line: ref, together: selected, nudge: 'across', by: 1}));
    untouched(nudged.plan);
    expect(rowsOf(els, nudged.plan, d)[0]).not.toEqual(before[0]);
    const start = heldWhole(plan, ref, selected).ends[0];
    const slanted = must(changeLine(plan, {line: ref, together: selected, grip: 'from', to: pt(d, CUT + 60, alongOf(d, start)), snap: false}));
    untouched(slanted.plan);
    expect(rowsOf(els, slanted.plan, d)[0]).not.toEqual(before[0]);
  });

  it('takes a width, a colour and a gap for the held row only', () => {
    for (const change of [{width: 1600}, {colour: 157}, {gap: d, px: 96}] as const) {
      const done = must(changeSetting(plan, selected, ref, change, OPTIONS));
      untouched(done.plan);
      expect(sorted(els, done.plan)).not.toEqual(sorted(els, plan));
      // Back with nothing selected, both rows are one line again.
      const found = heldLineAt(done.plan, pt(d, CUT, mid(1)), 24, [])!;
      expect(rowsHeld(wholeLine(done.plan, found.ref, [])!, d)).toEqual([0, 1]);
    }
    expect(settingsShown(plan, selected, ref, OPTIONS).gaps[d]).toBe(48);
  });

  it('snaps a moved part back in line with the other row, and offers that place while it is dragged', () => {
    const away = move(plan, d, ref, selected, 60);
    const targets = heldSnapTargets(away.plan, away.line, selected)!;
    expect(targets).not.toBeNull();
    const to = pt(d, CUT + 10, mid(0));
    const back = must(changeLine(away.plan, {line: away.line, together: selected, grip: 'middle', to, snap: true}));
    expect(back.snapped).not.toBeNull();
    expect(rowsOf(els, back.plan, d)).toEqual(before);
  });

  it('merges the held row only', () => {
    const done = must(removeHeld(plan, ref, OPTIONS, selected));
    expect(rowsOf(els, done.plan, d)).toEqual([[], before[1]]);
  });

  it('keeps a later change to the other row', () => {
    const wider = must(changeSetting(plan, [beside(d, 1)], hold(plan, d, 1, [beside(d, 1)]).ref, {width: 1600}, OPTIONS));
    const found = hold(wider.plan, d, 0, selected);
    const done = move(wider.plan, d, found.ref, selected, 60);
    const widths = (p: Plan) => plannedLines(planChanges(p)).filter(l => l.units === 1600).length;
    expect(widths(done.plan)).toBe(widths(wider.plan));
    expect(rowsOf(els, done.plan, d)[1]).toEqual(rowsOf(els, wider.plan, d)[1]);
  });

  it('changes the one request, as before, with every panel beside it selected or none', () => {
    for (const chosen of [[], [beside(d, 0), beside(d, 1)]]) {
      const held = hold(plan, d, 0, chosen);
      expect(held.ref).toEqual({request: 1, line: 0});
      const done = move(plan, d, held.ref, chosen, 60);
      expect(done.plan.steps.length).toBe(plan.steps.length);
    }
  });

  it('plans the same borders on the cells as on the outlines', () => {
    const cellPlan = line(emptyPlan({...pageOf(els), planOn: 'cells'}), d, pt(d, CUT, mid(0))).plan;
    const onCells = move(cellPlan, d, hold(cellPlan, d, 0, selected).ref, selected, 60);
    expect(sorted(els, onCells.plan)).toEqual(sorted(els, move(plan, d, ref, selected, 60).plan));
  });

  it('ends as the same cut made one by one does', () => {
    const one = WAYS['cut one by one'](d);
    const same = move(one.plan, d, hold(one.plan, d, 0, selected).ref, selected, 60);
    expect(rowsOf(els, move(plan, d, ref, selected, 60).plan, d, CUT + 60)).toEqual(rowsOf(els, same.plan, d, CUT + 60));
    expect(sorted(els, move(plan, d, ref, selected, 60).plan)).toEqual(sorted(els, same.plan));
  });
});

/** Three rows cut by one line, and a slanted and a Layout cut. */
const THREE: [number, number][] = [[120, 600], [648, 1180], [1228, 1800]];
const threePage = THREE.flatMap(([a, b]) => box(120, a, 1800, b));
const reaches = (w: WholeLine, at: number) => piecesOf(w).some(p => p.ends[0].y < at && p.ends[1].y > at);

describe('other cuts made in one go', () => {
  const plan = line(open(threePage), 'sideBySide', {x: CUT, y: 360}).plan;
  const panel = (row: number) => ({x: 600, y: (THREE[row][0] + THREE[row][1]) / 2});
  const at = (p: Plan, row: number, selected: Point[]) => wholeLine(p, heldLineAt(p, {x: CUT, y: panel(row).y}, 24, selected)!.ref, selected)!;

  it('holds two of three rows when two are selected, and moves those only', () => {
    const selected = [panel(0), panel(2)];
    const held = at(plan, 0, selected);
    expect(THREE.map((_r, i) => reaches(held, panel(i).y))).toEqual([true, false, true]);
    const done = must(changeLine(plan, {line: held.ref, together: selected, grip: 'middle', to: {x: CUT + 60, y: 360}, snap: false}));
    expect([0, 1, 2].map(i => borders(threePage, done.plan, 'sideBySide', panel(i).y, CUT + (i === 1 ? 0 : 60)))).toEqual([0, 1, 2].map(i => borders(threePage, plan, 'sideBySide', panel(i).y).map(x => x + (i === 1 ? 0 : 60))));
  });

  it('holds one row of a slanted cut', () => {
    const start = at(plan, 0, []);
    const slant = must(changeLine(plan, {line: start.ref, together: [], grip: 'from', to: {x: CUT - 80, y: start.ends[0].y}, snap: false}));
    const whole = wholeLine(slant.plan, slant.line, [])!;
    expect(THREE.map((_r, i) => reaches(whole, panel(i).y))).toEqual([true, true, true]);
    const x = (y: number) => whole.ends[0].x + ((whole.ends[1].x - whole.ends[0].x) * (y - whole.ends[0].y)) / (whole.ends[1].y - whole.ends[0].y);
    const found = heldLineAt(slant.plan, {x: x(panel(0).y), y: panel(0).y}, 24, [panel(0)])!;
    const held = wholeLine(slant.plan, found.ref, [panel(0)])!;
    expect(THREE.map((_r, i) => reaches(held, panel(i).y))).toEqual([true, false, false]);
  });

  it.each(['grid2x2', 'grid2x3'] as const)('holds one row of the Layout %s', layout => {
    const els = box(120, 120, 1680, 1780);
    const laid = must(addRequest(open(els), {kind: 'layout', layout, options: OPTIONS, panels: [{x: 400, y: 400}]}));
    const found = heldLineAt(laid.plan, {x: CUT, y: 300}, 24, [{x: 400, y: 300}])!;
    const held = wholeLine(laid.plan, found.ref, [{x: 400, y: 300}])!;
    expect(reaches(held, 300)).toBe(true);
    expect(reaches(held, 1600)).toBe(false);
  });
});

describe.each(['sideBySide', 'stacked'] as D[])('%s', d => {
  describe.each(Object.keys(WAYS))('%s', name => {
    const {els, plan} = WAYS[name](d);
    const before = rowsOf(els, plan, d);
    const steps = plan.steps.length;

    it('holds only the piece beside the selected panel, and a tap plans nothing', () => {
      const {whole} = hold(plan, d, 0, [beside(d, 0)]);
      expect(rowsHeld(whole, d)).toEqual([0]);
      expect(plan.steps.length).toBe(steps);
    });

    it('holds the whole line with nothing selected, and with a panel not beside the tapped piece', () => {
      expect(rowsHeld(hold(plan, d, 0, []).whole, d)).toEqual([0, 1]);
      expect(rowsHeld(hold(plan, d, 0, [beside(d, 1)]).whole, d)).toEqual([0, 1]);
      expect(rowsHeld(hold(plan, d, 0, [beside(d, 0), beside(d, 1)]).whole, d)).toEqual([0, 1]);
    });

    it('moves only the held piece, one Undo takes it back, and back in line it is whole again', () => {
      const selected = [beside(d, 0)];
      const {ref} = hold(plan, d, 0, selected);
      const done = move(plan, d, ref, selected, 60);
      const after = rowsOf(els, done.plan, d);
      expect(after[1]).toEqual(before[1]);
      expect(rowsOf(els, done.plan, d, CUT + 60)[0]).toEqual(before[0].map(x => x + 60));
      expect(undoPress(pressed({plan, undo: []}, done.plan, {selection: [], ticks: new Map() as never}))!.store.plan).toBe(plan);
      const back = move(done.plan, d, done.line, selected, 0);
      expect(rowsOf(els, back.plan, d)).toEqual(before);
      const found = heldLineAt(back.plan, pt(d, CUT, mid(1)), 24, [])!;
      expect(rowsHeld(wholeLine(back.plan, found.ref, [])!, d)).toEqual([0, 1]);
      const again = move(back.plan, d, found.ref, [], 40);
      expect(rowsOf(els, again.plan, d, CUT + 40)).toEqual(before.map(row => row.map(x => x + 40)));
    });
  });
});
