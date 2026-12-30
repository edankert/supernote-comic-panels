/**
 * The kept outlines of a plan's panels (FEAT-0011, TASK-0080, src/shapes.ts): each panel's sides are measured once for a
 * plan, panels that a press did not come near are carried over to the next plan, and a question the outlines cannot
 * answer goes to the cells and is counted. The answers of a tap on outlines are compared with those on cells in
 * `planBothWays.test.ts` and `randomPlans.test.ts`; `shapesCarried.test.ts` measures the carried panels of random plans again.
 */
import {measureSides, type PanelSides, type SelectedPanel} from '../src/edits';
import {findPanel} from '../src/openSpaces';
import {checkCarried, keptFinder, keptPanels, keptSides, outlineCounts} from '../src/shapes';
import {LINE_REACH_PX, outlinesLine, tapTimeLine, whileWaitingLine} from '../src/plan';
import {tapClock} from '../src/tapClock';
import * as pixels from '../src/pixels';
import {emptyPlan, heldLineAt, outlinesOf, outlinesKept, planWalls, toggleAt, whyNoLineAt, type Plan} from '../src/requests';
import {firstDifference, pageOn} from '../testing/bothWays';
import {drafts, middleOf, pageElements, panelRects, planOf, planPageOf} from '../testing/tapPage';

const compare = (kept: PanelSides, fresh: PanelSides) => firstDifference(kept, fresh, 'sides');

beforeAll(() => checkCarried(compare));
afterAll(() => checkCarried(null));

const page = pageOn(planPageOf(pageElements(10, 400)), 'outlines');

/** The panel the finder gives at a point of the plan's walls. */
function panelAt(plan: Plan, p: {x: number; y: number}): SelectedPanel {
  const found = findPanel(planWalls(plan), p);
  if (found.kind !== 'panel') {
    throw new Error('no panel at ' + JSON.stringify(p));
  }
  return {point: p, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false};
}

describe('the outlines of a plan', () => {
  it('keep every panel of the page, with the sides measured on the cells', () => {
    const plan = planOf(page, drafts(5));
    expect(outlinesKept(plan)).toBe(false);
    const o = outlinesOf(plan);
    expect(outlinesKept(plan)).toBe(true);
    expect(outlinesOf(plan)).toBe(o);
    // Ten panels, the first five cut in two.
    expect(o.kept.size).toBe(15);
    const sides = keptSides(o);
    for (const r of panelRects(10)) {
      const panel = panelAt(plan, {x: r.left + 30, y: r.top + 30});
      expect(firstDifference(sides(panel), measureSides(planWalls(plan), panel, o.ctx))).toBeNull();
    }
  });

  it('carry over the panels a press did not come near, and measure the others again', () => {
    const before = planOf(page, drafts(14));
    // The sides of each panel are measured when asked for (TASK-0085, twelfth round): here all of them are asked for.
    keptPanels(outlinesOf(before)).forEach(k => k.sides);
    const counts = outlineCounts();
    // The 15th press cuts the left half of the fifth panel; the panels far from it carry over.
    const after = planOf(page, drafts(15));
    keptPanels(outlinesOf(after)).forEach(k => k.sides);
    const now = outlineCounts();
    expect(now.carried - counts.carried).toBeGreaterThanOrEqual(10);
    expect(now.measured - counts.measured).toBeGreaterThanOrEqual(2);
    expect(now.measured - counts.measured).toBeLessThanOrEqual(8);
  });

  it('send a panel asked about from a point outside its cells to the cells, and count it', () => {
    const plan = planOf(page, drafts(1));
    const o = outlinesOf(plan);
    const r = panelRects(10)[9];
    const inside = panelAt(plan, middleOf(r));
    const outside = {...inside, point: {x: r.left - 200, y: r.top - 200}};
    const counted = outlineCounts().onCells;
    expect(firstDifference(keptSides(o)(outside), measureSides(planWalls(plan), outside, o.ctx))).toBeNull();
    expect(outlineCounts().onCells).toBe(counted + 1);
    keptSides(o)(inside);
    expect(outlineCounts().onCells).toBe(counted + 1);
  });

  it('answer a tap on a panel and on a border with no flood fill and no new grid of cells, once they are kept', () => {
    const plan = planOf(page, drafts(5));
    outlinesOf(plan);
    const fills = jest.spyOn(pixels, 'floodFill');
    const grids = jest.spyOn(pixels, 'emptyGrid');
    const counted = outlineCounts().onCells;
    try {
      expect(toggleAt(plan, [], middleOf(panelRects(10)[9])).outcome).toBe('added');
      const [p, q] = panelRects(10);
      const gap = {x: (p.right + q.left) / 2, y: p.top + (p.bottom - p.top) / 4};
      expect(heldLineAt(plan, gap, LINE_REACH_PX)).not.toBeNull();
      expect(whyNoLineAt(plan, gap, LINE_REACH_PX)).toBe('');
      expect(fills).not.toHaveBeenCalled();
      expect(grids).not.toHaveBeenCalled();
      expect(outlineCounts().onCells).toBe(counted);
    } finally {
      fills.mockRestore();
      grids.mockRestore();
    }
  });

  it('answer a tap on a border line with the panel the cells give, and count it only when the outlines cannot tell', () => {
    const plan = planOf(page, drafts(1));
    const o = outlinesOf(plan);
    const walls = planWalls(plan);
    const r = panelRects(10)[9];
    // The first wall cell on the row through the middle of the panel, from where the cells find a panel.
    const y = middleOf(r).y;
    const row = Math.floor(y / walls.cell);
    let onBorder = {x: -1, y};
    for (let col = Math.floor(r.left / walls.cell) - 12; col < walls.cols && onBorder.x < 0; col++) {
      const p = {x: (col + 0.5) * walls.cell, y};
      if (col >= 0 && walls.cells[row * walls.cols + col] !== 0 && findPanel(walls, p).kind === 'panel') {
        onBorder = p;
      }
    }
    expect(onBorder.x).toBeGreaterThanOrEqual(0);
    const counted = outlineCounts().onCells;
    const kept = keptFinder(o)(onBorder);
    const cells = findPanel(walls, onBorder);
    expect(kept.kind).toBe('panel');
    expect(firstDifference(kept, cells)).toBeNull();
    const panel = kept.kind === 'panel' ? [...o.kept.values()].find(k => k.found === kept) : undefined;
    expect(outlineCounts().onCells).toBe(counted + (panel?.oneSpace ? 0 : 1));
  });

  it('keep no panel on a new page', () => {
    const blank = pageOn(planPageOf(pageElements(0, 0)), 'outlines');
    expect(outlinesOf(emptyPlan(blank)).kept.size).toBe(0);
  });
});

describe('the device log', () => {
  it('a tap line names the panels looked up on the cells only when there are some', () => {
    const t = {kind: 'select a panel', handler: 1, plan: 0, derived: 3, shown: 9, renders: 1, steps: 0};
    expect(tapTimeLine(t)).toBe('CPTIME tap time: select a panel, handler 1 ms, plan 0 ms, derived 3 ms, shown after 9 ms, 1 render, 0 steps worked out');
    expect(tapTimeLine({...t, onCells: 0})).toBe(tapTimeLine(t));
    expect(tapTimeLine({...t, onCells: 2})).toBe('CPTIME tap time: select a panel, handler 1 ms, plan 0 ms, derived 3 ms, shown after 9 ms, 1 render, 0 steps worked out, 2 panels looked up on the cells');
  });

  it('the clock counts the lookups on the cells made during its tap', () => {
    let count = 5;
    const lines: string[] = [];
    const clock = tapClock(() => 0, l => lines.push(l), () => count);
    clock.begin('select a border');
    count += 1;
    clock.handled();
    clock.quiet(true);
    expect(lines).toEqual(['CPTIME tap time: select a border, handler 0 ms, plan 0 ms, derived 0 ms, shown after 0 ms, 0 renders, 0 steps worked out, 1 panel looked up on the cells']);
  });

  it('the line after a press names the panels measured and carried over', () => {
    expect(outlinesLine(2, 8, 30.4)).toBe('CPTIME outlines: 2 panels measured, 8 carried over, 30 ms');
  });

  it('the line of the panels measured while the page waited names how many, the time and the longest', () => {
    expect(whileWaitingLine(6, 120.4, 30.6)).toBe('CPTIME while waiting: 6 panels measured, 120 ms, the longest 31 ms');
    expect(whileWaitingLine(1, 9, 9)).toBe('CPTIME while waiting: 1 panel measured, 9 ms, the longest 9 ms');
  });
});
