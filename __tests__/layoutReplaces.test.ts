/** TASK-0103: a layout can be picked on any page. It replaces every panel: Start again and the layout are one press, and one Undo takes both back. */
import '../testing/plainGrids';
import {plannedLines, type PageLine} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {UPRIGHT_LAYOUTS, sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {applyPageStrokes, emptyGrid, type CellGrid, type PageStroke} from '../src/pixels';
import {LAYOUT_REPLACES_MESSAGE, LAYOUT_TEMPLATE_STAYS_MESSAGE, layoutBandLine, pageLinesFor, writeTag} from '../src/plan';
import {
  addRequest,
  emptyPlan,
  layoutInPlace,
  planChanges,
  pressWay,
  pressed,
  replaceWithLayout,
  selectionAfter,
  undoPress,
  waysOffered,
  withPage,
  type Attempt,
  type Plan,
  type PlanPage,
  type SelectionAttempt,
} from '../src/requests';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
const NOW = {gaps: sameGaps(48), units: 576, penColor: 0};
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};
const LEFT_BOX: Rect = {left: 100, top: 100, right: 376, bottom: 900};
const RIGHT_BOX: Rect = {left: 424, top: 100, right: 700, bottom: 900};
const M: Point = {x: 400, y: 500};
const Q: Point = {x: 620, y: 500};

const cornersOf = (r: Rect): Point[] => [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}];
const sidesOf = (corners: Point[]): [Point, Point][] => corners.map((a, i) => [a, corners[(i + 1) % corners.length]]);
type Look = {widthPx?: number; penColor?: number};
const template = (shapes: Point[][], widthPx = 6): CellGrid =>
  applyPageStrokes(emptyGrid(PAGE), shapes.flatMap(sidesOf).map(([a, b], order): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx}))).walls;
/** The sides of these shapes as lines this plugin drew. */
const ownLines = (shapes: Point[][], look: Look[] = []): ReadElement[] =>
  shapes.flatMap((shape, k) =>
    sidesOf(shape).map(([a, b], i): ReadElement => {
      const ref = shapes.slice(0, k).reduce((n, s) => n + s.length, 0) + i;
      const {widthPx = 6, penColor = 0} = look[k] ?? {};
      return {ref, el: {layerNum: 1, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor, penWidth: widthPx * 96}}, points: [a, b], white: false, order: ref, straight: true, widthPx};
    }),
  );
function pageOf(elements: ReadElement[], grid: CellGrid | null = null): PlanPage {
  const lines = pageLinesFor(grid, PAGE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size: PAGE, margin: MARGIN};
}
const ownPage = (rects: Rect[] = [P], look: Look[] = []) => pageOf(ownLines(rects.map(cornersOf), look));
const templatePage = (rects: Rect[] = [P], widthPx = 6) => pageOf([], template(rects.map(cornersOf), widthPx));
const blankPage = () => pageOf([]);


function done<T extends Attempt>(a: T): T & {plan: Plan} {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
}
const upright = (x: number): PageLine => ({a: {x, y: 100}, b: {x, y: 900}, direction: 'sideBySide'});
const kinds = (plan: Plan) => plan.steps.map(s => s.request.kind);
/** What the lines of a plan are, in the order they are drawn, without the numbers of the requests. */
const drawn = (plan: Plan) => plannedLines(planChanges(plan)).map(l => ({a: l.a, b: l.b, white: l.white, widthPx: l.widthPx}));
/** Start again and then the layout, as two presses one after the other. */
function oneAfterTheOther(page: PlanPage, lines: PlanPage['lines'], layout: Parameters<typeof replaceWithLayout>[3]): SelectionAttempt & {plan: Plan} {
  const started = done(addRequest(withPage(emptyPlan(page), blankPage()), {kind: 'start', lines, panels: []}));
  return done(pressWay(started.plan, selectionAfter(started.plan), {kind: 'layout', layout}, NOW));
}
const view = {selection: [M], ticks: {template: true, layers: [{layerId: 1, name: 'Panels'}]}};

describe('a layout replaces every panel of the page (TASK-0103)', () => {
  const pages: [string, () => PlanPage, (page: PlanPage) => PlanPage['lines']][] = [
    ['this plugin\'s panels', () => ownPage([LEFT_BOX, RIGHT_BOX]), page => page.lines],
    ['template panels', () => templatePage([LEFT_BOX, RIGHT_BOX]), () => null],
  ];

  it('Layout is offered whatever is selected', () => {
    for (const [, make] of pages) {
      const plan = emptyPlan(make());
      expect(waysOffered(plan, []).layout).toBe(true);
      expect(waysOffered(plan, [{x: 200, y: 500}]).layout).toBe(true);
      expect(waysOffered(plan, [{x: 200, y: 500}, Q]).layout).toBe(true);
    }
    expect(waysOffered(emptyPlan(ownPage()), [M])).toEqual({grid: true, layout: true});
    // The grid rule is as it was.
    expect(waysOffered(emptyPlan(ownPage()), []).grid).toBe(false);
  });

  it('a layout goes on the selection only on the area inside the margins or on a layout just put in', () => {
    expect(layoutInPlace(emptyPlan(blankPage()), [M])).toBe(true);
    expect(layoutInPlace(emptyPlan(ownPage()), [M])).toBe(false);
    expect(layoutInPlace(emptyPlan(ownPage()), [])).toBe(false);
    const at = done(pressWay(emptyPlan(blankPage()), [M], {kind: 'layout', layout: 'rows2'}, NOW));
    expect(layoutInPlace(at.plan, at.selection)).toBe(true);
    expect(layoutInPlace(at.plan, at.selection.slice(0, 1))).toBe(false);
    // pressWay itself still puts a layout on nothing else.
    expect(pressWay(emptyPlan(ownPage()), [M], {kind: 'layout', layout: 'rows2'}, NOW).plan).toBeNull();
  });

  it.each(pages)('on a page with %s the pick plans the same as Start again and then the layout, as one step', (_name, make, linesOf) => {
    for (const layout of [UPRIGHT_LAYOUTS[0].id, UPRIGHT_LAYOUTS[UPRIGHT_LAYOUTS.length - 1].id, 'rows2' as const]) {
      const page = make();
      const lines = linesOf(page);
      const one = done(replaceWithLayout(emptyPlan(page), blankPage(), lines, layout, NOW, [{x: 200, y: 500}]));
      const two = oneAfterTheOther(page, lines, layout);
      expect(kinds(one.plan)).toEqual(['start', 'layout']);
      expect(drawn(one.plan)).toEqual(drawn(two.plan));
      expect(drawn(one.plan).length).toBeGreaterThan(0);
      expect(one.selection).toEqual(two.selection);
      expect(one.from).toBe(2);
    }
  });

  it.each(pages)('one Undo gives back the lines, the ticks and the selection (%s)', (_name, make, linesOf) => {
    const page = make();
    const before = emptyPlan(page);
    const old = done(addRequest(before, {...({kind: 'line', line: upright(240), options: NOW} as const), panels: [{x: 200, y: 500}]}));
    const at = done(replaceWithLayout(old.plan, blankPage(), linesOf(page), 'rows2', NOW, [{x: 200, y: 500}]));
    const store = pressed({plan: at.before, undo: []}, at.plan, {...view, selection: [{x: 200, y: 500}]});
    expect(store.undo).toHaveLength(1);
    const back = undoPress(store)!;
    expect(back.store.plan).toBe(at.before);
    expect(drawn(back.store.plan)).toEqual(drawn(old.plan));
    expect(back.view.selection).toEqual([{x: 200, y: 500}]);
    expect(back.view.ticks).toEqual(view.ticks);
    expect(back.store.undo).toHaveLength(0);
  });

  it('a second pick changes the same layout, and the old panels are still behind it', () => {
    const page = ownPage([LEFT_BOX, RIGHT_BOX]);
    const first = done(replaceWithLayout(emptyPlan(page), blankPage(), page.lines, 'rows2', NOW, []));
    expect(layoutInPlace(first.plan, first.selection)).toBe(true);
    const second = done(pressWay(first.plan, first.selection, {kind: 'layout', layout: 'up:AA/BC'}, NOW));
    expect(kinds(second.plan)).toEqual(['start', 'layout']);
    expect(second.plan.steps[1].request).toMatchObject({kind: 'layout', layout: 'up:AA/BC'});
    // The start of the first pick still takes away the old panels' lines.
    expect(second.plan.steps[0]).toBe(first.plan.steps[0]);
    // Undo, once for each pick, comes back to the old page.
    const store = pressed(pressed({plan: first.before, undo: []}, first.plan, view), second.plan, view);
    const once = undoPress(store)!;
    expect(once.store.plan).toBe(first.plan);
    expect(undoPress(once.store)!.store.plan).toBe(first.before);
  });

  it('a pick that cannot be planned changes nothing', () => {
    const page = {...ownPage(), margin: sameMargins(480)};
    const at = replaceWithLayout(emptyPlan(page), {...blankPage(), margin: sameMargins(480)}, page.lines, 'rows2', NOW, [M]);
    expect(at.plan).toBeNull();
    expect(at.selection).toEqual([M]);
  });
});

describe('the band of the list of layouts (TASK-0103)', () => {
  it('says that every panel is replaced, and that the template stays when it does', () => {
    expect(layoutBandLine(false, false)).toBe('');
    expect(layoutBandLine(true, false)).toBe(LAYOUT_REPLACES_MESSAGE);
    expect(layoutBandLine(true, true)).toBe(LAYOUT_REPLACES_MESSAGE + ' ' + LAYOUT_TEMPLATE_STAYS_MESSAGE);
    expect(layoutBandLine(false, true)).toBe(LAYOUT_TEMPLATE_STAYS_MESSAGE);
    expect(LAYOUT_REPLACES_MESSAGE).toBe('A layout replaces every panel on this page.');
  });
});
