/**
 * Lines over rows that lie a few pixels off one straight line, and picks and nudges with them (TASK-0147, TASK-0148). Runs in
 * four parts at the same time, with heldRows2, heldRows3 and heldRows4 (`testing/inParts.ts`).
 */
import {heldMiddle, partOfLine, plannedLines, removedPageLines} from '../src/edits';
import {gripAtPen} from '../src/lineAtPen';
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
  selectionOf,
  settingsShown,
  wholeLine,
  type HeldRef,
  type Plan,
  type PlanPage,
  type WholeLine,
} from '../src/requests';
import type {SplitDirection} from '../src/layouts';
import {inParts} from '../testing/inParts';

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
const pt = (d: SplitDirection, across: number, along: number): Point => (d === 'sideBySide' ? {x: across, y: along} : {x: along, y: across});
const across = (d: SplitDirection, p: Point) => (d === 'sideBySide' ? p.x : p.y);
const must = <T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
};

/** Rows one above the other (an upright cut) or columns side by side (a level one), as [from, to] along the cut. */
const SPANS: [number, number][] = [[120, 600], [648, 1180], [1228, 1800]];
/** The level page is the upright one with x and y changed round, on a page of the same size. */
const pageFor = (d: SplitDirection, count: number) => SPANS.slice(0, count).flatMap(([from, to]) => (d === 'sideBySide' ? box(120, from, 1800, to) : box(from, 120, to, 1800)));
const middleOfRow = (i: number) => (SPANS[i][0] + SPANS[i][1]) / 2;
const rowPanel = (d: SplitDirection, i: number) => pt(d, 400, middleOfRow(i));

type How = {offsets: number[]; lean: number; drawnRows?: number[]; units?: number[]};
const placeAt = (how: How, i: number, along: number) => Math.round(700 + how.lean * along + how.offsets[i]);
/** A cut in each row, `offsets` off one straight line; the rows in `drawnRows` are on the page and the others planned. */
function cuts(d: SplitDirection, how: How, others: El[] = []): {els: El[]; plan: Plan} {
  const cutRow = (plan: Plan, i: number): Plan => {
    let done: {plan: Plan; line: HeldRef; message: string} = must(addLine(plan, [rowPanel(d, i)], {at: pt(d, placeAt(how, i, middleOfRow(i)), middleOfRow(i)), direction: d, options: {...OPTIONS, units: how.units?.[i] ?? OPTIONS.units}, snap: false}));
    if (how.lean !== 0) {
      for (const [grip, end] of [['from', SPANS[i][0]], ['to', SPANS[i][1]]] as const) {
        done = must(changeLine(done.plan, {line: done.line, grip, to: pt(d, placeAt(how, i, end), end), snap: false}));
      }
    }
    return done.plan;
  };
  const rows = how.offsets.map((_o, i) => i);
  let els = [...pageFor(d, rows.length), ...others];
  let plan = open(els);
  const onPage = how.drawnRows ?? [];
  if (onPage.length > 0) {
    els = drawn(els, onPage.reduce(cutRow, plan));
    plan = open(els);
  }
  return {els, plan: rows.filter(i => !onPage.includes(i)).reduce(cutRow, plan)};
}
const tapRow = (plan: Plan, d: SplitDirection, how: How, i: number) => heldLineAt(plan, pt(d, placeAt(how, i, middleOfRow(i)), middleOfRow(i)), 24, [])!;
const wholeAt = (plan: Plan, d: SplitDirection, how: How, i: number): WholeLine => wholeLine(plan, tapRow(plan, d, how, i).ref, [])!;
const piecesOf = (w: WholeLine) => w.pieces ?? [w];
const named = (w: WholeLine) => piecesOf(w).map(p => p.ends.map(e => Math.round(e.x) + ',' + Math.round(e.y)).join(' '));

const DIRECTIONS = ['sideBySide', 'stacked'] as const;
const it = inParts(4);
const OFFSETS = [[0, 4, 8], [8, 0, 8], [6, 0, 6], [0, 6, 0]];

describe.each(DIRECTIONS)('which pieces are one %s line does not depend on the tapped piece (TASK-0147)', d => {
  it.each([0, 0.05, 0.3])('with a lean of %s, on the page and planned', lean => {
    for (const offsets of OFFSETS) {
      for (const drawnRows of [[], [0, 1, 2]]) {
        const how = {offsets, lean, drawnRows};
        const {plan} = cuts(d, how);
        const held = [0, 1, 2].map(i => named(wholeAt(plan, d, how, i)));
        expect([offsets, drawnRows, held[0]]).toEqual([offsets, drawnRows, held[1]]);
        expect([offsets, drawnRows, held[2]]).toEqual([offsets, drawnRows, held[1]]);
        // All three lie within 8 px of one straight line, but for the pieces 14 px and more apart.
        expect([offsets, held[1].length]).toEqual([offsets, 3]);
      }
    }
  });

  it('keeps together only pieces that lie on one straight line: 0, 12 and 24 px off are not one', () => {
    const how = {offsets: [0, 12, 24], lean: 0};
    const {plan} = cuts(d, how);
    const held = [0, 1, 2].map(i => named(wholeAt(plan, d, how, i)).length);
    expect(held).toEqual([1, 1, 1]);
  });
});

describe.each(DIRECTIONS)('− and + on the place of a %s line whose pieces lie a few pixels off (TASK-0147)', d => {
  it.each([
    ['two rows 6 px apart', [0, 6], []],
    ['two rows the other way', [6, 0], []],
    ['three rows', [0, 6, 0], []],
    ['three rows on the page', [8, 0, 8], [0, 1, 2]],
    ['planned and drawn mixed', [0, -6, 0], [0, 2]],
  ] as [string, number[], number[]][])('moves the whole line 4 px and + then − puts it back, %s', (_n, offsets, drawnRows) => {
    for (const lean of [0, 0.1]) {
      const how = {offsets, lean, drawnRows};
      const {plan} = cuts(d, how);
      // The first piece and the last one tapped.
      for (const i of [0, offsets.length - 1]) {
        const start = wholeAt(plan, d, how, i);
        let current = plan;
        let ref: HeldRef = tapRow(plan, d, how, i).ref;
        for (const by of [1, 1, -1, -1] as const) {
          const was = wholeLine(current, ref, [])!;
          const done = must(changeLine(current, {line: ref, together: [], nudge: 'across', by}));
          current = done.plan;
          ref = done.line;
          const now = wholeLine(current, ref, [])!;
          expect([lean, i, by, Math.round(across(d, heldMiddle(now)) - across(d, heldMiddle(was)))]).toEqual([lean, i, by, 4 * by]);
          expect(piecesOf(now)).toHaveLength(offsets.length);
        }
        expect(named(wholeLine(current, ref, [])!)).toEqual(named(start));
      }
    }
  });
});

/** The borders of the cut in one row as Draw would leave them: each by its width and colour. */
function looks(els: El[], plan: Plan, d: SplitDirection, how: How, i: number) {
  const along = (p: Point) => (d === 'sideBySide' ? p.y : p.x);
  const all = drawn(els, plan);
  const at = middleOfRow(i);
  const spans = (l: El) => Math.min(along(l.a), along(l.b)) <= at && Math.max(along(l.a), along(l.b)) >= at;
  const acrossAt = (l: El) => across(d, l.a) + ((across(d, l.b) - across(d, l.a)) * (at - along(l.a))) / (along(l.b) - along(l.a));
  const covered = (l: El) => !!l.user && all.some(w => w.white && spans(w) && Math.abs(acrossAt(w) - acrossAt(l)) <= 2);
  const found = all.filter(l => !l.white && !covered(l) && Math.abs(along(l.a) - along(l.b)) > 100 && spans(l) && Math.abs(acrossAt(l) - placeAt(how, i, at)) <= 60);
  return found.map(l => Math.round(l.w) + '/' + (l.colour ?? 0)).join(' ');
}

const MADE = [
  ['planned', [] as number[], false],
  ['on the page', [0, 1], false],
  ['one on the page and one planned', [0], false],
  ['drawn by the user', [0, 1], true],
] as const;

describe.each(DIRECTIONS.flatMap(d => MADE.flatMap(([name, rows, user]) => [0, 0.1].map(lean => [d, name, lean, rows, user] as const))))('two picks one after the other with a %s line held, %s, lean %s (TASK-0147)', (d, _name, lean, rows, user) => {
  const how: How = {offsets: [0, 0], lean, drawnRows: [...rows]};
  const made = (units?: number[]) => {
    const how2 = {...how, units};
    const found = cuts(d, how2);
    if (!user) {
      return found;
    }
    const els = found.els.map(e => ({...e, user: true}));
    return {els, plan: open(els)};
  };
  const pick = (plan: Plan, change: Parameters<typeof changeSetting>[3], selected: Point[] = []) => {
    const ref = heldLineAt(plan, pt(d, placeAt(how, 0, middleOfRow(0)), middleOfRow(0)), 24, selected)!.ref;
    return must(changeSetting(plan, selected, ref, change, OPTIONS)).plan;
  };
  const both = (els: El[], plan: Plan) => [0, 1].map(i => looks(els, plan, d, how, i));
  const shown = (plan: Plan) => {
    const s = settingsShown(plan, [], tapRow(plan, d, how, 0).ref, OPTIONS);
    return [s.width, s.colour];
  };

  it('keeps the first pick: width then colour, colour then width, with a Gaps pick between', () => {
    const {els, plan} = made();
    const wanted = ['16/157 16/157', '16/157 16/157'];
    expect(both(els, pick(pick(plan, {width: 1600}), {colour: 157}))).toEqual(wanted);
    expect(both(els, pick(pick(plan, {colour: 157}), {width: 1600}))).toEqual(wanted);
    const gapped = pick(pick(pick(plan, {width: 1600}), {gap: d, px: 64}), {colour: 157});
    expect(shown(gapped)).toEqual([1600, 157]);
  });

  it('keeps the width each piece had when the colour is picked for both', () => {
    const {els, plan} = made([1600, 800]);
    // A border of the user's is measured on cells, so 16 px can read as 15.
    const widths = (colour: number) => [expect.stringMatching(new RegExp('^1[56]/' + colour + ' 1[56]/' + colour + '$')), ['8/' + colour, '8/' + colour].join(' ')];
    expect(both(els, pick(plan, {colour: 157}))).toEqual(widths(157));
    expect(both(els, pick(pick(plan, {colour: 157}), {colour: 0}))).toEqual(widths(0));
  });
});

describe.each(DIRECTIONS)('a %s line held as one, planned and drawn pieces mixed, with Snap (TASK-0148)', d => {
  it.each([
    [[0, 0], []],
    [[0, 6], []],
    [[0, -6], [0]],
    [[6, 0], [0, 1]],
    [[0, 6, 0], [1]],
  ] as [number[], number[]][])('shows the line where the release puts it, offsets %j, on the page %j', (offsets, drawnRows) => {
    let corners = 0;
    for (const lean of [0.08, 0.3]) {
      const how = {offsets, lean, drawnRows};
      // Under two rows, a panel whose corner lies near the lower end of the line, so that Snap has a corner to find.
      const end = placeAt(how, offsets.length - 1, SPANS[1][1]) + 30;
      const beside = d === 'sideBySide' ? box(end, 1228, 1800, 1800) : box(1228, end, 1800, 1800);
      const {plan} = cuts(d, how, offsets.length === 2 ? beside : []);
      for (const i of [0, 1]) {
        const ref = tapRow(plan, d, how, i).ref;
        const w = wholeLine(plan, ref, [])!;
        for (const by of [-40, -6, -3, 6, 30]) {
          const middle = heldMiddle(w);
          const to = pt(d, across(d, middle) + by, d === 'sideBySide' ? middle.y : middle.x);
          const g = gripAtPen(w, 'middle', to, true, heldSnapTargets(plan, ref, []));
          const off = across(d, g.line.a) - across(d, w.ends[0]);
          const shown = piecesOf(w).map(p => {
            if (g.snapped !== 'gap') {
              return p.ends.map(e => across(d, e) + off);
            }
            const own = partOfLine(p, g.line)!;
            return [across(d, own.a), across(d, own.b)];
          });
          const done = changeLine(plan, {line: ref, together: [], grip: 'middle', to, snap: true});
          if (!done.plan) {
            continue;
          }
          const got = piecesOf(wholeLine(done.plan, done.line, [])!).map(p => p.ends.map(e => across(d, e)));
          corners += g.snapped === 'corner' ? 1 : 0;
          expect([lean, i, by, g.snapped, got.length]).toEqual([lean, i, by, g.snapped, shown.length]);
          const far = Math.max(...got.flatMap((p, k) => p.map((v, j) => Math.abs(v - shown[k][j]))));
          expect([lean, i, by, g.snapped, far <= 2.5 ? 'agrees' : far]).toEqual([lean, i, by, g.snapped, 'agrees']);
        }
      }
    }
    expect(corners > 0).toBe(offsets.length === 2);
  });
});

describe.each(DIRECTIONS)('a %s line held as one, at the edges of what can happen (TASK-0147)', d => {
  const how = {offsets: [0, 0, 0], lean: 0};

  it('is not broken by a row between whose borders are all off', () => {
    const {plan} = cuts(d, how);
    const panels = selectionOf(plan, [rowPanel(d, 1)]).panels;
    const off = must(addRequest(plan, {kind: 'remove', panels: panels.map(p => p.point)}));
    const held = [0, 2].map(i => named(wholeAt(off.plan, d, how, i)));
    expect(held[0]).toEqual(held[1]);
    const done = must(changeLine(off.plan, {line: tapRow(off.plan, d, how, 0).ref, together: [], nudge: 'across', by: 1}));
    expect(Math.round(across(d, heldMiddle(wholeLine(done.plan, done.line, [])!)))).toBe(Math.round(across(d, heldMiddle(wholeAt(off.plan, d, how, 0)))) + 4);
  });

  it('goes to the page edge as one, and the next tap holds it there', () => {
    const plan = open(pageFor(d, 2));
    const outer = heldLineAt(plan, pt(d, 120, middleOfRow(0)), 24, [])!;
    expect(piecesOf(wholeLine(plan, outer.ref, [])!)).toHaveLength(2);
    const done = must(changeLine(plan, {line: outer.ref, together: [], grip: 'middle', to: pt(d, 2, 900), snap: false}));
    const after = heldLineAt(done.plan, pt(d, 6, middleOfRow(0)), 24, []);
    expect(after).not.toBeNull();
    expect(wholeLine(done.plan, after!.ref, [])).not.toBeNull();
  });
});
