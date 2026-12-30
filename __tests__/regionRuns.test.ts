/**
 * A panel's region read row by row as runs (TASK-0085): the runs answer what a walk cell by cell answers, a region marked as
 * one box gives the runs of its cells, and the presses on a page like the owner's read each region once, not once per question.
 */
import {addLine, emptyPlan, outlinesOf, selectionOf, toggleAt, waysOffered} from '../src/requests';
import {columnEnds, countOnRow, endOnRow, markBox, runCounts, runsOf} from '../src/regionRuns';
import type {CellGrid} from '../src/pixels';
import {OPTIONS, templatePage} from '../testing/templatePage';
import {afterLine, tapTimeLine} from '../src/plan';
import {reportPartsTo, tapClock, timePart} from '../src/tapClock';

/** A region of random blobs, made from a fixed seed. */
function randomRegion(seed: number, cols = 37, rows = 23): CellGrid {
  let s = seed;
  const next = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const cells = new Uint8Array(cols * rows);
  for (let k = 0; k < 6; k++) {
    const [c0, r0] = [Math.floor(next() * cols), Math.floor(next() * rows)];
    const [w, h] = [1 + Math.floor(next() * cols), 1 + Math.floor(next() * rows)];
    for (let r = r0; r < Math.min(rows, r0 + h); r++) {
      cells.fill(1, r * cols + c0, r * cols + Math.min(cols, c0 + w));
    }
  }
  return {cols, rows, cell: 4, cells};
}

const at = (g: CellGrid, c: number, r: number) => g.cells[r * g.cols + c] === 1;

describe('the runs of a region', () => {
  it('count and end each row as a walk cell by cell does', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = randomRegion(seed);
      const rr = runsOf(g);
      for (let r = 0; r < g.rows; r++) {
        for (const [c0, c1] of [[0, g.cols - 1], [3, 20], [10, 10], [30, 36]]) {
          const on = Array.from({length: c1 - c0 + 1}, (_x, i) => c0 + i).filter(c => at(g, c, r));
          expect(countOnRow(rr, r, c0, c1)).toBe(on.length);
          expect(endOnRow(rr, r, c0, c1, false)).toBe(on.length ? on[0] : -1);
          expect(endOnRow(rr, r, c0, c1, true)).toBe(on.length ? on[on.length - 1] : -1);
        }
      }
    }
  });

  it("find each column's first cell from the top and from the bottom as a walk does", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = randomRegion(seed);
      const rr = runsOf(g);
      const [c0, c1, r0, r1] = [2, 33, 1, 20];
      for (const fromBottom of [false, true]) {
        const ends = columnEnds(rr, c0, c1, r0, r1, fromBottom);
        for (let c = c0; c <= c1; c++) {
          const rows = Array.from({length: r1 - r0 + 1}, (_x, i) => r0 + i).filter(r => at(g, c, r));
          expect(ends[c - c0]).toBe(rows.length ? (fromBottom ? rows[rows.length - 1] : rows[0]) : -1);
        }
      }
    }
  });

  it('of a region marked as one box are the runs of its cells, and its cells are not read', () => {
    const [cols, rows] = [30, 20];
    const cells = new Uint8Array(cols * rows);
    for (let r = 4; r <= 15; r++) {
      cells.fill(1, r * cols + 6, r * cols + 22);
    }
    let reads = 0;
    const boxed = {cols, rows, cell: 4} as CellGrid;
    Object.defineProperty(boxed, 'cells', {
      get: () => {
        reads++;
        return cells;
      },
    });
    markBox(boxed, {c0: 6, c1: 21, r0: 4, r1: 15});
    expect(runsOf(boxed)).toEqual(runsOf({cols, rows, cell: 4, cells: cells.slice()}));
    expect(reads).toBe(0);
  });
});

describe('the device log names the slow parts of a tap (TASK-0085)', () => {
  it('names each part of 20 ms or more on the tap line, longest first, and leaves the line as it was without them', () => {
    const t = {kind: 'add a line', handler: 1, plan: 900, derived: 300, shown: 1250, renders: 2, steps: 1};
    expect(tapTimeLine({...t, parts: {cells: 812, snap: 19, ways: 96}})).toBe(tapTimeLine(t) + '; parts: cells 812 ms, ways 96 ms');
    expect(tapTimeLine({...t, parts: {snap: 3}})).toBe(tapTimeLine(t));
  });

  it('writes the work after the repaint on a line of its own that names the tap', () => {
    const lines: string[] = [];
    let now = 0;
    const clock = tapClock(() => now, l => lines.push(l));
    reportPartsTo((name, ms) => clock.part(name, ms));
    clock.begin('add a line');
    clock.part('cells', 400);
    now += 400;
    clock.handled();
    clock.quiet(true);
    clock.after({outlines: 150, merge: 30, grid: 4});
    reportPartsTo(null);
    const seen: string[] = [];
    reportPartsTo(name => seen.push(name));
    expect(timePart('snap', () => 7)).toBe(7);
    reportPartsTo(null);
    expect(timePart('snap', () => 8)).toBe(8);
    expect(seen).toEqual(['snap']);
    expect(lines[0]).toMatch(/; parts: cells 400 ms$/);
    expect(lines[1]).toBe(afterLine('add a line', {outlines: 150, merge: 30, grid: 4}));
    expect(lines[1]).toMatch(/after add a line: outlines 150 ms, merge 30 ms, 184 ms in all$/);
  });
});

describe("the presses on a page like the owner's read each panel's cells once (TASK-0085)", () => {
  it('asking again whether Grid is offered reads no region again', () => {
    const page = templatePage('slanted');
    let plan = emptyPlan(page);
    const picked = toggleAt(plan, [], {x: 700, y: 700});
    const added = addLine(plan, picked.points, {at: {x: 743, y: 958}, direction: 'stacked', options: OPTIONS, snap: true});
    expect(added.plan).not.toBeNull();
    plan = added.plan!;
    outlinesOf(plan);
    selectionOf(plan, added.selection);
    waysOffered(plan, added.selection);
    const before = runCounts();
    waysOffered(plan, added.selection);
    selectionOf(plan, added.selection);
    expect(runCounts().regions - before.regions).toBe(0);
  });
});
