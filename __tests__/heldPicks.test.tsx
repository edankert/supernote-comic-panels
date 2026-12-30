import {plannedLines, removedPageLines} from '../src/edits';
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
  changeSetting,
  measureOneMore,
  outlinesKept,
  wholeLineKnown,
  settingsShown,
  undoPress,
  wholeLine,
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

type D = SplitDirection;
const rowPanel = (d: D, row: 0 | 1) => pt(d, 400, ALONG[d][row]);
const tap = (plan: Plan, d: D, at: number, along: number, selected: Point[] = []) => heldLineAt(plan, pt(d, at, along), 24, selected);
const held = (plan: Plan, d: D, selected: Point[] = [], at = CUT, row = 0): WholeLine => wholeLine(plan, tap(plan, d, at, ALONG[d][row], selected)!.ref, selected)!;
const press = (plan: Plan, after: Plan) => undoPress(pressed({plan, undo: []}, after, {selection: [], ticks: new Map() as never}))!.store.plan;
/** The borders of the cut in one row as Draw would leave them: each by its place across the cut, its width and its colour. */
function borders(els: El[], plan: Plan, d: D, row: 0 | 1, near = CUT) {
  const along = (p: Point) => (d === 'sideBySide' ? p.y : p.x);
  const all = drawn(els, plan);
  const spans = (l: El) => Math.min(along(l.a), along(l.b)) <= ALONG[d][row] && Math.max(along(l.a), along(l.b)) >= ALONG[d][row];
  // A line of the user's under a white mark is out of sight.
  const covered = (l: El) => !!l.user && all.some(w => w.white && spans(w) && Math.abs(across(d, w.a) - across(d, l.a)) <= 2 && Math.abs(across(d, w.a) - across(d, w.b)) < 2);
  return all
    .filter(l => !l.white && !covered(l) && Math.abs(across(d, l.a) - across(d, l.b)) < 2 && Math.abs(across(d, l.a) - near) <= 40)
    .filter(l => Math.min(along(l.a), along(l.b)) <= ALONG[d][row] && Math.max(along(l.a), along(l.b)) >= ALONG[d][row])
    .map(l => [Math.round(across(d, l.a)), Math.round(l.w), l.colour ?? 0])
    .sort((p, q) => p[0] - q[0]);
}
const middleOf = (b: number[][]) => Math.round((b[0][0] + b[b.length - 1][0]) / 2);

const cutRows = (els: El[], d: D, gaps: [number, number] = [48, 48]) => {
  const first = cut(open(els), d, CUT, ALONG[d][0], [rowPanel(d, 0)], gaps[0]);
  return cut(first.plan, d, CUT, ALONG[d][1], [rowPanel(d, 1)], gaps[1]).plan;
};
const MADE: [string, (d: D, gaps?: [number, number]) => {els: El[]; plan: Plan}][] = [
  ['both planned', (d, gaps) => ({els: PAGES[d], plan: cutRows(PAGES[d], d, gaps)})],
  ['both drawn', (d, gaps) => {
    const els = drawn(PAGES[d], cutRows(PAGES[d], d, gaps));
    return {els, plan: open(els)};
  }],
  ['one drawn and one planned', (d, gaps = [48, 48]) => {
    const els = drawn(PAGES[d], cut(open(PAGES[d]), d, CUT, ALONG[d][0], [rowPanel(d, 0)], gaps[0]).plan);
    return {els, plan: cut(open(els), d, CUT, ALONG[d][1], [rowPanel(d, 1)], gaps[1]).plan};
  }],
  ['drawn by hand', (d, gaps) => {
    const els = drawn(PAGES[d], cutRows(PAGES[d], d, gaps)).map(e => ({...e, user: true}));
    return {els, plan: open(els)};
  }],
];
const CASES = (['sideBySide', 'stacked'] as const).flatMap(d => MADE.map(([name, made]) => [d, name, made] as const));

describe.each(CASES)('a setting picked with a %s line over two rows held, %s', (d, _name, made) => {
  it.each([
    ['Border width', {width: 1200}],
    ['Border colour', {colour: 157}],
  ] as const)('changes every piece with %s, shows the value, and one Undo takes it back', (_n, change) => {
    const {els, plan} = made(d);
    const line = held(plan, d);
    expect(line.pieces).toHaveLength(2);
    const done = must(changeSetting(plan, [], line.ref, change, OPTIONS));
    for (const row of [0, 1] as const) {
      const found = borders(els, done.plan, d, row);
      expect(found).toHaveLength(2);
      expect([...new Set(found.map(l => ('width' in change ? l[1] : l[2])))]).toEqual(['width' in change ? 12 : 157]);
    }
    const shown = settingsShown(done.plan, [], held(done.plan, d).ref, OPTIONS);
    expect('width' in change ? shown.width : shown.colour).toBe('width' in change ? 1200 : 157);
    expect(press(plan, done.plan)).toBe(plan);
  });

  it('gives every gap the picked width, each at its own middle', () => {
    const {els, plan} = made(d, [48, 24]);
    const line = held(plan, d);
    const before = ([0, 1] as const).map(row => middleOf(borders(els, plan, d, row)));
    expect(settingsShown(plan, [], line.ref, OPTIONS).gaps[d]).toBe('mixed');
    const done = must(changeSetting(plan, [], line.ref, {gap: d, px: 64}, OPTIONS));
    for (const row of [0, 1] as const) {
      const found = borders(els, done.plan, d, row);
      expect(found).toHaveLength(2);
      expect(Math.abs(found[1][0] - found[0][0] - 64)).toBeLessThanOrEqual(2);
      expect(Math.abs(middleOf(found) - before[row])).toBeLessThanOrEqual(2);
    }
    expect(settingsShown(done.plan, [], held(done.plan, d).ref, OPTIONS).gaps[d]).toBe(64);
    expect(press(plan, done.plan)).toBe(plan);
  });

  it('refuses the whole pick, with a sentence, when one piece cannot take the gap', () => {
    const {plan} = made(d);
    const wide = must(changeSetting(plan, [], held(plan, d, [rowPanel(d, 0)]).ref, {width: 2000}, OPTIONS));
    const line = held(wide.plan, d);
    const done = changeSetting(wide.plan, [], line.ref, {gap: d, px: 16}, OPTIONS);
    expect(done.plan).toBeNull();
    expect(done.message).not.toBe('');
  });
});

describe.each(['sideBySide', 'stacked'] as const)('a %s line with the panels of one row selected', d => {
  const page = () => {
    const els = drawn(PAGES[d], cutRows(PAGES[d], d));
    return {els, plan: open(els)};
  };

  it.each([0, 1] as const)('holds the whole line when row %i is selected and the other is tapped (TASK-0153)', row => {
    const {els, plan} = page();
    const selected = [pt(d, 400, ALONG[d][row])];
    const other = (1 - row) as 0 | 1;
    const line = held(plan, d, selected, CUT, other);
    expect(line.pieces).toHaveLength(2);
    // A tap on the selected row holds only its piece.
    expect(held(plan, d, selected, CUT, row).pieces).toBeUndefined();
    const m = {x: (line.ends[0].x + line.ends[1].x) / 2, y: (line.ends[0].y + line.ends[1].y) / 2};
    const to = d === 'sideBySide' ? {x: m.x + 100, y: m.y} : {x: m.x, y: m.y + 100};
    const moved = must(changeLine(plan, {line: line.ref, together: selected, grip: 'middle', to, snap: false}));
    for (const r of [row, other]) {
      expect(middleOf(borders(els, moved.plan, d, r, CUT + 100))).toBe(middleOf(borders(els, plan, d, r)) + 100);
    }
  });
});

describe('a line over three rows', () => {
  const d = 'sideBySide';
  const three = [...box(120, 120, 1800, 800), ...box(120, 848, 1800, 1600), ...box(120, 1648, 1800, 2440)];
  const rows = [460, 1224, 2044];
  const at = (plan: Plan, x: number, row: number) => must(addLine(plan, [pt(d, 400, rows[row])], {at: {x, y: rows[row]}, direction: d, options: OPTIONS, snap: false})).plan;
  const pieces = (plan: Plan, row: number) => wholeLine(plan, heldLineAt(plan, {x: 900, y: rows[row]}, 24)!.ref, [])!.pieces?.length ?? 1;

  it('is one line over all three when each is cut there', () => {
    const plan = open(drawn(three, at(at(at(open(three), 900, 0), 900, 1), 900, 2)));
    expect(pieces(plan, 0)).toBe(3);
  });

  it.each([['cut elsewhere', 1300], ['not cut', 0]] as const)('ends at a middle row that is %s', (_n, x) => {
    let plan = at(at(open(three), 900, 0), 900, 2);
    plan = x ? at(plan, x, 1) : plan;
    for (const held0 of [plan, open(drawn(three, plan))]) {
      expect(pieces(held0, 0)).toBe(1);
      expect(pieces(held0, 2)).toBe(1);
    }
  });
});

describe('before the panels are measured', () => {
  it('says the whole line is not known yet, so the page shows the tapped piece first', () => {
    const plan = open(drawn(PAGES.sideBySide, cutRows(PAGES.sideBySide, 'sideBySide')));
    const ref = tap(plan, 'sideBySide', CUT, ALONG.sideBySide[0])!.ref;
    expect(outlinesKept(plan)).toBe(true);
    expect(wholeLineKnown(plan, ref, [])).toBe(false);
    while (measureOneMore(plan)) {
      // As the page does while it waits for a tap.
    }
    expect(wholeLineKnown(plan, ref, [])).toBe(true);
  });
});
