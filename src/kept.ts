/**
 * The kept shapes (TASK-0117): the place and size of a panel whose borders Border off took. After a Draw they are read back
 * from the page's mark (`src/shapeMark.ts`). A shape is part of the change that took the borders (`KeptShape` in edits.ts), so Undo, Redo, Start again and a changed
 * earlier request leave the shapes right with no other work. It has no device calls.
 */
import {borderlessPanel, type KeptShape, type PlannedChange, type SelectedPanel, type Side} from './edits';
import type {Point, Rect} from './geometry';
import {cellOf, type CellGrid} from './pixels';

type Corners = KeptShape['corners'];

/** Whether a point lies in a shape, on its edge too: the corners go round clockwise, and every panel here is convex. */
export function inShape({corners}: KeptShape, p: Point): boolean {
  return corners.every((a, i) => {
    const b = corners[(i + 1) % 4];
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= 0;
  });
}

/** Nine points spread over the inside of a shape, the middle one fifth. */
export function shapeSamples({corners: [tl, tr, br, bl]}: KeptShape): Point[] {
  const at = (a: Point, b: Point, t: number) => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
  const shares = [0.2, 0.5, 0.8];
  return shares.flatMap(v => shares.map(u => at(at(tl, tr, u), at(bl, br, u), v)));
}

/**
 * The shapes the changes keep, oldest first, starting with `base`, those read from the page's mark (`src/shapeMark.ts`). Start again drops them all, and a new shape drops the ones it lies over: a
 * panel cut in two and then taken off has the shapes of its pieces, not of the whole.
 */
export function keptShapes(changes: PlannedChange[], base: KeptShape[] = []): KeptShape[] {
  let out: KeptShape[] = base.slice();
  for (const c of changes) {
    if (c.kind === 'clear') {
      continue;
    }
    if (c.all) {
      out = [];
    }
    for (const s of c.shapes ?? []) {
      out = [...out.filter(o => !shapeSamples(o).some(p => inShape(s, p)) && !shapeSamples(s).some(p => inShape(o, p))), s];
    }
  }
  return out;
}

const levelOrUpright = ([tl, tr, br, bl]: Corners) => Math.abs(tl.y - tr.y) <= 2 && Math.abs(bl.y - br.y) <= 2 && Math.abs(tl.x - bl.x) <= 2 && Math.abs(tr.x - br.x) <= 2;

/** How far from a corner a side is first looked at, and how far apart it is looked at. */
const CORNER_PX = 8;
const SAMPLE_PX = 4;

/**
 * Which sides of a shape have a border on these walls: the walls hold it all along the side, the 8 px at each end left out.
 * A border along only part of a side, such as a smaller panel's beside it, does not count: it would leave an opening.
 */
function sidesShownOf(walls: CellGrid, [tl, tr, br, bl]: Corners): Record<Side, boolean> {
  const has = (a: Point, b: Point) => {
    const level = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil((length - 2 * CORNER_PX) / SAMPLE_PX));
    return Array.from({length: steps + 1}, (_x, i) => (CORNER_PX + ((length - 2 * CORNER_PX) * i) / steps) / length).every(t => {
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      return [-2, 2].some(d => {
        const c = cellOf(walls, level ? {x, y: y + d} : {x: x + d, y});
        return !!c && !!walls.cells[c.row * walls.cols + c.col];
      });
    });
  };
  return {top: has(tl, tr), right: has(tr, br), bottom: has(bl, br), left: has(tl, bl)};
}

/** The cells whose middle lies in the shape, as a panel without a border; its `rects` are those cells row by row. */
function cellsIn(walls: CellGrid, shape: KeptShape, p: Point): SelectedPanel {
  const {cols, rows, cell} = walls;
  const xs = shape.corners.map(c => c.x);
  const ys = shape.corners.map(c => c.y);
  const bounds = {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
  const cells = new Uint8Array(cols * rows);
  const rects: Rect[] = [];
  for (let r = Math.max(0, Math.floor(bounds.top / cell)); r < Math.min(rows, Math.ceil(bounds.bottom / cell)); r++) {
    let from = -1;
    let to = -1;
    for (let c = Math.max(0, Math.floor(bounds.left / cell)); c < Math.min(cols, Math.ceil(bounds.right / cell)); c++) {
      if (inShape(shape, {x: (c + 0.5) * cell, y: (r + 0.5) * cell})) {
        cells[r * cols + c] = 1;
        from = from < 0 ? c : from;
        to = c;
      }
    }
    if (from >= 0) {
      rects.push({left: from * cell, top: r * cell, right: (to + 1) * cell, bottom: (r + 1) * cell});
    }
  }
  return {point: p, region: {cols, rows, cell, cells}, bounds, rects, emptyPage: true};
}

/** A kept shape as a selected panel on these walls, with the borders it has now. It is a rectangle's when its sides are level and upright. */
export function shapePanel(walls: CellGrid, shape: KeptShape, p: Point): SelectedPanel {
  const [tl, , br] = shape.corners;
  const panel = levelOrUpright(shape.corners) ? borderlessPanel(walls, {left: tl.x, top: tl.y, right: br.x, bottom: br.y}, p) : cellsIn(walls, shape, p);
  return {...panel, has: sidesShownOf(walls, shape.corners), shape};
}
