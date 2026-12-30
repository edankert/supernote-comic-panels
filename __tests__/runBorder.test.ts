/**
 * A border with more panels on one side than on the other moves, and they all follow (TASK-0173). Before, it was refused
 * with "The panels on the two sides of this border are not equally long". The pages are made up: this plugin's lines, the
 * user's straight lines and template borders, level and upright.
 */
import type {Point} from '../src/geometry';
import {sameGaps} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {applyPageStrokes, emptyGrid, type PageStroke} from '../src/pixels';
import {panelAtPoint, plannedLines, removedPageLines} from '../src/edits';
import {MOVE_INTO_PANEL_MESSAGE, MOVE_NOT_ALONE_MESSAGE, moveTooNarrowLine, pageLinesFor, writeTag} from '../src/plan';
import {addLine, addRequest, changeLine, changeSetting, emptyPlan, planChanges, removeHeld, planWalls, undoPress, pressed, wholeLine, whyNoSlant, type Plan, type PlanPage} from '../src/requests';
import {firstDifference, pageOn} from '../testing/bothWays';
import {KINDS, MARGIN, OPTIONS, SHAPES, SIZE, WAYS, WIDTH, boundsAt, box, done, drag, hold, middle, nearly, pageOf, sidesOf, turned, type Kind} from '../testing/runPages';
import type {Rect} from '../src/geometry';

describe.each(SHAPES)('a level or upright border, %s (TASK-0173)', (_name, above, below) => {
  const cases = KINDS.flatMap(kind => [false, true].map(upright => [kind, upright ? 'upright' : 'level', upright] as const));
  it.each(cases)('%s lines, %s: every panel follows, on cells and outlines', (kind, _way, upright) => {
    const flip = (r: Rect) => (upright ? turned(r) : r);
    const [a, b] = [above.map(flip), below.map(flip)];
    const page = pageOf([...a, ...b], kind);
    const d = 60;
    const want = [
      ...a.map(r => (upright ? {...r, right: r.right + d} : {...r, bottom: r.bottom + d})),
      ...b.map(r => (upright ? {...r, left: r.left + d} : {...r, top: r.top + d})),
    ];
    const start = [...a, ...b].map(r => boundsAt(emptyPlan(page), middle(r)));
    const gapAt = (r: Rect): Point => (upright ? {x: 500, y: middle(r).y} : {x: middle(r).x, y: 500});
    // Tapped beside the first panel of each side, with one panel selected or none.
    const plans = WAYS.map(way => {
      const plan = emptyPlan(pageOn(page, way));
      const moved = drag(plan, gapAt(a[0]), d);
      expect(moved.message).toBe('');
      return done(moved);
    });
    expect(firstDifference(plans[0].steps.map(s => s.changes), plans[1].steps.map(s => s.changes))).toBeNull();
    const after = plans[1];
    expect(after.steps).toHaveLength(1);
    [...a, ...b].forEach((r, i) => {
      const got = boundsAt(after, {x: middle(want[i]).x, y: middle(want[i]).y});
      const shift = (s: Rect) => box(s.left - start[i].left + r.left, s.top - start[i].top + r.top, s.right - start[i].right + r.right, s.bottom - start[i].bottom + r.bottom);
      expect(nearly(shift(got), want[i])).toEqual(want[i]);
    });
    // The held line reaches across the whole run, at its new place.
    const line = hold(after, {x: upright ? 500 + d : middle(a[0]).x, y: upright ? middle(a[0]).y : 500 + d}, []);
    const whole = wholeLine(after, line.ref, [])!;
    const along = whole.ends.map(e => (upright ? e.y : e.x));
    expect(Math.min(...along)).toBeLessThan(120);
    expect(Math.max(...along)).toBeGreaterThan(680);
    // Selecting one panel of either side moves the whole border just the same, and Undo takes it back in one.
    for (const picked of [a[0], b[b.length - 1]]) {
      const plan = emptyPlan(page);
      const moved = done(drag(plan, gapAt(picked), d, [middle(picked)]));
      expect(moved.steps.every(s => s.request.kind === 'move')).toBe(true);
      expect(nearly(boundsAt(moved, middle(want[0])), boundsAt(after, middle(want[0])))).toEqual(boundsAt(after, middle(want[0])));
      expect(nearly(boundsAt(moved, middle(want[want.length - 1])), boundsAt(after, middle(want[want.length - 1])))).toEqual(boundsAt(after, middle(want[want.length - 1])));
    }
    const back = drag(after, {x: upright ? 500 + d : middle(a[0]).x, y: upright ? middle(a[0]).y : 500 + d}, -d);
    expect(back.message).toBe('');
    [...a, ...b].forEach((r, i) => expect(nearly(boundsAt(done(back), middle(r)), start[i])).toEqual(start[i]));
    const store = pressed({plan: emptyPlan(page), undo: []}, after, {selection: [], ticks: undefined} as never);
    expect(undoPress(store)?.store.plan.steps).toHaveLength(0);
  });
});

describe.each(WAYS)('after a run moved, and on the way there (%s)', way => {
  const run = (page: PlanPage) => emptyPlan(pageOn(page, way));

  it.each(KINDS)('%s: Snap, a later cut, a width pick and a slant', kind => {
    // The panels below have their own upright gap, with its middle on x 560, for the border above them to snap to.
    const rects = [box(100, 100, 376, 476), box(424, 100, 700, 476), box(100, 524, 700, 640), box(100, 688, 536, 850), box(584, 688, 700, 850)];
    const page = pageOf(rects, kind);
    const snapped = drag(run(page), {x: 200, y: 500}, 4, [], true);
    expect(snapped.message).toBe('');
    const after = done(drag(run(page), {x: 200, y: 500}, 40));
    const line = hold(after, {x: 200, y: 540}, []);
    expect(whyNoSlant(after, line.ref)).toBe('');
    expect(changeLine(after, {line: line.ref, grip: 'to', to: {x: 700, y: 560}, snap: false}).message).toBe('');
    const at = {x: 200, y: 300};
    const cut = done(addLine(after, [at], {at, direction: 'sideBySide', options: OPTIONS, snap: false}));
    expect(Math.abs(boundsAt(cut, {x: 130, y: 300}).bottom - boundsAt(after, at).bottom)).toBeLessThanOrEqual(4);
    const picked = done(addRequest(after, {kind: 'style', style: {units: 960, penColor: 157}, panels: [at]}));
    expect(boundsAt(picked, at)).not.toBeNull();
  });

  it('a border of a line planned in this opening, with a second line through the panel above it', () => {
    const page = pageOf([box(100, 100, 700, 850)], 'plugin');
    const first = done(addLine(run(page), [], {at: {x: 400, y: 500}, direction: 'stacked', options: OPTIONS, snap: false}));
    const top = {x: 400, y: 250};
    const second = done(addLine(first, [top], {at: top, direction: 'sideBySide', options: OPTIONS, snap: false}));
    for (const picked of [[], [{x: 200, y: 250}]]) {
      const moved = done(drag(second, {x: 200, y: 500}, 60, picked));
      const [a, b, c] = [{x: 200, y: 250}, {x: 600, y: 250}, {x: 400, y: 750}].map(p => boundsAt(moved, p));
      expect(a.bottom).toBe(b.bottom);
      expect(a.bottom - boundsAt(second, {x: 200, y: 250}).bottom).toBe(60);
      expect(c.top - boundsAt(second, {x: 400, y: 750}).top).toBe(60);
    }
  });
});

describe.each(WAYS)('the other things a border with a run can do (%s)', way => {
  const [, above, below] = SHAPES[0];
  const rects = [...above, ...below];

  it.each(KINDS)('%s: Merge takes it off as one step, and a new gap is given, before and after a move', kind => {
    const plan = emptyPlan(pageOn(pageOf(rects, kind), way));
    for (const [at, p] of [[{x: 200, y: 500}, plan], [{x: 200, y: 540}, done(drag(plan, {x: 200, y: 500}, 40))]] as [Point, Plan][]) {
      const {ref, direction} = hold(p, at, []);
      const merged = removeHeld(p, ref, OPTIONS, []);
      expect(merged.message).toBe('');
      expect(done(merged).steps).toHaveLength(p.steps.length + 1);
      expect(boundsAt(done(merged), {x: 200, y: 300})).toEqual(boundsAt(done(merged), {x: 400, y: 700}));
      expect(changeSetting(p, [], ref, {gap: direction, px: 24}, OPTIONS).message).toBe('');
    }
  });

  it.each(['plugin', 'user'] as Kind[])('%s: a page read again after Draw moves back to where it was', kind => {
    const page = pageOf(rects, kind);
    const changes = planChanges(done(drag(emptyPlan(page), {x: 200, y: 500}, 40)));
    const gone = new Set(removedPageLines(changes).map(r => r.ref));
    const kept = rects.flatMap(sidesOf).filter((_, i) => !gone.has(i)).map(([a, b]) => ({a, b, white: false, widthPx: WIDTH, own: kind === 'plugin'}));
    const added = plannedLines(changes).map(l => ({a: l.a, b: l.b, white: l.white, widthPx: l.widthPx, own: true}));
    const elements = [...kept, ...added].map((l, ref): ReadElement => ({
      ref,
      el: {layerNum: 1, numInPage: ref, userData: l.own ? writeTag('aaaaaa', (l.white ? 'w' : 'b') + (ref + 1)) : '', geometry: {points: [l.a, l.b], penColor: l.white ? 254 : 0, penWidth: 576}},
      points: [l.a, l.b],
      white: l.white,
      order: ref,
      straight: true,
      widthPx: l.widthPx,
    }));
    const lines = pageLinesFor(null, SIZE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const again = emptyPlan(pageOn({walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN}, way));
    const back = done(drag(again, {x: 200, y: 540}, -40));
    rects.forEach(r => expect(boundsAt(back, middle(r))).toEqual(boundsAt(emptyPlan(page), middle(r))));
  });
});

describe('what is still refused (TASK-0173)', () => {
  const [, above, below] = SHAPES[0];
  it.each(KINDS)('%s: sides that end at different places, and a panel that gets too small', kind => {
    const uneven = pageOf([above[0], box(424, 100, 600, 476), below[0]], kind);
    expect(drag(emptyPlan(uneven), {x: 200, y: 500}, 40).message).toBe(MOVE_NOT_ALONE_MESSAGE);
    const low = pageOf([above[0], box(424, 400, 700, 476), below[0]], kind);
    expect(drag(emptyPlan(low), {x: 200, y: 500}, -100).message).toBe(moveTooNarrowLine(24));
    expect(MOVE_NOT_ALONE_MESSAGE.length).toBeLessThanOrEqual(95);
  });
});

/** The page of the tablet's log of 2026-12-29: four template panels under each other, with a line through the upper two. */
describe.each([
  [1920, 2560],
  [1404, 1872],
])("the log's presses on a page of %i by %i: an upright line through two rows, then the border above the third panel (TASK-0173)", (width, height) => {
  const size = {width, height};
  /** A place on the tablet's page of 1920 by 2560 on this page. */
  const s = (v: number) => Math.round((v * width) / 1920);
  const P = (x: number, y: number): Point => ({x: s(x), y: s(y)});
  const margin = {top: s(88), left: s(161), bottom: s(94), right: s(90)};
  const rows = [box(165, 92, 1825, 637), box(165, 674, 1825, 1259), box(165, 1296, 1825, 1881), box(165, 1918, 1825, 2462)].map(r => box(s(r.left), s(r.top), s(r.right), s(r.bottom)));
  const walls = applyPageStrokes(emptyGrid(size), rows.flatMap(sidesOf).map(([a, b], order): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx: 8}))).walls;
  const lines = pageLinesFor(walls, size, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const page: PlanPage = {walls: lines.without(new Set()), lines, size, margin, planOn: 'outlines'};
  const gap = s(45);
  const selection = [P(1437, 438), P(1368, 949)];
  const cut = () => done(addLine(emptyPlan(page), selection, {at: P(916, 549), direction: 'sideBySide', options: {gaps: sameGaps(gap), units: 768}, snap: false}));

  it.each([
    ['the third panel selected', [P(1076, 1514)]],
    ['nothing selected', []],
    ['one of the two panels selected', [P(1368, 949)]],
  ] as [string, Point[]][])('%s: the border moves, both ways', (_name, picked) => {
    const plan = cut();
    const moved = drag(plan, P(1416, 1278), s(120), picked);
    expect(moved.message).toBe('');
    const after = done(moved);
    const at = (p: Point, of: Plan = after) => {
      const found = panelAtPoint(planWalls(of), size, margin, p);
      return 'kind' in found ? null : found.bounds;
    };
    const [left, right, third] = [at(P(500, 1000)), at(P(1368, 1000)), at(P(1076, 1614))];
    expect(left!.bottom).toBe(right!.bottom);
    expect(left!.bottom).toBeGreaterThan(s(1340));
    const before = plan;
    expect(Math.abs(third!.top - left!.bottom - (at(P(1076, 1514), before)!.top - at(P(500, 949), before)!.bottom))).toBeLessThanOrEqual(8);
    expect(left!.right).toBeLessThan(right!.left);
    // Dragged back up, past where it was.
    const up = drag(after, P(1416, 1398), s(-240), picked);
    expect(up.message).toBe('');
  });
});

// TASK-0177: a panel of the three starts further off than a run reaches, so it does not move with the border.
describe.each(WAYS)('a run does not move over a panel that stays (TASK-0177, %s)', way => {
  const rects = [box(100, 100, 700, 476), box(100, 524, 276, 850), box(324, 560, 476, 850), box(524, 524, 700, 850)];
  // The same the other way up: the middle one of the three above ends higher.
  const mirrored = rects.map(r => box(r.left, 1000 - r.bottom, r.right, 1000 - r.top));
  const cases = KINDS.flatMap(kind =>
    [false, true].flatMap(upright =>
      [false, true].map(mirror => [kind, upright ? 'upright' : 'level', mirror ? 'mirrored' : 'as drawn', upright, mirror] as const),
    ),
  );
  it.each(cases)('%s lines, %s, %s: refused with the sentence, and allowed while it ends free', (kind, _u, _m, upright, mirror) => {
    const all = (mirror ? mirrored : rects).map(r => (upright ? turned(r) : r));
    const s = mirror ? -1 : 1;
    const along = 180;
    const at = upright ? {x: 500, y: along} : {x: along, y: 500};
    const plan = emptyPlan(pageOn(pageOf(all, kind), way));
    for (const d of [80, 140]) {
      const moved = drag(plan, at, s * d);
      expect(moved.message).toBe(MOVE_INTO_PANEL_MESSAGE);
      expect(moved.plan).toBeFalsy();
    }
    // Ends short of the panel that stays, or goes the other way: as before.
    for (const d of [40, 70, -60]) {
      expect(drag(plan, at, s * d).message).toBe('');
    }
  });
});
