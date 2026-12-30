/**
 * The spaces that reach every edge of the page are remembered per set of walls (openSpaces.ts, TASK-0076). A remembered
 * answer is never used for other walls, and over a run of taps, changes and Undo the answers are the same as the panel
 * finder's own answers on fresh walls.
 */
import {roundIsKnown} from '../src/edits';
import type {Point} from '../src/geometry';
import {answerIsKnown, findPanel} from '../src/openSpaces';
import {findPanel as finderOnly, type PanelFind} from '../src/panels';
import {LINE_REACH_PX} from '../src/plan';
import {emptyGrid, type CellGrid} from '../src/pixels';
import {addRequest, changeLine, heldLine, planWalls, removeHeld, type HeldRef, type Plan} from '../src/requests';
import {OPTIONS, drafts, pageElements, panelRects, planOf, planPageOf} from '../testing/tapPage';

/** A page of 100 by 100 px with one closed box of walls from 20 to 80 px. */
function boxWalls(closed: boolean): CellGrid {
  const g = emptyGrid({width: 100, height: 100});
  for (let i = 5; i <= 20; i++) {
    const set = (c: number, r: number) => (g.cells[r * g.cols + c] = 1);
    set(i, 5);
    set(i, 20);
    set(5, i);
    if (closed || i < 10) {
      set(20, i);
    }
  }
  return g;
}

/** The same cells in a new grid, so no answer kept for the old one counts. */
const fresh = (g: CellGrid): CellGrid => ({...g, cells: new Uint8Array(g.cells)});

/** Whether two answers agree: the reason for no panel, or the panel's cells, one by one. */
function sameAnswer(a: PanelFind, b: PanelFind): boolean {
  if (a.kind === 'none' || b.kind === 'none') {
    return a.kind === 'none' && b.kind === 'none' && a.reason === b.reason;
  }
  const [p, q] = [a.region.cells, b.region.cells];
  if (p.length !== q.length) {
    return false;
  }
  for (let i = 0; i < p.length; i++) {
    if (p[i] !== q[i]) {
      return false;
    }
  }
  return true;
}

describe('a space that reaches every edge of the page is remembered for its walls only', () => {
  it('a point in the open box is answered "whole-page", and then known', () => {
    const open = boxWalls(false);
    const inBox = {x: 50, y: 50};
    expect(answerIsKnown(open, inBox)).toBe(false);
    expect(findPanel(open, inBox)).toEqual({kind: 'none', reason: 'whole-page'});
    expect(answerIsKnown(open, inBox)).toBe(true);
    expect(answerIsKnown(open, {x: 2, y: 2})).toBe(true);
    expect(findPanel(open, {x: 2, y: 2})).toEqual({kind: 'none', reason: 'whole-page'});
  });

  it('other walls, even with the same cells, start with nothing remembered', () => {
    const open = boxWalls(false);
    findPanel(open, {x: 50, y: 50});
    const closed = boxWalls(true);
    expect(answerIsKnown(closed, {x: 50, y: 50})).toBe(false);
    expect(findPanel(closed, {x: 50, y: 50}).kind).toBe('panel');
    expect(answerIsKnown(fresh(open), {x: 50, y: 50})).toBe(false);
  });

  it('a tap on a wall cell is asked of the finder again, as its nearest empty cell may lie elsewhere', () => {
    const open = boxWalls(false);
    findPanel(open, {x: 2, y: 2});
    expect(answerIsKnown(open, {x: 22, y: 50})).toBe(false);
  });

  it('a point off the page is answered as the finder answers it', () => {
    const open = boxWalls(false);
    findPanel(open, {x: 2, y: 2});
    expect(findPanel(open, {x: -5, y: 50})).toEqual({kind: 'none', reason: 'off-page'});
    expect(answerIsKnown(open, {x: -5, y: 50})).toBe(false);
  });
});

describe('over taps, changes and Undo the answers equal the finder on fresh walls', () => {
  const page = planPageOf(pageElements(10, 40));
  const probes: Point[] = [];
  for (let y = 10; y < page.size.height; y += 320) {
    for (let x = 10; x < page.size.width; x += 320) {
      probes.push({x, y});
    }
  }
  const rects = panelRects(10);
  const gap: Point = {x: (rects[0].right + rects[1].left) / 2, y: rects[0].top + (rects[0].bottom - rects[0].top) / 4};
  const margin: Point = {x: 60, y: 1280};

  /** Every probe answered twice with the remembered spaces, and once by the finder alone on a copy of the walls. */
  const check = (plan: Plan) => {
    const walls = planWalls(plan);
    const copy = fresh(walls);
    for (const p of [margin, gap, ...probes]) {
      const first = findPanel(walls, p);
      const again = findPanel(walls, p);
      const truth = finderOnly(copy, p);
      if (!sameAnswer(first, truth) || !sameAnswer(again, truth)) {
        throw new Error(`answers differ at ${p.x},${p.y}`);
      }
    }
    // A tap that needs a search before is still told so: the known answers are only those found.
    expect(roundIsKnown(fresh(walls), margin, LINE_REACH_PX)).toBe(false);
    expect(roundIsKnown(walls, margin, LINE_REACH_PX)).toBe(true);
  };

  it('plans of 0, 1, 5 and 15 requests, a moved line, a removed line, and the plans Undo goes back to', () => {
    const list = drafts(15);
    const plans: Plan[] = [];
    let plan = planOf(page, []);
    plans.push(plan);
    for (const d of list) {
      plan = addRequest(plan, d).plan!;
      plans.push(plan);
    }
    const ref: HeldRef = {request: plan.steps[0].request.id, line: 0};
    const held = heldLine(plan, ref)!;
    const mid = {x: (held.ends[0].x + held.ends[1].x) / 2 + 40, y: (held.ends[0].y + held.ends[1].y) / 2};
    const moved = changeLine(plan, {line: ref, grip: 'middle', to: mid, snap: false}).plan!;
    const removed = removeHeld(moved, {request: moved.steps[14].request.id, line: 0}, OPTIONS).plan!;
    for (const p of [plans[0], plans[1], plans[5], plans[15], moved, removed, moved, plans[15], plans[5], plans[1], plans[0]]) {
      check(p);
    }
  });
});
