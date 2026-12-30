/**
 * What a press on the owner's page (a template with a slanted cut) may work out, counted and not timed (TASK-0085): a press reads
 * no region's cells one by one, builds no walls, works out no line on the cells, and measures at most a few panels. The
 * tablet has no JIT, so a clock on the Mac says little; these counts fail when the work comes back, whatever the clock says.
 */
import {cutFallbacks, measureCounts} from '../src/cutOutlines';
import {wallBuilds} from '../src/fastWalls';
import {runCounts} from '../src/regionRuns';
import {addLine, addRequest, changeLine, emptyPlan, heldLine, measureOneMore, outlinesOf, selectionAfter, borderOffDraft, borderOffShown, selectionOf, type LineRef, type Plan} from '../src/requests';
import * as shapes from '../src/shapes';
import {outlineCounts, wallsAfterPress} from '../src/shapes';
import {spotMeasures} from '../src/spots';
import {OPTIONS, SLANTED_PANELS, templatePage} from '../testing/templatePage';

/** The counters that grow with the work. */
function counts() {
  const m = measureCounts();
  return {regionsRead: runCounts().regions, wallsBuilt: wallBuilds(), wallsAfter: wallsAfterPress().built, onCells: cutFallbacks().total, linesOnCells: outlineCounts().onCells, pieces: m.pieces, again: m.again};
}
/**
 * What the main page works out after a press shows: the outlines, then, while it waits for a tap, the sides of the panels
 * no tap asked about (TASK-0085, twelfth round).
 */
function afterShown(plan: Plan): void {
  outlinesOf(plan);
  while (measureOneMore(plan)) {
    // one panel at a time
  }
}

/** What `press` added to the counters. */
function workOf<T>(press: () => T): {value: T; work: ReturnType<typeof counts>} {
  const before = counts();
  const value = press();
  const after = counts();
  const work = Object.fromEntries(Object.entries(after).map(([k, v]) => [k, v - before[k as keyof typeof before]])) as ReturnType<typeof counts>;
  return {value, work};
}

describe("the work of a press on the owner's page (TASK-0085)", () => {
  it('a line and its moves read no cells, build no walls and measure only the new pieces and the panels they change', () => {
    const plan0 = emptyPlan(templatePage('slanted'));
    // The outlines of the page are worked out once it opens, after it shows.
    afterShown(plan0);
    const first = workOf(() => addLine(plan0, [{x: 743, y: 958}], {at: {x: 743, y: 958}, direction: 'stacked', options: OPTIONS, snap: true}));
    expect(first.value.plan).not.toBeNull();
    const plan1 = first.value.plan as Plan;
    afterShown(plan1);
    const ref = first.value.line as LineRef;
    const moveBy = (plan: Plan, dy: number) => {
      const [a, b] = heldLine(plan, ref)!.ends;
      return changeLine(plan, {line: ref, grip: 'middle', to: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + dy}, snap: true});
    };
    const move = workOf(() => moveBy(plan1, 40));
    expect(move.value.plan).not.toBeNull();
    afterShown(move.value.plan!);
    const again = workOf(() => moveBy(move.value.plan!, -60));
    expect(again.value.plan).not.toBeNull();
    for (const {work} of [first, move, again]) {
      // The cut panel has two new pieces, measured on the walls; the panels beside it keep their facts.
      expect(work).toEqual({regionsRead: 0, wallsBuilt: 0, wallsAfter: 0, onCells: 0, linesOnCells: 0, pieces: 2, again: 0});
    }
  });

  it('Border off measures no panel again on the walls to find the spot it leaves (TASK-0108)', () => {
    const plan0 = emptyPlan(templatePage('slanted'));
    afterShown(plan0);
    const corners = SLANTED_PANELS[4];
    const at = {x: corners.reduce((s, c) => s + c.x, 0) / 4, y: corners.reduce((s, c) => s + c.y, 0) / 4};
    const spy = jest.spyOn(shapes, 'measureOutlines');
    const before = outlineCounts().measured;
    const step = addRequest(plan0, {kind: 'remove', panels: [at]});
    const points = selectionAfter(step.plan!);
    // The render after the press asks for the same spot.
    expect(selectionOf(step.plan!, points).panels.map(s => !!s.spot)).toEqual([true]);
    expect(spy).not.toHaveBeenCalled();
    // The sides of the panels the spot keeps away from, each once.
    expect(outlineCounts().measured - before).toBeLessThanOrEqual(4);
    spy.mockRestore();
  });

  it('Border off reads nothing for a whole panel, and off, on and off again fills only the panel changed (TASK-0119)', () => {
    const plan0 = emptyPlan(templatePage('slanted'));
    afterShown(plan0);
    const corners = SLANTED_PANELS[4];
    const at = {x: corners.reduce((s, c) => s + c.x, 0) / 4, y: corners.reduce((s, c) => s + c.y, 0) / 4};
    const spots = spotMeasures();
    const shownFor = (plan: Plan) => borderOffShown(selectionOf(plan, [at]).panels);
    // A closed panel: the button is read from the kept panels, with no cells and no walls.
    const first = workOf(() => shownFor(plan0));
    expect(first.work).toEqual({regionsRead: 0, wallsBuilt: 0, wallsAfter: 0, onCells: 0, linesOnCells: 0, pieces: 0, again: 0});
    let plan = plan0;
    for (let i = 0; i < 3; i++) {
      const before = outlineCounts().measured;
      plan = addRequest(plan, borderOffDraft(selectionOf(plan, [at]).panels, OPTIONS) ?? {kind: 'remove', panels: [at]}).plan!;
      shownFor(plan);
      expect(outlineCounts().measured - before).toBeLessThanOrEqual(4);
    }
    expect(plan.steps).toHaveLength(3);
    // The kept shape needs no spot rule.
    expect(spotMeasures() - spots).toBe(0);
  });
});
