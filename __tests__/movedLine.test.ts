/**
 * A planned line that is moved keeps cutting the panels it cut, and only those (TASK-0087). The owner's page of 2026-12-23 has
 * two columns cut across by one slanted gap. With every panel but the top right one selected he added a level line at 958
 * in the left column and moved it down; every move was refused, because the right column's panel under the slant was
 * selected too and the line now crossed its slanted corner. A line added across several selected panels cuts those it
 * can and leaves the others, saying why; it is refused only when it can cut none.
 *
 * Before the fix, moved down by 50 px the line moved; by 150 and 300 px it was refused with "every selected panel it
 * crosses", because of the panel in the other column; into the slanted foot of its own panel (700 px) it was refused with
 * the same sentence. Now 50, 150 and 300 px move it and it still cuts only its own panel; 700 px is refused with a sentence
 * about the panel it cuts.
 */
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {
  HORIZONTAL_LINE_LEFT_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  MOVED_HORIZONTAL_LINE_SIDES_MESSAGE,
  MOVED_LINE_MISSED_MESSAGE,
  pageLinesFor,
  writeTag,
} from '../src/plan';
import {addLine, changeLine, emptyPlan, heldLine, type LineAttempt, type Plan, type PlanPage} from '../src/requests';
import {firstDifference, pageOn} from '../testing/bothWays';
import {OPTIONS, SLANTED_PANELS, templatePage} from '../testing/templatePage';

const WAYS = ['cells', 'outlines'] as const;
const middleOf = (c: Point[]): Point => ({x: c.reduce((s, p) => s + p.x, 0) / c.length, y: c.reduce((s, p) => s + p.y, 0) / c.length});
/** The owner's six panels: 0 the left column above the slant, 1 the right column above it (with the circle), 2 and 3 under it, 4 and 5 the strips. */
const PANEL = SLANTED_PANELS.map(middleOf);
/** Every panel but the one with the circle, as on the owner's screen. */
const SELECTED = [0, 2, 3, 4, 5].map(i => PANEL[i]);

const ownersPage = (way: (typeof WAYS)[number]) => pageOn(templatePage('slanted'), way);

/** The plan after a level line added at `y` with these panels selected, on the left column. */
function added(page: PlanPage, selected: Point[], y: number): LineAttempt {
  return addLine(emptyPlan(page), selected, {at: {x: 743, y}, direction: 'stacked', options: OPTIONS, snap: false});
}

/** The line of the plan's first request moved by its middle grip to height `y`. */
function movedTo(plan: Plan, y: number, snap = false): LineAttempt {
  const ref = {request: plan.steps[0].request.id, line: 0};
  const held = heldLine(plan, ref);
  if (!held) {
    throw new Error('no line to hold');
  }
  return changeLine(plan, {line: ref, grip: 'middle', to: {x: (held.ends[0].x + held.ends[1].x) / 2, y}, snap});
}

/** The panels of the owner's page that the plan's newest line cuts, by number. */
function cutOf(plan: Plan | null): number[] {
  const change = plan?.steps[plan.steps.length - 1].changes[0];
  if (!change || change.kind !== 'split') {
    return [];
  }
  return change.points.map(p => SLANTED_PANELS.findIndex(c => inside(c, p))).sort();
}

/** True when a point lies inside a four-sided panel given by its corners in order. */
function inside(c: Point[], p: Point): boolean {
  return c.every((a, i) => {
    const b = c[(i + 1) % c.length];
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= 0;
  });
}

const levelAt = (plan: Plan | null) => plan && heldLine(plan, {request: plan.steps[0].request.id, line: 0})?.ends.map(e => e.y);

describe("The owner's page: a level line in the left column, moved down (TASK-0087)", () => {
  it.each(WAYS)('the line added at 958 cuts only the left column (%s)', way => {
    const done = added(ownersPage(way), SELECTED, 958);
    expect(done.message).toBe('');
    expect(cutOf(done.plan)).toEqual([0]);
  });

  it.each(WAYS)('moved down by 50, 150 and 300 px it moves and still cuts only the left column (%s)', way => {
    const plan = added(ownersPage(way), SELECTED, 958).plan as Plan;
    for (const by of [50, 150, 300]) {
      const done = movedTo(plan, 958 + by);
      expect({by, message: done.message}).toEqual({by, message: ''});
      expect(cutOf(done.plan)).toEqual([0]);
      expect(levelAt(done.plan)).toEqual([958 + by, 958 + by]);
    }
  });

  it.each(WAYS)('moved with Snap on it moves too (%s)', way => {
    const plan = added(ownersPage(way), SELECTED, 958).plan as Plan;
    const done = movedTo(plan, 958 + 150, true);
    expect(done.plan).not.toBeNull();
    expect(cutOf(done.plan)).toEqual([0]);
  });

  it.each(WAYS)('moved into the slanted foot of the left column it is refused, and the sentence speaks of the panel it cuts (%s)', way => {
    const plan = added(ownersPage(way), SELECTED, 958).plan as Plan;
    const done = movedTo(plan, 958 + 700);
    expect(done.plan).toBeNull();
    expect(done.message).toBe(MOVED_HORIZONTAL_LINE_SIDES_MESSAGE);
  });

  it('cells and outlines give the same plans for every move', () => {
    const [cells, outlines] = WAYS.map(way => added(ownersPage(way), SELECTED, 958).plan as Plan);
    for (const by of [50, 150, 300, 700]) {
      const [a, b] = [movedTo(cells, 958 + by), movedTo(outlines, 958 + by)];
      expect(firstDifference(a.plan?.steps.map(s => s.changes) ?? a.message, b.plan?.steps.map(s => s.changes) ?? b.message)).toBeNull();
    }
  });
});

describe('a line added across several selected panels cuts those it can (TASK-0087)', () => {
  it.each(WAYS)("on the owner's page at 1108 it cuts the left column and leaves the panel under the slant (%s)", way => {
    const done = added(ownersPage(way), SELECTED, 1108);
    expect(cutOf(done.plan)).toEqual([0]);
    expect(done.refused.map(r => ({at: SLANTED_PANELS.findIndex(c => inside(c, r.point)), message: r.message}))).toEqual([{at: 3, message: HORIZONTAL_LINE_LEFT_MESSAGE}]);
  });

  it.each(WAYS)('it is refused when it can cut none of the panels it crosses (%s)', way => {
    const done = added(ownersPage(way), [PANEL[0], PANEL[2]], 1700);
    expect(done.plan).toBeNull();
    expect(done.message).toBe(HORIZONTAL_LINE_SIDES_MESSAGE);
  });
});

// ---- Two panels of this plugin's own lines side by side, the right one shorter ----------------------------------------

const SIZE = {width: 1404, height: 1872};
const TALL: Rect = {left: 100, top: 100, right: 676, bottom: 1700};
const SHORT: Rect = {left: 728, top: 900, right: 1304, bottom: 1700};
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
function twoPanels(planOn: (typeof WAYS)[number]): PlanPage {
  const lines = pageLinesFor(null, SIZE, [TALL, SHORT].flatMap(sidesOf).map((s, i) => element(i, s)), new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(60), planOn};
}
const centre = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});

describe('a moved line cuts only the panels it cut (TASK-0087)', () => {
  it.each(WAYS)('a line moved down beside a selected panel it did not cut does not start cutting it (%s)', way => {
    const plan = addLine(emptyPlan(twoPanels(way)), [centre(TALL), centre(SHORT)], {at: {x: 388, y: 500}, direction: 'stacked', options: {gaps: sameGaps(48), units: 576}, snap: false}).plan as Plan;
    const cuts = (p: Plan | null) => (p?.steps[0].changes[0] as {points: Point[]} | undefined)?.points.length;
    expect(cuts(plan)).toBe(1);
    const done = movedTo(plan, 1300);
    expect(done.message).toBe('');
    expect(cuts(done.plan)).toBe(1);
  });

  it.each(WAYS)('a line across both panels moved up out of the short one is refused: it would miss a panel it cuts (%s)', way => {
    const plan = addLine(emptyPlan(twoPanels(way)), [centre(TALL), centre(SHORT)], {at: {x: 388, y: 1300}, direction: 'stacked', options: {gaps: sameGaps(48), units: 576}, snap: false}).plan as Plan;
    expect((plan.steps[0].changes[0] as {points: Point[]}).points).toHaveLength(2);
    const done = movedTo(plan, 500);
    expect(done.plan).toBeNull();
    expect(done.message).toBe(MOVED_LINE_MISSED_MESSAGE);
  });
});
