import '../testing/plainGrids';
import {planStyle, plannedLines, removedPageLines, resolveSelection, type LineChange, type PageLine, type PlannedChange} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {applyPageStrokes, emptyGrid, type CellGrid, type PageStroke} from '../src/pixels';
import {GAP_TOO_NARROW_MESSAGE, SAME_AS_TEMPLATE, pageLinesFor, writeTag} from '../src/plan';
import {
  addRequest,
  changeSetting,
  emptyPlan,
  heldLines,
  layoutInPlace,
  planChanges,
  planWalls,
  pressWay,
  selectionAfter,
  settingsShown,
  waysOffered,
  waysShown,
  type Attempt,
  type Plan,
  type PlanPage,
  type RequestBody,
  type RequestDraft,
  type SelectionAttempt,
} from '../src/requests';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
const NOW = {gaps: sameGaps(48), units: 576, penColor: 0};
const TEMPLATE_WIDTH = {...NOW, matchTemplate: true};
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};
const LEFT_BOX: Rect = {left: 100, top: 100, right: 376, bottom: 900};
const RIGHT_BOX: Rect = {left: 424, top: 100, right: 700, bottom: 900};
const L: Point = {x: 200, y: 500};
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
const planOf = (page: PlanPage, ...drafts: RequestDraft[]): Plan => drafts.reduce((plan, d) => done(addRequest(plan, d)).plan, emptyPlan(page));
const upright = (x: number): PageLine => ({a: {x, y: 100}, b: {x, y: 900}, direction: 'sideBySide'});
const level = (y: number): PageLine => ({a: {x: 100, y}, b: {x: 700, y}, direction: 'stacked'});
const line = (l: PageLine, options = NOW): RequestBody => ({kind: 'line', line: l, options});
const grid = (across: number, down: number) => ({kind: 'grid' as const, across, down});
const panelsOf = (plan: Plan, points: Point[]) => resolveSelection(planWalls(plan), PAGE, MARGIN, points).panels;
const kinds = (plan: Plan) => plan.steps.map(s => s.request.kind);
/** The x of the upright black lines of a list of changes, left to right. */
const uprights = (changes: PlannedChange[]) => [...new Set(plannedLines(changes).filter(l => !l.white && l.a.x === l.b.x).map(l => l.a.x))].sort((a, b) => a - b);
/** The presses one after the other, each on the selection the one before left. */
function presses(plan: Plan, points: Point[], ...ways: Parameters<typeof pressWay>[2][]): SelectionAttempt & {plan: Plan} {
  let at: SelectionAttempt & {plan: Plan} = {plan, message: '', refused: [], report: {}, from: 1, requests: 0, selection: points};
  for (const way of ways) {
    at = done(pressWay(at.plan, at.selection, way, NOW));
  }
  return at;
}

describe('Grid on the selected panels (TASK-0061)', () => {
  it('Columns 2, 3, 2 leaves one request with 2 columns, and its panels stay selected', () => {
    for (const page of [ownPage(), templatePage()]) {
      const at = presses(emptyPlan(page), [M], grid(2, 1), grid(3, 1), grid(2, 1));
      expect(at.plan.steps).toHaveLength(1);
      expect(at.plan.steps[0].request).toMatchObject({kind: 'grid', across: 2, down: 1});
      expect(planChanges(at.plan)).toEqual(planChanges(planOf(page, {...grid(2, 1), options: NOW, panels: [M]})));
      expect(panelsOf(at.plan, at.selection)).toHaveLength(2);
      expect(waysShown(at.plan, at.selection)).toEqual({across: 2, down: 1, layout: null});
    }
  });

  it('after another line a press on Columns starts a new request, in every piece', () => {
    const first = presses(emptyPlan(ownPage()), [M], grid(2, 1));
    const plan = done(addRequest(first.plan, {...line(level(500)), panels: first.selection})).plan;
    const selection = selectionAfter(plan);
    expect(panelsOf(plan, selection)).toHaveLength(4);
    expect(waysShown(plan, selection)).toEqual({across: 1, down: 1, layout: null});
    const next = done(pressWay(plan, selection, grid(2, 1), NOW));
    expect(kinds(next.plan)).toEqual(['grid', 'line', 'grid']);
    expect(next.plan.steps[0]).toBe(plan.steps[0]);
    expect(panelsOf(next.plan, next.selection)).toHaveLength(8);
  });

  it('with other panels selected its lines are ordinary lines, and the next press is a new request', () => {
    const {plan} = presses(emptyPlan(ownPage()), [M], grid(2, 1));
    expect(waysShown(plan, [L])).toEqual({across: 1, down: 1, layout: null});
    const next = done(pressWay(plan, [L], grid(1, 2), NOW));
    expect(kinds(next.plan)).toEqual(['grid', 'grid']);
    expect(next.plan.steps[1].panels).toHaveLength(1);
    // Both pieces selected again, in the other order and by other points: it is the same Grid.
    expect(kinds(done(pressWay(plan, [Q, L], grid(3, 1), NOW)).plan)).toEqual(['grid']);
  });

  it('several panels get the same Grid in one request', () => {
    const at = presses(emptyPlan(ownPage([LEFT_BOX, RIGHT_BOX])), [L, Q], grid(2, 2), grid(2, 3));
    expect(kinds(at.plan)).toEqual(['grid']);
    expect(panelsOf(at.plan, at.selection)).toHaveLength(12);
  });

  it('a panel too small for the Grid stays as it was and stays selected with the others', () => {
    const small: Rect = {left: 100, top: 100, right: 160, bottom: 160};
    const at = presses(emptyPlan(ownPage([small, {left: 220, top: 100, right: 700, bottom: 900}])), [{x: 130, y: 130}, M], grid(2, 1));
    expect(at.refused.map(r => r.panel)).toEqual([0]);
    expect(panelsOf(at.plan, at.selection)).toHaveLength(3);
    expect(waysShown(at.plan, at.selection).across).toBe(2);
  });

  it('1 by 1 draws the outer border of the area inside the margins; in a panel with a border it takes the Grid out again', () => {
    const outer = presses(emptyPlan(blankPage()), [M], grid(1, 1));
    const black = plannedLines(planChanges(outer.plan)).filter(l => !l.white);
    expect(black).toHaveLength(4);
    expect([Math.min(...black.flatMap(l => [l.a.x, l.b.x])), Math.max(...black.flatMap(l => [l.a.y, l.b.y]))]).toEqual([120, 880]);
    const back = presses(emptyPlan(blankPage()), [M], grid(2, 1), grid(1, 1));
    expect(planChanges(back.plan)).toEqual(planChanges(outer.plan));
    const gone = presses(emptyPlan(ownPage()), [M], grid(2, 1), grid(1, 1));
    expect(gone.plan.steps).toHaveLength(0);
    expect(gone.selection).toEqual([M]);
  });

  it('a Grid that is changed keeps its own width, colour and gap; a direction it did not use takes the setting for new lines', () => {
    const {plan, selection} = presses(emptyPlan(ownPage()), [M], grid(2, 1));
    const next = done(pressWay(plan, selection, grid(2, 2), {gaps: {sideBySide: 80, stacked: 24}, units: 960, penColor: 157}));
    expect(next.plan.steps[0].request).toMatchObject({options: {units: 576, penColor: 0, gaps: {sideBySide: 48, stacked: 24}}});
  });

  it('a press that cannot be done leaves the plan and the selection', () => {
    const plan = emptyPlan(ownPage());
    const narrow = pressWay(plan, [M], grid(2, 1), {...NOW, gaps: sameGaps(12), units: 1728});
    expect(narrow).toMatchObject({plan: null, selection: [M]});
    expect(narrow.message).toBe(GAP_TOO_NARROW_MESSAGE);
    // Layout is not offered in a panel.
    expect(pressWay(plan, [M], {kind: 'layout', layout: 'rows2'}, NOW)).toMatchObject({plan: null, selection: [M]});
  });
});

describe('a border shared with a panel that is not selected stays whole for a Grid, as for a line across the page (TASK-0061)', () => {
  // Two panels that share one border at y 500.
  const top: Rect = {left: 100, top: 100, right: 700, bottom: 500};
  const bottom: Rect = {left: 100, top: 500, right: 700, bottom: 900};
  const whiteOnShared = (plan: Plan) => plannedLines(planChanges(plan)).filter(l => l.white && l.a.y > 480 && l.a.y < 520);

  it('a border of the template: no white mark in it, until the panel across it is cut at the same place', () => {
    const page = templatePage([top, bottom]);
    const one = presses(emptyPlan(page), [{x: 400, y: 300}], grid(2, 1));
    expect(whiteOnShared(one.plan)).toEqual([]);
    const both = presses(emptyPlan(page), [{x: 400, y: 300}, {x: 400, y: 700}], grid(2, 1));
    expect(whiteOnShared(both.plan).length).toBeGreaterThan(0);
  });

  it('a line this plugin drew: it is not taken away', () => {
    const page = pageOf(ownLines([cornersOf(P), [{x: 100, y: 500}, {x: 700, y: 500}]]).slice(0, 5));
    const one = presses(emptyPlan(page), [{x: 400, y: 300}], grid(2, 1));
    expect(removedPageLines(planChanges(one.plan)).map(l => l.ref)).not.toContain(4);
    const both = presses(emptyPlan(page), [{x: 400, y: 300}, {x: 400, y: 700}], grid(2, 1));
    expect(removedPageLines(planChanges(both.plan)).map(l => l.ref)).toContain(4);
  });

  it('with "Same as template" one line keeps one width through panels with borders of 6 and 10 px: the thinnest', () => {
    const page = pageOf([], template([cornersOf({...top, bottom: 476})], 10));
    const other = template([cornersOf({...bottom, top: 524})], 6);
    page.walls.cells.set(page.walls.cells.map((v, i) => v || other.cells[i]));
    const mixed = pageOf([], page.walls);
    const plan = done(addRequest(emptyPlan(mixed), {...line(upright(400), TEMPLATE_WIDTH), panels: [{x: 300, y: 300}, {x: 300, y: 700}]})).plan;
    const widths = new Set(plannedLines(planChanges(plan)).filter(l => !l.white && l.a.x === l.b.x).map(l => l.widthPx));
    expect(widths.size).toBe(1);
    const byGrid = done(pressWay(emptyPlan(mixed), [{x: 300, y: 300}, {x: 300, y: 700}], grid(2, 1), TEMPLATE_WIDTH)).plan;
    expect(new Set(plannedLines(planChanges(byGrid)).filter(l => !l.white && l.a.x === l.b.x).map(l => l.widthPx))).toEqual(widths);
  });
});

describe('Layout and what is offered (TASK-0061)', () => {
  const offered = (page: PlanPage, ...points: Point[]) => waysOffered(emptyPlan(page), points);

  it('Grid for a rectangle and for the area inside the margins, Layout for any selection (TASK-0103)', () => {
    expect(offered(blankPage(), M)).toEqual({grid: true, layout: true});
    expect(offered(ownPage(), M)).toEqual({grid: true, layout: true});
    expect(offered(templatePage(), M)).toEqual({grid: true, layout: true});
    expect(offered(ownPage())).toEqual({grid: false, layout: true});
  });

  it('neither for a slanted panel or an L shape, also beside a rectangle', () => {
    const slanted = [{x: 100, y: 100}, {x: 300, y: 100}, {x: 376, y: 900}, {x: 100, y: 900}];
    const corner = [{x: 100, y: 100}, {x: 376, y: 100}, {x: 376, y: 400}, {x: 250, y: 400}, {x: 250, y: 900}, {x: 100, y: 900}];
    for (const shape of [slanted, corner]) {
      const page = pageOf(ownLines([shape, cornersOf(RIGHT_BOX)]));
      expect(offered(page, {x: 180, y: 500})).toEqual({grid: false, layout: true});
      expect(offered(page, {x: 180, y: 500}, Q)).toEqual({grid: false, layout: true});
      expect(offered(page, Q)).toEqual({grid: true, layout: true});
    }
  });

  it('Layout is offered again after Start again', () => {
    const page = ownPage();
    const plan = planOf(page, {kind: 'start', lines: page.lines, panels: []});
    expect(waysOffered(plan, [M])).toEqual({grid: true, layout: true});
  });

  it('another layout replaces the first one while nothing was added after it', () => {
    const at = presses(emptyPlan(blankPage()), [M], {kind: 'layout', layout: 'rows2'}, {kind: 'layout', layout: 'up:AA/BC'});
    expect(at.plan.steps).toHaveLength(1);
    expect(at.plan.steps[0].request).toMatchObject({kind: 'layout', layout: 'up:AA/BC'});
    expect(waysShown(at.plan, at.selection)).toEqual({across: 1, down: 1, layout: 'up:AA/BC'});
    expect(waysOffered(at.plan, at.selection)).toEqual({grid: true, layout: true});
    // One piece selected, or a line added: its lines are ordinary lines now, and Layout is no longer offered.
    expect(layoutInPlace(at.plan, at.selection.slice(0, 1))).toBe(false);
    const after = done(addRequest(at.plan, {...line(upright(500)), panels: at.selection.slice(0, 1)})).plan;
    expect(layoutInPlace(after, selectionAfter(after))).toBe(false);
  });

  it('a Grid after a layout is a new request in each of its panels', () => {
    const at = presses(emptyPlan(blankPage()), [M], {kind: 'layout', layout: 'rows2'}, grid(2, 1));
    expect(kinds(at.plan)).toEqual(['layout', 'grid']);
    expect(panelsOf(at.plan, at.selection)).toHaveLength(4);
  });
});

describe('what Border width, Border colour and Gaps show (TASK-0061)', () => {
  const now = {...NOW, units: 1152, penColor: 201, gaps: {sideBySide: 60, stacked: 24}};

  it('nothing selected, or the area inside the margins: the settings for new lines', () => {
    const shown = {width: 1152, colour: 201, gaps: now.gaps, template: true};
    expect(settingsShown(emptyPlan(ownPage()), [], null, now)).toEqual(shown);
    expect(settingsShown(emptyPlan(blankPage()), [M], null, now)).toEqual(shown);
    expect(settingsShown(emptyPlan(ownPage()), [], null, {...now, matchTemplate: true}).width).toBe(SAME_AS_TEMPLATE);
  });

  it('one drawn panel, equal panels, and panels that differ', () => {
    const equal = emptyPlan(ownPage([LEFT_BOX, RIGHT_BOX], [{widthPx: 10, penColor: 157}, {widthPx: 10, penColor: 157}]));
    const shown = {width: 960, colour: 157, gaps: now.gaps, template: false};
    expect(settingsShown(equal, [L], null, now)).toEqual(shown);
    expect(settingsShown(equal, [L, Q], null, now)).toEqual(shown);
    const wide = emptyPlan(ownPage([LEFT_BOX, RIGHT_BOX], [{widthPx: 10, penColor: 157}, {widthPx: 6, penColor: 157}]));
    expect(settingsShown(wide, [L, Q], null, now)).toMatchObject({width: 'mixed', colour: 157});
    const grey = emptyPlan(ownPage([LEFT_BOX, RIGHT_BOX], [{widthPx: 6, penColor: 157}, {widthPx: 6, penColor: 0}]));
    expect(settingsShown(grey, [L, Q], null, now)).toMatchObject({width: 576, colour: 'mixed'});
  });

  it('a border of the template: its colour is not known, so none is shown', () => {
    expect(settingsShown(emptyPlan(templatePage()), [M], null, now)).toMatchObject({colour: null, template: false});
  });

  it('panels with planned lines show the values of those lines, and a held line its own', () => {
    const thin = {...NOW, units: 960, penColor: 157, gaps: {sideBySide: 60, stacked: 24}};
    const plan = planOf(ownPage(), {...line(upright(400), thin), panels: [M]});
    // With panels selected a pick changes their sides to one width, so "Same as template" is not offered (TASK-0088).
    expect(settingsShown(plan, [L], null, NOW)).toEqual({width: 960, colour: 157, gaps: {sideBySide: 60, stacked: 48}, template: false});
    const two = planOf(ownPage(), {...line(upright(400), thin), panels: [M]}, {...line(level(500)), panels: [L]});
    // The level line drew the sides of the panels it made whole, in its own width and colour, so the panel's sides are all
    // 576 and black; the rows show the sides as they are planned, not the requests along them (TASK-0088).
    expect(settingsShown(two, [{x: 200, y: 300}], null, NOW)).toMatchObject({width: 576, colour: 0, gaps: {sideBySide: 60, stacked: 48}});
    const held = heldLines(two).map(l => ({...settingsShown(two, [{x: 200, y: 300}], l.ref, NOW), direction: l.direction}));
    // The upright's left border above the level line was drawn again by the level line, in 576: its borders now differ.
    expect(held).toEqual([expect.objectContaining({direction: 'sideBySide', width: 'mixed'}), expect.objectContaining({direction: 'stacked', width: 576})]);
    const single = heldLines(plan).map(l => settingsShown(plan, [], l.ref, NOW));
    expect(single).toEqual([expect.objectContaining({width: 960, colour: 157})]);
  });
});

describe('a pick on Border width, Border colour or Gaps (TASK-0061)', () => {
  it('drawn panels: the change of planStyle, and each panel keeps its other value', () => {
    const page = ownPage([LEFT_BOX, RIGHT_BOX], [{penColor: 157}, {penColor: 157}]);
    const plan = emptyPlan(page);
    const a = done(changeSetting(plan, [L, Q], null, {width: 960}, NOW));
    const direct = planStyle(page.walls, panelsOf(plan, [L, Q]), {units: 960, penColor: 157}, {walls: page.walls, changes: [], page: page.lines}).change as LineChange;
    expect(planChanges(a.plan)).toEqual([direct]);
    expect(panelsOf(a.plan, a.selection)).toHaveLength(2);
    expect(settingsShown(a.plan, a.selection, null, NOW)).toMatchObject({width: 960, colour: 157});
    // A second pick on the same panels replaces the first.
    const b = done(changeSetting(a.plan, a.selection, null, {colour: 201}, NOW));
    expect(b.plan.steps.map(s => s.request)).toMatchObject([{kind: 'style', style: {units: 960, penColor: 201}}]);
    // Two colours: a new width leaves both.
    const two = done(changeSetting(emptyPlan(ownPage([LEFT_BOX, RIGHT_BOX], [{penColor: 157}, {penColor: 201}])), [L, Q], null, {width: 960}, NOW));
    expect(settingsShown(two.plan, two.selection, null, NOW)).toMatchObject({width: 960, colour: 'mixed'});
  });

  it('the value a drawn panel has already, or a gap, changes nothing', () => {
    const plan = emptyPlan(ownPage());
    expect(changeSetting(plan, [M], null, {width: 576}, NOW).plan).toBe(plan);
    expect(changeSetting(plan, [M], null, {gap: 'stacked', px: 80}, NOW).plan).toBe(plan);
  });

  it('a planned line: the gap of its direction changes its request; with nothing selected, width and colour do too', () => {
    const plan = planOf(ownPage(), {...line(upright(400)), panels: [M]});
    const held = heldLines(plan)[0].ref;
    for (const at of [{points: [], held}, {points: selectionAfter(plan), held: null}, {points: [], held: null}]) {
      const pick = (p: Plan, change: Parameters<typeof changeSetting>[3]) => done(changeSetting(p, at.points, at.held, change, NOW)).plan;
      if (at.held || at.points.length > 0) {
        // A width or a colour belongs to the sides it is about, so it is a pick of its own and the line keeps its request (TASK-0088).
        expect(pick(plan, {width: 960}).steps.map(s => s.request)).toMatchObject([{kind: 'line', options: {units: 576}}, {kind: 'style', style: {units: 960, penColor: 0}}]);
        expect(pick(plan, {colour: 157}).steps.map(s => s.request)).toMatchObject([{kind: 'line', options: {penColor: 0}}, {kind: 'style', style: {units: 576, penColor: 157}}]);
      } else {
        expect(pick(plan, {width: 960}).steps[0].request).toMatchObject({kind: 'line', options: {units: 960, penColor: 0}});
        expect(pick(plan, {colour: 157}).steps[0].request).toMatchObject({options: {units: 576, penColor: 157}});
        expect(pick(plan, {width: 576, matchTemplate: true}).steps[0].request).toMatchObject({options: {matchTemplate: true}});
      }
      const wide = pick(plan, {gap: 'sideBySide', px: 80});
      expect(wide.steps[0].request).toMatchObject({options: {gaps: {sideBySide: 80, stacked: 48}}});
      const inner = uprights(planChanges(wide)).filter(x => x > 200 && x < 600);
      expect(inner[1] - inner[0]).toBe(80);
      // The other gap is not of this line.
      expect(pick(plan, {gap: 'stacked', px: 80})).toBe(plan);
    }
  });

  it('a later request follows, and the pieces stay selected when the border moves over the tap', () => {
    const plan = planOf(ownPage(), {...line(upright(400)), panels: [M]}, {...line(level(500)), panels: [{x: 360, y: 300}]});
    const near = {x: 368, y: 300};
    const a = done(changeSetting(plan, [near], null, {gap: 'sideBySide', px: 96}, NOW));
    expect(kinds(a.plan)).toEqual(['line', 'line']);
    const [panel] = panelsOf(a.plan, a.selection);
    expect(panel.bounds.right).toBeLessThan(360);
    expect(panel.bounds.bottom).toBeLessThan(500);
  });

  it('a gap too narrow for the width is refused, and the plan stays as it was', () => {
    const plan = planOf(ownPage(), {...line(upright(400), {...NOW, units: 1728}), panels: [M]});
    for (const points of [[], selectionAfter(plan)]) {
      expect(changeSetting(plan, points, null, {gap: 'sideBySide', px: 12}, NOW)).toMatchObject({plan: null, message: GAP_TOO_NARROW_MESSAGE, selection: points});
    }
    const narrow = planOf(ownPage(), {...line(upright(400), {...NOW, gaps: sameGaps(12)}), panels: [M]});
    expect(changeSetting(narrow, [], heldLines(narrow)[0].ref, {width: 1728}, NOW)).toMatchObject({plan: null, message: GAP_TOO_NARROW_MESSAGE});
  });

  it('with nothing selected every planned line changes in one press, and a drawn panel does not', () => {
    const plan = planOf(ownPage([LEFT_BOX, RIGHT_BOX]), {...line(level(500)), panels: [L]}, {...grid(1, 3), options: NOW, panels: [Q]});
    const a = done(changeSetting(plan, [], null, {colour: 201}, NOW));
    expect(a.plan.steps.map(s => (s.request as {options: {penColor: number}}).options.penColor)).toEqual([201, 201]);
    const drawnOnly = emptyPlan(ownPage());
    expect(changeSetting(drawnOnly, [], null, {colour: 201}, NOW).plan).toBe(drawnOnly);
  });

  it('a drawn panel and a panel with a planned line in one press', () => {
    const plan = planOf(ownPage([LEFT_BOX, RIGHT_BOX]), {...line(level(500)), panels: [L]});
    const a = done(changeSetting(plan, [{x: 200, y: 300}, Q], null, {width: 960}, NOW));
    // Both panels' sides change in one pick of their own; the line keeps its request (TASK-0088).
    expect(a.plan.steps.map(s => s.request)).toMatchObject([{kind: 'line', options: {units: 576}}, {kind: 'style', style: {units: 960}}]);
    expect(a.plan.steps[1].panels.map(p => p.bounds.left > 400)).toEqual([false, true]);
  });
});
