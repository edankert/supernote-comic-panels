/**
 * A plan of level and upright lines, Grids and Layouts is worked out on kept panel outlines (FEAT-0011, TASK-0081 parts a
 * to c): on panels of this plugin's own lines, on the area inside the margins of a new page, and on panels whose sides are
 * drawn by the template or by the user's own lines, where the lines open the old borders with white marks. The answers
 * equal the cells way's, and no walls are painted and no panel is filled.
 */
import {countFallback, cutFallbacks, measureCounts} from '../src/cutOutlines';
import type {PageLine} from '../src/edits';
import * as fastWalls from '../src/fastWalls';
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import * as pixels from '../src/pixels';
import {pageLinesFor, writeTag} from '../src/plan';
import {
  addLine,
  addRequest,
  canMergeIn,
  changeLine,
  changeRequest,
  clearLabelsOf,
  emptyAreaOf,
  emptyPlan,
  emptyStore,
  heldLine,
  heldLineAt,
  heldLines,
  keptSelection,
  measureOneMore,
  outlinesOf,
  pageIsNew,
  pressWay,
  pressed,
  removeRequest,
  selectionAfter,
  selectionOf,
  settingsShown,
  tapIsKnown,
  toggleAt,
  undoPress,
  waysOffered,
  waysShown,
  whyNoLineAt,
  type Attempt,
  type Plan,
  type PlanPage,
  type RequestBody,
  type RequestDraft,
} from '../src/requests';
import {LINE_REACH_PX} from '../src/plan';
import {keptPanels, outlineCounts, wallsAfterPress} from '../src/shapes';
import {SLANTED_PANELS, templatePage as ownersTemplate} from '../testing/templatePage';
import {firstDifference, pageOn as outlinesPage, probe} from '../testing/bothWays';
import {drafts as tapDrafts, middleOf, pageElements, panelRects, planOf as planOfTaps, planPageOf} from '../testing/tapPage';
import {buildPage, type PageSpec} from '../testing/randomPlans';

const SIZE = {width: 1404, height: 1872};
const BOX: Rect = {left: 100, top: 100, right: 1304, bottom: 1772};
const corners = (r: Rect): Point[] => [
  {x: r.left, y: r.top},
  {x: r.right, y: r.top},
  {x: r.right, y: r.bottom},
  {x: r.left, y: r.bottom},
];
const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
const element = (ref: number, [a, b]: [Point, Point]): ReadElement => ({
  ref,
  el: {layerNum: 1, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}},
  points: [a, b],
  white: false,
  order: ref,
  straight: true,
  widthPx: 6,
});
/** The page of one panel of this plugin's own lines, the size of the Supernote's, planned one way or the other. */
function pageOn(planOn: 'cells' | 'outlines', boxes: Rect[] = [BOX]): PlanPage {
  const lines = pageLinesFor(null, SIZE, boxes.flatMap(sidesOf).map((s, i) => element(i, s)), new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(60), planOn};
}

const OPTIONS = {gaps: sameGaps(48), units: 576};
const line = (l: PageLine, gap = 48): RequestBody => ({kind: 'line', line: l, options: {...OPTIONS, gaps: sameGaps(gap)}});
/** Ten lines, each in the lower or right piece the one before made, with gaps of 48 and 16 px. */
const DRAFTS = Array.from({length: 10}, (_x, i): RequestDraft => {
  const at = 190 + Math.floor(i / 2) * 120;
  const l: PageLine = i % 2 === 0 ? {a: {x: 100, y: at}, b: {x: 1304, y: at}, direction: 'stacked'} : {a: {x: at, y: 100}, b: {x: at, y: 1772}, direction: 'sideBySide'};
  return {...line(l, i % 4 === 1 ? 16 : 48), panels: [{x: 1280, y: 1750}]};
});
const shifted = (d: RequestDraft, by: number): RequestBody => {
  const l = (d as Extract<RequestDraft, {kind: 'line'}>).line;
  const s = (p: Point) => (l.direction === 'stacked' ? {x: p.x, y: p.y + by} : {x: p.x + by, y: p.y});
  return {...(d as Extract<RequestDraft, {kind: 'line'}>), line: {...l, a: s(l.a), b: s(l.b)}};
};

function done(a: Attempt): Plan {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a.plan;
}
const planOf = (page: PlanPage, drafts: RequestDraft[]) => drafts.reduce((plan, d) => done(addRequest(plan, d)), emptyPlan(page));
/** What a plan answers, for the comparison: each step's changes, message, refusals and the panels it worked on. */
const answers = (plan: Plan) => plan.steps.map(s => ({changes: s.changes, message: s.message, refused: s.refused, report: s.report, panels: s.panels.map(p => ({point: p.point, bounds: p.bounds}))}));

/** How many times walls were painted and panels filled while `act` ran. */
function paintings(act: () => void): {paint: number; fill: number; grids: number} {
  const spies = [jest.spyOn(fastWalls, 'paintStrokes'), jest.spyOn(fastWalls, 'pageStrokeWalls'), jest.spyOn(pixels, 'applyPageStrokes'), jest.spyOn(pixels, 'floodFill'), jest.spyOn(pixels, 'emptyGrid')];
  const builds = fastWalls.wallBuilds();
  act();
  const [a, b, c, fill, grids] = spies.map(s => s.mock.calls.length);
  spies.forEach(s => s.mockRestore());
  return {paint: a + b + c + fastWalls.wallBuilds() - builds, fill, grids};
}

describe('level and upright lines, Grids and Layouts are worked out on outlines (TASK-0081)', () => {
  it('give the same answers as the cells way, with no step sent to the cells', () => {
    const before = cutFallbacks();
    require('../src/cutOutlines').debugOn();
    const cells = planOf(pageOn('cells'), DRAFTS);
    const outlines = planOf(pageOn('outlines'), DRAFTS);
    expect(firstDifference(answers(cells), answers(outlines))).toBeNull();
    const after = cutFallbacks();
    process.env.SHOW_FALLBACKS && process.stderr.write(JSON.stringify(after) + '\n' + JSON.stringify(require('../src/cutOutlines').DEBUG) + '\n');
    expect(after.total - before.total).toBe(0);
    expect(after.outlines - before.outlines).toBe(DRAFTS.length);
    // Moving and removing the oldest line work the later ones out again, the same both ways.
    for (const [c, o] of [
      [changeRequest(cells, cells.steps[0].request.id, shifted(DRAFTS[0], 12)), changeRequest(outlines, outlines.steps[0].request.id, shifted(DRAFTS[0], 12))],
      [removeRequest(cells, cells.steps[0].request.id), removeRequest(outlines, outlines.steps[0].request.id)],
      [changeRequest(cells, cells.steps[3].request.id, shifted(DRAFTS[3], -20)), changeRequest(outlines, outlines.steps[3].request.id, shifted(DRAFTS[3], -20))],
    ]) {
      expect(firstDifference({message: c.message, steps: c.plan && answers(c.plan)}, {message: o.message, steps: o.plan && answers(o.plan)})).toBeNull();
    }
    expect(cutFallbacks().total - before.total).toBe(0);
  });

  it('paint no walls and fill no panel once the page is read', () => {
    const page = pageOn('outlines');
    planOf(page, DRAFTS.slice(0, 1)); // the page is read once here: its panels are filled then
    let plan = emptyPlan(page);
    let store = emptyStore(page);
    const counted = paintings(() => {
      for (const d of DRAFTS) {
        const next = done(addRequest(plan, d));
        store = pressed(store, next, {plan, selection: []} as never);
        plan = next;
      }
      done(changeRequest(plan, plan.steps[0].request.id, shifted(DRAFTS[0], 12)));
      removeRequest(plan, plan.steps[0].request.id);
      expect(undoPress(store)).not.toBeNull();
    });
    expect(counted).toEqual({paint: 0, fill: 0, grids: 0});
  });

  it('a line across two panels side by side, and lines in their pieces, give the same answers', () => {
    const boxes: Rect[] = [
      {left: 100, top: 100, right: 694, bottom: 900},
      {left: 710, top: 100, right: 1304, bottom: 900},
      {left: 100, top: 948, right: 1304, bottom: 1772},
    ];
    const drafts: RequestDraft[] = [
      {...line({a: {x: 100, y: 400}, b: {x: 1304, y: 400}, direction: 'stacked'}), panels: [{x: 300, y: 300}, {x: 1000, y: 300}]},
      {...line({a: {x: 400, y: 100}, b: {x: 400, y: 1772}, direction: 'sideBySide'}, 16), panels: [{x: 300, y: 700}]},
      {...line({a: {x: 900, y: 100}, b: {x: 900, y: 1772}, direction: 'sideBySide'}), panels: [{x: 1000, y: 300}, {x: 1000, y: 700}]},
      {...line({a: {x: 100, y: 1300}, b: {x: 1304, y: 1300}, direction: 'stacked'}), panels: [{x: 500, y: 1500}]},
    ];
    const before = cutFallbacks();
    const cells = planOf(pageOn('cells', boxes), drafts);
    const outlines = planOf(pageOn('outlines', boxes), drafts);
    expect(firstDifference(answers(cells), answers(outlines))).toBeNull();
    expect(cutFallbacks().total - before.total).toBe(0);
    const c = changeRequest(cells, cells.steps[0].request.id, shifted(drafts[0], 30));
    const o = changeRequest(outlines, outlines.steps[0].request.id, shifted(drafts[0], 30));
    expect(firstDifference({message: c.message, steps: c.plan && answers(c.plan)}, {message: o.message, steps: o.plan && answers(o.plan)})).toBeNull();
  });

  it('a line with no gap leaves pieces that go to the cells when crossed, counted by the reason', () => {
    const drafts: RequestDraft[] = [
      {...line({a: {x: 100, y: 600}, b: {x: 1304, y: 600}, direction: 'stacked'}, 0), panels: [{x: 700, y: 900}]},
      {...line({a: {x: 600, y: 100}, b: {x: 600, y: 1772}, direction: 'sideBySide'}), panels: [{x: 700, y: 900}]},
    ];
    const before = cutFallbacks();
    const cells = planOf(pageOn('cells'), drafts);
    const outlines = planOf(pageOn('outlines'), drafts);
    expect(firstDifference(answers(cells), answers(outlines))).toBeNull();
    const after = cutFallbacks();
    expect(after.cells['piece measured otherwise on the cells: another line under an own side'] - (before.cells['piece measured otherwise on the cells: another line under an own side'] ?? 0)).toBe(2);
    expect(after.cells['panel kept without facts'] - (before.cells['panel kept without facts'] ?? 0)).toBe(1);
  });

  /** What a request asks, without the taps that chose its panels. */
  const bodyOf = (d: RequestDraft): RequestBody => {
    const rest: Partial<RequestDraft & {panels: Point[]}> = {...d};
    delete rest.panels;
    return rest as RequestBody;
  };

  /** Lines, Grids and Layouts on a page of own panels, each in a piece the ones before made. */
  const MIXED: RequestDraft[] = [
    {...line({a: {x: 100, y: 700}, b: {x: 1304, y: 700}, direction: 'stacked'}), panels: [{x: 700, y: 1500}]},
    {kind: 'grid', across: 2, down: 2, options: OPTIONS, panels: [{x: 700, y: 1500}]},
    {kind: 'layout', layout: 'up:AB/AC', options: OPTIONS, panels: [{x: 400, y: 300}]},
    {...line({a: {x: 1000, y: 100}, b: {x: 1000, y: 1772}, direction: 'sideBySide'}, 16), panels: [{x: 1100, y: 1000}]},
    {kind: 'grid', across: 3, down: 1, options: {...OPTIONS, gaps: sameGaps(16)}, panels: [{x: 300, y: 1500}, {x: 1100, y: 1500}]},
  ];
  /** A Layout on the area inside the margins of a page with no panel, then a Grid and a line in its pieces. */
  const NEW_PAGE: RequestDraft[] = [
    {kind: 'layout', layout: 'up:AB/AC', options: OPTIONS, panels: [{x: 700, y: 900}]},
    {kind: 'grid', across: 1, down: 2, options: OPTIONS, panels: [{x: 1100, y: 500}]},
    {...line({a: {x: 300, y: 100}, b: {x: 300, y: 1800}, direction: 'sideBySide'}), panels: [{x: 300, y: 900}]},
  ];

  /** A page of the Supernote's size whose panels are drawn by the template: two side by side with no gap, one below. */
  const TEMPLATE: PageSpec = {kind: 'template', size: SIZE, margin: 60, panels: [corners({left: 100, top: 100, right: 700, bottom: 900}), corners({left: 700, top: 100, right: 1304, bottom: 900}), corners({left: 100, top: 948, right: 1304, bottom: 1772})], loose: null};
  const templatePage = (planOn: 'cells' | 'outlines') => buildPage(TEMPLATE, planOn);
  /** The same panels drawn by the user's own straight lines, with no tag of this plugin. */
  const userPage = (planOn: 'cells' | 'outlines'): PlanPage => {
    const boxes: Rect[] = [{left: 100, top: 100, right: 700, bottom: 900}, {left: 700, top: 100, right: 1304, bottom: 900}, {left: 100, top: 948, right: 1304, bottom: 1772}];
    const lines = pageLinesFor(null, SIZE, boxes.flatMap(sidesOf).map((s, i) => ({...element(i, s), el: {...element(i, s).el, userData: ''}})), new Set([1]), [{layerId: 1, name: 'Panels'}]);
    return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(60), planOn};
  };
  /**
   * Requests whose lines open borders that stay: a line across both top panels (the border between them with no gap too),
   * a Grid in the panel below, a line across two pieces, a Layout in a piece and a line through a piece of the Grid.
   */
  const ON_TEMPLATE: RequestDraft[] = [
    {...line({a: {x: 100, y: 400}, b: {x: 1304, y: 400}, direction: 'stacked'}), panels: [{x: 300, y: 300}, {x: 1000, y: 300}]},
    {kind: 'grid', across: 2, down: 2, options: OPTIONS, panels: [{x: 700, y: 1400}]},
    {...line({a: {x: 100, y: 600}, b: {x: 1304, y: 600}, direction: 'stacked'}, 16), panels: [{x: 300, y: 700}, {x: 1000, y: 700}]},
    {kind: 'layout', layout: 'up:AB/AC', options: OPTIONS, panels: [{x: 1000, y: 250}]},
    {...line({a: {x: 400, y: 100}, b: {x: 400, y: 1872}, direction: 'sideBySide'}), panels: [{x: 400, y: 1100}]},
  ];
  const ownPage = (boxes: Rect[]) => (planOn: 'cells' | 'outlines') => pageOn(planOn, boxes);

  it.each([
    ['lines, Grids and Layouts on own panels', ownPage([BOX]), MIXED],
    ['a Layout on a page with no panel, then a Grid and a line', ownPage([]), NEW_PAGE],
    ['lines, Grids and Layouts on panels of the template', templatePage, ON_TEMPLATE],
    ["lines, Grids and Layouts on panels of the user's own lines", userPage, ON_TEMPLATE],
  ] as const)('%s: the same answers as the cells way, with no request sent to the cells', (_name, makePage, drafts) => {
    const before = cutFallbacks();
    const cells = planOf(makePage('cells'), [...drafts]);
    const outlines = planOf(makePage('outlines'), [...drafts]);
    expect(cells.steps.every(s => s.changes.length > 0)).toBe(true);
    // On panels of the template or of the user's lines, the lines open the old borders with white marks.
    expect(cells.steps.some(s => s.changes.some(c => c.kind !== 'clear' && c.lines.some(l => l.white)))).toBe(drafts === ON_TEMPLATE);
    expect(firstDifference(answers(cells), answers(outlines))).toBeNull();
    expect(cutFallbacks().cells).toEqual(before.cells);
    for (const k of [0, 1]) {
      const c = removeRequest(cells, cells.steps[k].request.id);
      const o = removeRequest(outlines, outlines.steps[k].request.id);
      expect(firstDifference({message: c.message, steps: c.plan && answers(c.plan)}, {message: o.message, steps: o.plan && answers(o.plan)})).toBeNull();
    }
    const moved = (d: RequestDraft): RequestBody => (d.kind === 'line' ? shifted(d, 24) : ({...bodyOf(d), ...(d.kind === 'grid' ? {across: 3} : {layout: 'up:AA/BC'})} as RequestBody));
    for (const k of [0, 1]) {
      const c = changeRequest(cells, cells.steps[k].request.id, moved(drafts[k]));
      const o = changeRequest(outlines, outlines.steps[k].request.id, moved(drafts[k]));
      expect(firstDifference({message: c.message, steps: c.plan && answers(c.plan)}, {message: o.message, steps: o.plan && answers(o.plan)})).toBeNull();
    }
    expect(cutFallbacks().cells).toEqual(before.cells);
  });

  it.each([
    ['lines, Grids and Layouts on own panels', ownPage([BOX]), MIXED],
    ['a Layout on a page with no panel, then a Grid and a line', ownPage([]), NEW_PAGE],
    ['lines, Grids and Layouts on panels of the template', templatePage, ON_TEMPLATE],
    ["lines, Grids and Layouts on panels of the user's own lines", userPage, ON_TEMPLATE],
  ] as const)('%s: no walls painted and no panel filled once the page is read, also when an older request changes and on Undo', (_name, makePage, drafts) => {
    const page = makePage('outlines');
    planOf(page, [drafts[0]]); // the page is read once here
    let plan = emptyPlan(page);
    let store = emptyStore(page);
    const was = cutFallbacks().cells;
    const counted = paintings(() => {
      for (const d of drafts) {
        const next = done(addRequest(plan, d));
        store = pressed(store, next, {plan, selection: []} as never);
        plan = next;
      }
      done(changeRequest(plan, plan.steps[0].request.id, drafts[0].kind === 'line' ? shifted(drafts[0], 24) : ({...bodyOf(drafts[0]), layout: 'up:AA/BC'} as RequestBody)));
      changeRequest(plan, plan.steps[1].request.id, {...bodyOf(drafts[1]), across: 3} as RequestBody);
      removeRequest(plan, plan.steps[1].request.id);
      expect(undoPress(store)).not.toBeNull();
    });
    expect(cutFallbacks().cells).toEqual(was);
    expect(counted).toEqual({paint: 0, fill: 0, grids: 0});
  });

  /** Taps that add a line with Snap on: near a middle, a third and the gap of a panel beside it, with and without a selection. */
  const SNAP_TAPS: {select: Point[]; at: Point; direction: 'sideBySide' | 'stacked'}[] = [
    {select: [], at: {x: 410, y: 300}, direction: 'sideBySide'},
    {select: [], at: {x: 1000, y: 270}, direction: 'stacked'},
    {select: [], at: {x: 690, y: 1150}, direction: 'sideBySide'},
    {select: [{x: 300, y: 1100}, {x: 1000, y: 1100}], at: {x: 300, y: 1040}, direction: 'stacked'},
    {select: [{x: 300, y: 300}], at: {x: 310, y: 300}, direction: 'sideBySide'},
    {select: [], at: {x: 485, y: 300}, direction: 'sideBySide'},
  ];
  /** A line across both top panels, then a Grid of three columns below them: its gutters are gaps a line above can line up with. */
  const GAPS_BELOW: RequestDraft[] = [ON_TEMPLATE[0], {kind: 'grid', across: 3, down: 1, options: OPTIONS, panels: [{x: 700, y: 1400}]}];

  it.each([
    ['own panels', ownPage([BOX]), MIXED],
    ['panels of the template', templatePage, GAPS_BELOW],
    ["panels of the user's own lines", userPage, GAPS_BELOW],
  ] as const)('adding a line with Snap on, on %s, snaps as the cells way does, with no walls painted and no panel filled', (_name, makePage, drafts) => {
    const cells = planOf(makePage('cells'), [...drafts.slice(0, 2)]);
    const outlines = planOf(makePage('outlines'), [...drafts.slice(0, 2)]);
    const was = cutFallbacks().cells;
    const kinds: string[] = [];
    for (const tap of SNAP_TAPS) {
      const ask = {at: tap.at, direction: tap.direction, options: OPTIONS, snap: true};
      const onCells = addLine(cells, tap.select, ask);
      let onOutlines = onCells;
      const counted = paintings(() => {
        onOutlines = addLine(outlines, tap.select, ask);
      });
      expect(counted).toEqual({paint: 0, fill: 0, grids: 0});
      const what = (a: typeof onCells) => ({snapped: a.snapped, message: a.message, selection: a.selection, steps: a.plan ? answers(a.plan) : null});
      expect(firstDifference(what(onCells), what(onOutlines))).toBeNull();
      kinds.push(onCells.snapped ?? 'none');
    }
    expect(kinds.some(k => k !== 'none')).toBe(true);
    if (drafts === GAPS_BELOW) {
      expect(kinds).toContain('gap');
    }
    // Nothing went to the cells. A panel beside a new line may be dropped from the kept panels (a line that ends inside a
    // border of the template reaches one cell into the panel beyond it, task note "Cases where cells and outlines
    // disagree"); the request itself is still worked out on outlines.
    const asked = (c: Record<string, number>) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.startsWith('panel beside the change')));
    expect(asked(cutFallbacks().cells)).toEqual(asked(was));
  });

  it('a step the outlines cannot tell is counted by its reason', () => {
    const before = cutFallbacks().cells.example ?? 0;
    countFallback('example');
    expect(cutFallbacks().cells.example).toBe(before + 1);
  });
});

describe("The owner's page: a level line across a panel with a slanted side is worked out on outlines (TASK-0081, part d)", () => {
  const centreOf = (c: Point[]): Point => ({x: c.reduce((s, p) => s + p.x, 0) / c.length, y: c.reduce((s, p) => s + p.y, 0) / c.length});
  /** Every panel but the top right one (with the circle), as on the owner's screen (TASK-0087). */
  const SELECTED = [0, 2, 3, 4, 5].map(i => centreOf(SLANTED_PANELS[i]));
  const ownersPage = (way: 'cells' | 'outlines') => outlinesPage(ownersTemplate('slanted'), way);

  /** What the main page works out after a press, as values to compare. */
  function shown(plan: Plan): unknown {
    const selection = selectionAfter(plan);
    const panels = selectionOf(plan, selection).panels;
    return {
      steps: answers(plan),
      selection,
      isNew: pageIsNew(plan),
      canMerge: canMergeIn(plan, panels),
      ways: selection.length > 0 ? waysOffered(plan, selection) : null,
      settings: settingsShown(plan, selection, null, OPTIONS),
      held: heldLines(plan).length,
      // In reading order: the two ways list the panels in the order they were found.
      outlines: keptPanels(outlinesOf(plan)).map(k => ({bounds: k.bounds, sides: k.sides})).sort((p, q) => p.bounds.top - q.bounds.top || p.bounds.left - q.bounds.left),
    };
  }

  /** The presses: a level line in the left column at 958, moved down by 150 and by 300 px, and Undo. */
  function presses(page: PlanPage): {name: string; run: () => Plan}[] {
    let plan = emptyPlan(page);
    let store = emptyStore(page);
    const press = (next: Plan | null) => {
      if (!next) {
        throw new Error('refused');
      }
      store = pressed(store, next, {plan, selection: []} as never);
      plan = next;
      return next;
    };
    const moved = (by: number) => {
      const ref = {request: plan.steps[0].request.id, line: 0};
      const held = heldLine(plan, ref);
      if (!held) {
        throw new Error('no line to hold');
      }
      return press(changeLine(plan, {line: ref, grip: 'middle', to: {x: (held.ends[0].x + held.ends[1].x) / 2, y: 958 + by}, snap: false}).plan);
    };
    return [
      {name: 'add a level line at 958', run: () => press(addLine(plan, SELECTED, {at: {x: 743, y: 958}, direction: 'stacked', options: OPTIONS, snap: false}).plan)},
      {name: 'move it down by 150 px', run: () => moved(150)},
      {name: 'move it down by 300 px', run: () => moved(300)},
      {
        name: 'undo',
        run: () => {
          const back = undoPress(store);
          if (!back) {
            throw new Error('nothing to undo');
          }
          store = back.store;
          plan = back.store.plan;
          return plan;
        },
      },
    ];
  }

  /**
   * The presses of `npm run speed:tablet` on this page, with Snap on: a level line in the panel under the tap, moved
   * 40 px, an upright line in the piece above it (with the pieces selected), moved 40 px, the first line moved 40 px, Undo.
   */
  function speedPresses(page: PlanPage): {name: string; run: () => Plan}[] {
    let plan = emptyPlan(page);
    let points: Point[] = [];
    const history: [Plan, Point[]][] = [];
    const press = (answer: {plan: Plan | null; message?: string}, next: (p: Plan) => Point[]) => {
      if (!answer.plan) {
        throw new Error('refused: ' + answer.message);
      }
      history.push([plan, points]);
      points = next(answer.plan);
      plan = answer.plan;
      return plan;
    };
    const add = (at: Point, direction: 'sideBySide' | 'stacked') => {
      // The panel is tapped first: with none selected a line cuts every panel it crosses (TASK-0106). The selection stays as it was.
      const answer = addLine(plan, [at], {at, direction, options: OPTIONS, snap: true});
      return press(answer, () => points);
    };
    const move = (which: 'newest' | 'oldest') => {
      const ref = {request: plan.steps[which === 'newest' ? plan.steps.length - 1 : 0].request.id, line: 0};
      const held = heldLine(plan, ref);
      if (!held) {
        throw new Error('no line to hold');
      }
      const [a, b] = held.ends;
      const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
      const to = held.direction === 'sideBySide' ? {x: mid.x + 40, y: mid.y} : {x: mid.x, y: mid.y + 40};
      const before = plan;
      const kept = points;
      return press(changeLine(plan, {line: ref, grip: 'middle', to, snap: true}), p => keptSelection(before, p, kept));
    };
    return [
      {name: 'first line in a slanted panel', run: () => add({x: 743, y: 958}, 'stacked')},
      {name: 'move the newest line', run: () => move('newest')},
      {name: 'second line', run: () => add({x: 700, y: 600}, 'sideBySide')},
      {name: 'move the newest line again', run: () => move('newest')},
      {name: 'move the oldest line', run: () => move('oldest')},
      {
        name: 'undo',
        run: () => {
          [plan, points] = history.pop() as [Plan, Point[]];
          return plan;
        },
      },
    ];
  }

  it('adds, moves and undoes as the cells way does, with no walls painted, no panel filled and no step sent to the cells', () => {
    bothWays(presses);
  });

  it('the presses of npm run speed:tablet: the same answers as the cells way, with no walls painted, no panel filled and no step sent to the cells', () => {
    bothWays(speedPresses);
  });

  it('a Grid of 2 by 2 on the panel with a slanted side, then a level line in a piece of it and an upright line ending on the slant: the same answers as the cells way, with no walls painted, no panel filled and no step sent to the cells', () => {
    bothWays(page => {
      let plan = emptyPlan(page);
      const press = (answer: Attempt) => {
        if (!answer.plan) {
          throw new Error('refused: ' + answer.message);
        }
        plan = answer.plan;
        return plan;
      };
      return [
        {name: 'a Grid of 2 by 2', run: () => press(addRequest(plan, {kind: 'grid', across: 2, down: 2, options: OPTIONS, panels: [{x: 743, y: 958}]}))},
        {name: 'a level line in the lower left piece', run: () => press(addLine(plan, [{x: 300, y: 1500}], {at: {x: 300, y: 1500}, direction: 'stacked', options: OPTIONS, snap: true}))},
        {name: 'an upright line below it, ending on the slanted side', run: () => press(addLine(plan, [{x: 300, y: 1800}], {at: {x: 300, y: 1800}, direction: 'sideBySide', options: OPTIONS, snap: true}))},
      ];
    });
  });

  function bothWays(make: (page: PlanPage) => {name: string; run: () => Plan}[]): void {
    const cells = make(ownersPage('cells'));
    const page = ownersPage('outlines');
    // The page is read once here: its panels are filled then. Its outlines are those the cells way measures.
    expect(firstDifference(shown(emptyPlan(ownersPage('cells'))), shown(emptyPlan(page)))).toBeNull();
    const outlines = make(page);
    const counts: Record<string, unknown> = {};
    for (const [n, press] of outlines.entries()) {
      const onCells = shown(cells[n].run());
      const lines = cutFallbacks().total;
      const walls = wallsAfterPress().total;
      const was = outlineCounts();
      let onOutlines: unknown = null;
      const painted = paintings(() => {
        onOutlines = shown(press.run());
      });
      const now = outlineCounts();
      counts[press.name] = {...painted, toCells: cutFallbacks().total - lines, wallsAfter: wallsAfterPress().total - walls, measured: now.measured - was.measured, carried: now.carried - was.carried};
      expect({press: press.name, difference: firstDifference(onCells, onOutlines)}).toEqual({press: press.name, difference: null});
    }
    process.env.SHOW_FALLBACKS && process.stderr.write(JSON.stringify(counts, null, 1) + '\n');
    for (const press of outlines) {
      expect({press: press.name, ...(counts[press.name] as object)}).toMatchObject({press: press.name, paint: 0, fill: 0, grids: 0, toCells: 0, wallsAfter: 0});
    }
  }
});

describe('a press worked out on outlines, as the main page makes it (TASK-0081)', () => {
  // The page of ten panels with 400 strokes of the speed test, with 1, 5 and 15 lines planned before the press.
  const tapPage = outlinesPage(planPageOf(pageElements(10, 400)), 'outlines');
  const last = panelRects(10)[9];
  const inLast = {x: middleOf(last).x + 200, y: middleOf(last).y};

  /** What the main page works out after a press: the values each render shows, the outlines, then a tap on a panel and on a border. */
  function afterPress(plan: Plan, points: Point[]): void {
    pageIsNew(plan);
    emptyAreaOf(plan);
    const selected = selectionOf(plan, points).panels;
    canMergeIn(plan, selected);
    if (points.length > 0) {
      waysOffered(plan, points);
    }
    waysShown(plan, points);
    settingsShown(plan, points, null, OPTIONS);
    heldLines(plan);
    clearLabelsOf(plan);
    outlinesOf(plan);
    // While it waits for a tap, the main page measures the panels no tap asked about (TASK-0085, twelfth round).
    while (measureOneMore(plan)) {
      // one panel at a time
    }
    expect(tapIsKnown(plan, middleOf(panelRects(10)[8]), LINE_REACH_PX)).toBe(true);
    toggleAt(plan, points, middleOf(panelRects(10)[8]));
    const [p, q] = panelRects(10);
    const gap = {x: (p.right + q.left) / 2, y: p.top + (p.bottom - p.top) / 4};
    heldLineAt(plan, gap, LINE_REACH_PX);
    whyNoLineAt(plan, gap, LINE_REACH_PX);
  }

  const presses: [string, (p: Plan) => Attempt][] = [
    ['a line across the selected panel', p => addLine(p, [inLast], {at: {x: inLast.x, y: inLast.y + 40}, direction: 'stacked', options: OPTIONS, snap: true})],
    ['a line with none selected, across every panel it crosses (TASK-0106)', p => addLine(p, [], {at: {x: inLast.x, y: inLast.y + 40}, direction: 'stacked', options: OPTIONS, snap: true})],
    ['a Grid', p => pressWay(p, [inLast], {kind: 'grid', across: 2, down: 2}, OPTIONS)],
  ];
  it.each(presses.flatMap(([name, run]) => [1, 5, 15].map(n => [name, n, run] as const)))('%s, after %i requests, paints no walls and fills no panel', (_name, n, run) => {
    const before = planOfTaps(tapPage, tapDrafts(n));
    afterPress(before, []);
    const walls = wallsAfterPress().total;
    const lines = cutFallbacks().total;
    const counts = paintings(() => {
      const after = run(before).plan;
      expect(after).not.toBeNull();
      afterPress(after as Plan, selectionAfter(after as Plan));
    });
    expect(counts).toEqual({paint: 0, fill: 0, grids: 0});
    expect(wallsAfterPress().total).toBe(walls);
    expect(cutFallbacks().total).toBe(lines);
  });
});

describe('after a step worked out on the cells, the outlines are measured once and the next step runs on outlines again (TASK-0085, fifth round)', () => {
  const slanted: RequestDraft = {...line({a: {x: 100, y: 700}, b: {x: 1304, y: 1100}, direction: 'stacked'}), panels: [{x: 700, y: 400}]};
  const level: RequestDraft = {...line({a: {x: 100, y: 1400}, b: {x: 1304, y: 1400}, direction: 'stacked'}), panels: [{x: 700, y: 1500}]};
  const upright: RequestDraft = {...line({a: {x: 700, y: 100}, b: {x: 700, y: 1772}, direction: 'sideBySide'}), panels: [{x: 400, y: 300}]};

  it('a slanted line, then a level line and an upright line: the same answers as the cells way, with no step sent to the cells (TASK-0085, seventh round)', () => {
    const cells = planOf(pageOn('cells'), [slanted, level, upright]);
    const before = cutFallbacks();
    const counts = measureCounts();
    const outlines = planOf(pageOn('outlines'), [slanted, level, upright]);
    expect(firstDifference(answers(cells), answers(outlines))).toBeNull();
    const after = cutFallbacks();
    expect(after.total - before.total).toBe(0);
    expect(after.outlines - before.outlines).toBe(3);
    // Nothing is measured from the walls of a step on the cells: the pieces of each cut are made by the cut.
    const now = measureCounts();
    expect(now.fromCells - counts.fromCells).toBe(0);
    expect(now.pieces + now.fromCut - counts.pieces - counts.fromCut).toBeGreaterThanOrEqual(2);
  });

  it('the pieces a level line cuts from a panel with a slanted side of this plugin take their facts from the cut, with the same answers as the cells way', () => {
    // A page with no panel, so every border is a line of this plugin.
    const cells = planOf(pageOn('cells', []), [slanted, level, upright]);
    const fromCut = measureCounts().fromCut;
    const outlines = planOf(pageOn('outlines', []), [slanted, level, upright]);
    expect(firstDifference(answers(cells), answers(outlines))).toBeNull();
    expect(measureCounts().fromCut - fromCut).toBeGreaterThan(0);
  });

  it('moving the slanted line works the plan out again the same way as the cells way', () => {
    const cells = planOf(pageOn('cells'), [slanted, level, upright]);
    const outlines = planOf(pageOn('outlines'), [slanted, level, upright]);
    const moved = shifted(slanted, 40);
    const c = changeRequest(cells, cells.steps[0].request.id, moved);
    const o = changeRequest(outlines, outlines.steps[0].request.id, moved);
    expect(firstDifference({message: c.message, steps: c.plan && answers(c.plan)}, {message: o.message, steps: o.plan && answers(o.plan)})).toBeNull();
  });
});

/*
 * A slanted line through a corner of a panel, and one that passes a few pixels beside it (TASK-0081, "through a corner").
 * The panel is drawn with this plugin's lines: a rectangle, or one whose bottom side is slanted.
 */
describe('a slanted line through a corner of a panel, or just beside it (TASK-0081)', () => {
  const PANELS: Record<string, Point[]> = {
    rectangle: corners({left: 100, top: 100, right: 1304, bottom: 1300}),
    'panel with a slanted side': [{x: 100, y: 100}, {x: 1304, y: 100}, {x: 1304, y: 900}, {x: 100, y: 1300}],
  };
  /** The corner the line goes through (top left, or a right one), and where its other end lies. */
  const LINES: Record<string, [string, number, Point]> = {
    'from the top left corner': ['stacked', 0, {x: 1304, y: 700}],
    'to the top right corner': ['stacked', 1, {x: 100, y: 700}],
    'from the top left corner, upright': ['sideBySide', 0, {x: 700, y: 1300}],
    'to the lower right corner': ['stacked', 2, {x: 100, y: 500}],
  };
  const CASES = Object.keys(PANELS).flatMap(panel => Object.keys(LINES).flatMap(through => [0, 48].map(gap => [panel, through, gap] as const)));
  const NOW = {gaps: sameGaps(48), units: 576, penColor: 0};

  /** What a press with the line answers, and the panels and the selection a tap finds afterwards. */
  const outcome = (way: 'cells' | 'outlines', panel: string, through: string, gap: number, beside: number) => {
    const page = buildPage({kind: 'own', size: SIZE, margin: 60, panels: [PANELS[panel]], loose: null}, way);
    const [direction, at, other] = LINES[through] as [PageLine['direction'], number, Point];
    const corner = PANELS[panel][at];
    const end = direction === 'stacked' ? {x: corner.x, y: corner.y + beside} : {x: corner.x + beside, y: corner.y};
    const [a, b] = (direction === 'stacked' ? end.x < other.x : end.y < other.y) ? [end, other] : [other, end];
    const answer = addRequest(emptyPlan(page), {...line({a, b, direction}, gap), panels: [{x: 700, y: 500}]});
    const after = answer.plan && probe(require('../src/requests'), answer.plan, {now: NOW, lines: false, panelSpacing: 100, tapSpacing: null});
    return {message: answer.message, steps: answer.plan && answers(answer.plan), panels: after && after.panels, selected: after && after.selected};
  };

  it.each(CASES)('a %s, a line %s, gap %i: cells and outlines answer the same, through the corner and beside it', (panel, through, gap) => {
    const cut: boolean[] = [];
    for (const beside of [0, 4, -4, 96, -96]) {
      const onCells = outcome('cells', panel, through, gap, beside);
      // Each answers something: a cut, or a refusal with its sentence.
      cut.push(!!onCells.steps);
      expect(onCells.steps ? 'cut' : onCells.message).not.toBe('');
      expect([beside, firstDifference(onCells, outcome('outlines', panel, through, gap, beside))]).toEqual([beside, null]);
    }
    // Further from the corner the line is not refused, so both kinds of answer are compared.
    expect(cut).toContain(true);
    expect(cut).toContain(false);
  });
  // Both panels are selected. The line cuts the left one and only touches the right one, at its lower left corner.
  const LEFT = corners({left: 100, top: 100, right: 600, bottom: 900});
  const RIGHT: Record<string, Point[]> = {
    rectangle: corners({left: 648, top: 100, right: 1304, bottom: 400}),
    'panel with a slanted side': [{x: 648, y: 100}, {x: 1304, y: 100}, {x: 1304, y: 250}, {x: 648, y: 400}],
  };
  it.each(Object.keys(RIGHT).flatMap(panel => [0, 48].map(gap => [panel, gap] as const)))('through the corner of a %s beside the panel it cuts, gap %i: cells and outlines answer the same', (panel, gap) => {
    for (const beside of [0, 4, -4]) {
      const [onCells, onOutlines] = (['cells', 'outlines'] as const).map(way => {
        const page = buildPage({kind: 'own', size: SIZE, margin: 60, panels: [LEFT, RIGHT[panel]], loose: null}, way);
        // Through (648, 400 + beside), and level enough to cross the left panel from its left side to its right one.
        const y = (x: number) => 400 + beside + ((x - 648) * 100) / 548;
        const answer = addRequest(emptyPlan(page), {...line({a: {x: 100, y: y(100)}, b: {x: 1304, y: y(1304)}, direction: 'stacked'}, gap), panels: [{x: 300, y: 500}, {x: 900, y: 150}]});
        const after = answer.plan && probe(require('../src/requests'), answer.plan, {now: NOW, lines: false, panelSpacing: 100, tapSpacing: null});
        return {message: answer.message, steps: answer.plan && answers(answer.plan), panels: after && after.panels, selected: after && after.selected};
      });
      expect([beside, firstDifference(onCells, onOutlines)]).toEqual([beside, null]);
      // Above the empty area below the panels, a tap finds the left panel in two pieces and the right one whole.
      const found = Object.values(onCells.panels ?? {}).flatMap(p => (p.panel && p.panel.bounds.top < 300 ? [p.panel.bounds] : p.panel && p.panel.bounds.right < 600 ? [p.panel.bounds] : []));
      const boxes = [...new Set(found.map(b => `${b.left} ${b.right}`))];
      expect([beside, new Set(found.map(b => JSON.stringify(b))).size, boxes.sort()]).toEqual([beside, 3, ['108 596', '656 1300']]);
    }
  });
});
