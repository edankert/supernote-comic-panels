/**
 * A panel whose borders Border off took keeps its exact shape while the plugin is open (TASK-0117, part 1), and Border off is
 * one switch for the whole panel (TASK-0119). Each plan is made both ways, on cells and on outlines.
 */
import {checkSeed} from '../testing/randomPlans';
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {cellIn} from '../src/pixels';
import {writeTag} from '../src/plan';
import {addLine, addRequest, borderOffDraft, borderOffShown, changeSetting, emptyPlan, emptyStore, keptOutlinesShown, panelsAt, planChanges, pressWay, pressed, redoPress, removeRequest, selectionAfter, selectionOf, toggleAt, undoPress, type Plan, type PlanOn} from '../src/requests';
import {TOOL_GROUPS, TOOL_NAMES} from '../src/ToolBar';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, middleOf, planPageOf} from '../testing/tapPage';
import {OPTIONS as TEMPLATE_OPTIONS, SLANTED_PANELS, templatePage, templatePanels} from '../testing/templatePage';
import {inParts} from '../testing/inParts';

const GAP = 48;

function ownLine(ref: number, a: Point, b: Point): ReadElement {
  return {
    ref,
    el: {layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}},
    points: [a, b],
    white: false,
    order: ref,
    straight: true,
    widthPx: 6,
  } as ReadElement;
}

/** Lines of this plugin along the sides of each shape; `skip` names sides (0 top, 1 right, 2 bottom, 3 left) a shape lacks. */
function elements(shapes: Point[][], skip: Record<number, number[]> = {}): ReadElement[] {
  const out: ReadElement[] = [];
  shapes.forEach((c, k) =>
    c.forEach((p, i) => {
      if (!skip[k]?.includes(i)) {
        out.push(ownLine(out.length, p, c[(i + 1) % c.length]));
      }
    }),
  );
  return out;
}

const corners = (r: Rect): Point[] => [
  {x: r.left, y: r.top},
  {x: r.right, y: r.top},
  {x: r.right, y: r.bottom},
  {x: r.left, y: r.bottom},
];

function grid(across: number, down: number, gap = GAP): Rect[] {
  const w = (1680 - gap * (across - 1)) / across;
  const h = (2320 - gap * (down - 1)) / down;
  return Array.from({length: across * down}, (_x, i) => {
    const left = 120 + (i % across) * (w + gap);
    const top = Math.round(120 + Math.floor(i / across) * (h + gap));
    return {left, top, right: left + w, bottom: Math.round(top + h)};
  });
}

const centre = (c: Point[]): Point => ({x: c.reduce((s, p) => s + p.x, 0) / c.length, y: c.reduce((s, p) => s + p.y, 0) / c.length});

const WAYS: PlanOn[] = ['cells', 'outlines'];
const planFor = (list: ReadElement[], way: PlanOn): Plan => emptyPlan(pageOn(planPageOf(list), way));

function done<T extends {plan: Plan | null; message: string}>(d: T): Plan {
  if (!d.plan) {
    throw new Error('refused: ' + d.message);
  }
  return d.plan;
}

/** A tap on Border off with these panels selected, as the page makes it. */
function press(plan: Plan, at: Point[]): {plan: Plan; selection: Point[]} {
  const selected = selectionOf(plan, at).panels;
  const draft = borderOffDraft(selected, OPTIONS) ?? {kind: 'remove' as const, panels: at};
  const after = done(addRequest(plan, draft));
  return {plan: after, selection: draft.kind === 'remove' ? selectionAfter(after) : selectionAfter(after)};
}

const off = (plan: Plan, ...at: Point[]) => press(plan, at).plan;
const state = (plan: Plan, at: Point[]) => borderOffShown(selectionOf(plan, at).panels);

function panel(plan: Plan, at: Point) {
  const r = toggleAt(plan, [], at);
  if (r.outcome !== 'added') {
    throw new Error('no panel at ' + at.x + ',' + at.y + ': ' + r.outcome);
  }
  return panelsAt(plan, r.points)[0];
}

/** How many cells lie in one panel and not in the other. */
function differ(a: ReturnType<typeof panel>, b: ReturnType<typeof panel>): number {
  return a.region.cells.reduce((n, v, i) => n + (v !== b.region.cells[i] ? 1 : 0), 0) / a.region.cells.reduce((n, v) => n + v, 0);
}

/** Border off and on again: the panel is closed again, where it was. */
function offAndOn(plan: Plan, at: Point, prepare: (p: Plan) => Plan = p => p): {before: ReturnType<typeof panel>; after: ReturnType<typeof panel>; gone: Plan; back: Plan} {
  const before = panel(plan, at);
  expect(state(plan, [at])).toBe('white');
  const gone = prepare(off(plan, at));
  const spot = panel(gone, at);
  expect(spot.emptyPage).toBe(true);
  expect(state(gone, [at])).toBe('black');
  const back = off(gone, at);
  const after = panel(back, at);
  expect(after.emptyPage).toBe(false);
  expect(state(back, [at])).toBe('white');
  return {before, after, gone, back};
}

function expectSame(before: ReturnType<typeof panel>, after: ReturnType<typeof panel>) {
  for (const side of ['left', 'top', 'right', 'bottom'] as const) {
    expect([side, Math.abs(after.bounds[side] - before.bounds[side]) <= 4 ? 'same' : after.bounds[side]]).toEqual([side, 'same']);
  }
  expect(differ(before, after)).toBeLessThan(0.01);
}

const lastLines = (plan: Plan) => (planChanges(plan).slice(-1)[0] as {lines: {a: Point; b: Point; white: boolean}[]}).lines;

/** These tests take long, so they run in 3 files at the same time: this one and those that end on a number (TASK-0123). */
const it = inParts(3);

describe('the toolbar (TASK-0119)', () => {
  it('has three rows, with Border off beside Clear drawing and no side buttons', () => {
    expect(TOOL_GROUPS).toEqual([
      ['stacked', 'sideBySide', 'grid', 'merge', 'snap'],
      ['selectAll', 'deselectAll', null, 'borderOff', 'clear'],
      ['undo', 'redo', null, 'start', 'layout'],
    ]);
    expect(Object.values(TOOL_NAMES).filter(n => / border$/.test(n))).toEqual([]);
  });
});

describe.each(WAYS)('a kept shape, planned on %s (TASK-0117)', way => {
  const three = grid(3, 3);
  const plain = () => planFor(elements(three.map(corners)), way);

  it('is kept when the Gaps value and the margins differ from the panel\'s own', () => {
    const narrow = grid(3, 3, 16);
    const base = planFor(elements(narrow.map(corners)), way);
    const plan = {...base, page: {...base.page, spotGaps: () => sameGaps(96), margin: sameMargins(300)}};
    const {before, after, gone} = offAndOn(plan, middleOf(narrow[4]));
    expect(panel(gone, middleOf(narrow[4])).bounds).toEqual(expect.objectContaining({left: expect.closeTo(narrow[4].left, -1), right: expect.closeTo(narrow[4].right, -1)}));
    expectSame(before, after);
    const [outline] = keptOutlinesShown(gone);
    corners(narrow[4]).forEach((p, i) => expect(Math.hypot(outline[i].x - p.x, outline[i].y - p.y)).toBeLessThanOrEqual(4));
  });

  it('is kept for a panel with a side at the page edge', () => {
    const rects = grid(3, 3).map((r, i) => (i === 3 ? {...r, left: 0} : r));
    const plan = planFor(elements(rects.map(corners), {3: [3]}), way);
    const at = middleOf(rects[3]);
    const {before, after, back} = offAndOn(plan, at);
    expectSame(before, after);
    // No line is drawn along the page edge.
    expect(lastLines(back)).toHaveLength(3);
  });

  it('is kept for two panels without a border side by side, which stay two panels', () => {
    const [a, b] = [middleOf(three[3]), middleOf(three[4])];
    let plan = off(off(plain(), a), b);
    expect(panel(plan, a).bounds.right).toBeLessThanOrEqual(three[3].right + 4);
    expect(panel(plan, b).bounds.left).toBeGreaterThanOrEqual(three[4].left - 4);
    expect(selectionOf(plan, [a, b]).panels).toHaveLength(2);
    expect(keptOutlinesShown(plan)).toHaveLength(2);
    expectSame(panel(plain(), a), panel(off(plan, a), a));
    plan = off(plain(), a);
    expectSame(panel(plain(), b), panel(off(off(plan, b), b), b));
  });

  it('is kept for two panels taken off and put back in one press each', () => {
    const at = [middleOf(three[3]), middleOf(three[4])];
    const gone = off(plain(), ...at);
    expect(state(gone, at)).toBe('black');
    const back = off(gone, ...at);
    expect(back.steps).toHaveLength(2);
    at.forEach(p => expectSame(panel(plain(), p), panel(back, p)));
  });

  it('is kept for a panel with a slanted side', () => {
    const left = [{x: 120, y: 120}, {x: 1000, y: 120}, {x: 700, y: 1200}, {x: 120, y: 1200}];
    const right = [{x: 1048, y: 120}, {x: 1800, y: 120}, {x: 1800, y: 1200}, {x: 748, y: 1200}];
    const plan = planFor(elements([left, right]), way);
    const at = centre(left);
    const {before, after, gone} = offAndOn(plan, at);
    expect(differ(before, panel(gone, at))).toBeLessThan(0.05);
    expectSame(before, after);
    const [outline] = keptOutlinesShown(gone);
    left.forEach((p, i) => expect(Math.hypot(outline[i].x - p.x, outline[i].y - p.y)).toBeLessThanOrEqual(4));
  });

  it('is kept for a panel of the template, slanted too', () => {
    const at = centre(SLANTED_PANELS[0]);
    const plan = emptyPlan(pageOn(templatePage('slanted'), way));
    const before = panel(plan, at);
    const gone = done(addRequest(plan, {kind: 'remove', panels: [at]}));
    const back = done(addRequest(gone, borderOffDraft(selectionOf(gone, [at]).panels, TEMPLATE_OPTIONS)!));
    expectSame(before, panel(back, at));
  });

  it('is kept for the only panel of a page, which stays selected', () => {
    const r = {left: 300, top: 400, right: 1200, bottom: 1500};
    const plan = planFor(elements([corners(r)]), way);
    const gone = press(plan, [middleOf(r)]);
    expect(gone.selection).toHaveLength(1);
    expect(state(gone.plan, gone.selection)).toBe('black');
    expectSame(panel(plan, middleOf(r)), panel(off(gone.plan, ...gone.selection), middleOf(r)));
  });

  it('a line in such a panel puts the borders back and cuts, as one press', () => {
    const at = middleOf(three[4]);
    const gone = press(plain(), [at]);
    const added = addLine(gone.plan, gone.selection, {at, direction: 'stacked', options: OPTIONS, snap: false});
    const after = done(added);
    expect(after.steps).toHaveLength(2);
    const pieces = panelsAt(after, added.selection);
    expect(pieces.map(p => p.emptyPage)).toEqual([false, false]);
    expect(Math.abs(pieces[0].bounds.left - panel(plain(), at).bounds.left)).toBeLessThanOrEqual(4);
    expect(Math.abs(pieces[1].bounds.bottom - panel(plain(), at).bounds.bottom)).toBeLessThanOrEqual(4);
    expect(keptOutlinesShown(after)).toEqual([]);
  });

  it('a Grid and a line with none selected: the Grid works in it, the other line leaves it out', () => {
    const at = middleOf(three[4]);
    const gone = press(plain(), [at]);
    const two = pressWay(gone.plan, gone.selection, {kind: 'grid', across: 2, down: 1}, OPTIONS);
    expect(panelsAt(done(two), two.selection).map(p => p.emptyPage)).toEqual([false, false]);
    const line = addLine(gone.plan, [], {at, direction: 'stacked', options: OPTIONS, snap: false});
    expect(keptOutlinesShown(done(line))).toHaveLength(1);
  });

  it('a Border width pick gives the panel its border again, in the same place', () => {
    const at = middleOf(three[4]);
    const gone = press(plain(), [at]);
    const picked = changeSetting(gone.plan, gone.selection, null, {width: 1000}, OPTIONS);
    expect(panelsAt(done(picked), picked.selection)[0].emptyPage).toBe(false);
  });

  it('Undo and Redo leave the shape right, and Start again drops it', () => {
    const at = middleOf(three[4]);
    const start = plain();
    let store = pressed(emptyStore(start.page), off(start, at), {selection: [at], ticks: {} as never});
    expect(keptOutlinesShown(store.plan)).toHaveLength(1);
    const back = undoPress(store, {selection: [at], ticks: {} as never})!;
    expect(keptOutlinesShown(back.store.plan)).toEqual([]);
    store = redoPress(back.store, back.view)!.store;
    expect(keptOutlinesShown(store.plan)).toHaveLength(1);
    const again = done(addRequest(store.plan, {kind: 'start', lines: store.plan.page.lines, panels: []}));
    expect(keptOutlinesShown(again)).toEqual([]);
  });

  it('stays when an earlier request is taken out, and follows a pick that changes an earlier request', () => {
    const cut = done(addLine(plain(), [middleOf(three[0])], {at: middleOf(three[0]), direction: 'stacked', options: OPTIONS, snap: false}));
    const gone = off(cut, middleOf(three[8]));
    const without = done(removeRequest(gone, gone.steps[0].request.id));
    expect(keptOutlinesShown(without)).toEqual(keptOutlinesShown(gone));
    const piece = off(cut, {x: middleOf(three[0]).x, y: three[0].top + 100});
    const [before] = keptOutlinesShown(piece);
    const [after] = keptOutlinesShown(done(changeSetting(piece, [], null, {gap: 'stacked', px: 96}, OPTIONS)));
    // The line's gap is wider, so the piece above it ends higher.
    expect(before[2].y - after[2].y).toBeGreaterThan(16);
  });

  it('a kept shape that a closed panel covers is not used', () => {
    const at = middleOf(three[4]);
    const back = off(off(plain(), at), at);
    expect(keptOutlinesShown(back)).toEqual([]);
  });

  it('a panel of an older version with sides off gets all four borders from Border off', () => {
    const r = three[4];
    for (const lacking of [[0], [0, 1], [0, 1, 2]]) {
      const plan = planFor(elements(three.map(corners), {4: lacking}), way);
      const at = middleOf(r);
      expect(state(plan, [at])).toBe('black');
      const back = off(plan, at);
      const after = panel(back, at);
      expect(after.emptyPage).toBe(false);
      expectSame(panel(plain(), at), after);
    }
  });

  it('works on a template panel with a side at the page edge made by dragging', () => {
    const at = middleOf(templatePanels()[0]);
    const start = emptyPlan(pageOn(templatePage('panels'), way));
    const gone = done(addRequest(start, {kind: 'move', side: 'left', distance: 'edge', panels: [at]}));
    const {before, after} = offAndOn(gone, at);
    expectSame(before, after);
  });

  it('a selected area with no border and no shape, and no panel, leave the button grey', () => {
    expect(borderOffShown([])).toBe('grey');
    const empty = planFor([], way);
    expect(state(empty, [{x: 900, y: 900}])).toBe('grey');
    expect(cellIn(panel(empty, {x: 900, y: 900}).region, {x: 900, y: 900})).toBe(true);
  });
});

// In these plans a smaller panel beside a kept shape has a border along most of one of its sides. Putting the borders
// back then left an opening, and a line or a Grid in the shape called itself until the stack was full.
it.each([1090, 1117, 1255])('seed %i: a line in a kept shape with a border along only part of a side ends, the same both ways', seed => {
  expect(checkSeed(seed, ['cells', 'outlines'], {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'})).toBeNull();
});
