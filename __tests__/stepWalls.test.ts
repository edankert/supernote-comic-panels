/**
 * The walls of a plan worked out from other walls (src/stepWalls.ts, TASK-0081). Painting strokes inside a box gives the
 * cells `applyPageStrokes` gives there, on random lines and white marks. Every walls a plan of lines, Grids and Layouts
 * works out from other walls is the same as the walls painted whole (`checkStepWalls`). And moving or removing the oldest
 * line of a plan of 15, or taking a press back, paints the walls of the whole page no time at all.
 */
import {paintStrokes, pageStrokeWalls, strokeBox, wallBuilds, type CellBox} from '../src/fastWalls';
import {WHITE_MARK_PAD_PX} from '../src/edits';
import type {Point} from '../src/geometry';
import {LINE_WIDTHS, tapTimeLine} from '../src/plan';
import {PEN_UNITS_PER_PX, applyPageStrokes, emptyGrid, type PageStroke} from '../src/pixels';
import {changeLine, heldLine, planWalls, pressWay, removeHeld, selectionAfter, workOutAll, type HeldRef, type Plan, type PlanOn, type Request} from '../src/requests';
import {checkStepWalls, stepWallsCounts, stepWallsPatched} from '../src/stepWalls';
import {cutFallbacks} from '../src/cutOutlines';
import {tapClock} from '../src/tapClock';
import {pageOn} from '../testing/bothWays';
import {checkSeed} from '../testing/randomPlans';
import {OPTIONS, drafts, pageElements, planOf, planPageOf} from '../testing/tapPage';

/** A random number generator that gives the same numbers on every run. */
function randomFrom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const SIZE = {width: 401, height: 523};
const lineWidths = LINE_WIDTHS.map(w => w.units / PEN_UNITS_PER_PX);
const WIDTHS = [undefined, ...lineWidths, ...lineWidths.map(w => w + 2 * WHITE_MARK_PAD_PX), 5.5, 13];

/** A random line or white mark: level, upright or slanted, some with ends off the page; now and then a freehand stroke. */
function strokeOf(rnd: () => number, order: number): PageStroke {
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const coord = (max: number) => (rnd() < 0.1 ? -40 + rnd() * 30 : rnd() < 0.1 ? max + rnd() * 40 : rnd() < 0.5 ? Math.round(rnd() * max) : rnd() * max);
  const a: Point = {x: coord(SIZE.width), y: coord(SIZE.height)};
  const kind = pick(['level', 'upright', 'slanted', 'freehand']);
  const points = kind === 'level' ? [a, {x: coord(SIZE.width), y: a.y}] : kind === 'upright' ? [a, {x: a.x, y: coord(SIZE.height)}] : [a, {x: coord(SIZE.width), y: coord(SIZE.height)}, ...(kind === 'freehand' ? [{x: coord(SIZE.width), y: coord(SIZE.height)}] : [])];
  return {points, white: rnd() < 0.35, order, straight: kind !== 'freehand', widthPx: pick(WIDTHS), layer: Math.floor(rnd() * 2)};
}

const firstDifference = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) {
    return 0;
  }
  // A plain loop: a call for each cell is slow over this many.
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return i;
    }
  }
  return -1;
};

describe('painting inside a box gives the cells of applyPageStrokes there', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    it(`seed ${seed}: 200 pages of up to 10 strokes, each painted again in random boxes`, () => {
      const rnd = randomFrom(seed);
      for (let page = 0; page < 200; page++) {
        const template = emptyGrid(SIZE);
        template.cells.forEach((_v, i) => (template.cells[i] = rnd() < 0.02 ? 1 : 0));
        const strokes = Array.from({length: 1 + Math.floor(rnd() * 10)}, (_x, i) => strokeOf(rnd, i));
        const whole = applyPageStrokes(template, strokes).walls;
        const ordered = [...strokes].sort((a, b) => (a.layer ?? 0) - (b.layer ?? 0) || a.order - b.order);
        // A box painted again on wrong cells must show: the cells start the opposite of the answer.
        const box: CellBox = {c0: Math.floor(rnd() * template.cols) - 5, r0: Math.floor(rnd() * template.rows) - 5, c1: 0, r1: 0};
        box.c1 = box.c0 + Math.floor(rnd() * 60);
        box.r1 = box.r0 + Math.floor(rnd() * 60);
        const grid = {...template, cells: whole.cells.map(v => 1 - v)};
        for (let r = Math.max(0, box.r0); r <= Math.min(template.rows - 1, box.r1); r++) {
          for (let c = Math.max(0, box.c0); c <= Math.min(template.cols - 1, box.c1); c++) {
            grid.cells[r * template.cols + c] = template.cells[r * template.cols + c];
          }
        }
        paintStrokes(grid, ordered, box);
        const want = new Uint8Array(whole.cells.length);
        for (let r = 0, i = 0; r < template.rows; r++) {
          for (let c = 0; c < template.cols; c++, i++) {
            want[i] = c >= box.c0 && c <= box.c1 && r >= box.r0 && r <= box.r1 ? whole.cells[i] : 1 - whole.cells[i];
          }
        }
        const at = firstDifference(grid.cells, want);
        expect([page, at]).toEqual([page, -1]);
      }
    });
  }

  it('a stroke changes no cell outside its box', () => {
    const rnd = randomFrom(9);
    for (let k = 0; k < 400; k++) {
      const s = strokeOf(rnd, 0);
      const template = emptyGrid(SIZE);
      const painted = pageStrokeWalls(template, [s]);
      const box = strokeBox(s, template.cell);
      const outside = painted.cells.findIndex((v, i) => {
        const c = i % template.cols;
        const r = Math.floor(i / template.cols);
        return v === 1 && (!box || c < box.c0 || c > box.c1 || r < box.r0 || r > box.r1);
      });
      expect(outside).toBe(-1);
    }
  });
});

/** The tap page of 10 panels and 400 pen strokes, with 15 lines planned on it. */
function longPlan(planOn: PlanOn): Plan {
  const page = pageOn(planPageOf(pageElements(10, 400)), planOn);
  const requests: Request[] = planOf(page, drafts(15)).steps.map(s => s.request);
  const plan = workOutAll(page, requests).plan as Plan;
  planWalls(plan);
  return plan;
}

const oldest = (plan: Plan): HeldRef => ({request: plan.steps[0].request.id, line: 0});

describe('a plan of lines, Grids and Layouts paints the whole page no time', () => {
  beforeAll(() => checkStepWalls(true));
  afterAll(() => checkStepWalls(false));

  it('working out 15 lines with walls made from the walls before paints only where the lines lie, and each walls is the walls painted whole', () => {
    // A line worked out on kept outlines (cutOutlines.ts) needs no walls; the others are made from the walls before.
    const before = stepWallsPatched();
    const outlined = cutFallbacks().outlines;
    const whole = stepWallsCounts().whole;
    longPlan('outlines');
    process.env.SHOW_COST && process.stderr.write(JSON.stringify({patched: stepWallsPatched() - before, outlines: cutFallbacks().outlines - outlined, whole: stepWallsCounts().whole - whole, fallbacks: cutFallbacks().cells}) + '\n');
    expect(stepWallsPatched() - before + cutFallbacks().outlines - outlined).toBeGreaterThan(15);
    expect(stepWallsCounts().whole - whole).toBe(0);
  });

  it('moving the oldest line works the later lines out again with no walls painted whole', () => {
    const plan = longPlan('outlines');
    const held = heldLine(plan, oldest(plan));
    if (!held) {
      throw new Error('no oldest line');
    }
    const [a, b] = held.ends;
    // checkStepWalls paints the walls whole to compare, so it is turned off while the paintings are counted.
    checkStepWalls(false);
    const builds = wallBuilds();
    const done = changeLine(plan, {line: oldest(plan), grip: 'middle', to: {x: (a.x + b.x) / 2 + 40, y: (a.y + b.y) / 2}, snap: false});
    expect(done.plan?.steps.length).toBe(plan.steps.length);
    planWalls(done.plan as Plan);
    expect(wallBuilds() - builds).toBe(0);
    checkStepWalls(true);
  });

  it('removing an older line, a Grid and taking a press back paint no walls whole either', () => {
    const plan = longPlan('outlines');
    checkStepWalls(false);
    const builds = wallBuilds();
    // The sixth line: no later line is planned in its pieces, so it can be taken away.
    const removed = removeHeld(plan, {request: plan.steps[5].request.id, line: 0}, OPTIONS);
    expect(removed.plan?.steps.length).toBe(plan.steps.length - 1);
    planWalls(removed.plan as Plan);
    const grid = pressWay(removed.plan as Plan, selectionAfter(removed.plan as Plan).slice(0, 1), {kind: 'grid', across: 2, down: 2}, OPTIONS);
    planWalls(grid.plan as Plan);
    // Taking a press back shows the plan before it, whose walls are kept.
    planWalls(plan);
    expect(wallBuilds() - builds).toBe(0);
    checkStepWalls(true);
  });

  it('on cells the same move paints the walls whole for every later line', () => {
    const plan = longPlan('cells');
    const held = heldLine(plan, oldest(plan)) as NonNullable<ReturnType<typeof heldLine>>;
    const [a, b] = held.ends;
    const builds = wallBuilds();
    changeLine(plan, {line: oldest(plan), grip: 'middle', to: {x: (a.x + b.x) / 2 + 40, y: (a.y + b.y) / 2}, snap: false});
    expect(wallBuilds() - builds).toBeGreaterThan(14);
  });

  it('random plans of every kind of request give the same walls when worked out from other walls', () => {
    for (const seed of [1000, 1001, 1002]) {
      expect(checkSeed(seed, ['cells', 'outlines'], {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'})).toBeNull();
    }
  });
});

describe('the device log counts the whole paintings of the walls', () => {
  it('names them when a tap painted the walls whole, and not otherwise', () => {
    const base = {kind: 'move a line', handler: 2, plan: 40, derived: 10, shown: 60, renders: 1, steps: 15};
    expect(tapTimeLine({...base, builds: 3})).toBe('CPTIME tap time: move a line, handler 2 ms, plan 40 ms, derived 10 ms, shown after 60 ms, 1 render, 15 steps worked out, 3 whole paintings of the walls');
    expect(tapTimeLine({...base, lineCells: 2})).toBe('CPTIME tap time: move a line, handler 2 ms, plan 40 ms, derived 10 ms, shown after 60 ms, 1 render, 15 steps worked out, 2 lines worked out on the cells');
    expect(tapTimeLine({...base, builds: 0})).toBe('CPTIME tap time: move a line, handler 2 ms, plan 40 ms, derived 10 ms, shown after 60 ms, 1 render, 15 steps worked out');
  });

  it('the clock of a tap counts the paintings the tap made', () => {
    let builds = 5;
    let t = 0;
    const lines: string[] = [];
    const clock = tapClock(() => t, l => lines.push(l), () => 0, () => builds);
    clock.begin('add a line');
    builds += 1;
    t = 9;
    clock.handled();
    clock.quiet(true);
    expect(lines).toEqual(['CPTIME tap time: add a line, handler 9 ms, plan 0 ms, derived 0 ms, shown after 9 ms, 0 renders, 0 steps worked out, 1 whole painting of the walls']);
  });
});
