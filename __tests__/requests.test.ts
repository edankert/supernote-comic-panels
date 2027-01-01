import '../testing/plainGrids';
import * as edits from '../src/edits';
import {
  MIN_PANEL_PX,
  panelAtPoint,
  heldMiddle,
  heldNumbers,
  planMerge,
  planMoveBorder,
  planPageLine,
  planRemove,
  planSplit,
  planStyle,
  planToEdge,
  planCounts,
  plannedLines,
  removedPageLines,
  resolveSelection,
  clearPanels,
  wallsWithPlan,
  type LineChange,
  type PageLine,
  type PageLines,
  type PlannedChange,
  type SelectedPanel,
} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {LAYOUTS, sameGaps, sameMargins} from '../src/layouts';
import type {PanelSources, ReadElement} from '../src/panels';
import * as pixels from '../src/pixels';
import {applyPageStrokes, cellIn, emptyGrid, type CellGrid, type PageStroke} from '../src/pixels';
import {BORDER_NOT_HELD_MESSAGE, LINE_NO_PANEL_ANY_MESSAGE, LINE_NO_PANEL_MESSAGE, MOVE_ACROSS_NOT_FOUR_MESSAGE, MOVE_INTO_PANEL_MESSAGE, MOVE_PAST_EDGE_MESSAGE, OUTER_SLANT_SIDES_MESSAGE, PAIR_NOT_FOUR_MESSAGE, MOVE_NOT_ALONE_MESSAGE, everyOwnLine, lineSnappedLine, lineTooNarrowLine, moveTooNarrowLine, pageLinesFor, plannedLine, replayLine, writeTag} from '../src/plan';
import {
  addLine,
  addRequest,
  borderWorkLine,
  changeLine,
  changeRequest,
  countedChanges,
  emptyPlan,
  emptyStore,
  heldLine,
  heldLineAt,
  heldLines,
  planChanges,
  planWalls,
  pressed,
  removeHeld,
  removeRequest,
  selectionAfter,
  splitWayOf,
  startsAgain,
  undoPress,
  redoPress,
  isOuterBorder,
  whyNoLineAt,
  whyNoSlant,
  withPage,
  withRecounts,
  workOutAll,
  type Attempt,
  type LineAsk,
  type LineAttempt,
  type HeldRef,
  type LineRef,
  type Plan,
  type PlanPage,
  type RequestBody,
  type RequestDraft,
} from '../src/requests';
import {LINE_NOT_REMOVED_MESSAGE} from '../src/plan';
import {inParts} from '../testing/inParts';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
const OPTIONS = {gaps: sameGaps(48), units: 576};
const THIN = {units: 960, penColor: 157};
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};

const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
const templateOf = (rects: Rect[], size = PAGE): CellGrid =>
  applyPageStrokes(emptyGrid(size), rects.flatMap(sidesOf).map(([a, b], order): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx: 6}))).walls;
const element = (ref: number, a: Point, b: Point, userData: string, layerNum = 1): ReadElement => ({
  ref,
  el: {layerNum, numInPage: ref, userData, geometry: {points: [a, b], penColor: 0, penWidth: 576}},
  points: [a, b],
  white: false,
  order: ref,
  straight: true,
  widthPx: 6,
});
const ownBoxes = (rects: Rect[], ref = 0, layer = 1): ReadElement[] =>
  rects.flatMap((r, k) => sidesOf(r).map(([a, b], i) => element(ref + k * 4 + i, a, b, writeTag('aaaaaa', 'b' + (ref + k * 4 + i + 1)), layer)));
/** The page of these elements, with these layers ticked, as the main page hands it over. */
function pageOf(elements: ReadElement[], template: CellGrid | null = null, ticked: number[] = [1], size = PAGE): PlanPage {
  const layers = [{layerId: 1, name: 'Panels'}, {layerId: 2, name: 'Other'}];
  const lines = pageLinesFor(template, size, elements, new Set(ticked), layers);
  return {walls: lines.without(new Set()), lines, size, margin: MARGIN};
}
const ownPage = (rects: Rect[] = [P]) => pageOf(ownBoxes(rects));
const templatePage = (rects: Rect[] = [P]) => pageOf([], templateOf(rects));
const blankPage = () => pageOf([]);

const upright = (x0: number, x1 = x0): PageLine => ({a: {x: x0, y: 100}, b: {x: x1, y: 900}, direction: 'sideBySide'});
const level = (y0: number, y1 = y0): PageLine => ({a: {x: 100, y: y0}, b: {x: 700, y: y1}, direction: 'stacked'});
const line = (l: PageLine): RequestBody => ({kind: 'line', line: l, options: OPTIONS});
const draft = (body: RequestBody, ...panels: Point[]): RequestDraft => ({...body, panels});

/** The plan of an attempt that must work. */
function done(a: Attempt): Plan {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a.plan;
}
/** The plan after these presses. */
const planOf = (page: PlanPage, ...drafts: RequestDraft[]): Plan => drafts.reduce((plan, d) => done(addRequest(plan, d)), emptyPlan(page));
/** The same cells. Compared as bytes, since `toEqual` takes half a second for a page. */
const sameWalls = (a: CellGrid, b: CellGrid) => expect(a.cells.length === b.cells.length && a.cells.every((v, i) => v === b.cells[i])).toBe(true);
const idOf = (plan: Plan, index: number) => plan.steps[index].request.id;
/** The finished changes without the taps: what is drawn, taken away and cleared. */
const drawn = (changes: PlannedChange[]) => changes.map(c => (c.kind === 'clear' ? {...c, point: null} : {...c, points: null}));
const boundsAt = (plan: Plan, p: Point): Rect | null => {
  const found = panelAtPoint(planWalls(plan), PAGE, MARGIN, p);
  return 'kind' in found ? null : found.bounds;
};
const changeAt = (plan: Plan, index: number) => plan.steps[index].changes[0] as LineChange;

const L: Point = {x: 200, y: 500};
const M: Point = {x: 400, y: 500};
const Q: Point = {x: 620, y: 500};
const COUNTS = {layerIds: [0], across: 'keep' as const};

/**
 * `planBothWays.test.ts` imports this file to work every case out on outlines too. That takes long, so it runs in 4 files at
 * the same time (TASK-0123, `testing/inParts.ts`). Run by itself, this file runs every case.
 */
const it = inParts(/planBothWays\d*\.test\.ts$/.test(expect.getState().testPath ?? '') ? 4 : 1);

describe('one request gives what its planner gives when it is called directly (TASK-0058)', () => {
  const TWO: Rect[] = [{left: 100, top: 100, right: 376, bottom: 900}, {left: 424, top: 100, right: 700, bottom: 900}];
  type Direct = (walls: CellGrid, panels: SelectedPanel[], ctx: {walls: CellGrid; changes: PlannedChange[]; page: PageLines | null; ink: null}) => {change?: PlannedChange | null; message?: string};
  const kinds: [string, RequestBody, Direct][] = [
    ['line', line(level(500)), (w, p, c) => planPageLine(w, p, level(500), OPTIONS, c)],
    ['grid', {kind: 'grid', across: 2, down: 3, options: OPTIONS}, (w, p, c) => planSplit(w, p, {kind: 'grid', across: 2, down: 3}, OPTIONS, c)],
    ['layout', {kind: 'layout', layout: 'up:AA/BC', options: OPTIONS}, (w, p, c) => planSplit(w, p, {kind: 'layout', layout: 'up:AA/BC'}, OPTIONS, c)],
    ['merge', {kind: 'merge', options: OPTIONS}, (w, p, c) => planMerge(w, p, OPTIONS, c)],
    ['remove', {kind: 'remove'}, (w, p, c) => planRemove(w, p, 'selected', c)],
    ['style', {kind: 'style', style: THIN}, (w, p, c) => planStyle(w, p, THIN, c)],
    ['move', {kind: 'move', side: 'right', distance: 40}, (w, p, c) => planMoveBorder(w, p, 'right', 40, c, PAGE)],
    ['move to the edge', {kind: 'move', side: 'left', distance: 'edge'}, (w, p, c) => planToEdge(w, p, 'left', c, PAGE)],
  ];
  const taps = [L, Q];

  it.each(kinds)('%s, on lines of this plugin and on a template', (_name, body, direct) => {
    for (const page of [ownPage(TWO), templatePage(TWO)]) {
      const panels = resolveSelection(page.walls, PAGE, MARGIN, taps).panels;
      const expected = direct(page.walls, panels, {walls: page.walls, changes: [], page: page.lines, ink: null});
      expect(expected.change).toBeTruthy();
      const plan = planOf(page, draft(body, ...taps));
      expect(planChanges(plan)).toEqual([expected.change]);
      sameWalls(planWalls(plan), wallsWithPlan(page.walls, [expected.change as PlannedChange], page.lines));
      // Worked out again from the request alone, it is the same.
      expect(planChanges(done(workOutAll(page, plan.steps.map(s => s.request))))).toEqual([expected.change]);
    }
  });

  it('Start again takes the lines of every layer', () => {
    const page = ownPage(TWO);
    const direct = planRemove(page.walls, [], 'all', {walls: page.walls, changes: [], page: page.lines}).change;
    // Two layers, one of them not ticked: Start again is handed the lines of both.
    const elements = [...ownBoxes([TWO[0]]), ...ownBoxes([TWO[1]], 4, 2)];
    const every = pageOf(elements, null, [1, 2]).lines;
    const plan = planOf(pageOf(elements, null, [1]), draft({kind: 'start', lines: every}));
    expect(removedPageLines(planChanges(plan)).map(l => l.ref)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(planChanges(planOf(page, draft({kind: 'start', lines: page.lines})))).toEqual([direct]);
    // On a page with nothing drawn it still holds, and plans nothing.
    const blank = planOf(templatePage(), draft({kind: 'start', lines: null}));
    expect([blank.steps.length, planChanges(blank)]).toEqual([1, []]);
  });

  it('clear: one planned clear per panel, with the numbers the Clear page showed', () => {
    const plan = planOf(ownPage(TWO), draft({kind: 'clear', ...COUNTS, counts: [3, 5]}, ...taps));
    expect(planChanges(plan)).toEqual([
      {kind: 'clear', point: L, ...COUNTS, count: 3},
      {kind: 'clear', point: Q, ...COUNTS, count: 5},
    ]);
  });

  it('a page with no panel: the area inside the margins, by name', () => {
    const page = blankPage();
    const plan = planOf(page, draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, M));
    expect(plan.steps[0].request.panels).toEqual([{kind: 'margins', point: M}]);
    const area = resolveSelection(page.walls, PAGE, MARGIN, [M]).panels;
    expect(planChanges(plan)).toEqual([planSplit(page.walls, area, {kind: 'grid', across: 2, down: 1}, OPTIONS, {walls: page.walls, changes: [], page: page.lines}).change]);
    // With other margins the area is found again, also when the old tap lies outside it.
    const moved = {...page, margin: {left: 420, top: 120, right: 20, bottom: 120}};
    const again = done(workOutAll(moved, plan.steps.map(s => s.request)));
    expect(Math.min(...plannedLines(planChanges(again)).map(l => Math.min(l.a.x, l.b.x)))).toBe(420);
  });

  it('a Grid and a layout come out of their request as the way they split', () => {
    for (const way of [{kind: 'grid' as const, across: 2, down: 3}, {kind: 'layout' as const, layout: 'up:AB/AC' as const}]) {
      expect(splitWayOf({...way, options: OPTIONS})).toEqual(way);
    }
    expect(splitWayOf({kind: 'merge', options: OPTIONS})).toBeNull();
  });

  it('a press its planner refuses gives no plan and the planner\'s own sentence', () => {
    const a = addRequest(emptyPlan(ownPage()), draft(line(upright(760)), M));
    expect(a).toMatchObject({plan: null, message: LINE_NO_PANEL_MESSAGE});
    // Some panels split and one left as it was: as today, with the reason.
    const small: Rect = {left: 100, top: 100, right: 160, bottom: 160};
    const b = addRequest(emptyPlan(ownPage([small, {left: 220, top: 100, right: 700, bottom: 900}])), draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, {x: 130, y: 130}, M));
    expect(b.plan).not.toBeNull();
    expect(b.refused.map(r => r.panel)).toEqual([0]);
  });
});

describe('a line planned earlier moves and every later change follows it (TASK-0058)', () => {
  // The first line goes from 280 to 480. Q lies right of both places; M lies right of the first and left of the second.
  const from = upright(280);
  const to = upright(480);
  /** The same later press planned afresh after the line at its new place, with taps that lie in the pieces meant. */
  const afresh = (page: PlanPage, later: RequestBody, ...taps: Point[]) => planOf(page, draft(line(to), L), draft(later, ...taps));
  const kinds: [string, RequestBody][] = [
    ['a second line', line(level(500))],
    ['Grid', {kind: 'grid', across: 1, down: 3, options: OPTIONS}],
    ['a layout', {kind: 'layout', layout: 'rows2', options: OPTIONS}],
    ['Remove', {kind: 'remove'}],
    ['Border style', {kind: 'style', style: THIN}],
    ['Move border', {kind: 'move', side: 'left', distance: 20}],
    ['To page edge', {kind: 'move', side: 'right', distance: 'edge'}],
  ];

  it.each(kinds)('%s in the right piece, also when its tap now lies in the left piece', (_name, later) => {
    for (const page of [ownPage(), templatePage()]) {
      const plan = planOf(page, draft(line(from), L), draft(later, M));
      const a = changeRequest(plan, idOf(plan, 0), line(to));
      const moved = done(a);
      expect(a).toMatchObject({from: 1, requests: 2});
      expect(drawn(planChanges(moved))).toEqual(drawn(planChanges(afresh(page, later, Q))));
      sameWalls(planWalls(moved), planWalls(afresh(page, later, Q)));
      // Nothing is left at the old place: its two border lines lay at 256 and 304.
      expect(plannedLines(planChanges(moved)).some(l => l.a.x === l.b.x && [256, 304].includes(l.a.x) && !l.white)).toBe(false);
      // Moved back, the plan is the one from before.
      expect(planChanges(done(changeRequest(moved, idOf(moved, 0), line(from))))).toEqual(planChanges(plan));
    }
  });

  it('a merge of the two pieces, and of two pieces of a cut across both', () => {
    for (const page of [ownPage(), templatePage()]) {
      const merge: RequestBody = {kind: 'merge', options: OPTIONS};
      const two = planOf(page, draft(line(from), L), draft(merge, L, M));
      expect(drawn(planChanges(done(changeRequest(two, idOf(two, 0), line(to)))))).toEqual(drawn(planChanges(afresh(page, merge, L, Q))));
      const up = {x: 400, y: 300};
      const four = planOf(page, draft(line(from), L), draft(line(level(500)), L, M), draft(merge, up, {x: 400, y: 700}), draft({kind: 'style', style: THIN}, up));
      const moved = done(changeRequest(four, idOf(four, 0), line(to)));
      const right = {x: 620, y: 300};
      const fresh = planOf(page, draft(line(to), L), draft(line(level(500)), L, Q), draft(merge, right, {x: 620, y: 700}), draft({kind: 'style', style: THIN}, right));
      expect(drawn(planChanges(moved))).toEqual(drawn(planChanges(fresh)));
    }
  });

  it('pieces of pieces: each later request is named after the newest request that made its panel', () => {
    const plan = planOf(
      ownPage(),
      draft(line(from), L),
      draft({kind: 'grid', across: 1, down: 2, options: OPTIONS}, M),
      draft({kind: 'style', style: THIN}, {x: 400, y: 700}),
      draft({kind: 'move', side: 'top', distance: 60}, {x: 400, y: 700}),
      draft(line(level(780)), {x: 400, y: 850}),
      draft({kind: 'remove'}, {x: 400, y: 200}),
    );
    const [one, two, three, four, five, six] = plan.steps.map(s => s.request.id);
    expect(plan.steps.map(s => s.request.panels.map(p => (p.kind === 'piece' ? [p.request, p.panel, p.piece] : p.kind)))).toEqual([['page'], [[one, 0, 2]], [[two, 0, 2]], [[two, 0, 2]], [[four, 0, 1]], [[four, 0, 2]]]);
    expect([three, five, six]).toEqual([3, 5, 6]);
    const moved = done(changeRequest(plan, one, line(to)));
    expect(boundsAt(moved, {x: 620, y: 700})?.left).toBeGreaterThan(500);
    expect(moved.steps[4].panels[0].bounds.left).toBeGreaterThan(500);
  });

  it('a slanted line keeps its pieces, and so do pieces of a panel with a slanted side', () => {
    const page = ownPage();
    const plan = planOf(page, draft(line(upright(240, 320)), L), draft(line(level(500)), M), draft({kind: 'style', style: THIN}, {x: 400, y: 700}));
    const moved = done(changeRequest(plan, idOf(plan, 0), line(upright(440, 520))));
    const fresh = planOf(page, draft(line(upright(440, 520)), L), draft(line(level(500)), Q), draft({kind: 'style', style: THIN}, {x: 640, y: 700}));
    expect(drawn(planChanges(moved))).toEqual(drawn(planChanges(fresh)));
  });

  it('a shape the user drew at the middle of a piece does not confuse the pieces', () => {
    const loop: Rect = {left: 480, top: 480, right: 520, bottom: 520};
    const page = pageOf([], templateOf([P, loop]));
    const plan = planOf(page, draft(line(upright(280)), L), draft(line(level(700)), M));
    expect(plan.steps[1].request.panels).toMatchObject([{kind: 'piece', piece: 2}]);
    const moved = done(changeRequest(plan, idOf(plan, 0), line(upright(400))));
    expect(drawn(planChanges(moved))).toEqual(drawn(planChanges(planOf(page, draft(line(upright(400)), L), draft(line(level(700)), {x: 620, y: 300})))));
  });

  it('one more column: the later cut stays in the piece with the same number', () => {
    const grid = (across: number): RequestBody => ({kind: 'grid', across, down: 1, options: OPTIONS});
    const plan = planOf(ownPage(), draft(grid(2), M), draft(line(level(500)), Q));
    const three = done(changeRequest(plan, idOf(plan, 0), grid(3)));
    expect(drawn(planChanges(three))).toEqual(drawn(planChanges(planOf(ownPage(), draft(grid(3), M), draft(line(level(500)), {x: 400, y: 300})))));
    // Piece 2 of the grid is gone with one column of a panel that has a border: that is no split.
    expect(changeRequest(plan, idOf(plan, 0), grid(1)).plan).toBeNull();
  });

  it('a clear is counted again when its panel changed shape, and only then', () => {
    const countClear = jest.fn(() => 7);
    const page = {...ownPage(), countClear};
    const plan = planOf(page, draft(line(from), L), draft({kind: 'clear', ...COUNTS, counts: [4]}, M), draft(line(level(800)), L));
    expect(countClear).not.toHaveBeenCalled();
    const moved = done(changeRequest(plan, idOf(plan, 0), line(to)));
    expect(countClear).toHaveBeenCalledTimes(1);
    const changes = planChanges(moved);
    expect(changes[1]).toMatchObject({kind: 'clear', count: 7});
    // Draw looks for the panel at the clear's point: it is the right piece.
    expect(clearPanels(page.walls, PAGE, MARGIN, changes, page.lines)[0]?.bounds).toEqual(boundsAt(planOf(page, draft(line(to), L)), Q));
    // Moving the third request leaves the clear's panel alone, and so does a change of colour before it.
    done(changeRequest(moved, idOf(moved, 2), line(level(700))));
    done(changeRequest(moved, idOf(moved, 0), {kind: 'line', line: to, options: {...OPTIONS, penColor: 157}}));
    expect(countClear).toHaveBeenCalledTimes(1);
  });

  it('a border style the borders already have after the change holds, and plans nothing', () => {
    const plan = planOf(blankPage(), draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, M), draft({kind: 'style', style: THIN}, L));
    const same = done(changeRequest(plan, idOf(plan, 0), {kind: 'grid', across: 2, down: 1, options: {...OPTIONS, ...THIN}}));
    expect(same.steps[1].changes).toEqual([]);
    expect(planChanges(same)).toHaveLength(1);
  });
});

describe('a change that a later request cannot follow is refused (TASK-0058)', () => {
  const page = ownPage();
  /** Nothing changed: the same plan, with the same finished changes. */
  const refused = (plan: Plan, act: () => Attempt, message: string) => {
    const before = JSON.stringify(plan.steps.map(s => [s.request, s.changes]));
    expect(act()).toMatchObject({plan: null, message});
    expect(JSON.stringify(plan.steps.map(s => [s.request, s.changes]))).toBe(before);
  };

  it('a line that leaves a panel cut later under 24 px, or that has no room itself', () => {
    const plan = planOf(page, draft(line(upright(280)), L), draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, M));
    refused(plan, () => changeRequest(plan, idOf(plan, 0), line(upright(600))), 'The line cannot go there: with the cut you made a panel would be narrower than 24 px. Move it less far, or take that back with Undo.');
    refused(plan, () => changeRequest(plan, idOf(plan, 0), line(upright(690))), lineTooNarrowLine(MIN_PANEL_PX));
    const move = planOf(page, draft(line(upright(280)), L), draft({kind: 'move', side: 'left', distance: 300}, M));
    refused(move, () => changeRequest(move, idOf(move, 0), line(upright(400))), 'The line cannot go there: with a border you moved a panel would be narrower than 24 px. Move it less far, or take that back with Undo.');
  });

  it('a line that leaves a later line beside its panel, or beside one of its two panels', () => {
    const missed = 'The line cannot go there: a line you drew would miss a panel it cuts. Move it less far, or take that back with Undo.';
    const one = planOf(page, draft(line(upright(280)), L), draft(line(upright(500)), M));
    refused(one, () => changeRequest(one, idOf(one, 0), line(upright(560))), missed);
    const boxes = ownPage([{left: 100, top: 100, right: 700, bottom: 400}, {left: 100, top: 448, right: 700, bottom: 900}]);
    const up = {x: 400, y: 250};
    const two = planOf(boxes, draft(line(upright(280)), up), draft(line(upright(500)), up, {x: 400, y: 700}));
    refused(two, () => changeRequest(two, idOf(two, 0), line(upright(560))), missed);
    // Moved less far, the later line still cuts both.
    expect(changeAt(done(changeRequest(two, idOf(two, 0), line(upright(320)))), 1).points).toHaveLength(2);
  });

  it('taking off a line that a later request was built on; a request no other needs goes', () => {
    const plan = planOf(page, draft(line(upright(280)), L), draft(line(level(500)), M), draft({kind: 'merge', options: OPTIONS}, {x: 400, y: 300}, {x: 400, y: 700}));
    refused(plan, () => removeRequest(plan, idOf(plan, 0)), 'Merge cannot take this line off: the cut you made would not fit any more. Take that back with Undo first.');
    refused(plan, () => removeRequest(plan, idOf(plan, 1)), 'Merge cannot take this line off: the merge you made would not fit any more. Take that back with Undo first.');
    const less = done(removeRequest(plan, idOf(plan, 2)));
    expect(planChanges(less)).toEqual(planChanges(plan).slice(0, 2));
    // Two lines in panels of the page that have nothing to do with each other.
    const boxes = ownPage([{left: 100, top: 100, right: 376, bottom: 900}, {left: 424, top: 100, right: 700, bottom: 900}]);
    const apart = planOf(boxes, draft(line(level(500)), L), draft(line(level(300)), Q));
    expect(planChanges(done(removeRequest(apart, idOf(apart, 0))))).toEqual(planChanges(planOf(boxes, draft(line(level(300)), Q))));
  });

  it('a grid with fewer columns than a later change needs', () => {
    const grid = (across: number): RequestBody => ({kind: 'grid', across, down: 1, options: OPTIONS});
    const plan = planOf(page, draft(grid(3), M), draft({kind: 'clear', ...COUNTS, counts: [2]}, Q));
    refused(plan, () => changeRequest(plan, idOf(plan, 0), grid(2)), 'This cannot be changed: the drawing you are clearing would not fit any more. Take that back with Undo first.');
  });

  it('a request that is not in the plan changes nothing', () => {
    const plan = planOf(page, draft(line(upright(280)), L));
    expect([changeRequest(plan, 99, line(upright(300))).plan, removeRequest(plan, 99).plan]).toEqual([null, null]);
  });
});

describe('Start again plans an empty page inside the margins (TASK-0062)', () => {
  const LAYERS = [{layerId: 1, name: 'Panels'}, {layerId: 2, name: 'Other'}];
  const INSIDE: Rect = {left: 120, top: 120, right: 680, bottom: 880};
  const TWO: Rect[] = [{left: 100, top: 100, right: 376, bottom: 900}, {left: 424, top: 100, right: 700, bottom: 900}];
  const start = (page: PlanPage, elements: ReadElement[], plan = emptyPlan(page)) => done(addRequest(withPage(plan, pageOf(elements, null, [])), draft({kind: 'start', lines: everyOwnLine(PAGE, elements, LAYERS)})));
  const middle = {x: 400, y: 500};

  it('takes off the lines of two layers, one of them not ticked, selects the area, and a line gives two panels with all their sides', () => {
    const elements = [...ownBoxes([TWO[0]]), ...ownBoxes([TWO[1]], 4, 2)];
    const plan = start(pageOf(elements, null, [1]), elements);
    expect(startsAgain(plan)).toBe(true);
    expect(removedPageLines(planChanges(plan)).map(l => l.ref)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(plannedLines(planChanges(plan))).toEqual([]);
    expect(selectionAfter(plan)).toEqual([middle]);
    const [area] = resolveSelection(planWalls(plan), PAGE, MARGIN, selectionAfter(plan)).panels;
    expect(area).toMatchObject({emptyPage: true, bounds: INSIDE});

    const cut = done(addRequest(plan, draft(line(upright(400)), ...selectionAfter(plan))));
    expect(removedPageLines(planChanges(cut))).toHaveLength(8);
    const halves = resolveSelection(planWalls(cut), PAGE, MARGIN, selectionAfter(cut)).panels;
    expect(halves).toHaveLength(2);
    expect(halves.every(p => !p.emptyPage)).toBe(true);
    const ends = plannedLines(planChanges(cut));
    expect(ends.every(l => !l.white)).toBe(true);
    // Each half is closed on its four sides, so a tap outside them finds neither.
    expect(ends).toHaveLength(8);
    expect(boundsAt(cut, L)!.right).toBeLessThan(400);
    expect(boundsAt(cut, Q)!.left).toBeGreaterThan(400);
  });

  it('takes only what carries this plugin\'s tag: thin, slanted and white lines too, never the user\'s drawing', () => {
    const thin = element(0, {x: 200, y: 200}, {x: 600, y: 200}, writeTag('aaaaaa', 'b1'));
    const slanted = element(1, {x: 200, y: 300}, {x: 600, y: 700}, writeTag('aaaaaa', 'b2'), 2);
    const mark = element(2, {x: 200, y: 800}, {x: 260, y: 800}, writeTag('aaaaaa', 'w1'), 2);
    const elements: ReadElement[] = [
      {...thin, widthPx: 3, el: {...thin.el, thickness: 288}},
      slanted,
      {...mark, white: true, el: {...mark.el, geometry: {...mark.el.geometry, penColor: 254}}},
      element(3, {x: 100, y: 100}, {x: 700, y: 100}, ''),
      element(4, {x: 100, y: 150}, {x: 700, y: 150}, 'pg1|aaaaaa|b1'),
      {...element(5, {x: 100, y: 180}, {x: 700, y: 180}, ''), straight: false},
    ];
    const plan = start(pageOf(elements), elements);
    const gone = removedPageLines(planChanges(plan));
    expect(gone.map(l => l.ref).sort()).toEqual([0, 1, 2]);
    expect(gone.find(l => l.ref === 2)?.white).toBe(true);
  });

  it('on a template page with none of this plugin\'s lines it takes nothing away, and Grid plans no white mark', () => {
    const plan = start(templatePage(), []);
    expect([plan.steps.length, planChanges(plan)]).toEqual([1, []]);
    expect(selectionAfter(plan)).toEqual([middle]);
    const grid = done(addRequest(plan, draft({kind: 'grid', across: 2, down: 2, options: OPTIONS}, ...selectionAfter(plan))));
    const lines = plannedLines(planChanges(grid));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.some(l => l.white)).toBe(false);
    expect(removedPageLines(planChanges(grid))).toEqual([]);
    expect(selectionAfter(grid)).toHaveLength(4);
  });

  it('leaves the earlier requests out, planned clears too, and Undo gives back the plan, the ticks and the selection', () => {
    const elements = ownBoxes(TWO);
    const page = pageOf(elements);
    const before = planOf(page, draft(line(level(500)), L), draft({kind: 'clear', ...COUNTS, counts: [3]}, Q));
    const plan = start(page, elements, before);
    expect(planChanges(plan).map(c => c.kind)).toEqual(['remove']);
    const ticks: PanelSources = {template: true, layers: [{layerId: 1, name: 'Panels'}]};
    const back = undoPress(pressed({plan: before, undo: []}, plan, {selection: [L], ticks}));
    expect(back?.view).toEqual({selection: [L], ticks});
    expect(back?.store.plan).toBe(before);
    expect(startsAgain(back?.store.plan)).toBe(false);
  });

  it('selects nothing when the margins leave no area', () => {
    const plan = done(addRequest(emptyPlan({...blankPage(), margin: sameMargins(400)}), draft({kind: 'start', lines: null})));
    expect(selectionAfter(plan)).toEqual([]);
  });
});

describe('Undo takes one press back: the plan, the selection and the ticks (TASK-0058)', () => {
  const ticks: PanelSources = {template: true, layers: [{layerId: 1, name: 'Panels'}]};
  const none: PanelSources = {template: false, layers: []};
  const grid = (across: number): RequestBody => ({kind: 'grid', across, down: 1, options: OPTIONS});

  it('after a move, three presses of a stepper and Start again', () => {
    const page = ownPage();
    let store = emptyStore(page);
    const history: {plan: Plan; selection: Point[]; ticks: PanelSources}[] = [];
    const press = (a: Attempt, selection: Point[], t = ticks) => {
      history.push({plan: store.plan, selection, ticks: t});
      store = pressed(store, done(a), {selection, ticks: t});
    };
    press(addRequest(store.plan, draft(line(upright(280)), L)), [L]);
    press(addRequest(store.plan, draft(line(level(500)), M)), [M]);
    press(changeRequest(store.plan, 1, line(upright(480))), []);
    press(addRequest(store.plan, draft(grid(2), L)), [L]);
    press(changeRequest(store.plan, 3, grid(3)), [L]);
    press(changeRequest(store.plan, 3, grid(2)), [L]);
    press(addRequest(store.plan, draft({kind: 'start', lines: page.lines})), [Q]);
    expect(store.plan.steps).toHaveLength(1);
    // After Start again nothing is ticked and the page is empty; a line cuts the area inside the margins.
    const bare = pageOf([], null, []);
    store = {...store, plan: withPage(store.plan, bare)};
    press(addRequest(store.plan, draft(line(upright(400)), M)), [M], none);
    expect(removedPageLines(planChanges(store.plan)).map(l => l.ref)).toEqual([0, 1, 2, 3]);
    expect(boundsAt(store.plan, L)).not.toBeNull();
    expect(boundsAt(store.plan, L)).not.toEqual(boundsAt(store.plan, Q));

    while (history.length > 0) {
      const was = history.pop() as (typeof history)[number];
      const back = undoPress(store);
      expect(back?.view).toEqual({selection: was.selection, ticks: was.ticks});
      // The very same plan, so its walls and panels are kept and nothing is worked out.
      expect(back?.store.plan).toBe(was.plan);
      store = (back as NonNullable<typeof back>).store;
    }
    expect(undoPress(store)).toBeNull();
    expect(planChanges(store.plan)).toEqual([]);
  });

  it('a Draw that found other numbers: the clears take them, also in the plans Undo goes back to', () => {
    const boxes = ownPage([{left: 100, top: 100, right: 376, bottom: 900}, {left: 424, top: 100, right: 700, bottom: 900}]);
    const view = {selection: [], ticks};
    let store = emptyStore(boxes);
    store = pressed(store, planOf(boxes, draft({kind: 'clear', ...COUNTS, counts: [3, 5]}, L, Q)), view);
    store = pressed(store, done(addRequest(store.plan, draft({kind: 'clear', ...COUNTS, counts: [2]}, Q))), view);
    store = pressed(store, done(addRequest(store.plan, draft(line(level(500)), L))), view);
    const now = withRecounts(store, [null, 6, null]);
    expect(planChanges(now.plan).map(c => (c.kind === 'clear' ? c.count : c.kind))).toEqual([6, 'split']);
    expect(now.plan.steps[0].request).toMatchObject({kind: 'clear', counts: [6], panels: [{kind: 'page', point: Q}]});
    expect(planChanges((undoPress(now) as NonNullable<ReturnType<typeof undoPress>>).store.plan).map(c => (c.kind === 'clear' ? c.count : c.kind))).toEqual([6]);
    // The second clear is gone from the plan, so its press is no longer there to take back.
    expect(now.undo.map(e => e.plan.steps.length)).toEqual([0, 1]);
    // Also when the page got other margins or ticks after the first presses, which gives the plan new steps.
    const page = pageOf(ownBoxes([P]));
    const later = withRecounts({...store, plan: withPage(store.plan, page)}, [4, 6, 7]);
    expect(later.undo[2].plan.steps.flatMap(s => s.changes).map(c => (c.kind === 'clear' ? c.count : c.kind))).toEqual([4, 6, 7]);
    expect(planChanges(later.plan).map(c => (c.kind === 'clear' ? c.count : c.kind))).toEqual([4, 6, 7, 'split']);
  });

  it('a border moves on the first selected panel only', () => {
    const one = planOf(ownPage(), draft(line(upright(400)), L));
    const moved = done(addRequest(one, draft({kind: 'move', side: 'right', distance: 20}, L, Q)));
    expect(moved.steps[1].request.panels).toHaveLength(1);
  });

  it('other ticks or margins leave the finished changes as they are and build the walls again', () => {
    const page = templatePage();
    const plan = planOf(page, draft(line(upright(280)), L));
    const other = withPage(plan, pageOf([]));
    expect(planChanges(other)).toEqual(planChanges(plan));
    sameWalls(planWalls(other), wallsWithPlan(other.page.walls, planChanges(plan), other.page.lines));
    expect(planWalls(plan).cells.some((v, i) => v !== planWalls(other).cells[i])).toBe(true);
    expect(withPage(plan, page)).toBe(plan);
    expect(planWalls(withPage(plan, {...page, margin: sameMargins(60)}))).toBe(planWalls(plan));
  });
});

describe('what a working-out costs (TASK-0058, RISK-0009)', () => {
  /** A page the size of the Supernote's, and a plan of ten lines, each in the lower or right piece the one before made. */
  const SIZE = {width: 1404, height: 1872};
  const BOX: Rect = {left: 100, top: 100, right: 1304, bottom: 1772};
  const drafts = Array.from({length: 10}, (_x, i): RequestDraft => {
    const p = {x: 1280, y: 1750};
    const at = 190 + Math.floor(i / 2) * 120;
    const l: PageLine = i % 2 === 0 ? {a: {x: 100, y: at}, b: {x: 1304, y: at}, direction: 'stacked'} : {a: {x: at, y: 100}, b: {x: at, y: 1772}, direction: 'sideBySide'};
    return draft(line(l), p);
  });
  const shifted = (d: RequestDraft): RequestBody => {
    const l = (d as Extract<RequestDraft, {kind: 'line'}>).line;
    const s = (p: Point) => (l.direction === 'stacked' ? {x: p.x, y: p.y + 12} : {x: p.x + 12, y: p.y});
    return line({...l, a: s(l.a), b: s(l.b)});
  };
  const calls = (act: () => void) => {
    const spies = [jest.spyOn(edits, 'planPageLine'), jest.spyOn(pixels, 'applyPageStrokes'), jest.spyOn(pixels, 'floodFill')];
    act();
    const [planned, builds, searches] = spies.map(s => s.mock.calls.length);
    spies.forEach(s => s.mockRestore());
    return {planned, builds, searches};
  };

  it.each([1, 5, 10])('%i requests: only the requests from the changed one on are worked out again', count => {
    const size = {...pageOf(ownBoxes([BOX]), null, [1], SIZE)};
    const costs: Record<string, unknown> = {};
    for (const k of [...new Set([1, Math.ceil(count / 2), count])]) {
      const plan = planOf(size, ...drafts.slice(0, count));
      planWalls(plan);
      const t0 = Date.now();
      const cost = calls(() => {
        const a = changeRequest(plan, k, shifted(drafts[k - 1]));
        const next = done(a);
        planWalls(next);
        expect([a.from, a.requests]).toEqual([k, count]);
        expect(next.steps.slice(0, k - 1).every((s, i) => s === plan.steps[i])).toBe(true);
      });
      costs[k] = {...cost, ms: Date.now() - t0};
      expect(cost.planned).toBe(count - k + 1);
    }
    // SHOW_COST=1 prints the walls built, the panel searches and the time, for the numbers in TASK-0058.
    process.env.SHOW_COST && process.stderr.write(count + ' ' + JSON.stringify(costs) + '\n');
  });

  it('the log line names the requests, the first one worked out and the time', () => {
    expect(replayLine(10, 3, 412.4)).toBe('CPTIME replay: 10 requests, from request 3, 412 ms');
    expect(replayLine(1, 1, 9)).toBe('CPTIME replay: 1 request, from request 1, 9 ms');
  });
});

describe('a planned line is held and moved (TASK-0059)', () => {
  const at = (plan: Plan, index: number, number = 0): LineRef => ({request: idOf(plan, index), line: number});
  const grip = (ref: HeldRef, which: 'from' | 'middle' | 'to', x: number, y: number, snap = false): LineAsk => ({line: ref, grip: which, to: {x, y}, snap});
  const endsOf = (plan: Plan, ref: HeldRef) => heldLine(plan, ref)?.ends.map(e => [Math.round(e.x), Math.round(e.y)]);
  const blacks = (plan: Plan) => plannedLines(planChanges(plan)).filter(l => !l.white);
  /** The test template's borders are 4 px wide and are measured 2 px further on than this plugin's own lines. */
  const TEMPLATE_OFF = 2;

  it('a grip works the same with lines of both directions in the panel', () => {
    for (const [page, o] of [[ownPage(), 0], [templatePage(), TEMPLATE_OFF]] as const) {
      const plan = planOf(page, draft(line(upright(300)), L), draft(line(level(500)), L, M));
      const ref = at(plan, 0);
      const moved = done(changeLine(plan, grip(ref, 'middle', 440, 300)));
      expect(endsOf(moved, ref)).toEqual([[440, 100 + o], [440, 900 + o]]);
      expect(endsOf(moved, at(plan, 1))).toEqual([[100 + o, 500], [700 + o, 500]]);
      const slanted = done(changeLine(plan, grip(ref, 'to', 380, 900)));
      expect(endsOf(slanted, ref)).toEqual([[300, 100 + o], [380, 900 + o]]);
      // Four panels are left, and the slant is still there for the next move.
      expect(new Set([{x: 200, y: 200}, {x: 600, y: 200}, {x: 200, y: 800}, {x: 600, y: 800}].map(p => JSON.stringify(boundsAt(slanted, p)))).size).toBe(4);
      expect(endsOf(done(changeLine(slanted, grip(ref, 'middle', 440, 500))), ref)).toEqual([[400, 100 + o], [480, 900 + o]]);
      expect(endsOf(done(changeLine(slanted, grip(at(plan, 1), 'middle', 300, 600))), at(plan, 1))).toEqual([[100 + o, 600], [700 + o, 600]]);
    }
  });

  it('− and + work on a line with a later cut across it, also where the slant is only 1 px', () => {
    for (const [page, o] of [[ownPage(), 0], [templatePage(), TEMPLATE_OFF]] as const) {
      const plan = planOf(page, draft(line(upright(300)), L), draft(line(level(500)), L, M));
      const ref = at(plan, 0);
      const a = changeLine(plan, {line: ref, nudge: 'to', by: 1});
      expect(endsOf(done(a), ref)).toEqual([[300, 100 + o], [301, 900 + o]]);
      expect(new Set([{x: 200, y: 200}, {x: 600, y: 200}, {x: 200, y: 800}, {x: 600, y: 800}].map(p => JSON.stringify(boundsAt(done(a), p)))).size).toBe(4);
      const nudgedBack = done(changeLine(done(a), {line: ref, nudge: 'to', by: -1}));
      expect(drawn(planChanges(nudgedBack))).toEqual(drawn(planChanges(plan)));
      const turned = done(changeLine(plan, {line: ref, nudge: 'angle', by: -1}));
      expect(heldNumbers(heldLine(turned, ref)!).degrees).toBeCloseTo(-1, 6);
      const back = done(changeLine(turned, {line: ref, nudge: 'angle', by: 1}));
      expect(drawn(planChanges(back))).toEqual(drawn(planChanges(plan)));
    }
  });

  it('Snap takes the middle of the panel; where the snap would be refused, the line stays where it was put', () => {
    const plan = planOf(ownPage(), draft(line(upright(300)), L));
    const ref = at(plan, 0);
    const on = changeLine(plan, grip(ref, 'middle', 415, 500, true));
    expect([on.snapped, endsOf(done(on), ref)?.[0][0]]).toEqual(['middle', 400]);
    const off = changeLine(plan, grip(ref, 'middle', 415, 500));
    expect([off.snapped, endsOf(done(off), ref)?.[0][0]]).toEqual([null, 415]);
    // A later cut of the right piece at 475: a line at 400 would leave it less than 24 px, one at 378 does not.
    const two = planOf(ownPage(), draft(line(upright(300)), L), draft(line(upright(470)), M));
    const refused = changeLine(two, grip(ref, 'middle', 400, 500));
    expect(refused).toMatchObject({plan: null, message: 'The line cannot go there: with the cut you made a panel would be narrower than 24 px. Move it less far, or take that back with Undo.'});
    const stays = changeLine(two, grip(ref, 'middle', 385, 500, true));
    expect([stays.snapped, endsOf(done(stays), ref)?.[0][0]]).toEqual([null, 385]);
  });

  it('an end snaps to 15 degrees, and a line snaps in line with a gap planned later in the panel under it', () => {
    const wide = planOf(ownPage(), draft(line(upright(300)), L));
    const a = changeLine(wide, grip(at(wide, 0), 'to', 300 + 800 * Math.tan((16 * Math.PI) / 180), 900, true));
    expect(a.degrees).toBe(15);
    expect(heldNumbers(heldLine(done(a), a.line)!).degrees).toBeCloseTo(15, 6);
    const stack: Rect[] = [{left: 100, top: 100, right: 700, bottom: 476}, {left: 100, top: 524, right: 700, bottom: 900}];
    const plan = planOf(ownPage(stack), draft(line(upright(240)), {x: 200, y: 300}), draft(line(upright(456)), {x: 200, y: 700}));
    const b = changeLine(plan, grip(at(plan, 0), 'middle', 466, 300, true));
    expect([b.snapped, endsOf(done(b), b.line)?.[0][0]]).toEqual(['gap', 456]);
    // Its own gap is no target: a line across both panels that moves a little stays where it is put.
    const both = planOf(ownPage(stack), draft(line(upright(240)), {x: 200, y: 300}, {x: 200, y: 700}), draft({kind: 'style', style: THIN}, {x: 600, y: 700}));
    expect(changeLine(both, grip(at(both, 0), 'middle', 250, 300, true)).snapped).not.toBe('gap');
  });

  it('an end let go near straight makes a planned line straight with Snap on; with Snap off only within 8 px (TASK-0078)', () => {
    for (const [body, to] of [[line(upright(300, 380)), (v: number) => ({x: v, y: 900})], [line(level(300, 380)), (v: number) => ({x: 700, y: v})]] as const) {
      const plan = planOf(ownPage(), draft(body, L));
      const ref = at(plan, 0);
      const degrees = (a: LineAttempt) => heldNumbers(heldLine(done(a), ref)!).degrees;
      const drop = (v: number, snap: boolean) => changeLine(plan, {line: ref, grip: 'to', to: to(v), snap});
      const on = drop(328, true);
      expect([on.degrees, on.message, lineSnappedLine(on.snapped, on.degrees)]).toEqual([0, '', 'The line is at 0°.']);
      expect(degrees(on)).toBe(0);
      expect(heldLine(done(on), ref)!.ends[0]).toEqual(heldLine(plan, ref)!.ends[0]);
      const off = drop(328, false);
      expect(off.degrees).toBeNull();
      expect(degrees(off)).toBeGreaterThan(1.9);
      expect(degrees(drop(307, false))).toBe(0);
      expect(degrees(drop(308, false))).toBeGreaterThan(0);
    }
  });

  it('a line let go where it lies changes nothing, and gives back the same plan', () => {
    const plan = planOf(ownPage(), draft(line(upright(400)), L));
    expect(changeLine(plan, grip(at(plan, 0), 'middle', 400, 300)).plan).toBe(plan);
    expect(changeLine(plan, grip(at(plan, 0), 'middle', 409, 300, true)).plan).toBe(plan);
    expect(changeLine(plan, {line: {request: 99, line: 0}, nudge: 'to', by: 1}).plan).toBeNull();
  });

  it('a refused move leaves the plan as it was, with its sentence', () => {
    const plan = planOf(ownPage(), draft(line(upright(300)), L));
    expect(changeLine(plan, grip(at(plan, 0), 'middle', 120, 500))).toMatchObject({plan: null, message: lineTooNarrowLine(MIN_PANEL_PX), line: at(plan, 0)});
  });

  it('a line of a Grid becomes an ordinary line, and the others stay where they were', () => {
    for (const page of [ownPage(), templatePage(), blankPage()]) {
      const plan = planOf(page, draft({kind: 'grid', across: 3, down: 2, options: OPTIONS}, M));
      const before = heldLines(plan);
      expect(before.map(l => l.direction)).toEqual(['sideBySide', 'sideBySide', 'stacked']);
      const x = before[0].ends[0].x;
      const a = changeLine(plan, grip(before[0].ref, 'middle', x + 20, 300));
      const moved = done(a);
      expect(moved.steps.map(s => s.request.kind)).toEqual(['line', 'line', 'line']);
      expect(heldLines(moved).map(l => l.ends.map(e => [Math.round(e.x), Math.round(e.y)]))).toEqual(
        before.map((l, i) => l.ends.map(e => [Math.round(e.x) + (i === 0 ? 20 : 0), Math.round(e.y)])),
      );
      expect(a.line).toEqual({request: idOf(moved, 0), line: 0});
      // Nothing is left at the old place, and the second column line is drawn on the same pixels.
      const uprights = new Set(blacks(moved).filter(l => l.a.x === l.b.x).map(l => l.a.x));
      expect([x - 24, x + 24].some(v => uprights.has(v))).toBe(false);
      const second = before[1].ends[0].x;
      expect([x - 4, x + 44, second - 24, second + 24].every(v => uprights.has(v))).toBe(true);
      // Moved back, the page is the one the Grid made.
      sameWalls(planWalls(done(changeLine(moved, grip(a.line, 'middle', x, 300)))), planWalls(plan));
    }
  });

  it('every Layout gives the same page as lines, and what was planned later follows', () => {
    const bodies: RequestBody[] = LAYOUTS.filter(l => l.id !== 'one').map(l => ({kind: 'layout', layout: l.id, options: OPTIONS}));
    for (const body of bodies) {
      const plan = planOf(ownPage(), draft(body, M), draft({kind: 'style', style: THIN}, {x: 660, y: 860}));
      const lines = heldLines(plan);
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        const [a, b] = l.ends;
        const middle = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
        const by = l.direction === 'sideBySide' ? {x: 8, y: 0} : {x: 0, y: 8};
        const first = changeLine(plan, grip(l.ref, 'middle', middle.x + by.x, middle.y + by.y));
        const moved = done(first);
        const back = done(changeLine(moved, grip(first.line, 'middle', middle.x, middle.y)));
        sameWalls(planWalls(back), planWalls(plan));
        // The later change of border style is still in the panel at the bottom right.
        const last = moved.steps[moved.steps.length - 1];
        expect(cellIn(last.panels[0].region, {x: 660, y: 860})).toBe(true);
        expect(last.changes).not.toEqual([]);
      }
    }
  });

  it('a Grid over two panels, one with a slanted side: each panel has its own lines', () => {
    const plan = planOf(ownPage(), draft(line(upright(360, 440)), L), draft({kind: 'grid', across: 2, down: 2, options: OPTIONS}, L, Q));
    const lines = heldLines(plan).filter(l => l.ref.request === idOf(plan, 1));
    expect(lines.map(l => l.direction)).toEqual(['sideBySide', 'stacked', 'sideBySide', 'stacked']);
    const [, row, , other] = lines;
    const a = changeLine(plan, grip(row.ref, 'middle', 200, 560));
    const moved = done(a);
    expect(moved.steps).toHaveLength(5);
    expect(heldLine(moved, a.line)?.ends.map(e => Math.round(e.y))).toEqual([560, 560]);
    expect(heldLine(moved, at(moved, 4))?.ends.map(e => [Math.round(e.x), Math.round(e.y)])).toEqual(other.ends.map(e => [Math.round(e.x), Math.round(e.y)]));
    // The first line still moves, and the lines of the Grid follow it.
    expect(changeLine(moved, grip(at(moved, 0), 'middle', 420, 500)).plan).not.toBeNull();
  });

  it('a tap in the gap or near it finds the line; a line that was merged away is not found', () => {
    const plan = planOf(ownPage(), draft(line(upright(300)), L), draft(line(level(500)), M));
    expect(heldLineAt(plan, {x: 310, y: 300}, 24)?.ref).toEqual(at(plan, 0));
    expect(heldLineAt(plan, {x: 300 + 24 + 20, y: 300}, 24)?.ref).toEqual(at(plan, 0));
    expect(heldLineAt(plan, {x: 600, y: 540}, 24)?.ref).toEqual(at(plan, 1));
    expect(heldLineAt(plan, {x: 500, y: 300}, 24)).toBeNull();
    // The second line runs only through the right piece.
    expect(heldLineAt(plan, {x: 180, y: 500}, 24)).toBeNull();
    const merged = done(addRequest(plan, draft({kind: 'merge', options: OPTIONS}, {x: 500, y: 300}, {x: 500, y: 700})));
    expect(heldLines(merged).map(l => l.ref)).toEqual([at(plan, 0)]);
  });

  it('a clear is counted again when a line moves the side of its panel, also a line of a Grid', () => {
    const countClear = jest.fn(() => 7);
    const page = {...ownPage(), countClear};
    const plan = planOf(page, draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, M), draft({kind: 'clear', ...COUNTS, counts: [3]}, L));
    const moved = done(changeLine(plan, grip(at(plan, 0), 'middle', 440, 300)));
    expect(planChanges(moved)[1]).toMatchObject({kind: 'clear', count: 7});
    expect(countClear).toHaveBeenCalledTimes(1);
  });
});

describe('a border that is on the page is held, moved and removed (TASK-0060)', () => {
  const PAIR: Rect[] = [{left: 100, top: 100, right: 376, bottom: 900}, {left: 424, top: 100, right: 700, bottom: 900}];
  const GAP: Point = {x: 400, y: 500};
  const grip = (ref: HeldRef, which: 'from' | 'middle' | 'to', x: number, y: number, snap = false): LineAsk => ({line: ref, grip: which, to: {x, y}, snap});
  const xs = (plan: Plan, ref: HeldRef) => heldLine(plan, ref)?.ends.map(e => Math.round(e.x));
  const pages = [
    {name: 'lines of this plugin', page: () => ownPage(PAIR), off: 0},
    {name: 'a template', page: () => templatePage(PAIR), off: 1},
    {name: "the user's own drawing", page: () => pageOf(ownBoxes(PAIR).map(e => ({...e, el: {...e.el, userData: ''}}))), off: 0},
  ];
  const held = (plan: Plan, p: Point) => {
    const found = heldLineAt(plan, p, 24);
    if (!found) {
      throw new Error('nothing held at ' + JSON.stringify(p));
    }
    return found;
  };
  /** The page after Draw of a plan on a page of this plugin's lines only. */
  function drawnPage(elements: ReadElement[], plan: Plan): {elements: ReadElement[]; page: PlanPage} {
    const gone = new Set(removedPageLines(planChanges(plan)).map(l => l.ref));
    const next = [
      ...elements.filter(e => !gone.has(e.ref)),
      ...plannedLines(planChanges(plan)).map((l, i) => element(100 + elements.length + i, l.a, l.b, writeTag('bbbbbb', l.part))),
    ];
    return {elements: next, page: pageOf(next)};
  }

  for (const {name, page, off} of pages) {
    it(`${name}: the grip in the middle gives the same change as planMoveBorder, and the same name moves it again`, () => {
      const plan = emptyPlan(page());
      const border = held(plan, GAP);
      expect(border).toMatchObject({direction: 'sideBySide', gap: 48});
      const first = changeLine(plan, grip(border.ref, 'middle', 440 + off, 500));
      const moved = done(first);
      expect(moved.steps.map(s => s.request)).toMatchObject([{kind: 'move', side: 'right', distance: 40}]);
      const ctx = {walls: plan.page.walls, changes: [], page: plan.page.lines};
      expect(drawn(planChanges(moved))).toEqual(drawn([planMoveBorder(plan.page.walls, resolveSelection(plan.page.walls, PAGE, MARGIN, [L]).panels, 'right', 40, ctx, PAGE).change as LineChange]));
      expect(first.border).toBe(true);
      expect(xs(moved, first.line)).toEqual([440 + off, 440 + off]);
      expect(heldLineAt(moved, {x: 440, y: 500}, 24)?.ref).toEqual(first.line);
      const again = done(changeLine(moved, grip(first.line, 'middle', 420 + off, 500)));
      expect(again.steps.map(s => s.request)).toMatchObject([{kind: 'move', distance: 20}]);
      // Put back where it was, it draws nothing, and it can still be held by its name.
      const back = done(changeLine(again, grip(first.line, 'middle', 400 + off, 500)));
      expect([planChanges(back).length, back.steps[0].refused, back.steps[0].message]).toEqual([0, [], '']);
      expect(xs(done(changeLine(back, grip(first.line, 'middle', 430 + off, 500))), first.line)).toEqual([430 + off, 430 + off]);
    });

    it(`${name}: another slant leaves one slanted gap, which then moves with its slant and its gap, and becomes straight again`, () => {
      const plan = emptyPlan(page());
      const border = held(plan, GAP);
      expect(whyNoSlant(plan, border.ref)).toBe('');
      const a = changeLine(plan, grip(border.ref, 'to', 460 + off, 900));
      const slanted = done(a);
      expect(slanted.steps.map(s => s.request.kind)).toEqual(['slant']);
      expect(xs(slanted, a.line)).toEqual([400 + off, 460 + off]);
      // Halfway down, the old borders at 376 and 424 are gone and the new ones stand at 406 and 454.
      expect([376, 406, 424, 454].map(x => cellIn(planWalls(slanted), {x: x + off, y: 500}))).toEqual([false, true, false, true]);
      expect(boundsAt(slanted, {x: 200, y: 500})).not.toEqual(boundsAt(slanted, {x: 640, y: 500}));
      const removed = removedPageLines(planChanges(slanted));
      expect(removed.length > 0).toBe(name === 'lines of this plugin');
      expect(plannedLines(planChanges(slanted)).some(l => l.white)).toBe(name !== 'lines of this plugin');
      // One change on the line under the picture, though it is drawn in two steps.
      expect(plannedLine(planCounts(countedChanges(slanted)))).toBe(plannedLine(planCounts(planChanges(done(changeLine(plan, grip(border.ref, 'middle', 440 + off, 500)))))));
      const moved = done(changeLine(slanted, grip(a.line, 'middle', 470 + off, 500)));
      expect(moved.steps).toHaveLength(1);
      expect(xs(moved, a.line)).toEqual([440 + off, 500 + off]);
      expect(heldLine(moved, a.line)?.gap).toBe(48);
      const straight = done(changeLine(moved, grip(a.line, 'to', 440 + off, 900)));
      expect(straight.steps.map(s => s.request)).toMatchObject([{kind: 'move', distance: 40}]);
      // − and + work on the place of an end and on the angle.
      const turnedByAngle = changeLine(plan, {line: border.ref, nudge: 'angle', by: 1});
      expect(heldNumbers(heldLine(done(turnedByAngle), turnedByAngle.line)!).degrees).toBeCloseTo(1, 4);
      expect(xs(done(changeLine(plan, {line: border.ref, nudge: 'to', by: 1})), {request: plan.nextId, line: 0})).toEqual([400 + off, 401 + off]);
      // An end grip near 15 degrees snaps to it.
      const snap = changeLine(plan, grip(border.ref, 'to', 400 + off + 800 * Math.tan((15.5 * Math.PI) / 180), 900, true));
      expect(snap.degrees).toBe(15);
    });

    it(`${name}: an end grip let go near straight makes the border straight again, as one let go straight is (TASK-0078)`, () => {
      const plan = emptyPlan(page());
      const border = held(plan, GAP);
      const a = changeLine(plan, grip(border.ref, 'to', 460 + off, 900));
      const slanted = done(a);
      const back = changeLine(slanted, grip(a.line, 'to', 428 + off, 900, true));
      expect([back.degrees, back.message, lineSnappedLine(back.snapped, back.degrees)]).toEqual([0, '', 'The line is at 0°.']);
      // Back where the page has it, nothing is left to draw.
      expect([planChanges(done(back)), xs(done(back), a.line)]).toEqual([[], [400 + off, 400 + off]]);
      const other = changeLine(slanted, grip(a.line, 'from', 432 + off, 100, true));
      expect(other.degrees).toBe(0);
      expect(done(other).steps.map(s => s.request)).toMatchObject([{kind: 'move', distance: 60}]);
      expect(drawn(planChanges(done(other)))).toEqual(drawn(planChanges(done(changeLine(slanted, grip(a.line, 'from', 460 + off, 100))))));
      // With Snap off it stays slanted; a straight border let go near straight does not change.
      const loose = changeLine(slanted, grip(a.line, 'to', 428 + off, 900));
      expect([loose.degrees, xs(done(loose), a.line)]).toEqual([null, [400 + off, 428 + off]]);
      const kept = changeLine(plan, grip(border.ref, 'to', 428 + off, 900, true));
      expect([kept.plan === plan, kept.degrees]).toEqual([true, 0]);
    });

    it(`${name}: what is planned after the move follows it, and Remove merges the two panels`, () => {
      const plan = emptyPlan(page());
      const border = held(plan, GAP);
      const a = changeLine(plan, grip(border.ref, 'middle', 440 + off, 500));
      const cut = done(addRequest(done(a), draft(line(level(500)), {x: 600, y: 300})));
      const before = heldLine(cut, {request: cut.steps[1].request.id, line: 0})!;
      const later = done(changeLine(cut, grip(a.line, 'middle', 460 + off, 500)));
      const after = heldLine(later, {request: cut.steps[1].request.id, line: 0})!;
      expect(after.ends[0].x - before.ends[0].x).toBeCloseTo(20, 0);
      for (const [p, ref] of [[plan, border.ref], [done(a), a.line]] as const) {
        const gone = done(removeHeld(p, ref, OPTIONS));
        expect(gone.steps[gone.steps.length - 1].request.kind).toBe('merge');
        expect(boundsAt(gone, {x: 200, y: 500})).toEqual(boundsAt(gone, {x: 640, y: 500}));
        expect(borderWorkLine(removeHeld(p, ref, OPTIONS))).toMatch(/^CPTIME border: removed by a merge, \d+ black lines?, \d+ white marks?, \d+ taken away$/);
      }
    });

    it(`${name}: an outer border moves alone and goes to the page edge near it`, () => {
      const plan = emptyPlan(page());
      const border = held(plan, {x: 100, y: 500});
      expect(border.gap).toBe(0);
      const ctx = {walls: plan.page.walls, changes: [], page: plan.page.lines};
      const [panel] = resolveSelection(plan.page.walls, PAGE, MARGIN, [L]).panels;
      const near = done(changeLine(plan, grip(border.ref, 'middle', 20, 500)));
      expect(drawn(planChanges(near))).toEqual(drawn([planToEdge(plan.page.walls, [panel], 'left', ctx, PAGE).change as LineChange]));
      const far = changeLine(plan, grip(border.ref, 'middle', 30, 500));
      expect(done(far).steps[0].request).toMatchObject({kind: 'move', side: 'left', distance: 30 - 100 - off});
      expect(done(changeLine(done(far), grip(far.line, 'middle', 12, 500))).steps[0].request).toMatchObject({distance: 'edge'});
      // Remove takes that side only.
      const gone = done(removeHeld(plan, border.ref, OPTIONS));
      expect(gone.steps[0].request).toMatchObject({kind: 'remove', side: 'left'});
      expect([cellIn(planWalls(gone), {x: 100 + off, y: 500}), cellIn(planWalls(gone), {x: 376 + off, y: 500}), cellIn(planWalls(gone), {x: 200, y: 100 + off})]).toEqual([false, true, true]);
    });
  }

  it('after Draw the slanted gap is found again, moves 40 px with its slant and its gap, and goes', () => {
    const first = ownBoxes(PAIR);
    const plan = emptyPlan(pageOf(first));
    const slanted = done(changeLine(plan, grip(held(plan, GAP).ref, 'to', 460, 900)));
    const next = drawnPage(first, slanted);
    const open = emptyPlan(next.page);
    const border = held(open, {x: 430, y: 500});
    expect(border.ends.map(e => Math.round(e.x))).toEqual([400, 460]);
    expect(Math.abs(border.gap - 48)).toBeLessThanOrEqual(1);
    const a = changeLine(open, grip(border.ref, 'middle', 470, 500));
    expect(a.message).toBe('');
    expect(xs(done(a), a.line)).toEqual([440, 500]);
    expect(heldNumbers(heldLine(done(a), a.line)!).degrees).toBeCloseTo(heldNumbers(border).degrees, 1);
    // Drawn once more, there are two panels with four straight sides again and one gap between them.
    const last = emptyPlan(drawnPage(next.elements, done(a)).page);
    expect(held(last, {x: 470, y: 500}).ends.map(e => Math.round(e.x))).toEqual([440, 500]);
    const gone = done(removeHeld(last, held(last, {x: 470, y: 500}).ref, OPTIONS));
    expect(boundsAt(gone, {x: 200, y: 500})).toEqual(boundsAt(gone, {x: 640, y: 500}));
  });

  it('after Draw a slanted border on the page snaps back to straight too (TASK-0078)', () => {
    const first = ownBoxes(PAIR);
    const plan = emptyPlan(pageOf(first));
    const open = emptyPlan(drawnPage(first, done(changeLine(plan, grip(held(plan, GAP).ref, 'to', 460, 900)))).page);
    const a = changeLine(open, grip(held(open, {x: 430, y: 500}).ref, 'to', 428, 900, true));
    expect([a.degrees, a.message, a.border]).toEqual([0, '', true]);
    expect(xs(done(a), a.line)).toEqual([400, 400]);
    expect(heldNumbers(heldLine(done(a), a.line)!).degrees).toBe(0);
  });

  it('two panels that have no four straight sides together: the border has no slant, and a move is refused with its sentence', () => {
    const plan = emptyPlan(ownPage([PAIR[0], {left: 424, top: 100, right: 700, bottom: 600}]));
    const border = held(plan, {x: 400, y: 300});
    expect(whyNoSlant(plan, border.ref)).toBe(PAIR_NOT_FOUR_MESSAGE);
    expect(changeLine(plan, grip(border.ref, 'to', 440, 600))).toMatchObject({plan: null, message: PAIR_NOT_FOUR_MESSAGE});
    expect(changeLine(plan, grip(border.ref, 'middle', 440, 300))).toMatchObject({plan: null, message: MOVE_NOT_ALONE_MESSAGE});
  });

  it('a refused move leaves the plan as it was: a panel that gets too narrow', () => {
    const plan = emptyPlan(ownPage(PAIR));
    expect(changeLine(plan, grip(held(plan, GAP).ref, 'middle', 690, 500))).toMatchObject({plan: null, message: moveTooNarrowLine(MIN_PANEL_PX), border: true});
    expect(borderWorkLine(changeLine(plan, grip(held(plan, GAP).ref, 'middle', 690, 500)))).toBe('CPTIME border: not changed: ' + moveTooNarrowLine(MIN_PANEL_PX));
  });

  it('a border with no gap can move, and can get a slant', () => {
    const shared: Rect[] = [{left: 100, top: 100, right: 400, bottom: 900}, {left: 400, top: 100, right: 700, bottom: 900}];
    for (const page of [pageOf(ownBoxes(shared).filter(e => e.ref !== 7)), templatePage(shared)]) {
      const plan = emptyPlan(page);
      const border = held(plan, GAP);
      expect(border.gap).toBe(0);
      expect(changeLine(plan, grip(border.ref, 'middle', 440, 500)).message).toBe('');
      const a = changeLine(plan, grip(border.ref, 'to', 440, 900));
      expect(a.message).toBe('');
      expect(boundsAt(done(a), L)).not.toEqual(boundsAt(done(a), Q));
      expect(boundsAt(done(a), Q)).not.toBeNull();
    }
  });

  it('a border that gets a slant leaves a border shared with a panel below it whole, when that panel is not selected (TASK-0066)', () => {
    const rects: Rect[] = [{left: 100, top: 100, right: 376, bottom: 500}, {left: 424, top: 100, right: 700, bottom: 500}, {left: 100, top: 500, right: 700, bottom: 900}];
    const low: Point = {x: 400, y: 700};
    for (const page of [ownPage(rects), templatePage(rects)]) {
      const plan = emptyPlan(page);
      const a = changeLine(plan, grip(held(plan, {x: 400, y: 300}).ref, 'to', 440, 500));
      expect(a.message).toBe('');
      const after = done(a);
      expect(after.steps.map(s => s.request.kind)).toEqual(['slant']);
      expect(boundsAt(after, low)).toEqual(boundsAt(plan, low));
      expect(boundsAt(after, low)).not.toBeNull();
      expect(boundsAt(after, {x: 200, y: 300})).not.toEqual(boundsAt(after, {x: 640, y: 300}));
    }
  });

  it('Snap puts a moved border in line with a gap beside it', () => {
    const rows: Rect[] = [{left: 100, top: 100, right: 376, bottom: 476}, {left: 424, top: 100, right: 700, bottom: 476}, {left: 100, top: 524, right: 416, bottom: 900}, {left: 464, top: 524, right: 700, bottom: 900}];
    const plan = emptyPlan(ownPage(rows));
    const border = held(plan, {x: 400, y: 300});
    const a = changeLine(plan, grip(border.ref, 'middle', 434, 300, true));
    expect([a.snapped !== null, xs(done(a), a.line)]).toEqual([true, [440, 440]]);
    expect(xs(done(changeLine(plan, grip(border.ref, 'middle', 434, 300))), a.line)).toEqual([434, 434]);
  });

  it('Snap puts a moved border in line with the whole gap of the panels under it, not with one border (TASK-0140)', () => {
    const rows: Rect[] = [{left: 100, top: 100, right: 376, bottom: 500}, {left: 424, top: 100, right: 700, bottom: 500}, {left: 100, top: 548, right: 556, bottom: 900}, {left: 604, top: 548, right: 700, bottom: 900}];
    const plan = emptyPlan(ownPage(rows));
    const border = held(plan, {x: 400, y: 300});
    // The gap between the lower panels has its middle on x 580.
    const a = changeLine(plan, grip(border.ref, 'middle', 562, 300, true));
    expect([a.snapped, xs(done(a), a.line)]).toEqual(['gap', [580, 580]]);
    // Far from every place nothing snaps, and with Snap off the border stays where it was let go.
    expect(changeLine(plan, grip(border.ref, 'middle', 430, 300, true)).snapped).toBeNull();
    const off = changeLine(plan, grip(border.ref, 'middle', 545, 300));
    expect([off.snapped, xs(done(off), off.line)]).toEqual([null, [545, 545]]);
  });

  it('a border that a planned cut ends on moves, and the panels on the cut side both follow (TASK-0173)', () => {
    const plan = planOf(ownPage(PAIR), draft(line(level(500)), L));
    const after = done(changeLine(plan, grip(held(plan, {x: 400, y: 300}).ref, 'middle', 440, 300)));
    expect([{x: 200, y: 300}, {x: 200, y: 700}, {x: 600, y: 300}].map(p => boundsAt(after, p)!)).toMatchObject([
      {right: boundsAt(after, {x: 200, y: 700})!.right},
      {right: boundsAt(plan, {x: 200, y: 700})!.right + 40},
      {left: boundsAt(plan, {x: 600, y: 300})!.left + 40},
    ]);
  });

  describe('a border between panels of different length moves them all, with no merge first (TASK-0173)', () => {
    const TALL: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    const SHORT: Rect[] = [{left: 424, top: 100, right: 700, bottom: 476}, {left: 424, top: 524, right: 700, bottom: 900}];
    const turned = (r: Rect): Rect => ({left: r.top, top: r.left, right: r.bottom, bottom: r.right});
    const mirrored = (r: Rect): Rect => ({left: 800 - r.right, top: r.top, right: 800 - r.left, bottom: r.bottom});
    const flipped = (r: Rect): Rect => ({left: r.left, top: 800 - r.bottom, right: r.right, bottom: 800 - r.top});
    const cases: [string, Rect[], Point, Point][] = [
      ['on its right', [TALL, ...SHORT], {x: 400, y: 300}, {x: 440, y: 300}],
      ['on its left', [TALL, ...SHORT].map(mirrored), {x: 400, y: 300}, {x: 360, y: 300}],
      ['below it', [TALL, ...SHORT].map(turned), {x: 300, y: 400}, {x: 300, y: 440}],
      ['above it', [TALL, ...SHORT].map(r => flipped(turned(r))), {x: 300, y: 400}, {x: 300, y: 360}],
    ];
    const big = {width: 1000, height: 1000};
    for (const template of [false, true]) {
      it.each(cases)('two panels %s' + (template ? ' (template)' : ''), (_where, rects, gap, to) => {
        const plan = emptyPlan(template ? pageOf([], templateOf(rects, big), [1], big) : pageOf(ownBoxes(rects), null, [1], big));
        const a = changeLine(plan, grip(held(plan, gap).ref, 'middle', to.x, to.y));
        expect([a.message, a.plan === plan]).toEqual(['', false]);
        expect(heldMiddle(heldLine(done(a), a.line)!)).toMatchObject(gap.x === to.x ? {y: to.y} : {x: to.x});
      });
    }

    it('one shorter panel alone: moving its own side is refused too, so nothing is advised', () => {
      const plan = emptyPlan(ownPage([PAIR[0], {left: 424, top: 100, right: 700, bottom: 600}]));
      const ctx = {walls: plan.page.walls, changes: [], page: plan.page.lines};
      const at = (p: Point) => resolveSelection(plan.page.walls, PAGE, MARGIN, [p]).panels;
      for (const [panel, side] of [[L, 'right'], [{x: 600, y: 300}, 'left']] as const) {
        expect(planMoveBorder(plan.page.walls, at(panel), side, 40, ctx, PAGE)).toEqual({change: null, message: MOVE_NOT_ALONE_MESSAGE});
      }
    });

    it('two shorter panels that a merge does not make as long as the other: the move is refused', () => {
      const plan = emptyPlan(ownPage([TALL, {left: 424, top: 100, right: 700, bottom: 376}, {left: 424, top: 424, right: 700, bottom: 700}]));
      expect(changeLine(plan, grip(held(plan, {x: 400, y: 200}).ref, 'middle', 440, 200)).message).toBe(MOVE_NOT_ALONE_MESSAGE);
    });
  });

  describe('a border beside a panel with another shape (TASK-0064)', () => {
    const outline = (ref: number, points: Point[]): ReadElement[] => points.map((p, i) => element(ref + i, p, points[(i + 1) % points.length], writeTag('aaaaaa', 'b' + (ref + i + 1))));
    /** Two L shapes that face each other across the upright gap from 376 to 424. */
    const LEFT_L = outline(0, [{x: 200, y: 100}, {x: 376, y: 100}, {x: 376, y: 900}, {x: 60, y: 900}, {x: 60, y: 600}, {x: 200, y: 600}]);
    const RIGHT_L = outline(6, [{x: 424, y: 100}, {x: 600, y: 100}, {x: 600, y: 600}, {x: 740, y: 600}, {x: 740, y: 900}, {x: 424, y: 900}]);

    it('a tap on the border between two L shapes says why it is not selected', () => {
      const plan = emptyPlan(pageOf([...LEFT_L, ...RIGHT_L]));
      expect([boundsAt(plan, {x: 300, y: 500}) !== null, boundsAt(plan, {x: 500, y: 500}) !== null]).toEqual([true, true]);
      for (const x of [376, 390, 400, 424]) {
        expect([x, heldLineAt(plan, {x, y: 500}, 24)]).toEqual([x, null]);
        expect([x, whyNoLineAt(plan, {x, y: 500}, 24)]).toEqual([x, BORDER_NOT_HELD_MESSAGE]);
      }
      // Inside a panel, and in the margin away from every border, the sentence would be wrong.
      expect([{x: 300, y: 300}, {x: 20, y: 300}, {x: 400, y: 40}].map(p => whyNoLineAt(plan, p, 24))).toEqual(['', '', '']);
    });

    it('between an L shape and a panel with four straight sides it is selected, and a move says what stands in the way', () => {
      const plan = emptyPlan(pageOf([...LEFT_L, ...ownBoxes([PAIR[1]], 6)]));
      const border = held(plan, {x: 400, y: 500});
      expect(changeLine(plan, grip(border.ref, 'middle', 440, 500))).toMatchObject({plan: null, message: MOVE_ACROSS_NOT_FOUR_MESSAGE});
    });
  });

  it('the log line counts what a change draws and takes away', () => {
    const plan = emptyPlan(ownPage(PAIR));
    const a = changeLine(plan, grip(held(plan, GAP).ref, 'middle', 440, 500));
    const c = changeAt(done(a), 0);
    expect(borderWorkLine(a)).toBe(`CPTIME border: moved +40 px, ${c.lines.length} black lines, 0 white marks, ${c.removes!.length} taken away`);
  });
});

describe('a new line, and Remove of a planned line (TASK-0064)', () => {
  const add = (plan: Plan, points: Point[], at: Point, direction: 'sideBySide' | 'stacked' = 'sideBySide', snap = false) => addLine(plan, points, {at, direction, options: OPTIONS, snap});
  const STACK: Rect[] = [{left: 100, top: 100, right: 700, bottom: 476}, {left: 100, top: 524, right: 700, bottom: 900}];
  const same = (plan: Plan, p: Point, q: Point) => expect(boundsAt(plan, p)).toEqual(boundsAt(plan, q));

  it('cuts every panel it crosses when none is selected, and no panel is selected afterwards (TASK-0106)', () => {
    const plan = emptyPlan(ownPage(STACK));
    const a = add(plan, [], {x: 420, y: 300});
    expect(heldLine(done(a), a.line as LineRef)).toMatchObject({ends: [{x: 420}, {x: 420}]});
    expect([a.selection, a.snapped, cellIn(planWalls(done(a)), {x: 396, y: 300}), cellIn(planWalls(done(a)), {x: 396, y: 700})]).toEqual([[], null, true, true]);
  });

  it('cuts only the panel that was tapped first (TASK-0106)', () => {
    const plan = emptyPlan(ownPage(STACK));
    const a = add(plan, [{x: 200, y: 300}], {x: 420, y: 300});
    expect([cellIn(planWalls(done(a)), {x: 396, y: 300}), cellIn(planWalls(done(a)), {x: 396, y: 700})]).toEqual([true, false]);
    expect(a.selection).toHaveLength(2);
  });

  it('cuts every selected panel wherever on the line the tap was, and the pieces stay selected', () => {
    const plan = emptyPlan(ownPage(STACK));
    const a = add(plan, [{x: 200, y: 300}, {x: 200, y: 700}], {x: 420, y: 20});
    expect(a.selection).toHaveLength(4);
    expect([300, 700].map(y => cellIn(planWalls(done(a)), {x: 396, y}))).toEqual([true, true]);
    const across = add(plan, [{x: 200, y: 300}], {x: 20, y: 250}, 'stacked');
    expect(across.selection).toHaveLength(2);
  });

  it('with Snap on it goes to the middle nearby', () => {
    const plan = emptyPlan(ownPage());
    const a = add(plan, [], {x: 408, y: 300}, 'sideBySide', true);
    expect([a.snapped, Math.round(heldMiddle(heldLine(done(a), a.line)!).x)]).toEqual(['middle', 400]);
    expect(Math.round(heldMiddle(heldLine(done(add(plan, [], {x: 408, y: 300})), a.line)!).x)).toBe(408);
  });

  it('is refused with a sentence outside every panel, and too near a side', () => {
    const plan = emptyPlan(ownPage());
    expect(add(plan, [], {x: 20, y: 20})).toMatchObject({plan: null, message: LINE_NO_PANEL_ANY_MESSAGE, selection: []});
    expect(add(plan, [M], {x: 120, y: 300})).toMatchObject({plan: null, message: lineTooNarrowLine(MIN_PANEL_PX), selection: [M]});
  });

  it('on a page with no panel it cuts the area inside the margins', () => {
    const a = add(emptyPlan(blankPage()), [], M, 'stacked');
    expect(done(a).steps[0].request.panels).toEqual([{kind: 'margins', point: M}]);
  });

  it('Remove takes a line across two panels off both, as if it was never added', () => {
    const plan = emptyPlan(ownPage(STACK));
    const a = add(plan, [{x: 200, y: 300}, {x: 200, y: 700}], M);
    const gone = done(removeHeld(done(a), a.line, OPTIONS));
    expect([gone.steps.length, planChanges(gone)]).toEqual([0, []]);
  });

  it('Remove of one line of a Grid of 3 by 2 goes along its whole length and leaves the other lines', () => {
    for (const page of [ownPage(), blankPage()]) {
      const plan = planOf(page, draft({kind: 'grid', across: 3, down: 2, options: {...OPTIONS, gaps: sameGaps(24)}}, M));
      const first = heldLines(plan).filter(l => l.direction === 'sideBySide').sort((k, l) => k.ends[0].x - l.ends[0].x)[0];
      const x = first.ends[0].x;
      const a = removeHeld(plan, first.ref, OPTIONS);
      const gone = done(a);
      expect(gone.steps.slice(1).map(s => s.request.kind)).toEqual(['merge', 'merge']);
      for (const y of [300, 700]) {
        same(gone, {x: x - 40, y}, {x: x + 40, y});
        expect(boundsAt(gone, {x: x + 40, y})).not.toEqual(boundsAt(gone, {x: 660, y}));
      }
      expect(boundsAt(gone, {x: x - 40, y: 300})).not.toEqual(boundsAt(gone, {x: x - 40, y: 700}));
      expect(borderWorkLine(a)).toMatch(/^CPTIME border: removed by a merge, /);
    }
  });

  it('Remove of the only line of a Grid takes the Grid out', () => {
    const plan = planOf(ownPage(), draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, M));
    expect(done(removeHeld(plan, heldLines(plan)[0].ref, OPTIONS)).steps).toEqual([]);
  });

  it('Remove of a line that a later line crosses merges the pairs on its two sides', () => {
    const first = add(emptyPlan(ownPage()), [], M);
    const plan = done(addRequest(done(first), draft(line(level(500)), L, Q)));
    const gone = done(removeHeld(plan, first.line, OPTIONS));
    same(gone, {x: 200, y: 300}, {x: 600, y: 300});
    same(gone, {x: 200, y: 700}, {x: 600, y: 700});
    expect(boundsAt(gone, {x: 200, y: 300})).not.toEqual(boundsAt(gone, {x: 200, y: 700}));
  });

  it('Remove of a line that a later line ends on is refused with a sentence; once that one is gone it works', () => {
    const first = add(emptyPlan(ownPage()), [], M);
    const second = add(done(first), [{x: 200, y: 500}], {x: 200, y: 500}, 'stacked');
    const no = removeHeld(done(second), first.line, OPTIONS);
    expect(no.plan).toBeNull();
    expect(no.message).not.toBe('');
    const freed = done(removeHeld(done(second), second.line, OPTIONS));
    expect(done(removeHeld(freed, first.line, OPTIONS)).steps).toEqual([]);
  });

  it('Undo gives the selected line back', () => {
    const plan = emptyPlan(ownPage());
    const a = add(plan, [], M);
    const ticks: PanelSources = {template: true, layers: []};
    const store = pressed(pressed({plan, undo: []}, done(a), {selection: [], ticks}), done(removeHeld(done(a), a.line, OPTIONS)), {selection: [], ticks, line: a.line});
    const back = undoPress(store)!;
    expect(back.view.line).toEqual(a.line);
    expect(heldLine(back.store.plan, back.view.line!)).not.toBeNull();
    expect(undoPress(back.store)?.view.line).toBeUndefined();
  });
});

describe('Redo brings back what Undo took back, and Merge takes a line off (TASK-0111)', () => {
  const ticks: PanelSources = {template: true, layers: []};
  const none = {selection: [], ticks};
  const add = (plan: Plan, points: Point[], at: Point) => addLine(plan, points, {at, direction: 'sideBySide', options: OPTIONS, snap: false});

  it('Redo gives back each press Undo took back, one at a time, with what the screen showed at that Undo', () => {
    const plan = emptyPlan(ownPage());
    const a = add(plan, [], M);
    const two = done(addRequest(done(a), draft(line(level(500)), L, Q)));
    const store = pressed(pressed({plan, undo: []}, done(a), none), two, {selection: [], ticks, line: a.line});
    const once = undoPress(store, {selection: [L], ticks, line: a.line})!;
    const twice = undoPress(once.store, {selection: [Q], ticks})!;
    expect(twice.store.redo).toHaveLength(2);
    const back = redoPress(twice.store, none)!;
    expect(back.store.plan).toBe(done(a));
    expect(back.view).toEqual({selection: [Q], ticks});
    const forth = redoPress(back.store, none)!;
    expect(forth.store.plan).toBe(two);
    expect(forth.view).toEqual({selection: [L], ticks, line: a.line});
    expect(redoPress(forth.store, none)).toBeNull();
    expect(undoPress(forth.store)!.store.plan).toBe(done(a));
  });

  it('a new change empties Redo', () => {
    const plan = emptyPlan(ownPage());
    const a = add(plan, [], M);
    const undone = undoPress(pressed({plan, undo: []}, done(a), none), none)!.store;
    const next = pressed(undone, done(add(plan, [], M)), none);
    expect(redoPress(next, none)).toBeNull();
  });

  it('the refusals of a line that cannot be taken off say Merge, and only a border with no panel beyond it is an outer one', () => {
    expect(LINE_NOT_REMOVED_MESSAGE).toBe('Merge cannot take this line off, because another line ends on it. Merge that line first.');
    const first = add(emptyPlan(ownPage()), [], M);
    expect(isOuterBorder(done(first), first.line)).toBe(false);
  });
});

describe('planned clears are counted again when the page is read another way (TASK-0065)', () => {
  const clear = (counts: number[]): RequestBody => ({kind: 'clear', ...COUNTS, counts});

  it('each clear gets the number of the new page, in the request and in the change, and the lines stay the same objects', () => {
    const before = planOf(ownPage(), draft({kind: 'grid', across: 2, down: 1, options: OPTIONS}, M), draft(clear([5]), L), draft(clear([9]), Q));
    const countClear = jest.fn(() => 3);
    const plan = withPage(before, {...ownPage(), countClear});
    expect(countClear).toHaveBeenCalledTimes(2);
    expect(countClear).toHaveBeenCalledWith(expect.anything(), [0], 'keep');
    expect(planChanges(plan).map(c => (c.kind === 'clear' ? c.count : c.kind))).toEqual(['split', 3, 3]);
    expect(plan.steps.slice(1).map(s => (s.request.kind === 'clear' ? s.request.counts : null))).toEqual([[3], [3]]);
    expect(changeAt(plan, 0)).toBe(changeAt(before, 0));
    // The plan before the change of ticks, which Undo gives back, keeps its numbers.
    expect(planChanges(before).flatMap(c => (c.kind === 'clear' ? [c.count] : []))).toEqual([5, 9]);
  });

  it('a clear keeps its number when the items were not read, when the number is the same, and when no panel is found for it', () => {
    const before = planOf(ownPage(), draft(clear([5]), M));
    const counts = (plan: Plan) => planChanges(plan).flatMap(c => (c.kind === 'clear' ? [c.count] : []));
    expect(planChanges(withPage(before, ownPage()))).toBe(planChanges(before));
    expect(counts(withPage(before, {...ownPage(), countClear: () => null}))).toEqual([5]);
    expect(planChanges(withPage(before, {...ownPage(), countClear: () => 5}))).toBe(planChanges(before));
    const elsewhere = ownPage([{left: 500, top: 600, right: 700, bottom: 900}]);
    expect(counts(withPage(before, {...elsewhere, countClear: () => 3}))).toEqual([5]);
  });
});


describe('an outer border can be slanted, and a slanted one moved (TASK-0105)', () => {
  const grip = (ref: HeldRef, which: 'from' | 'middle' | 'to', x: number, y: number, snap = false): LineAsk => ({line: ref, grip: which, to: {x, y}, snap});
  const held = (plan: Plan, p: Point) => {
    const found = heldLineAt(plan, p, 24);
    if (!found) {
      throw new Error('nothing held at ' + JSON.stringify(p));
    }
    return found;
  };
  /** Each side of the panel P: a tap on its border, its two corners (the 'from' end first) and the way an end moves across it. */
  const SIDE = {
    right: {tap: {x: 700, y: 500}, ends: [{x: 700, y: 100}, {x: 700, y: 900}], push: (p: Point, d: number): Point => ({x: p.x + d, y: p.y})},
    left: {tap: {x: 100, y: 500}, ends: [{x: 100, y: 100}, {x: 100, y: 900}], push: (p: Point, d: number): Point => ({x: p.x + d, y: p.y})},
    top: {tap: {x: 400, y: 100}, ends: [{x: 100, y: 100}, {x: 700, y: 100}], push: (p: Point, d: number): Point => ({x: p.x, y: p.y + d})},
    bottom: {tap: {x: 400, y: 900}, ends: [{x: 100, y: 900}, {x: 700, y: 900}], push: (p: Point, d: number): Point => ({x: p.x, y: p.y + d})},
  } as const;
  const pages = [
    {name: 'lines of this plugin', page: () => ownPage()},
    {name: 'a template', page: () => templatePage()},
    {name: "the user's own drawing", page: () => pageOf(ownBoxes([P]).map(e => ({...e, el: {...e.el, userData: ''}})))},
  ];
  const walls = (plan: Plan, p: Point) => cellIn(planWalls(plan), {x: Math.round(p.x), y: Math.round(p.y)});
  const along = (a: Point, b: Point, t: number): Point => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
  const INSIDE: Point = {x: 400, y: 500};

  /**
   * What must hold after a side was slanted: the new line is drawn from end to end, the old border has nothing left of it
   * (no stub), each of the two sides beside it ends on the new line and goes no further, the other sides stay in line and
   * the panel is still closed.
   */
  function expectSlanted(plan: Plan, side: keyof typeof SIDE, from: Point, to: Point) {
    const [lo, hi] = SIDE[side].ends;
    const oldAt = (t: number) => along(lo, hi, t);
    const newAt = (t: number) => along(from, to, t);
    for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      expect([t, walls(plan, newAt(t))]).toEqual([t, true]);
    }
    // Nothing of the old border is left where the new line is more than 18 px away from it (the walls of a line reach about 9 px).
    for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
      const [o, n] = [oldAt(t), newAt(t)];
      if (Math.hypot(o.x - n.x, o.y - n.y) > 18) {
        expect([t, walls(plan, o)]).toEqual([t, false]);
      }
    }
    // A side beside the new line ends on it: it is drawn 14 px before the line's end and not 14 px past it.
    const unit = (a: Point, b: Point) => ({x: (b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y), y: (b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y)});
    [0, 1].forEach(i => {
      const end = [from, to][i];
      // The side runs from the opposite side's corner to the old corner of this one.
      const opposite = SIDE[({right: 'left', left: 'right', top: 'bottom', bottom: 'top'} as const)[side]].ends[i];
      const u = unit(opposite, [lo, hi][i]);
      expect([i, 'past', walls(plan, {x: end.x + u.x * 14, y: end.y + u.y * 14})]).toEqual([i, 'past', false]);
      expect([i, 'before', walls(plan, {x: end.x - u.x * 14, y: end.y - u.y * 14})]).toEqual([i, 'before', true]);
    });
    // The panel is closed, and its other sides did not move.
    expect(boundsAt(plan, INSIDE)).not.toBeNull();
    const others = (['left', 'right', 'top', 'bottom'] as const).filter(s => s !== side);
    for (const s of others) {
      expect([s, walls(plan, along(SIDE[s].ends[0], SIDE[s].ends[1], 0.5))]).toEqual([s, true]);
    }
  }

  for (const {name, page} of pages) {
    describe(name, () => {
      for (const side of ['right', 'left', 'top', 'bottom'] as const) {
        for (const [index, which] of [[0, 'from'], [1, 'to']] as const) {
          for (const d of [-60, 60]) {
            it(`the ${side} side slants with its ${which} end ${d} px across, and the panel stays closed with no stub of the old border`, () => {
              const plan = emptyPlan(page());
              const border = held(plan, SIDE[side].tap);
              expect(whyNoSlant(plan, border.ref)).toBe('');
              const target = SIDE[side].push(SIDE[side].ends[index], side === 'left' || side === 'top' ? -d : d);
              const a = changeLine(plan, grip(border.ref, which, target.x, target.y));
              expect(a.message).toBe('');
              const next = done(a);
              expect(next.steps.map(s => s.request)).toMatchObject([{kind: 'slant', side}]);
              const now = SIDE[side].ends.map((e, i) => (i === index ? target : e)) as [Point, Point];
              expectSlanted(next, side, now[0], now[1]);
              // The held line shows the slant, with its three grips' numbers.
              const ends = heldLine(next, a.line)!.ends;
              // A template's border lies a pixel or two from the line the test says (its pixels, not a line of ours).
              ends.forEach((e, i) => expect(Math.hypot(e.x - now[i].x, e.y - now[i].y)).toBeLessThanOrEqual(3));
            });
          }
        }
      }

      it('a slanted outer border moves with its middle grip and keeps its slant, both ways', () => {
        const plan = emptyPlan(page());
        const a = changeLine(plan, grip(held(plan, SIDE.right.tap).ref, 'to', 640, 900));
        for (const by of [-30, 30]) {
          const slanted = done(a);
          const m = heldLine(slanted, a.line)!;
          const mid = along(m.ends[0], m.ends[1], 0.5);
          const b = changeLine(slanted, grip(a.line, 'middle', mid.x + by, mid.y));
          expect(b.message).toBe('');
          // The first slant is replaced, so the plan still has one step for this border.
          expect(done(b).steps.map(s => s.request.kind)).toEqual(['slant']);
          const now = heldLine(done(b), b.line)!;
          [700 + by, 640 + by].forEach((x, i) => expect(Math.abs(now.ends[i].x - x)).toBeLessThanOrEqual(1.5));
          expectSlanted(done(b), 'right', {x: 700 + by, y: 100}, {x: 640 + by, y: 900});
        }
      });

      it('a slanted outer border let go near straight is straight again, with nothing left of the slant', () => {
        const plan = emptyPlan(page());
        const a = changeLine(plan, grip(held(plan, SIDE.right.tap).ref, 'to', 640, 900));
        const back = changeLine(done(a), grip(a.line, 'to', 702, 900, true));
        expect([back.degrees, back.message]).toEqual([0, '']);
        heldLine(done(back), back.line)!.ends.forEach(e => expect(Math.abs(e.x - 700)).toBeLessThanOrEqual(1.5));
        expectSlanted(done(back), 'right', {x: 700, y: 100}, {x: 700, y: 900});
      });
    });
  }

  it('a slant that would cross the opposite side, run off the page or leave the panel too small is refused with a sentence and the plan stays', () => {
    const plan = emptyPlan(ownPage());
    const border = held(plan, SIDE.right.tap);
    const tooNarrow = moveTooNarrowLine(MIN_PANEL_PX);
    expect(changeLine(plan, grip(border.ref, 'to', 110, 900))).toMatchObject({plan: null, message: tooNarrow});
    expect(changeLine(plan, grip(border.ref, 'to', 40, 900))).toMatchObject({plan: null, message: tooNarrow});
    expect(changeLine(plan, grip(border.ref, 'to', 930, 900))).toMatchObject({plan: null, message: MOVE_PAST_EDGE_MESSAGE});
    // The same for a border already slanted: the plan is the one it was.
    const slanted = done(changeLine(plan, grip(border.ref, 'to', 640, 900)));
    const slantedBorder = heldLines(slanted)[0];
    const refused = changeLine(slanted, grip(slantedBorder.ref, 'from', 930, 100));
    expect([refused.plan, refused.message]).toEqual([null, MOVE_PAST_EDGE_MESSAGE]);
    expect(planChanges(slanted)).toBe(planChanges(slanted));
    // A slant that runs into another panel is refused.
    const two = emptyPlan(ownPage([{left: 100, top: 100, right: 300, bottom: 900}, {left: 500, top: 100, right: 700, bottom: 900}]));
    const left = held(two, {x: 300, y: 500});
    expect(changeLine(two, grip(left.ref, 'to', 540, 900))).toMatchObject({plan: null, message: MOVE_INTO_PANEL_MESSAGE});
    expect(changeLine(two, grip(left.ref, 'to', 340, 900)).message).toBe('');
  });

  it('a side beside a slanted side cannot be slanted, and says so', () => {
    const lines: [Point, Point][] = [[{x: 160, y: 100}, {x: 600, y: 100}], [{x: 600, y: 100}, {x: 600, y: 900}], [{x: 600, y: 900}, {x: 100, y: 900}], [{x: 100, y: 900}, {x: 160, y: 100}]];
    const lone = emptyPlan(pageOf(lines.map(([a, b], i) => element(i, a, b, writeTag('aaaaaa', 'b' + (i + 1))))));
    const top = held(lone, {x: 400, y: 100});
    expect(whyNoSlant(lone, top.ref)).toBe(OUTER_SLANT_SIDES_MESSAGE);
    expect(changeLine(lone, grip(top.ref, 'to', 600, 150))).toMatchObject({plan: null, message: OUTER_SLANT_SIDES_MESSAGE});
    // The slanted left side itself can be moved and slanted, with straight sides at its ends.
    const left = held(lone, {x: 130, y: 500});
    expect(whyNoSlant(lone, left.ref)).toBe('');
    const moved = changeLine(lone, grip(left.ref, 'middle', 150, 500));
    expect(moved.message).toBe('');
    expect(heldLine(done(moved), moved.line)!.ends.map(e => Math.round(e.x))).toEqual([160 + 20, 100 + 20]);
    const slanted = changeLine(lone, grip(left.ref, 'from', 200, 100));
    expect(slanted.message).toBe('');
    const after = done(slanted);
    // The new line is there from end to end, the old one is gone, and the panel is closed.
    for (const t of [0.2, 0.5, 0.8]) {
      expect(walls(after, along({x: 200, y: 100}, {x: 100, y: 900}, t))).toBe(true);
    }
    expect(walls(after, along({x: 160, y: 100}, {x: 100, y: 900}, 0.5))).toBe(false);
    expect(boundsAt(after, INSIDE)).not.toBeNull();
  });

  it('an end let go within 3 degrees of straight, 15, 30 or 45 degrees turns to that angle with Snap on', () => {
    const plan = emptyPlan(ownPage());
    const border = held(plan, SIDE.bottom.tap);
    const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);
    // The right end of the bottom side moves up along the right side: 600 px across, so the rise is 600 * tan.
    for (const [put, want] of [[15.8, 15], [30.9, 30], [45.9, 45]] as const) {
      const a = changeLine(plan, grip(border.ref, 'to', 700, 900 - 600 * tan(put), true));
      expect([a.degrees, a.message]).toEqual([want, '']);
      expect(Math.round(Math.abs(heldNumbers(heldLine(done(a), a.line)!).degrees))).toBe(want);
    }
    const straight = changeLine(plan, grip(border.ref, 'to', 700, 896, true));
    expect([straight.degrees, straight.plan === plan]).toEqual([0, true]);
    // With Snap off the same pen place keeps its own angle.
    const loose = changeLine(plan, grip(border.ref, 'to', 700, 900 - 600 * tan(15.8)));
    expect(loose.degrees).toBeNull();
  });

  it('Undo takes the slant back in one press, and the panel can be cut, merged and moved afterwards', () => {
    const plan = emptyPlan(ownPage());
    const a = changeLine(plan, grip(held(plan, SIDE.right.tap).ref, 'to', 640, 900));
    const ticks: PanelSources = {template: true, layers: []};
    const store = pressed({plan, undo: []}, done(a), {selection: [], ticks});
    const back = undoPress(store)!;
    expect(back.store.plan).toBe(plan);
    expect(planChanges(back.store.plan)).toEqual([]);
    // A line cuts the slanted panel in two, Merge makes it one again, and the slanted side still moves.
    const slanted = done(a);
    const cut = done(addRequest(slanted, draft(line(level(500)), {x: 300, y: 300})));
    expect(boundsAt(cut, {x: 300, y: 300})).not.toEqual(boundsAt(cut, {x: 300, y: 700}));
    const merged = done(addRequest(cut, draft({kind: 'merge', options: OPTIONS}, {x: 300, y: 300}, {x: 300, y: 700})));
    expect(boundsAt(merged, {x: 300, y: 300})).toEqual(boundsAt(merged, {x: 300, y: 700}));
    // The middle of the slanted side is at 670: let go at 680, it moves 10 px and keeps its slant.
    const again = changeLine(slanted, grip(a.line, 'middle', 680, 500));
    expect(again.message).toBe('');
    expectSlanted(done(again), 'right', {x: 710, y: 100}, {x: 650, y: 900});
  });

  it('after Draw the slanted outer border is found again on the page, moves with its slant and slants again', () => {
    const first = ownBoxes([P]);
    const plan = emptyPlan(pageOf(first));
    const slanted = done(changeLine(plan, grip(held(plan, SIDE.right.tap).ref, 'to', 640, 900)));
    // The page after Draw: the plan's lines are on it, the lines it took away are not.
    const gone = new Set(removedPageLines(planChanges(slanted)).map(l => l.ref));
    const drawnElements = [
      ...first.filter(e => !gone.has(e.ref)),
      ...plannedLines(planChanges(slanted)).map((l, i) => element(100 + first.length + i, l.a, l.b, writeTag('bbbbbb', l.part))),
    ];
    const open = emptyPlan(pageOf(drawnElements));
    const border = held(open, {x: 670, y: 500});
    expect([border.gap, whyNoSlant(open, border.ref)]).toEqual([0, '']);
    expect(border.ends.map(e => Math.round(e.x))).toEqual([700, 640]);
    const moved = changeLine(open, grip(border.ref, 'middle', 690, 500));
    expect(moved.message).toBe('');
    expectSlanted(done(moved), 'right', {x: 720, y: 100}, {x: 660, y: 900});
    const turned = changeLine(open, grip(border.ref, 'from', 640, 100));
    expect(turned.message).toBe('');
    expectSlanted(done(turned), 'right', {x: 640, y: 100}, {x: 640, y: 900});
  });
});
