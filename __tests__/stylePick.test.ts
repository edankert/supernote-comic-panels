/**
 * A pick of Border width or Border colour changes the sides it is about and nothing else (TASK-0088). The owner's session on
 * version 0.0.20 is rebuilt: seven cuts on a new page, one panel selected, a width of 10 px picked. Before this task the
 * pick changed the width kept with each cut along the panel, and with it every panel those cuts made. Every case runs on
 * cells and on outlines, and the two must give the same plan.
 */
import {plannedLines, type PlannedLine} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {sameGaps} from '../src/layouts';
import {SHARED_SIDE_STYLE_MESSAGE} from '../src/plan';
import {addRequest, changeRequest, changeSetting, emptyPlan, heldLines, planChanges, removeRequest, settingsShown, stepsWorkedOut, type Plan, type RequestBody, type RequestDraft} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, planPageOf} from '../testing/tapPage';

const WAYS = ['cells', 'outlines'] as const;
const upright = (x: number): RequestBody => ({kind: 'line', line: {a: {x, y: 0}, b: {x, y: 2560}, direction: 'sideBySide'}, options: OPTIONS});
const level = (y: number): RequestBody => ({kind: 'line', line: {a: {x: 0, y}, b: {x: 1920, y}, direction: 'stacked'}, options: OPTIONS});

/**
 * The seven cuts of the session, in the order of the tablet's log: the upright at 1339, the line slanted at 45 degrees
 * across both halves, the upright at 765 in the two left pieces, then the level lines at 2197, 1022, 453 and 1754.
 */
const SESSION: RequestDraft[] = [
  {...upright(1339), panels: [{x: 900, y: 1200}]},
  {kind: 'line', line: {a: {x: 120, y: 1998}, b: {x: 1800, y: 318}, direction: 'stacked'}, options: OPTIONS, panels: [{x: 400, y: 600}, {x: 1600, y: 1500}]},
  {...upright(765), panels: [{x: 400, y: 600}, {x: 400, y: 2300}]},
  {...level(2197), panels: [{x: 400, y: 2300}, {x: 1000, y: 2300}, {x: 1600, y: 2300}]},
  {...level(1022), panels: [{x: 400, y: 500}, {x: 1600, y: 1500}]},
  {...level(453), panels: [{x: 1000, y: 300}]},
  {...level(1754), panels: [{x: 1000, y: 1900}]},
];
/** The panel the owner selected: the middle panel of the right column. */
const SELECTED: Point = {x: 1579, y: 1679};
const SELECTED_FRAME: Rect = {left: 1363, top: 1046, right: 1800, bottom: 2173};

function done<T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
}
const planOf = (way: (typeof WAYS)[number], drafts: RequestDraft[]): Plan => drafts.reduce((plan, d) => done(addRequest(plan, d)).plan, emptyPlan(pageOn(planPageOf([]), way)));
const blacks = (plan: Plan): PlannedLine[] => plannedLines(planChanges(plan)).filter(l => !l.white);
const keyOf = (l: PlannedLine) => `(${l.a.x},${l.a.y})-(${l.b.x},${l.b.y})`;
const keysAt = (plan: Plan, px: number) => blacks(plan).filter(l => l.widthPx === px).map(keyOf).sort();
/** True when a line lies along one side of a rectangle, its middle within 6 px of the side. */
function onFrame(l: PlannedLine, r: Rect): boolean {
  const m = {x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2};
  const near = (p: number, q: number) => Math.abs(p - q) <= 6;
  const within = (v: number, lo: number, hi: number) => v >= lo - 6 && v <= hi + 6;
  return ((near(m.x, r.left) || near(m.x, r.right)) && within(m.y, r.top, r.bottom)) || ((near(m.y, r.top) || near(m.y, r.bottom)) && within(m.x, r.left, r.right));
}

describe('a Border width pick on one panel after seven cuts (TASK-0088, the owner on 0.0.20)', () => {
  const plans = WAYS.map(way => planOf(way, SESSION));

  it('the seven cuts give the 52 lines of the plan the tablet drew, all 6 px', () => {
    for (const plan of plans) {
      expect(blacks(plan)).toHaveLength(52);
      expect(keysAt(plan, 6)).toHaveLength(52);
    }
    expect(planChanges(plans[1])).toEqual(planChanges(plans[0]));
  });

  it.each(WAYS.map((way, i) => [way, i] as const))('on %s: the four sides of the selected panel change, and nothing else', (_way, i) => {
    const plan = plans[i];
    const worked = stepsWorkedOut();
    const pick = done(changeSetting(plan, [SELECTED], null, {width: 960}, OPTIONS));
    // One new step at the end, worked out alone; the seven cuts are the same steps as before.
    expect(stepsWorkedOut() - worked).toBe(1);
    expect(pick.from).toBe(8);
    expect(pick.plan.steps).toHaveLength(8);
    expect(pick.plan.steps.slice(0, 7)).toEqual(plan.steps);
    expect(pick.plan.steps[7].request).toMatchObject({kind: 'style', style: {units: 960, penColor: 0}});
    const wide = blacks(pick.plan).filter(l => l.widthPx === 10);
    expect(wide).toHaveLength(4);
    expect(wide.every(l => onFrame(l, SELECTED_FRAME))).toBe(true);
    // The other 48 sides are the lines they were.
    const others = blacks(plan).filter(l => !onFrame(l, SELECTED_FRAME)).map(keyOf).sort();
    expect(others).toHaveLength(48);
    expect(keysAt(pick.plan, 6)).toEqual(others);
    expect(pick.selection).toEqual([SELECTED]);
    expect(settingsShown(pick.plan, pick.selection, null, OPTIONS)).toMatchObject({width: 960, colour: 0});
  });

  it('both ways give the same plan for the pick', () => {
    const [cells, outlines] = plans.map(p => done(changeSetting(p, [SELECTED], null, {width: 960}, OPTIONS)).plan);
    expect(planChanges(outlines)).toEqual(planChanges(cells));
  });

  it.each(WAYS.map((way, i) => [way, i] as const))('on %s: a held line changes the two borders of its gap, and nothing else its request drew', (_way, i) => {
    const plan = plans[i];
    const held = heldLines(plan).find(l => l.ref.request === 5);
    expect(held).toBeDefined();
    const pick = done(changeSetting(plan, [], held?.ref ?? null, {width: 960}, OPTIONS));
    expect(pick.plan.steps).toHaveLength(8);
    expect(pick.plan.steps.slice(0, 7)).toEqual(plan.steps);
    const wide = blacks(pick.plan).filter(l => l.widthPx === 10);
    // The level line at 1022 cut the left column and the right column: its borders at 998 and 1046 in each.
    expect(wide.map(l => [Math.min(l.a.x, l.b.x) < 765 ? 'left' : 'right', l.a.y, l.b.y]).sort()).toEqual([
      ['left', 1046, 1046],
      ['left', 998, 998],
      ['right', 1046, 1046],
      ['right', 998, 998],
    ]);
    expect(keysAt(pick.plan, 6)).toHaveLength(48);
    expect(settingsShown(pick.plan, [], held?.ref ?? null, OPTIONS)).toMatchObject({width: 960});
  });

  it.each(WAYS.map((way, i) => [way, i] as const))('on %s: with nothing selected every planned line changes, as before', (_way, i) => {
    const pick = done(changeSetting(plans[i], [], null, {width: 960}, OPTIONS));
    expect(keysAt(pick.plan, 10)).toHaveLength(52);
  });

  it.each(WAYS.map((way, i) => [way, i] as const))('on %s: an earlier cut moved after the pick, the pick still changes the sides of its panel', (_way, i) => {
    const pick = done(changeSetting(plans[i], [SELECTED], null, {width: 960}, OPTIONS));
    const moved = done(changeRequest(pick.plan, 5, level(1072)));
    const wide = blacks(moved.plan).filter(l => l.widthPx === 10);
    expect(wide).toHaveLength(4);
    expect(wide.every(l => onFrame(l, {...SELECTED_FRAME, top: 1096}))).toBe(true);
    expect(keysAt(moved.plan, 6)).toHaveLength(48);
  });
});

describe('a pick on panels that share a side or lose a panel (TASK-0088)', () => {
  const noGap = {...OPTIONS, gaps: sameGaps(0)};

  it.each(WAYS)('on %s: a side shared with no gap is one line: it changes, and the message says so', way => {
    const plan = planOf(way, [{...level(1280), options: noGap, panels: [{x: 900, y: 600}]} as RequestDraft]);
    const pick = done(changeSetting(plan, [{x: 900, y: 600}], null, {width: 960}, OPTIONS));
    expect(pick.message).toContain(SHARED_SIDE_STYLE_MESSAGE);
    const wide = blacks(pick.plan).filter(l => l.widthPx === 10);
    expect(wide.every(l => onFrame(l, {left: 120, top: 120, right: 1800, bottom: 1280}))).toBe(true);
    expect(wide).toHaveLength(4);
    // The lower panel keeps its other three sides.
    expect(blacks(pick.plan).filter(l => l.widthPx === 6 && onFrame(l, {left: 120, top: 1280, right: 1800, bottom: 2440}))).toHaveLength(3);
  });

  it.each(WAYS)('on %s: a cut the pick needs cannot be taken out', way => {
    const plan = planOf(way, [{...upright(960), panels: [{x: 900, y: 600}]}]);
    const pick = done(changeSetting(plan, [{x: 1400, y: 600}], null, {width: 960}, OPTIONS));
    expect(removeRequest(pick.plan, 1).plan).toBeNull();
  });
});
