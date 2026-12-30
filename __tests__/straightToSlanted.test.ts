/**
 * An upright or level line snaps to the place where a slanted gap of the row or column beside it ends (TASK-0161): a new
 * line, a moved planned line and a moved border, at the pen and after the lift, on outlines and on cells.
 */
import {plannedLines, removedPageLines} from '../src/edits';
import {gripAtPen, lineAtPen} from '../src/lineAtPen';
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

function pageOf(els: El[], planOn: 'cells' | 'outlines' = 'outlines'): PlanPage {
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
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(120), planOn};
}
const open = (els: El[], planOn?: 'cells' | 'outlines'): Plan => {
  const plan = emptyPlan(pageOf(els, planOn));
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

const alongMid = (d: Turned, i: 0 | 1) => (ROWS[d][i][0] + ROWS[d][i][1]) / 2;

/**
 * A slanted gap in row `slanted`, and where it ends at the edge that faces the other row: START + LEAN for the first
 * row, START for the second.
 */
const facing = (slanted: 0 | 1) => (slanted === 0 ? START + LEAN : START);
const withSlant = (d: Turned, slanted: 0 | 1, planOn?: 'cells' | 'outlines') => {
  const {plan} = cutRow(open(PAGES[d], planOn), d, slanted, START, START + LEAN);
  // As the page does while it waits for a tap; without it the pen does not know where the line shows.
  outlinesOf(plan);
  return plan;
};

/** A new line in the straight row, tapped at `at` across. */
const added = (plan: Plan, d: Turned, i: 0 | 1, at: number, snap = true) => must(addLine(plan, [row(d, i)], {at: pt(d, at, alongMid(d, i)), direction: d, options: OPTIONS, snap}));
const placeOfLine = (d: Turned, a: {plan: Plan; line: HeldRef}) => across(d, heldLine(a.plan, a.line)!.ends[0]);

const CASES = (['sideBySide', 'stacked'] as const).flatMap(d => [[d, 'after the slanted one', 0 as const, 1 as const] as const, [d, 'before the slanted one', 1 as const, 0 as const] as const]);

describe.each(CASES)('a straight %s line in the row or column %s', (d, _name, slanted, straight) => {
  const end = facing(slanted);
  /** The other end of the slanted gap, one row or column away from the line: no place. */
  const farEnd = slanted === 0 ? START : START + LEAN;
  const side = d === 'sideBySide' ? ['above', 'below'][slanted] : ['left', 'right'][slanted];

  it.each([-50, 40])('snaps a new line %i px off to the end of the slanted gap, at the pen as after the lift', off => {
    const plan = withSlant(d, slanted);
    const pen = lineAtPen(plan, [row(d, straight)], pt(d, end + off, alongMid(d, straight)), d, 48, true);
    expect(pen.snapped).toBe('gap');
    expect(pen.name).toContain(side);
    expect(Math.abs(pen.at - end)).toBeLessThanOrEqual(2);
    const line = added(plan, d, straight, end + off);
    expect(line.snapped).toBe('gap');
    expect(placeOfLine(d, line)).toBe(pen.at);
  });

  it('takes no other place along the slanted gap', () => {
    const plan = withSlant(d, slanted);
    for (const at of [farEnd, (farEnd + end) / 2 + (end > farEnd ? -8 : 8)]) {
      const line = added(plan, d, straight, at);
      expect(line.snapped).not.toBe('gap');
    }
  });

  it('is the same on cells', () => {
    const line = added(withSlant(d, slanted, 'cells'), d, straight, end + 40);
    expect(placeOfLine(d, line)).toBe(placeOfLine(d, added(withSlant(d, slanted), d, straight, end + 40)));
    expect(line.snapped).toBe('gap');
  });

  it.each([
    ['planned', false, 'outlines'],
    ['on the page', true, 'outlines'],
    ['planned', false, 'cells'],
    ['on the page', true, 'cells'],
  ] as const)('snaps a moved line that is %s (%s, %s) there, at the pen as after the lift', (_w, onPage, planOn) => {
    const second = added(withSlant(d, slanted, planOn), d, straight, end + 300, false);
    let plan = second.plan;
    let ref: HeldRef = second.line;
    if (onPage) {
      plan = open(drawn(PAGES[d], second.plan), planOn);
      ref = heldLineAt(plan, pt(d, end + 300, alongMid(d, straight)), 24)!.ref;
    }
    const held = wholeLine(plan, ref, [row(d, straight)])!;
    const to = pt(d, end + 40, alongMid(d, straight));
    const shown = gripAtPen(held, 'middle', to, true, heldSnapTargets(plan, ref, [row(d, straight)]));
    expect(shown.snapped).toBe('gap');
    expect(Math.abs(across(d, shown.line.a) - end)).toBeLessThanOrEqual(2);
    const moved = must(changeLine(plan, {line: ref, together: [row(d, straight)], grip: 'middle', to, snap: true}));
    expect(moved.snapped).toBe('gap');
    expect(Math.abs(placeOfLine(d, moved) - across(d, shown.line.a))).toBeLessThanOrEqual(1);
  });
});

/** The owner's page 17: the second row ends at y 1256 with a slanted gap whose end lies from x 1355 to 1404, and the third row,
 * from y 1304 to 1848, has an upright cut from x 938 to 984. */
describe('the third row under a slanted gap, with the numbers of page 17', () => {
  const rows = [...box(120, 120, 1800, 660), ...box(120, 708, 1800, 1256), ...box(120, 1304, 1800, 1848)];
  const at = (y: number) => ({x: 400, y});
  /** A slanted cut in one row whose end at `endY` has its middle at x 1380, from 1230 at the other end. */
  const slantedIn = (plan: Plan, y: number, top: number, bottom: number) => {
    const line = must(addLine(plan, [at(y)], {at: {x: 1300, y}, direction: 'sideBySide', options: OPTIONS, snap: false}));
    const a = must(changeLine(line.plan, {line: line.line, grip: 'from', to: {x: 1230, y: top}, snap: false}));
    return must(changeLine(a.plan, {line: a.line, grip: 'to', to: {x: 1380, y: bottom}, snap: false})).plan;
  };

  it('takes the upright cut of the third row under the end of the gap', () => {
    const slanted = slantedIn(open(rows), 980, 708, 1256);
    const cut = must(addLine(slanted, [at(1570)], {at: {x: 961, y: 1570}, direction: 'sideBySide', options: OPTIONS, snap: false}));
    const plan = open(drawn(rows, cut.plan));
    const held = heldLineAt(plan, {x: 961, y: 1570}, 24)!;
    const moved = must(changeLine(plan, {line: held.ref, together: [], grip: 'middle', to: {x: 1350, y: 1570}, snap: true}));
    expect(moved.snapped).toBe('gap');
    expect(Math.abs(heldLine(moved.plan, moved.line)!.ends[0].x - 1380)).toBeLessThanOrEqual(1);
  });

  it('takes it under a slanted gap two rows up too, as under a straight one', () => {
    const slanted = slantedIn(open(rows), 390, 120, 660);
    const line = must(addLine(slanted, [at(1570)], {at: {x: 1350, y: 1570}, direction: 'sideBySide', options: OPTIONS, snap: true}));
    expect(line.snapped).toBe('gap');
    expect(Math.abs(heldLine(line.plan, line.line)!.ends[0].x - 1380)).toBeLessThanOrEqual(1);
  });
});
