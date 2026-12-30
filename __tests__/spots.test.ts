/**
 * A spot (TASK-0108): the empty place a panel without a border leaves. It is found from the walls and this plugin's lines,
 * with nothing stored, and takes a line, a Grid and a Border width like a panel. Each plan is made both ways, on cells and
 * on outlines.
 */
import type {Point, Rect} from '../src/geometry';
import {sameGaps} from '../src/layouts';
import {lineAtPen, warmLinePreview} from '../src/lineAtPen';
import type {ReadElement} from '../src/panels';
import {writeTag} from '../src/plan';
import {addLine, addRequest, canMergeIn, changeSetting, emptyPlan, layoutInPlace, measureOneMore, outlinesOf, panelsAt, planChanges, pressWay, selectionAfter, selectionOf, toggleAt, waysOffered, type Plan, type PlanOn, type RequestDraft} from '../src/requests';
import {selectAllPoints} from '../src/selectAll';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, middleOf, planPageOf} from '../testing/tapPage';
import {OPTIONS as TEMPLATE_OPTIONS, SLANTED_PANELS, templatePage, templatePanels, type TemplateKind} from '../testing/templatePage';
import * as outlineModule from '../src/shapes';
import {checkSeed} from '../testing/randomPlans';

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

/** The four sides of each shape, given by its corners, as lines of this plugin. */
function elements(shapes: Point[][]): ReadElement[] {
  const out: ReadElement[] = [];
  for (const c of shapes) {
    c.forEach((p, i) => out.push(ownLine(out.length, p, c[(i + 1) % c.length])));
  }
  return out;
}

const corners = (r: Rect): Point[] => [
  {x: r.left, y: r.top},
  {x: r.right, y: r.top},
  {x: r.right, y: r.bottom},
  {x: r.left, y: r.bottom},
];

/** Panels filling the area inside the margins, `across` by `down`, one gap apart, in reading order. */
function grid(across: number, down: number): Rect[] {
  const w = (1680 - GAP * (across - 1)) / across;
  const h = (2320 - GAP * (down - 1)) / down;
  return Array.from({length: across * down}, (_x, i) => {
    const left = 120 + (i % across) * (w + GAP);
    const top = Math.round(120 + Math.floor(i / across) * (h + GAP));
    return {left, top, right: left + w, bottom: Math.round(top + h)};
  });
}

const WAYS: PlanOn[] = ['cells', 'outlines'];
const planFor = (rects: Point[][], way: PlanOn): Plan => emptyPlan(pageOn(planPageOf(elements(rects)), way));

function done<T extends {plan: Plan | null; message: string}>(d: T): Plan {
  if (!d.plan) {
    throw new Error('refused: ' + d.message);
  }
  return d.plan;
}

const borderOff = (plan: Plan, at: Point): Plan => done(addRequest(plan, {kind: 'remove', panels: [at]}));

/** The spot a tap finds, or why there is none. */
function spotAtTap(plan: Plan, p: Point) {
  const r = toggleAt(plan, [], p);
  return r.outcome === 'added' ? panelsAt(plan, r.points)[0] : r.outcome;
}

function expectRect(found: unknown, r: Rect) {
  expect(typeof found).toBe('object');
  const {bounds, emptyPage} = found as {bounds: Rect; emptyPage: boolean};
  expect(emptyPage).toBe(true);
  for (const side of ['left', 'top', 'right', 'bottom'] as const) {
    expect(Math.abs(bounds[side] - r[side])).toBeLessThanOrEqual(2);
  }
}

describe.each(WAYS)('a spot, planned on %s (TASK-0108)', way => {
  it.each([
    ['2 by 3, a corner', 2, 3, 0],
    ['2 by 3, a side', 2, 3, 3],
    ['3 by 3, the middle', 3, 3, 4],
    ['3 by 3, a side', 3, 3, 3],
    ['3 by 3, a corner', 3, 3, 8],
  ])('%s: a tap finds the place with the sides the rule gives', (_name, across, down, i) => {
    const rects = grid(across, down);
    const plan = borderOff(planFor(rects.map(corners), way), middleOf(rects[i]));
    expectRect(spotAtTap(plan, middleOf(rects[i])), rects[i]);
  });

  it('is found from the page alone, with an empty plan, as after a new opening', () => {
    const rects = grid(3, 3);
    const plan = planFor(rects.filter((_r, i) => i !== 4).map(corners), way);
    expectRect(spotAtTap(plan, middleOf(rects[4])), rects[4]);
  });

  it('two empty places side by side are one spot', () => {
    const rects = grid(3, 3);
    const plan = planFor(rects.filter((_r, i) => i !== 3 && i !== 4).map(corners), way);
    expectRect(spotAtTap(plan, middleOf(rects[3])), {...rects[3], right: rects[4].right});
  });

  it('the sides follow the Gaps value of the moment', () => {
    const rects = grid(3, 3);
    const base = planFor(rects.filter((_r, i) => i !== 4).map(corners), way);
    const plan = {...base, page: {...base.page, spotGaps: () => sameGaps(80)}};
    const r = rects[4];
    expectRect(spotAtTap(plan, middleOf(r)), {left: r.left + 32, top: r.top + 32, right: r.right - 32, bottom: r.bottom - 32});
  });

  it('a tap that was in a selected spot unselects it', () => {
    const rects = grid(2, 3);
    const plan = planFor(rects.slice(1).map(corners), way);
    const first = toggleAt(plan, [], middleOf(rects[0]));
    expect(toggleAt(plan, first.points, {x: rects[0].left + 100, y: rects[0].top + 100})).toEqual({points: [], outcome: 'removed'});
  });

  it('after Border off the spot stays selected, and Merge, Select all and a new line with none selected leave it out', () => {
    const rects = grid(3, 3);
    const plan = borderOff(planFor(rects.map(corners), way), middleOf(rects[4]));
    const selection = selectionAfter(plan);
    expect(selection).toHaveLength(1);
    expectRect(panelsAt(plan, selection)[0], rects[4]);
    expect(selectionOf(plan, selection).dropped).toEqual([]);
    expect(selectAllPoints(plan, null)).toHaveLength(8);
    expect(canMergeIn(plan, panelsAt(plan, [...selection, middleOf(rects[3])]))).toBe(false);
    expect(waysOffered(plan, selection).grid).toBe(true);
    expect(layoutInPlace(plan, selection)).toBe(false);
    const y = middleOf(rects[4]).y;
    const added = addLine(plan, [], {at: {x: 0, y}, direction: 'stacked', options: OPTIONS, snap: false});
    expect(planChanges(done(added)).slice(-1)[0].kind).toBe('split');
    expect(typeof spotAtTap(done(added), middleOf(rects[4]))).toBe('object');
  });

  it('the grey line at the pen runs over the whole page while a spot is selected: it shows no other panel to be cut', () => {
    const rects = grid(3, 3);
    const empty = planFor(rects.filter((_r, i) => i !== 4).map(corners), way);
    // The kept panels the grey line is worked out from hold no spot.
    const plan = empty;
    warmLinePreview(plan);
    const at = middleOf(rects[4]);
    expect(lineAtPen(plan, [at], at, 'stacked', GAP, true)).toMatchObject({known: false, at: at.y, spans: [[0, 1920]]});
  });

  it('a line cuts a selected spot into two closed panels with all their sides', () => {
    const rects = grid(3, 3);
    const r = rects[4];
    const plan = borderOff(planFor(rects.map(corners), way), middleOf(r));
    const added = addLine(plan, selectionAfter(plan), {at: middleOf(r), direction: 'stacked', options: OPTIONS, snap: false});
    const after = done(added);
    const pieces = panelsAt(after, added.selection);
    expect(pieces.map(p => p.emptyPage)).toEqual([false, false]);
    expect(planChanges(after).slice(-1)[0]).toMatchObject({kind: 'split'});
    expect((planChanges(after).slice(-1)[0] as {lines: unknown[]}).lines).toHaveLength(8);
  });

  it('a Grid in a spot gives closed panels, and Columns again changes the same Grid', () => {
    const rects = grid(3, 3);
    const r = rects[4];
    const plan = planFor(rects.filter((_x, i) => i !== 4).map(corners), way);
    const tapped = toggleAt(plan, [], middleOf(r)).points;
    const two = pressWay(plan, tapped, {kind: 'grid', across: 2, down: 1}, OPTIONS);
    expect(panelsAt(done(two), two.selection).map(p => p.emptyPage)).toEqual([false, false]);
    const three = pressWay(done(two), two.selection, {kind: 'grid', across: 3, down: 1}, OPTIONS);
    expect(panelsAt(done(three), three.selection)).toHaveLength(3);
    expect(done(three).steps).toHaveLength(1);
  });

  it.each([
    ['width', {width: 1000}],
    ['colour', {colour: 157}],
  ])('a Border %s pick on a selected spot draws its four sides again', (_name, change) => {
    const rects = grid(3, 3);
    const r = rects[4];
    const plan = borderOff(planFor(rects.map(corners), way), middleOf(r));
    const picked = changeSetting(plan, selectionAfter(plan), null, change, OPTIONS);
    const after = done(picked);
    const last = planChanges(after).slice(-1)[0] as {lines: {units: number; penColor: number; white: boolean}[]};
    expect(last.lines).toHaveLength(4);
    expect(last.lines.every(l => !l.white && ('width' in change ? l.units === 1000 : l.penColor === 157))).toBe(true);
    const made = panelsAt(after, picked.selection);
    expect(made.map(p => p.emptyPage)).toEqual([false]);
  });

  it('the gaps between panels and a margin strip that is too narrow are no spots', () => {
    const rects = grid(3, 3);
    const plan = planFor(rects.map(corners), way);
    expect(spotAtTap(plan, {x: rects[0].right + GAP / 2, y: middleOf(rects[0]).y})).toBe('whole-page');
    expect(spotAtTap(plan, {x: middleOf(rects[1]).x, y: rects[1].bottom + GAP / 2})).toBe('whole-page');
    expect(spotAtTap(plan, {x: 60, y: 1000})).toBe('whole-page');
    // Panels that stop 60 px short of the bottom margin leave a strip of 12 px past one gap.
    const short = planFor(rects.slice(0, 6).map(corners).concat(rects.slice(6).map(r => corners({...r, bottom: r.bottom - 60}))), way);
    expect(spotAtTap(short, {x: middleOf(rects[7]).x, y: rects[7].bottom - 4})).toBe('whole-page');
  });

  it('a spot beside a slanted border is refused', () => {
    const left = [{x: 120, y: 120}, {x: 1000, y: 120}, {x: 700, y: 1200}, {x: 120, y: 1200}];
    const right = [{x: 1048, y: 120}, {x: 1800, y: 120}, {x: 1800, y: 1200}, {x: 748, y: 1200}];
    const plan = planFor([right], way);
    expect(spotAtTap(plan, {x: 300, y: 600})).toBe('slanted-spot');
    expect(spotAtTap(planFor([left], way), {x: 1600, y: 600})).toBe('slanted-spot');
  });
});

it('a page with no closed panel still has the area inside the margins and no spot', () => {
  const plan = planFor([], 'outlines');
  expect(toggleAt(plan, [], {x: 900, y: 900}).outcome).toBe('added');
  expect(panelsAt(plan, [{x: 900, y: 900}])[0]).toMatchObject({emptyPage: true, bounds: {left: 120, top: 120, right: 1800, bottom: 2440}});
  expect(toggleAt(plan, [], {x: 60, y: 900}).outcome).toBe('whole-page');
});

/**
 * The spot after "Border off" comes from the panels the plan keeps (no panel measured again on the walls), and is the spot
 * the walls give. The plan on cells keeps none, so it is the walls' answer.
 */
describe('the spot found from the kept panels (TASK-0108)', () => {
  const six = templatePanels().map(middleOf);
  const owner = SLANTED_PANELS.map(c => ({x: c.reduce((s, p) => s + p.x, 0) / 4, y: c.reduce((s, p) => s + p.y, 0) / 4}));
  const off = (at: Point): RequestDraft => ({kind: 'remove', panels: [at]});
  const merged = (panels: Point[]): RequestDraft => ({kind: 'merge', options: TEMPLATE_OPTIONS, panels});
  // The last two say whether there is a spot, and whether the kept panels tell it: a merged L is not kept, so it is measured on the walls.
  const cases: [string, TemplateKind, RequestDraft[], Point, boolean, boolean][] = [
    ['six panels, one in the middle row', 'panels', [], six[2], true, true],
    ['six panels, one at the side', 'panels', [], six[3], true, true],
    ['six panels, one at a corner', 'panels', [], six[0], true, true],
    ['six panels, the other corner', 'panels', [], six[5], true, true],
    ['six panels with an L beside the place', 'panels', [merged([six[0], six[1], six[2]])], six[3], true, false],
    ["The owner's page, a foot strip under the slanted cut", 'slanted', [], owner[4], true, true],
    ["The owner's page, the other foot strip", 'slanted', [], owner[5], true, true],
    // The spot rule finds nothing here; the shape Border off keeps does (TASK-0117).
    ["The owner's page, an L beside the foot strip", 'slanted', [merged([owner[2], owner[4], owner[5]])], owner[1], true, false],
  ];

  it.each(cases)('%s', (_name, kind, before, at, found, kept) => {
    const [cells, outlines] = WAYS.map(way => {
      let plan = emptyPlan(pageOn(templatePage(kind), way));
      for (const draft of before) {
        plan = done(addRequest(plan, draft));
      }
      // As the main page does while it waits for the press.
      outlinesOf(plan);
      while (measureOneMore(plan)) {
        // one panel at a time
      }
      const after = done(addRequest(plan, off(at)));
      const spy = jest.spyOn(outlineModule, 'measureOutlines');
      const points = selectionAfter(after);
      const panels = selectionOf(after, points).panels;
      const measures = spy.mock.calls.length;
      spy.mockRestore();
      return {spots: panels.map(p => ({bounds: p.bounds, spot: !!p.spot})), measures};
    });
    expect(outlines.spots).toEqual(cells.spots);
    expect(cells.spots.length > 0).toBe(found);
    if (kept) {
      expect(outlines.measures).toBe(0);
    }
  });
});

/** Random plans where a panel's sides cannot be told from the kept panels, which drops it from the outlines: the spot then has to be measured on the walls. */
describe('a spot beside a panel the outlines dropped is the walls answer (TASK-0108)', () => {
  it.each([1130, 1028, 1068])('seed %i', seed => {
    expect(checkSeed(seed, ['cells', 'outlines'], {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'})).toBeNull();
  });
});
