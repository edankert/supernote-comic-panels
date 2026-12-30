/**
 * The deepest point of a panel whose cells fill a box is worked out by arithmetic (TASK-0085): it must be the cell that the
 * cell-by-cell `deepPoint` finds, on boxes of every shape and on bounds that cut them.
 */
import type {Rect} from '../src/geometry';
import type {CellGrid} from '../src/pixels';
import {runsOf} from '../src/regionRuns';
import {deepPoint, deepPointOfBox, deepPointOfRuns} from '../src/requests';

/** A small repeatable random number source, so a failure can be run again. */
function randomFrom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

describe('the deepest point of a box of cells (TASK-0085)', () => {
  it('is the cell the cell-by-cell search finds, on 2000 random boxes and bounds', () => {
    const random = randomFrom(85);
    const int = (n: number) => Math.floor(random() * n);
    const [cols, rows, cell] = [60, 50, 4];
    for (let k = 0; k < 2000; k++) {
      const box = {c0: int(cols), c1: 0, r0: int(rows), r1: 0};
      box.c1 = box.c0 + int(cols - box.c0);
      box.r1 = box.r0 + int(rows - box.r0);
      const grid: CellGrid = {cols, rows, cell, cells: new Uint8Array(cols * rows)};
      for (let r = box.r0; r <= box.r1; r++) {
        grid.cells.fill(1, r * cols + box.c0, r * cols + box.c1 + 1);
      }
      // Bounds round the box, sometimes wider and sometimes cutting it, in page pixels that need not fall on a cell's edge.
      const bounds: Rect = {
        left: Math.max(0, box.c0 * cell + int(9) - 4 - (k % 3 === 0 ? int(20) : 0)),
        top: Math.max(0, box.r0 * cell + int(9) - 4 - (k % 5 === 0 ? int(20) : 0)),
        right: Math.min(cols * cell - 1, (box.c1 + 1) * cell + int(9) - 4 + (k % 7 === 0 ? int(20) : 0)),
        bottom: Math.min(rows * cell - 1, (box.r1 + 1) * cell + int(9) - 4 + (k % 4 === 0 ? int(20) : 0)),
      };
      if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) {
        continue;
      }
      const slow = deepPoint(grid, bounds, i => grid.cells[i] === 1);
      expect([k, deepPointOfBox(grid, bounds, box)]).toEqual([k, slow]);
    }
  });
});

describe('the deepest point of a panel of any shape, read from its runs (TASK-0082)', () => {
  it('is the cell the cell-by-cell search finds, on 1000 random shapes: boxes joined, slanted cuts and holes of ink', () => {
    const random = randomFrom(82);
    const int = (n: number) => Math.floor(random() * n);
    const [cols, rows, cell] = [60, 50, 4];
    for (let k = 0; k < 1000; k++) {
      const grid: CellGrid = {cols, rows, cell, cells: new Uint8Array(cols * rows)};
      // One to three boxes, one slanted cut across them, and up to three holes where ink lies inside.
      for (let n = 1 + int(3); n > 0; n--) {
        const [c0, r0] = [int(cols - 4), int(rows - 4)];
        const [c1, r1] = [c0 + 2 + int(cols - c0 - 2), r0 + 2 + int(rows - r0 - 2)];
        for (let r = r0; r <= r1; r++) {
          grid.cells.fill(1, r * cols + c0, r * cols + c1 + 1);
        }
      }
      const [slope, at] = [random() * 2 - 1, int(rows)];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (k % 2 === 0 && r > at + slope * c) {
            grid.cells[r * cols + c] = 0;
          }
        }
      }
      for (let n = int(4); n > 0; n--) {
        const [c, r] = [int(cols - 2), int(rows - 2)];
        grid.cells.fill(0, r * cols + c, r * cols + c + 1 + int(2));
      }
      let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
      grid.cells.forEach((v, i) => {
        if (v === 1) {
          [left, right] = [Math.min(left, (i % cols) * cell), Math.max(right, ((i % cols) + 1) * cell)];
          [top, bottom] = [Math.min(top, Math.floor(i / cols) * cell), Math.max(bottom, (Math.floor(i / cols) + 1) * cell)];
        }
      });
      if (right <= left) {
        continue;
      }
      const bounds: Rect = {left, top, right, bottom};
      const slow = deepPoint(grid, bounds, i => grid.cells[i] === 1);
      expect([k, deepPointOfRuns(grid, bounds, runsOf(grid))]).toEqual([k, slow]);
    }
  });

  it('is the cell the cell-by-cell search finds, on 1000 shapes of one run on each row: four sides, two of them slanted (TASK-0085, tenth round)', () => {
    const random = randomFrom(85);
    const [cols, rows, cell] = [80, 70, 4];
    for (let k = 0; k < 1000; k++) {
      const grid: CellGrid = {cols, rows, cell, cells: new Uint8Array(cols * rows)};
      // A run on each row from a top row to a bottom row, its ends on two straight lines that may slant.
      const [r0, r1] = [Math.floor(random() * 20), 30 + Math.floor(random() * 39)];
      const [a0, a1, b0, b1] = [random() * 30, random() * 30, 40 + random() * 39, 40 + random() * 39];
      let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let r = r0; r <= r1; r++) {
        const t = (r - r0) / (r1 - r0);
        const [c0, c1] = [Math.round(a0 + (a1 - a0) * t), Math.round(b0 + (b1 - b0) * t)];
        grid.cells.fill(1, r * cols + c0, r * cols + c1 + 1);
        [left, right, top, bottom] = [Math.min(left, c0 * cell), Math.max(right, (c1 + 1) * cell), Math.min(top, r * cell), Math.max(bottom, (r + 1) * cell)];
      }
      const bounds: Rect = {left, top, right, bottom};
      const slow = deepPoint(grid, bounds, i => grid.cells[i] === 1);
      expect([k, deepPointOfRuns(grid, bounds, runsOf(grid))]).toEqual([k, slow]);
    }
  });
});
