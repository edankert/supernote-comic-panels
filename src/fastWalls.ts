/**
 * The page as walls, worked out the same way as `applyPageStrokes` in pixels.ts, only quicker for level and upright lines
 * (TASK-0076). `applyPageStrokes` paints a stroke one point every half cell, and paints a square of cells round each point.
 * A border line of this plugin is a level or upright line of two points, so every point of it lies on one row or one column
 * of cells. Here such a piece is painted as one rectangle: the cells from its first to its last point, grown by the same
 * number of cells on each side. A slanted piece is painted point by point, as `applyPageStrokes` does. The cells that come
 * out are the same; a test compares the two cell by cell.
 *
 * `paintStrokes` paints only the cells inside a box of the grid, the same cells the whole painting gives there. A plan
 * that adds a line paints again only where the line lies (`src/stepWalls.ts`, TASK-0081).
 */
import {DARK_GROW_CELLS, WHITE_GROW_CELLS, strokeGrowCells, type CellGrid, type PageStroke} from './pixels';
import type {Point} from './geometry';

/** A box of cells, first and last column and row, both kept. */
export type CellBox = {c0: number; c1: number; r0: number; r1: number};

let builds = 0;

/** How many times the walls of the whole page were painted (`pageStrokeWalls`) since the start. */
export function wallBuilds(): number {
  return builds;
}

/** The strokes in the order they are painted: by layer, then by their order on the page, then as listed. */
export function paintOrder<T extends {s: PageStroke}>(items: T[]): T[] {
  return items.map((x, i) => ({x, i})).sort((a, b) => (a.x.s.layer ?? 0) - (b.x.s.layer ?? 0) || a.x.s.order - b.x.s.order || a.i - b.i).map(y => y.x);
}

/** The same walls as `applyPageStrokes(template, strokes, grow).walls`. The template grid is not changed. */
export function pageStrokeWalls(
  template: CellGrid,
  strokes: PageStroke[],
  grow: {dark: number; white: number} = {dark: DARK_GROW_CELLS, white: WHITE_GROW_CELLS},
): CellGrid {
  builds++;
  const walls = new Uint8Array(template.cells);
  const {cols, rows} = template;
  paintStrokes({...template, cells: walls}, paintOrder(strokes.map(s => ({s}))).map(x => x.s), {c0: 0, c1: cols - 1, r0: 0, r1: rows - 1}, grow);
  return {...template, cells: walls};
}

/**
 * Paints strokes, already in their order, on a grid, changing only the cells inside the box. A cell in the box ends as it
 * would after painting the whole strokes on the whole grid.
 */
export function paintStrokes(
  grid: CellGrid,
  strokes: PageStroke[],
  box: CellBox,
  grow: {dark: number; white: number} = {dark: DARK_GROW_CELLS, white: WHITE_GROW_CELLS},
): void {
  const {cols, rows, cell, cells: walls} = grid;
  const bc0 = Math.max(0, box.c0);
  const bc1 = Math.min(cols - 1, box.c1);
  const br0 = Math.max(0, box.r0);
  const br1 = Math.min(rows - 1, box.r1);
  if (bc0 > bc1 || br0 > br1) {
    return;
  }
  const bw = bc1 - bc0 + 1;
  // A cell on a slanted piece is painted once per stroke; `seen` holds the number of the stroke that last painted it.
  // Only a cell whose square reaches the box can change it, so `seen` covers the box grown by the most a stroke grows.
  let stamp = 0;
  let seen: Int32Array | null = null;
  let reach = -1;
  for (const s of strokes) {
    if (!s.white && !s.straight) {
      continue; // A dark freehand stroke adds nothing.
    }
    stamp++;
    const value = s.white ? 0 : 1;
    const n = Math.max(0, strokeGrowCells(s, cell, grow));
    /** Paints the cells from column c0 to c1 and row r0 to r1, grown by n and kept on the page and in the box. */
    const block = (c0: number, c1: number, r0: number, r1: number) => {
      const lo = Math.max(0, c0);
      const hi = Math.min(cols - 1, c1);
      const top = Math.max(0, r0);
      const bottom = Math.min(rows - 1, r1);
      if (lo > hi || top > bottom) {
        return; // No point of the piece lies on the page.
      }
      const left = Math.max(bc0, lo - n);
      const right = Math.min(bc1, hi + n);
      if (left > right) {
        return;
      }
      for (let r = Math.max(br0, top - n); r <= Math.min(br1, bottom + n); r++) {
        walls.fill(value, r * cols + left, r * cols + right + 1);
      }
    };
    const paint = (p: Point) => {
      const c = Math.floor(p.x / cell);
      const r = Math.floor(p.y / cell);
      if (c < 0 || r < 0 || c >= cols || r >= rows || c < bc0 - n || c > bc1 + n || r < br0 - n || r > br1 + n) {
        return;
      }
      if (!seen || n > reach) {
        reach = Math.max(n, reach, 8);
        seen = new Int32Array((bw + 2 * reach) * (br1 - br0 + 1 + 2 * reach));
        stamp = 1;
      }
      const at = (r - br0 + reach) * (bw + 2 * reach) + c - bc0 + reach;
      if (seen[at] === stamp) {
        return;
      }
      seen[at] = stamp;
      block(c, c, r, r);
    };
    const pts = s.points;
    if (pts.length === 1) {
      paint(pts[0]);
    }
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1];
      const q = pts[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (cell / 2)));
      const finite = Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(q.x) && Number.isFinite(q.y);
      if (finite && (p.y === q.y || p.x === q.x)) {
        // The last point is worked out as applyPageStrokes works it out, so it falls in the same cell. The points between
        // lie no more than half a cell apart, so every cell between the first and the last is painted.
        const ex = p.x + ((q.x - p.x) * steps) / steps;
        const ey = p.y + ((q.y - p.y) * steps) / steps;
        const ca = Math.floor(p.x / cell);
        const cb = Math.floor(ex / cell);
        const ra = Math.floor(p.y / cell);
        const rb = Math.floor(ey / cell);
        block(Math.min(ca, cb), Math.max(ca, cb), Math.min(ra, rb), Math.max(ra, rb));
        continue;
      }
      for (let k = 0; k <= steps; k++) {
        paint({x: p.x + ((q.x - p.x) * k) / steps, y: p.y + ((q.y - p.y) * k) / steps});
      }
    }
  }
}

/** The cells a stroke can change: the box round its points, grown by its square and one cell more for rounding. */
export function strokeBox(
  s: PageStroke,
  cell: number,
  grow: {dark: number; white: number} = {dark: DARK_GROW_CELLS, white: WHITE_GROW_CELLS},
): CellBox | null {
  if (!s.white && !s.straight) {
    return null;
  }
  const n = Math.max(0, strokeGrowCells(s, cell, grow)) + 1;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of s.points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      continue;
    }
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
  }
  if (x0 > x1) {
    return null;
  }
  return {c0: Math.floor(x0 / cell) - n, c1: Math.floor(x1 / cell) + n, r0: Math.floor(y0 / cell) - n, r1: Math.floor(y1 / cell) + n};
}
