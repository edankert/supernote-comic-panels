/**
 * How long each kind of tap on the working page takes with the real functions, on a page of 10 panels of this plugin and 400
 * of the user's pen strokes, with plans of 1, 5 and 15 requests (TASK-0076). Not part of `npm test`: run it with
 * `npm run speed`. Each tap starts on a plan worked out afresh, as after the press before it, so nothing kept from an earlier
 * run of the same tap helps it. The Supernote runs this code roughly 10 to 20 times slower than a Mac.
 *
 * The page plans on outlines, as the main page does (FEAT-0011); `SPEED_ON=cells npm run speed` times it on cells. On
 * outlines the plan before each tap has its outlines measured already, as after the press that made it, and a press
 * measures the outlines of its new plan after its render: the column "outlines" is that time (TASK-0080).
 */
import '../../testing/plainGrids';
import {plannedLines, removedPageLines, type SelectedPanel} from '../../src/edits';
import type {Point} from '../../src/geometry';
import {LINE_REACH_PX, pageLinesFor, wallsForTicks} from '../../src/plan';
import {
  addLine,
  addRequest,
  canMergeIn,
  changeLine,
  changeSetting,
  emptyPlan,
  heldLine,
  heldLineAt,
  keptSelection,
  outlinesKept,
  outlinesOf,
  pageIsNew,
  planChanges,
  pressWay,
  removeHeld,
  selectionAfter,
  selectionOf,
  settingsShown,
  tapIsKnown,
  toggleAt,
  waysOffered,
  waysShown,
  whyNoLineAt,
  whyNoSlant,
  workOutAll,
  type HeldRef,
  type Plan,
  type PlanOn,
  type PlanPage,
  type Request,
} from '../../src/requests';
import {pageOn} from '../../testing/bothWays';
import {LAYERS, MARGIN, OPTIONS, SIZE, TICKED, drafts, middleOf, pageElements, panelRects, planOf, planPageOf} from '../../testing/tapPage';

/** Milliseconds, to the microsecond. */
const now = () => Number(process.hrtime.bigint()) / 1e6;

/** What the main page works out in a render after a tap: the values the picture, the selection row and the column show. */
function derived(plan: Plan, points: Point[], line: HeldRef | null): void {
  pageIsNew(plan);
  const selected: SelectedPanel[] = selectionOf(plan, points).panels;
  if (selected.length >= 2) {
    canMergeIn(plan, selected);
  }
  plannedLines(planChanges(plan));
  removedPageLines(planChanges(plan));
  const held = line ? heldLine(plan, line) : null;
  if (held) {
    whyNoSlant(plan, held.ref);
  }
  if (points.length > 0) {
    waysOffered(plan, points);
  }
  waysShown(plan, points);
  settingsShown(plan, points, held?.ref ?? null, OPTIONS);
}

/** A tap on the picture as the main page answers it: a line under it, else the panel under it. */
function pictureTap(plan: Plan, points: Point[], t: Point): {points: Point[]; line: HeldRef | null} {
  tapIsKnown(plan, t, LINE_REACH_PX);
  const line = heldLineAt(plan, t, LINE_REACH_PX);
  if (line) {
    return {points, line: line.ref};
  }
  const r = toggleAt(plan, points, t);
  if (r.outcome !== 'added' && r.outcome !== 'removed') {
    whyNoLineAt(plan, t, LINE_REACH_PX);
  }
  return {points: r.points, line: null};
}

type Times = {handler: number; derived: number; outlines?: number};

const PLAN_ON: PlanOn = process.env.SPEED_ON === 'cells' ? 'cells' : 'outlines';
type Case = {name: string; tap: (plan: Plan) => {after: () => Times} | Times};

const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

/** Times one part of a tap. */
function timed<T>(run: () => T): [T, number] {
  const t0 = now();
  const out = run();
  return [out, now() - t0];
}

const ids = (plan: Plan) => plan.steps.map(s => s.request.id);
const lineRef = (plan: Plan, index: number): HeldRef => ({request: ids(plan)[index], line: 0});
/** A held line moved 40 px across itself by its middle grip. */
function moved(plan: Plan, ref: HeldRef) {
  const held = heldLine(plan, ref);
  if (!held) {
    throw new Error('no line');
  }
  const [a, b] = held.ends;
  const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
  const to = held.direction === 'sideBySide' ? {x: mid.x + 40, y: mid.y} : {x: mid.x, y: mid.y + 40};
  return {line: ref, grip: 'middle' as const, to, snap: false};
}
/** The gap between the first two panels, a quarter of the way down. */
const gapPoint = (): Point => {
  const [p, q] = panelRects(10);
  return {x: (p.right + q.left) / 2, y: p.top + (p.bottom - p.top) / 4};
};
/**
 * A press that changes the plan, as the main page runs it: the answer, then the render. The main page builds no walls of
 * its own: what the render asks builds them when the plan's last step was worked out on cells.
 */
function press(run: () => {plan: Plan | null; selection?: Point[]}, line: (p: Plan) => HeldRef | null = () => null): Times {
  const [done, handler] = timed(run);
  const [, d] = timed(() => done.plan && derived(done.plan, done.selection ?? (done.plan ? selectionAfter(done.plan) : []), line(done.plan)));
  // The main page measures the outlines after the render, unless the render needed them already.
  const [, m] = timed(() => done.plan && PLAN_ON === 'outlines' && !outlinesKept(done.plan) && outlinesOf(done.plan));
  return {handler, derived: d, outlines: m};
}

const CASES: Case[] = [
  {
    name: 'select a panel',
    tap: plan => {
      const t = middleOf(panelRects(10)[9]);
      const [r, handler] = timed(() => pictureTap(plan, [], {x: t.x + 200, y: t.y}));
      const [, d] = timed(() => derived(plan, r.points, r.line));
      return {handler, derived: d};
    },
  },
  {
    name: 'select a second panel',
    tap: plan => {
      const rects = panelRects(10);
      const first = {x: middleOf(rects[8]).x + 200, y: middleOf(rects[8]).y};
      derived(plan, [first], null);
      const [r, handler] = timed(() => pictureTap(plan, [first], {x: middleOf(rects[9]).x - 200, y: middleOf(rects[9]).y}));
      const [, d] = timed(() => derived(plan, r.points, r.line));
      return {handler, derived: d};
    },
  },
  {
    name: 'tap outside every panel',
    tap: plan => {
      const [r, handler] = timed(() => pictureTap(plan, [], {x: 60, y: 1280}));
      const [, d] = timed(() => derived(plan, r.points, r.line));
      return {handler, derived: d};
    },
  },
  {
    name: 'select a border of the page',
    tap: plan => {
      const [r, handler] = timed(() => pictureTap(plan, [], gapPoint()));
      if (!r.line || !('at' in r.line)) {
        throw new Error('no border held');
      }
      const [, d] = timed(() => derived(plan, r.points, r.line));
      return {handler, derived: d};
    },
  },
  {
    name: 'select the newest planned line',
    tap: plan => {
      const held = heldLine(plan, lineRef(plan, plan.steps.length - 1));
      const [a, b] = held!.ends;
      const [r, handler] = timed(() => pictureTap(plan, [], {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}));
      const [, d] = timed(() => derived(plan, r.points, r.line));
      return {handler, derived: d};
    },
  },
  {
    name: 'add a line',
    tap: plan => press(() => addLine(plan, [], {at: {x: middleOf(panelRects(10)[9]).x + 200, y: 2300}, direction: 'stacked', options: OPTIONS, snap: true})),
  },
  {
    name: 'move the newest line',
    tap: plan => {
      const ref = lineRef(plan, plan.steps.length - 1);
      derived(plan, [], ref);
      return press(() => {
        const done = changeLine(plan, moved(plan, ref));
        return {plan: done.plan, selection: done.plan ? keptSelection(plan, done.plan, []) : []};
      }, () => ref);
    },
  },
  {
    name: 'move the oldest line',
    tap: plan => {
      const ref = lineRef(plan, 0);
      derived(plan, [], ref);
      return press(() => {
        const done = changeLine(plan, moved(plan, ref));
        return {plan: done.plan, selection: done.plan ? keptSelection(plan, done.plan, []) : []};
      }, () => ref);
    },
  },
  {
    name: 'remove the oldest line',
    tap: plan => {
      const ref = lineRef(plan, 0);
      derived(plan, [], ref);
      return press(() => removeHeld(plan, ref, OPTIONS));
    },
  },
  {
    name: 'grid 2 by 2',
    tap: plan => {
      const at = selectionAfter(plan).slice(0, 1);
      derived(plan, at, null);
      return press(() => pressWay(plan, at, {kind: 'grid', across: 2, down: 2}, OPTIONS));
    },
  },
  {
    name: 'merge',
    tap: plan => {
      const two = selectionAfter(plan);
      derived(plan, two, null);
      return press(() => {
        const done = addRequest(plan, {kind: 'merge', options: OPTIONS, panels: two});
        return {plan: done.plan, selection: []};
      });
    },
  },
  {
    name: 'remove a panel',
    tap: plan => {
      const one = selectionAfter(plan).slice(0, 1);
      derived(plan, one, null);
      return press(() => {
        const done = addRequest(plan, {kind: 'remove', panels: one});
        return {plan: done.plan, selection: []};
      });
    },
  },
  {
    name: 'undo',
    tap: plan => {
      const points = selectionAfter(plan);
      derived(plan, points, null);
      const done = addRequest(plan, {kind: 'merge', options: OPTIONS, panels: points});
      if (done.plan) {
        derived(done.plan, [], null);
      }
      const [, d] = timed(() => derived(plan, points, null));
      return {handler: 0, derived: d};
    },
  },
  {
    name: 'border width, nothing selected',
    tap: plan => {
      derived(plan, [], null);
      return press(() => changeSetting(plan, [], null, {width: 960}, OPTIONS));
    },
  },
  {
    name: 'border colour, one panel selected',
    tap: plan => {
      const one = selectionAfter(plan).slice(0, 1);
      derived(plan, one, null);
      return press(() => changeSetting(plan, one, null, {colour: 157}, OPTIONS));
    },
  },
];

const SIZES = [1, 5, 15];
const ROUNDS = Number(process.env.SPEED_ROUNDS ?? 5);

describe('how long a tap takes (npm run speed)', () => {
  const elements = pageElements(10, 400);
  const page: PlanPage = pageOn(planPageOf(elements), PLAN_ON);
  const results: string[] = [];
  const line = (name: string, size: number | string, t: Times) =>
    results.push(
      [name.padEnd(36), String(size).padStart(3), t.handler.toFixed(1).padStart(8), t.derived.toFixed(1).padStart(8), (t.handler + t.derived).toFixed(1).padStart(8), (t.outlines ?? 0).toFixed(1).padStart(9)].join(' '),
    );

  afterAll(() => {
    process.stdout.write(['tap'.padEnd(36), 'req', ' handler', ' derived', '   total', ' outlines'].join(' ') + '  (ms, median of ' + ROUNDS + ', on ' + PLAN_ON + ')\n' + results.join('\n') + '\n');
  });

  it('opening the plugin', () => {
    const list: Times[] = [];
    for (let k = 0; k < ROUNDS; k++) {
      const [p, handler] = timed(() => {
        wallsForTicks(null, SIZE, elements, TICKED, LAYERS);
        const lines = pageLinesFor(null, SIZE, elements, TICKED, LAYERS);
        return pageOn({walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN}, PLAN_ON);
      });
      const [, d] = timed(() => derived(emptyPlan(p), [], null));
      list.push({handler, derived: d});
    }
    line('open (calculation only)', 0, {handler: median(list.map(t => t.handler)), derived: median(list.map(t => t.derived))});
  });

  it('a layout on a page with no panels', () => {
    const bare = pageOn(planPageOf(pageElements(0, 400)), PLAN_ON);
    const list: Times[] = [];
    for (let k = 0; k < ROUNDS; k++) {
      const plan = emptyPlan({...bare, walls: planPageOf(pageElements(0, 400)).walls});
      const centre = {x: SIZE.width / 2, y: SIZE.height / 2};
      derived(plan, [centre], null);
      list.push(press(() => pressWay(plan, [centre], {kind: 'layout', layout: 'rows3'}, OPTIONS)));
    }
    line('layout', 0, {handler: median(list.map(t => t.handler)), derived: median(list.map(t => t.derived))});
  });

  for (const size of SIZES) {
    const requests: Request[] = planOf(page, drafts(size)).steps.map(s => s.request);
    /** The plan as after the last press: worked out afresh, with the walls and the values of its render. */
    const fresh = (): Plan => {
      const plan = workOutAll(page, requests).plan as Plan;
      derived(plan, [], null);
      if (PLAN_ON === 'outlines') {
        outlinesOf(plan);
      }
      return plan;
    };
    for (const c of CASES) {
      it(c.name + ', ' + size + ' requests', () => {
        const list: Times[] = [];
        for (let k = 0; k < ROUNDS; k++) {
          const t = c.tap(fresh());
          list.push('after' in t ? t.after() : t);
        }
        line(c.name, size, {handler: median(list.map(t => t.handler)), derived: median(list.map(t => t.derived)), outlines: median(list.map(t => t.outlines ?? 0))});
      });
    }
  }
});
