/**
 * A panel's region read row by row as runs of cells (TASK-0085). The rules that measure a panel (`regionStats`,
 * `regionHull`, `fillsQuad`, `flatEdge`, `measureSlant`, `isRectangle` and `coreBounds` in edits.ts) used to visit
 * every cell of the panel's bounds, several times per press; on a new page a panel is most of the page, and the tablet
 * took seconds. Here the region is read once, with the typed array's own search, into the runs of 1s on each row; the
 * rules then work per run and give the same answers. A kept outline that is a rectangle, and the area inside the margins
 * of a new page, are marked as one box of cells by whoever makes them, so their runs need no reading at all. Pure.
 */
import type {CellGrid} from './pixels';

/** A box of cells: first and last column and row, both inside it. */
export type RegionBox = {c0: number; c1: number; r0: number; r1: number};

/** The runs of a region: row r's runs are the pairs from `runs[2 * start[r]]` to before `runs[2 * start[r + 1]]`, first and last column of each. */
export type RegionRuns = {start: Int32Array; runs: Int32Array};

const boxes = new WeakMap<CellGrid, RegionBox>();
/** Since the plugin started: the regions read from their cells, and the runs found in them (`runCounts`). */
let regionsRead = 0;
let runsFound = 0;

/** How many regions were read cell by cell into runs, and how many runs they held, since the plugin started; for the tests. */
export function runCounts(): {regions: number; runs: number} {
  return {regions: regionsRead, runs: runsFound};
}
const read = new WeakMap<Uint8Array, RegionRuns>();
const fromBox = new WeakMap<CellGrid, RegionRuns>();

/** Notes that this region's cells are exactly the box: the one who makes the region knows it, so nothing is read. */
export function markBox(region: CellGrid, box: RegionBox): void {
  boxes.set(region, box);
}

/** The box a region's cells fill exactly, or null when that is not known. */
export function boxOf(region: CellGrid): RegionBox | null {
  return boxes.get(region) ?? null;
}

/** The number of whole numbers from lo to hi, both counted, that lie from a to b as well; 0 when none do. */
export function overlap(lo: number, hi: number, a: number, b: number): number {
  return Math.max(0, Math.min(hi, b) - Math.max(lo, a) + 1);
}

/**
 * Notes the runs of a region whose maker knows them row by row (a kept piece of a panel with a slanted side, TASK-0081), so
 * they are never read from its cells.
 */
export function markRuns(region: CellGrid, rows: {r0: number; runs: number[]}): void {
  given.set(
    region,
    build(region.rows, push => {
      for (let k = 0; k < rows.runs.length; k += 2) {
        push(rows.r0 + k / 2, rows.runs[k], rows.runs[k + 1]);
      }
    }),
  );
}
const given = new WeakMap<CellGrid, RegionRuns>();

/** The runs of 1s on each row of a region, read once per region (a region's cells are never changed after it is made). */
export function runsOf(region: CellGrid): RegionRuns {
  const marked = given.get(region);
  if (marked) {
    return marked;
  }
  const box = boxOf(region);
  if (box) {
    let kept = fromBox.get(region);
    if (!kept) {
      kept = build(region.rows, (push) => {
        for (let r = box.r0; r <= box.r1; r++) {
          push(r, box.c0, box.c1);
        }
      });
      fromBox.set(region, kept);
    }
    return kept;
  }
  const {cells, cols, rows} = region;
  let kept = read.get(cells);
  if (!kept) {
    kept = build(rows, (push) => {
      const n = Math.min(cells.length, cols * rows);
      let pos = 0;
      while (pos < n) {
        const i = cells.indexOf(1, pos);
        if (i < 0 || i >= n) {
          break;
        }
        let j = cells.indexOf(0, i);
        j = j < 0 || j > n ? n : j;
        // A run of the array may go on past the end of a row: cut it there.
        for (let s = i; s < j; ) {
          const r = Math.floor(s / cols);
          const e = Math.min(j, (r + 1) * cols);
          push(r, s - r * cols, e - 1 - r * cols);
          s = e;
        }
        pos = j;
      }
    });
    read.set(cells, kept);
    regionsRead++;
    runsFound += kept.runs.length / 2;
  }
  return kept;
}

function build(rows: number, fill: (push: (r: number, a: number, b: number) => void) => void): RegionRuns {
  const found: number[] = [];
  fill((r, a, b) => found.push(r, a, b));
  const start = new Int32Array(rows + 1);
  const runs = new Int32Array((found.length / 3) * 2);
  for (let k = 0; k < found.length; k += 3) {
    start[found[k] + 1]++;
    runs[(k / 3) * 2] = found[k + 1];
    runs[(k / 3) * 2 + 1] = found[k + 2];
  }
  for (let r = 0; r < rows; r++) {
    start[r + 1] += start[r];
  }
  return {start, runs};
}

/**
 * The box a region's cells fill exactly, read from its runs: one run on each row from the first row with cells to the
 * last, all with the same first and last column. Null when the cells are not one box, or there are none.
 */
export function boxOfRuns(rr: RegionRuns): RegionBox | null {
  const rows = rr.start.length - 1;
  let r0 = 0;
  while (r0 < rows && rr.start[r0 + 1] === rr.start[r0]) {
    r0++;
  }
  if (r0 === rows) {
    return null;
  }
  const c0 = rr.runs[2 * rr.start[r0]];
  const c1 = rr.runs[2 * rr.start[r0] + 1];
  let r1 = r0;
  while (r1 + 1 < rows && rr.start[r1 + 2] - rr.start[r1 + 1] === 1 && rr.runs[2 * rr.start[r1 + 1]] === c0 && rr.runs[2 * rr.start[r1 + 1] + 1] === c1) {
    r1++;
  }
  if (rr.start[r0 + 1] - rr.start[r0] !== 1 || rr.start[r1 + 1] !== rr.runs.length / 2 || rr.start[r1 + 1] - rr.start[r0] !== r1 - r0 + 1) {
    return null;
  }
  return {c0, c1, r0, r1};
}

/** Calls `each` with the first and last column of every run on row r, cut to the columns from c0 to c1. */
export function eachRun(rr: RegionRuns, r: number, c0: number, c1: number, each: (a: number, b: number) => void): void {
  if (r < 0 || r + 1 >= rr.start.length) {
    return;
  }
  for (let k = rr.start[r]; k < rr.start[r + 1]; k++) {
    const a = Math.max(c0, rr.runs[2 * k]);
    const b = Math.min(c1, rr.runs[2 * k + 1]);
    if (a <= b) {
      each(a, b);
    }
  }
}

/** The number of the region's cells on row r from column c0 to c1. */
export function countOnRow(rr: RegionRuns, r: number, c0: number, c1: number): number {
  // `eachRun` written out, with no function called per run (TASK-0085, eleventh round).
  if (r < 0 || r + 1 >= rr.start.length) {
    return 0;
  }
  let n = 0;
  for (let k = rr.start[r]; k < rr.start[r + 1]; k++) {
    const a = Math.max(c0, rr.runs[2 * k]);
    const b = Math.min(c1, rr.runs[2 * k + 1]);
    if (a <= b) {
      n += b - a + 1;
    }
  }
  return n;
}

/** The first (or, with `last`, the last) column of the region on row r from c0 to c1; -1 when it has none there. */
export function endOnRow(rr: RegionRuns, r: number, c0: number, c1: number, last: boolean): number {
  // `eachRun` written out, as in `countOnRow`.
  if (r < 0 || r + 1 >= rr.start.length) {
    return -1;
  }
  let found = -1;
  for (let k = rr.start[r]; k < rr.start[r + 1]; k++) {
    const a = Math.max(c0, rr.runs[2 * k]);
    const b = Math.min(c1, rr.runs[2 * k + 1]);
    if (a <= b) {
      found = last ? b : found < 0 ? a : found;
    }
  }
  return found;
}

/**
 * For each column from c0 to c1, the first row from r0 down (or, with `fromBottom`, from r1 up) where the region has a
 * cell in that column; -1 for a column with none. Rows are taken in turn and each run gives its row to the columns that
 * have none yet, skipping the ones that have, so the work is the runs and the columns, not the cells.
 */
export function columnEnds(rr: RegionRuns, c0: number, c1: number, r0: number, r1: number, fromBottom: boolean): Int32Array {
  const width = c1 - c0 + 1;
  const out = new Int32Array(Math.max(0, width)).fill(-1);
  if (width <= 0) {
    return out;
  }
  // next[i]: the first column at or after c0 + i that has no row yet (width when none), with paths halved as they are walked.
  const next = new Int32Array(width + 1);
  for (let i = 0; i <= width; i++) {
    next[i] = i;
  }
  const find = (i: number) => {
    while (next[i] !== i) {
      next[i] = next[next[i]];
      i = next[i];
    }
    return i;
  };
  let left = width;
  for (let k = 0; k <= r1 - r0 && left > 0; k++) {
    const r = fromBottom ? r1 - k : r0 + k;
    eachRun(rr, r, c0, c1, (a, b) => {
      for (let i = find(a - c0); i <= b - c0; i = find(i)) {
        out[i] = r;
        next[i] = i + 1;
        left--;
      }
    });
  }
  return out;
}
