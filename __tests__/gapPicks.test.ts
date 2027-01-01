/**
 * TASK-0218: with panels selected, a pick on Gaps changes every gap of that direction beside or between them, on the page as
 * well as planned, as one step. No device calls.
 * @format
 */
import {panelsToDraw} from '../src/pagePlan';
import {changeHeld, heldAt, heldLines} from '../src/outlineHeld';
import {addLine, addRequest, emptyPlan, planNow, pressed, pressWay, selectionAfter, undoPress, type OutlinePlan, type OutlineStore} from '../src/outlinePlan';
import {changeSetting, settingsShown} from '../src/outlineSettings';
import {BORDER_NOT_HELD_MESSAGE, GAPS_STAY_MESSAGE, GAP_TOO_NARROW_MESSAGE, MOVE_NOT_ALONE_MESSAGE, moveTooNarrowLine} from '../src/plan';
import type {Outline} from '../src/outlineShape';
import {MIN_PANEL_PX} from '../src/edits';
import {areaIn} from '../src/outlineChange';
import {LANDSCAPE_LAYOUTS, UPRIGHT_LAYOUTS, layoutPanels, sameMargins} from '../src/layouts';
import {box, border, pageWith, panel, text} from '../testing/outlinePanels';

const options = {gaps: {sideBySide: 20, stacked: 20}, units: 768, penColor: 0};
const on = (...panels: Outline[]) => emptyPlan(pageWith(panels));
/** Two rows of two panels with gaps of 20 px. */
const four = () => on(box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 340, 600), box('p3', 360, 320, 620, 600));
const pick = (plan: OutlinePlan, selected: string[], way: 'sideBySide' | 'stacked', px: number) => changeSetting(plan, selected, null, {gap: way, px}, options);
const shapes = (plan: OutlinePlan) => planNow(plan).panels.map(text);
const shown = (plan: OutlinePlan, selected: string[]) => settingsShown(plan, selected, null, options).gaps;

test('panels on the page: every gap of the picked way beside a selected panel changes around its own middle', () => {
  const plan = four();
  const out = pick(plan, ['p0'], 'sideBySide', 40);
  expect(shapes(out.plan)).toEqual(['80,80 330,80 330,300 80,300', '370,80 620,80 620,300 370,300', '80,320 340,320 340,600 80,600', '360,320 620,320 620,600 360,600']);
  expect([out.message, selectionAfter(plan, out, ['p0'])]).toEqual(['', ['p0']]);
  expect(shown(out.plan, ['p0'])).toEqual({sideBySide: 40, stacked: 20});
  // The other way: only the gap under p0.
  const under = pick(plan, ['p0'], 'stacked', 40);
  expect(shapes(under.plan)).toEqual(['80,80 340,80 340,290 80,290', '360,80 620,80 620,300 360,300', '80,330 340,330 340,600 80,600', '360,320 620,320 620,600 360,600']);
  // All of them: every gap, and the margins stay.
  const all = pick(plan, ['p0', 'p1', 'p2', 'p3'], 'sideBySide', 40);
  expect(shapes(all.plan)).toEqual(['80,80 330,80 330,300 80,300', '370,80 620,80 620,300 370,300', '80,320 330,320 330,600 80,600', '370,320 620,320 620,600 370,600']);
});

test('two panels on one side of a border move together, also with one of them selected', () => {
  const plan = on(box('a', 80, 80, 340, 300), box('b', 360, 80, 620, 300), box('c', 80, 320, 620, 600));
  const out = pick(plan, ['a'], 'stacked', 40);
  expect(shapes(out.plan)).toEqual(['80,80 340,80 340,290 80,290', '360,80 620,80 620,290 360,290', '80,330 620,330 620,600 80,600']);
});

test('a slanted gap changes and keeps its slant', () => {
  const plan = on(
    panel('l', [{x: 80, y: 80}, {x: 300, y: 80}, {x: 360, y: 600}, {x: 80, y: 600}]),
    panel('r', [{x: 320, y: 80}, {x: 620, y: 80}, {x: 620, y: 600}, {x: 380, y: 600}]),
  );
  expect(shown(plan, ['l']).sideBySide).toBe(20);
  const out = pick(plan, ['l'], 'sideBySide', 40);
  expect(shapes(out.plan)).toEqual(['80,80 290,80 350,600 80,600', '330,80 620,80 620,600 390,600']);
});

test('margins and borders with no gap stay', () => {
  const plan = on(box('p0', 80, 80, 350, 600), box('p1', 350, 80, 620, 600));
  expect(pick(plan, ['p0', 'p1'], 'sideBySide', 40).plan).toBe(plan);
  expect(pick(plan, ['p0', 'p1'], 'stacked', 40).plan).toBe(plan);
});

/** An empty page cut into a Grid of three columns, whose panels are all selected. */
function grid() {
  const empty = emptyPlan(pageWith([areaIn({size: {width: 700, height: 900}, margin: pageWith([]).margin})]));
  const out = pressWay(empty, ['area'], {kind: 'grid', across: 3, down: 1}, options);
  return {plan: out.plan, ids: out.made};
}

test('a planned Grid of which a part is selected: only the gaps beside that part change', () => {
  const {plan, ids} = grid();
  const was = shapes(plan);
  const out = pick(plan, [ids[0]], 'sideBySide', 40);
  expect(out.plan.steps.map(s => s.request.kind)).toEqual(['grid', 'border']);
  const now = planNow(out.plan).panels;
  expect([now[1].corners[0].x - now[0].corners[1].x, now[2].corners[0].x - now[1].corners[1].x]).toEqual([40, 20]);
  expect(text(now[2])).toBe(was[2]);
  expect(shown(out.plan, [ids[1]]).sideBySide).toBe('mixed');
});

test('a Grid whose gaps all lie beside the selection is changed itself', () => {
  const {plan, ids} = grid();
  const out = pick(plan, [ids[1]], 'sideBySide', 40);
  expect(out.plan.steps.map(s => s.request)).toMatchObject([{kind: 'grid', options: {gaps: {sideBySide: 40, stacked: 20}}}]);
  expect(shown(out.plan, ids)).toMatchObject({sideBySide: 40});
});

test('a part changed before does not keep its gap when all are picked later', () => {
  const {plan, ids} = grid();
  const part = pick(plan, [ids[0]], 'sideBySide', 40).plan;
  const all = pick(part, ids, 'sideBySide', 30).plan;
  const now = planNow(all).panels;
  expect([now[1].corners[0].x - now[0].corners[1].x, now[2].corners[0].x - now[1].corners[1].x].map(Math.round)).toEqual([30, 30]);
});

test('a planned line across two rows changes only beside the selected panels', () => {
  const rows = on(box('p0', 80, 80, 620, 300), box('p1', 80, 320, 620, 600));
  const cut = addLine(rows, [], {at: {x: 350, y: 200}, direction: 'sideBySide', options, snap: false});
  const out = pick(cut.plan, [cut.made[0]], 'sideBySide', 40);
  expect(out.plan.steps.map(s => s.request.kind)).toEqual(['line', 'border']);
  expect(planNow(out.plan).panels.map(o => o.corners[1].x)).toEqual([330, 620, 340, 620]);
  // Selected on both rows, the line itself is changed.
  expect(pick(cut.plan, cut.made, 'sideBySide', 40).plan.steps.map(s => s.request.kind)).toEqual(['line']);
});

test('a second pick for the same panels changes the first step, and one Undo takes a pick back', () => {
  const plan = four();
  const first = pick(plan, ['p0'], 'sideBySide', 40).plan;
  const second = pick(first, ['p0'], 'sideBySide', 60).plan;
  expect(second.steps).toHaveLength(1);
  expect(shapes(second)).toEqual(shapes(pick(plan, ['p0'], 'sideBySide', 60).plan));
  const all = pick(second, ['p0', 'p1', 'p2', 'p3'], 'sideBySide', 30).plan;
  expect(planNow(all).panels.map(o => o.corners[1].x)).toEqual([335, 620, 335, 620]);
  let store: OutlineStore<null> = {plan, undo: [], redo: []};
  store = pressed(store, pick(store.plan, ['p0', 'p2'], 'stacked', 44).plan, null);
  expect(undoPress(store, null)!.store.plan).toBe(plan);
});

test('one gap that cannot change keeps all of them, and says why', () => {
  // The right hand column has no room for a wider gap.
  const narrow = 360 + MIN_PANEL_PX + 20;
  const plan = on(box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 340, 600), box('p3', 360, 320, narrow - 12, 600));
  const out = pick(plan, ['p0', 'p1', 'p2', 'p3'], 'sideBySide', 96);
  expect([out.plan === plan, out.message]).toEqual([true, moveTooNarrowLine(MIN_PANEL_PX)]);
  const thick = on(box('p0', 80, 80, 340, 300, border(20)), box('p1', 360, 80, 620, 300, border(20)));
  expect(pick(thick, ['p0'], 'sideBySide', 12).message).toBe(GAP_TOO_NARROW_MESSAGE);
});

test('a gap whose sides do not end level, or beside an L, refuses the pick', () => {
  const uneven = on(box('a', 80, 80, 340, 600), box('b', 360, 80, 620, 300));
  expect(pick(uneven, ['a'], 'sideBySide', 40)).toMatchObject({plan: uneven, message: MOVE_NOT_ALONE_MESSAGE});
  const l = panel('l', [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 320}, {x: 620, y: 320}, {x: 620, y: 600}, {x: 80, y: 600}]);
  const besideL = on(l, box('p1', 360, 80, 620, 300));
  expect(pick(besideL, ['p1'], 'sideBySide', 40)).toMatchObject({plan: besideL, message: BORDER_NOT_HELD_MESSAGE});
});

test('Draw gets the new gap', () => {
  const out = pick(four(), ['p0', 'p1', 'p2', 'p3'], 'stacked', 44);
  const draw = panelsToDraw(out.plan);
  const ys = draw.panels.flatMap(p => (p.kind === 'sides' ? [p.corners[0].y, p.corners[3].y] : []));
  expect([...new Set(ys)].sort((a, b) => a - b)).toEqual([80, 288, 332, 600]);
});

test('a place without its borders: as for a held line, one in a row follows and one alone stays', () => {
  const held = (plan: OutlinePlan) => changeHeld(plan, heldAt(plan, {x: 350, y: 200})!, {gap: 40}).plan;
  // Border off on the right panel of a planned pair: its sides still belong to the line.
  const empty = emptyPlan(pageWith([areaIn({size: {width: 700, height: 900}, margin: pageWith([]).margin})]));
  const cut = pressWay(empty, ['area'], {kind: 'grid', across: 2, down: 1}, options);
  const off = addRequest(cut.plan, {kind: 'remove'}, [cut.made[1]]).plan;
  expect(shapes(pick(off, [cut.made[0]], 'sideBySide', 40).plan)).toEqual(shapes(held(off)));
  // The same on the page: the place lies alone across, so there is no gap to change.
  const page = addRequest(on(box('p0', 80, 80, 340, 600), box('p1', 360, 80, 620, 600)), {kind: 'remove'}, ['p1']).plan;
  expect(pick(page, ['p0'], 'sideBySide', 40).plan).toBe(page);
});

// TASK-0220.

/** The panels' widths from left to right of a planned row. */
const widths = (plan: OutlinePlan) => planNow(plan).panels.map(o => Math.round(o.corners[1].x - o.corners[0].x));

/** Borders of 6 and 9 px: one lies on whole pixels, the other half a pixel off. */
const unlike = () => on(box('a', 80, 80, 340, 600), box('b', 360, 80, 620, 600, border(9)));

test('− and + reach the next whole number between borders of an even and an odd width', () => {
  let plan = pick(unlike(), ['a', 'b'], 'sideBySide', 48).plan;
  const seen = [shown(plan, ['a']).sideBySide as number];
  for (const by of [-1, -1, -1, -1, 1, 1, 1, 1]) {
    plan = pick(plan, ['a', 'b'], 'sideBySide', (shown(plan, ['a']).sideBySide as number) + by).plan;
    seen.push(shown(plan, ['a']).sideBySide as number);
  }
  expect(seen).toEqual([48, 47, 46, 45, 44, 45, 46, 47, 48]);
});

test('a pick of the number that is there adds no step', () => {
  const plan = unlike();
  const first = pick(plan, ['a', 'b'], 'sideBySide', 24).plan;
  expect(pick(first, ['a', 'b'], 'sideBySide', 24).plan).toBe(first);
  // A gap read half a pixel short of the number the row shows.
  const read = on(box('a', 80, 80, 340, 600), box('b', 363.5, 80, 620, 600, border(9)));
  expect(shown(read, ['a']).sideBySide).toBe(24);
  expect(pick(read, ['a'], 'sideBySide', 24).plan).toBe(read);
});

test('all picked after a part pick gives the page of one pick of all', () => {
  const empty = emptyPlan(pageWith([areaIn({size: {width: 1400, height: 900}, margin: pageWith([]).margin})]));
  const out = pressWay(empty, ['area'], {kind: 'grid', across: 5, down: 1}, options);
  const [plan, ids] = [out.plan, out.made];
  for (const [part, all] of [[40, 96], [96, 12], [40, 41]]) {
    const direct = pick(plan, ids, 'sideBySide', all).plan;
    const two = pick(pick(pick(plan, [ids[0]], 'sideBySide', part).plan, [ids[4]], 'sideBySide', part).plan, ids, 'sideBySide', all);
    expect([two.message, shapes(two.plan)]).toEqual(['', shapes(direct)]);
    // With nothing selected every planned line changes, so the same.
    const none = pick(pick(plan, [ids[0]], 'sideBySide', part).plan, [], 'sideBySide', all).plan;
    expect(widths(none)).toEqual(widths(direct));
  }
  // The number the page had before: the part pick is gone.
  const back = pick(pick(plan, [ids[0]], 'sideBySide', 40).plan, ids, 'sideBySide', 20).plan;
  expect([back.steps.length, shapes(back)]).toEqual([1, shapes(plan)]);
});

/** Two rows whose cuts lie 40 px apart: neither border ends level, both together do. */
const stepped = () => on(box('a', 80, 80, 250, 300), box('b', 310, 80, 620, 300), box('c', 80, 320, 290, 600), box('d', 330, 320, 620, 600));

test('a border that cannot move without the one beside it refuses the pick', () => {
  const plan = stepped();
  expect(pick(plan, ['a'], 'stacked', 40)).toMatchObject({plan, message: MOVE_NOT_ALONE_MESSAGE});
  // With a panel of each selected, both move as one.
  const both = pick(plan, ['a', 'b'], 'stacked', 40);
  expect([both.message, planNow(both.plan).panels.map(o => o.corners[0].y)]).toEqual(['', [80, 80, 330, 330]]);
});

/** Two rows cut by one planned line, and both lower places without their borders. */
function emptied() {
  const cut = addLine(on(box('p0', 80, 80, 620, 300), box('p1', 80, 320, 620, 600)), [], {at: {x: 350, y: 200}, direction: 'sideBySide', options, snap: false});
  const ids = planNow(cut.plan).panels.map(o => o.id);
  return {plan: addRequest(cut.plan, {kind: 'remove'}, ids.slice(2)).plan, ids};
}

test('places without borders in a row that is not selected stay', () => {
  const {plan, ids} = emptied();
  const out = pick(plan, ids.slice(0, 2), 'sideBySide', 60);
  expect(shapes(out.plan).slice(2)).toEqual(shapes(plan).slice(2));
  expect(planNow(out.plan).panels.map(o => o.corners[1].x).slice(0, 2)).toEqual([320, 620]);
});

test('two selected planned places without borders take the new gap', () => {
  const {plan, ids} = grid();
  const off = addRequest(plan, {kind: 'remove'}, ids).plan;
  const out = pick(off, ids, 'sideBySide', 60);
  expect(out.plan.steps.map(s => s.request)).toMatchObject([{kind: 'grid', options: {gaps: {sideBySide: 60}}}, {kind: 'remove'}]);
  expect([out.message, shown(out.plan, ids).sideBySide]).toEqual(['', 60]);
});

test('a gap beside the selected panels that stays is said', () => {
  const lean = on(box('a', 80, 80, 340, 600), panel('b', [{x: 360, y: 80}, {x: 620, y: 80}, {x: 620, y: 600}, {x: 380, y: 600}]));
  const ink = on(box('a', 80, 80, 340, 600), {...box('i', 360, 80, 620, 600), ink: [{left: 365, top: 85, right: 615, bottom: 595}]});
  const wide = on(box('a', 80, 80, 280, 600), box('b', 400, 80, 620, 600));
  for (const plan of [lean, ink, wide]) {
    expect(pick(plan, ['a'], 'sideBySide', 60)).toMatchObject({plan, message: GAPS_STAY_MESSAGE});
  }
  // One gap changes and the other one stays.
  const some = on(box('a', 80, 80, 340, 300), box('b', 360, 80, 620, 300), box('c', 80, 320, 280, 600), box('d', 400, 320, 620, 600));
  const out = pick(some, ['a', 'c'], 'sideBySide', 40);
  expect([out.plan === some, out.message]).toEqual([false, GAPS_STAY_MESSAGE]);
  // A place without borders between two panels is no gap that stays.
  const between = addRequest(on(box('p0', 80, 80, 200, 600), box('p1', 220, 80, 480, 600), box('p2', 500, 80, 620, 600)), {kind: 'remove'}, ['p1']).plan;
  expect(pick(between, ['p0', 'p2'], 'sideBySide', 40).message).toBe('');
});

test('after a gap pick on a Layout the same panels are selected', () => {
  const size = {width: 1920, height: 2560};
  const empty = emptyPlan({...pageWith([areaIn({size, margin: sameMargins(120)})]), size, margin: sameMargins(120)});
  const wrong: string[] = [];
  for (const {id} of UPRIGHT_LAYOUTS) {
    const made = pressWay(empty, ['area'], {kind: 'layout', layout: id}, options);
    for (const way of ['sideBySide', 'stacked'] as const) {
      for (const one of made.made) {
        const out = pick(made.plan, [one], way, 48);
        if (out.plan !== made.plan && selectionAfter(made.plan, out, [one]).join() !== one) {
          wrong.push([id, way, one].join(' '));
        }
      }
    }
  }
  expect(wrong).toEqual([]);
});

test('planned gaps that differ show "Mixed"; gaps read from the page may differ by 4 px', () => {
  const {plan, ids} = grid();
  const part = pick(plan, [ids[0]], 'sideBySide', 24).plan;
  expect([shown(part, [ids[1]]).sideBySide, shown(part, [ids[0]]).sideBySide]).toEqual(['mixed', 24]);
  const read = on(box('a', 80, 80, 340, 600), box('b', 360, 80, 620, 600), box('c', 644, 80, 900, 600));
  expect(shown(read, ['b']).sideBySide).toBe(20);
});

test('every layout, read back 1 px off: with all panels selected the row shows one number, and a pick changes every gap', () => {
  const sets = [[UPRIGHT_LAYOUTS, {width: 1920, height: 2560}], [LANDSCAPE_LAYOUTS, {width: 2560, height: 1920}]] as const;
  const wrong: string[] = [];
  for (const [layouts, size] of sets) {
    for (const {id} of layouts) {
      let n = 0;
      const off = () => ((n++ * 7) % 3) - 1;
      const rects = layoutPanels(size, sameMargins(120), 48, id);
      const plan = emptyPlan({...pageWith(rects.map((r, i) => box('p' + i, r.left + off(), r.top + off(), r.right + off(), r.bottom + off()))), size});
      const ids = rects.map((_, i) => 'p' + i);
      for (const way of ['sideBySide', 'stacked'] as const) {
        const before = shown(plan, ids)[way];
        const out = pick(plan, ids, way, 70);
        const after = shown(out.plan, ids)[way];
        if (before === 'mixed' || out.message || (out.plan !== plan && after !== 70)) {
          wrong.push([id, way, before, after, out.message].join(' '));
        }
      }
    }
  }
  expect(wrong).toEqual([]);
});

test('a held border that shows the number picked adds no step (TASK-0220)', () => {
  // A gap of 47.5 px, which the row shows as 48.
  const plan = on(box('p0', 80, 80, 300, 600), box('p1', 347.5, 80, 620, 600));
  const held = heldLines(plan).find(b => b.direction === 'sideBySide' && !b.outer);
  if (!held) {
    throw new Error('the border between the two is not held');
  }
  expect(settingsShown(plan, [], held, options).gaps.sideBySide).toBe(48);
  expect(changeSetting(plan, [], held, {gap: 'sideBySide', px: 48}, options).plan).toBe(plan);
  expect(changeSetting(plan, [], held, {gap: 'sideBySide', px: 49}, options).plan).not.toBe(plan);
});
