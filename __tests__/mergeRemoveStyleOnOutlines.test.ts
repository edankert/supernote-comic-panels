/**
 * Merge, Remove and a new border style on kept panel outlines (FEAT-0011, TASK-0083). Each part is checked against the
 * cells way, and a plan that holds such a request keeps its outlines: no walls are painted and no panel is filled for it,
 * nor for the requests after it.
 */
import * as edits from '../src/edits';
import * as fastWalls from '../src/fastWalls';
import type {Point} from '../src/geometry';
import * as pixels from '../src/pixels';
import {cutFallbacks} from '../src/cutOutlines';
import {addRequest, canMergeIn, changeRequest, changeSetting, panelsAt, planChanges, pressWay, selectionAfter, type Plan, type RequestBody} from '../src/requests';
import {wallsAfterPress} from '../src/shapes';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, drafts as tapDrafts, middleOf, pageElements, panelRects, planOf, planPageOf} from '../testing/tapPage';

/** How many times walls were painted and panels filled while `act` ran. */
function paintings(act: () => void): {paint: number; fill: number; grids: number} {
  const spies = [jest.spyOn(fastWalls, 'paintStrokes'), jest.spyOn(fastWalls, 'pageStrokeWalls'), jest.spyOn(pixels, 'applyPageStrokes'), jest.spyOn(pixels, 'floodFill'), jest.spyOn(pixels, 'emptyGrid')];
  const builds = fastWalls.wallBuilds();
  act();
  const [a, b, c, fill, grids] = spies.map(s => s.mock.calls.length);
  spies.forEach(s => s.mockRestore());
  return {paint: a + b + c + fastWalls.wallBuilds() - builds, fill, grids};
}

/** The page of ten panels with 400 strokes of the speed test, one way or the other. */
const tapPage = planPageOf(pageElements(10, 400));
const pageFor = (way: 'cells' | 'outlines') => pageOn(tapPage, way);
const last = panelRects(10)[9];

describe('whether the selected panels can merge, from the kept outlines (TASK-0083, part 1)', () => {
  /** The plan of `n` lines, then a Grid of 3 by 2 in the last panel, on cells and on outlines. */
  const plans = (n: number): [Plan, Plan] =>
    (['cells', 'outlines'] as const).map(way => {
      const before = planOf(pageFor(way), tapDrafts(n));
      const after = pressWay(before, [{x: middleOf(last).x + 200, y: middleOf(last).y}], {kind: 'grid', across: 3, down: 2}, OPTIONS).plan;
      if (!after) {
        throw new Error('the Grid was refused');
      }
      return after;
    }) as [Plan, Plan];

  it.each([1, 5, 15])('after a Grid in a plan of %i requests, answers as the cells do, reading no walls and asking no cells', n => {
    const [cells, outlines] = plans(n);
    const pieces = (plan: Plan) => panelsAt(plan, selectionAfter(plan));
    expect(pieces(cells)).toHaveLength(6);
    // The six pieces, pairs side by side, pairs above each other, pairs that only touch at a corner, and pieces with a panel of another row.
    const choices = (all: ReturnType<typeof pieces>, other: ReturnType<typeof pieces>) => [all, all.slice(0, 2), [all[0], all[3]], [all[0], all[4]], [all[0], all[5]], [all[2], all[3]], [all[4], ...other]];
    const otherPoint: Point[] = [middleOf(panelRects(10)[7])];
    const onCells = choices(pieces(cells), panelsAt(cells, otherPoint)).map(ps => canMergeIn(cells, ps));
    const outlinePanels = choices(pieces(outlines), panelsAt(outlines, otherPoint));
    const spy = jest.spyOn(edits, 'canMerge');
    const walls = wallsAfterPress().total;
    let onOutlines: boolean[] = [];
    const counted = paintings(() => {
      onOutlines = outlinePanels.map(ps => canMergeIn(outlines, ps));
    });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(counted).toEqual({paint: 0, fill: 0, grids: 0});
    expect(wallsAfterPress().total).toBe(walls);
    expect(onOutlines).toEqual(onCells);
    expect(onCells).toEqual([true, true, true, false, false, false, false]);
  });
});

/** The plan of `n` requests of the speed page, on cells and on outlines. */
const bothPlans = (n: number): [Plan, Plan] => (['cells', 'outlines'] as const).map(way => planOf(pageFor(way), tapDrafts(n))) as [Plan, Plan];

/** A level line through the lower part of the last panel, as a press adds it. */
const lineAfter = (plan: Plan) => {
  const r = panelRects(10)[9];
  const y = r.bottom - 120;
  const done = addRequest(plan, {kind: 'line', line: {a: {x: 0, y}, b: {x: 1920, y}, direction: 'stacked'}, options: OPTIONS, panels: [{x: r.left + 100, y}]});
  if (!done.plan) {
    throw new Error('the line was refused: ' + done.message);
  }
  return done.plan;
};

/** Runs `act` on the plan on outlines, checks it painted nothing and sent nothing to the cells, and gives its answer. */
function onOutlinesOnly<T>(act: () => T): T {
  const fallbacks = cutFallbacks().total;
  const walls = wallsAfterPress().total;
  let out: T | undefined;
  const counted = paintings(() => {
    out = act();
  });
  expect(counted).toEqual({paint: 0, fill: 0, grids: 0});
  expect(cutFallbacks().total).toBe(fallbacks);
  expect(wallsAfterPress().total).toBe(walls);
  return out as T;
}

// Border width and Border colour are worked out on outlines again since TASK-0085, seventh round: seed 1063 of npm run
// both-ways (a Border colour pick, then Remove on a held border) now gives the same plan both ways.
describe('a new Border width or Border colour on kept outlines (TASK-0083, part 2)', () => {
  const now = OPTIONS;
  // The left part of the last two panels: a panel of the page, or the piece a planned line made.
  const points = (): Point[] => [8, 9].map(i => ({x: panelRects(10)[i].left + 100, y: middleOf(panelRects(10)[i]).y}));

  it.each([1, 5, 15])('with panels selected, in a plan of %i requests: the same plan as on the cells, and a line after it stays on outlines', n => {
    const [cells, outlines] = bothPlans(n);
    const onCells = changeSetting(cells, points(), null, {width: 864}, now);
    const onOut = onOutlinesOnly(() => changeSetting(outlines, points(), null, {width: 864}, now));
    expect(onCells.plan).not.toBeNull();
    // A pick with panels selected is a style step of its own, also on pieces of planned lines (TASK-0088): before, the
    // requests of the lines along the pieces changed.
    const newest = onOut.plan?.steps[onOut.plan.steps.length - 1];
    expect(newest?.request.kind).toBe('style');
    const change = newest?.changes[0];
    expect(change && 'removes' in change ? change.removes?.length : 0).toBeGreaterThan(0);
    expect(planChanges(onOut.plan as Plan)).toEqual(planChanges(onCells.plan as Plan));
    expect(onOut.selection).toEqual(onCells.selection);
    const colour = onOutlinesOnly(() => changeSetting(onOut.plan as Plan, onOut.selection, null, {colour: 0x9d}, now));
    expect(planChanges(colour.plan as Plan)).toEqual(planChanges(changeSetting(onCells.plan as Plan, onCells.selection, null, {colour: 0x9d}, now).plan as Plan));
    const after = onOutlinesOnly(() => lineAfter(colour.plan as Plan));
    expect(after.steps.length).toBe(colour.plan?.steps.length === undefined ? -1 : colour.plan.steps.length + 1);
  });

  it('on a held planned line and with nothing selected: the same plan as on the cells, worked out on outlines', () => {
    const [cells, outlines] = bothPlans(5);
    const held = {request: outlines.steps[2].request.id, line: 0};
    const one = [cells, outlines].map(p => changeSetting(p, [], held, {width: 864}, now));
    expect(planChanges(onOutlinesOnly(() => changeSetting(outlines, [], held, {width: 864}, now)).plan as Plan)).toEqual(planChanges(one[0].plan as Plan));
    const every = onOutlinesOnly(() => changeSetting(outlines, [], null, {colour: 0x9d}, now));
    expect(planChanges(every.plan as Plan)).toEqual(planChanges(changeSetting(cells, [], null, {colour: 0x9d}, now).plan as Plan));
  });

  it('an older line moved after a new width: the style is worked out again on outlines, as on the cells', () => {
    const [cells, outlines] = bothPlans(5).map(p => changeSetting(p, points(), null, {width: 864}, OPTIONS).plan as Plan);
    const first = outlines.steps[0].request as RequestBody & {kind: 'line'};
    const moved = {...first, line: {...first.line, a: {...first.line.a, x: first.line.a.x + 40}, b: {...first.line.b, x: first.line.b.x + 40}}};
    const onCells = changeRequest(cells, cells.steps[0].request.id, moved);
    const onOut = onOutlinesOnly(() => changeRequest(outlines, outlines.steps[0].request.id, moved));
    expect(onCells.plan).not.toBeNull();
    expect(planChanges(onOut.plan as Plan)).toEqual(planChanges(onCells.plan as Plan));
    onOutlinesOnly(() => lineAfter(onOut.plan as Plan));
  });
});

describe('Remove of the borders of selected panels on kept outlines (TASK-0083, part 3; TASK-0085)', () => {
  // The middle of the ninth panel: a panel of the page while the plan has fewer than nine lines.
  const point = (): Point => middleOf(panelRects(10)[8]);

  it.each([1, 5])('in a plan of %i requests: the same plan as on the cells, worked out with no walls painted, and a line after it stays on outlines', n => {
    const [cells, outlines] = bothPlans(n);
    const onCells = addRequest(cells, {kind: 'remove', panels: [point()]});
    // The removed panel opens onto the gaps round it, so its area is not kept and answers on the cells; nothing else is.
    const before = cutFallbacks().cells;
    let onOut: ReturnType<typeof addRequest> | undefined;
    expect(paintings(() => (onOut = addRequest(outlines, {kind: 'remove', panels: [point()]})))).toEqual({paint: 0, fill: 0, grids: 0});
    const counted = Object.entries(cutFallbacks().cells).filter(([k, v]) => v !== (before[k] ?? 0)).map(([k, v]) => [k, v - (before[k] ?? 0)]);
    expect(counted).toEqual([['panel the change joined not kept: removed panel not one box of cells', 1]]);
    const removed = (onOut as ReturnType<typeof addRequest>).plan as Plan;
    expect(onCells.plan).not.toBeNull();
    expect(planChanges(removed)).toEqual(planChanges(onCells.plan as Plan));
    expect(selectionAfter(removed)).toEqual(selectionAfter(onCells.plan as Plan));
    const after = onOutlinesOnly(() => lineAfter(removed));
    expect(planChanges(after)).toEqual(planChanges(lineAfter(onCells.plan as Plan)));
  });
});

describe('Merge on kept outlines (TASK-0083, part 4)', () => {
  const r = panelRects(10)[9];
  // The pieces above and below the line `lineAfter` adds through the lower part of the last panel.
  const pieces = (): Point[] => [{x: r.left + 100, y: r.top + 100}, {x: r.left + 100, y: r.bottom - 40}];

  it.each([1, 5])('the two pieces of a planned line, in a plan of %i requests: the same plan as on the cells, with no walls painted and nothing asked of the cells', n => {
    const [cells, outlines] = bothPlans(n).map(lineAfter);
    const onCells = addRequest(cells, {kind: 'merge', options: OPTIONS, panels: pieces()});
    const onOut = onOutlinesOnly(() => addRequest(outlines, {kind: 'merge', options: OPTIONS, panels: pieces()}));
    expect(onCells.plan).not.toBeNull();
    expect(planChanges(onOut.plan as Plan)).toEqual(planChanges(onCells.plan as Plan));
    expect(selectionAfter(onOut.plan as Plan)).toEqual(selectionAfter(onCells.plan as Plan));
    const after = onOutlinesOnly(() => lineAfter(onOut.plan as Plan));
    expect(planChanges(after)).toEqual(planChanges(lineAfter(onCells.plan as Plan)));
  });

  it('two panels of the page: the same plan as on the cells, with no walls painted', () => {
    const [cells, outlines] = bothPlans(1);
    const two = [8, 9].map(i => middleOf(panelRects(10)[i]));
    const onCells = addRequest(cells, {kind: 'merge', options: OPTIONS, panels: two});
    const before = cutFallbacks().cells;
    let onOut: ReturnType<typeof addRequest> | undefined;
    expect(paintings(() => (onOut = addRequest(outlines, {kind: 'merge', options: OPTIONS, panels: two})))).toEqual({paint: 0, fill: 0, grids: 0});
    const counted = Object.entries(cutFallbacks().cells).filter(([k, v]) => v !== (before[k] ?? 0)).map(([k, v]) => [k, v - (before[k] ?? 0)]);
    expect(counted).toEqual([]);
    const merged = (onOut as ReturnType<typeof addRequest>).plan as Plan;
    expect(onCells.plan).not.toBeNull();
    expect(planChanges(merged)).toEqual(planChanges(onCells.plan as Plan));
    expect(selectionAfter(merged)).toEqual(selectionAfter(onCells.plan as Plan));
  });
});
