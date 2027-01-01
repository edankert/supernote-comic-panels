/**
 * A slanted border ends at the corner of its panel (TASK-0196). The page is three rows of three panels, all ink of the
 * template with known pixels: level borders at y 90 (10 px), 858, 896, 1664, 1702 and 2470 (9 px), upright gaps at
 * x 691 to 733 and 1261 to 1303. Slanting a border merges the two panels beside it and cuts them again, and the merge
 * closes the old gap with a line where the template has no ink.
 */
import {plannedLines} from '../src/edits';
import {poolCells} from '../src/inkPixels';
import {sameMargins} from '../src/layouts';
import {CELL} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {changeLine, emptyPlan, heldLineAt, planChanges, wholeLine, type Plan, type PlanOn, type PlanPage} from '../src/requests';

const SIZE = {width: 1920, height: 2560};
/** The uprights of each column: the first and last pixel of its left border, then of its right one. */
const COLUMNS = [
  [155, 164, 687, 695],
  [725, 733, 1257, 1265],
  [1295, 1303, 1826, 1834],
];
/** The level borders of each row, the same way. */
const ROWS = [
  [85, 94, 854, 862],
  [892, 900, 1660, 1668],
  [1698, 1706, 2466, 2474],
];
/** Where a new line ends: on the middle of the border it meets, or for the 10 px one where its round end reaches its edge. */
const ENDS = [
  [89, 858],
  [896, 1664],
  [1702, 2470],
];

const cells = new Uint8Array(SIZE.width * SIZE.height);
for (const [a, b, c, d] of COLUMNS) {
  for (const [e, f, g, h] of ROWS) {
    for (const [x0, y0, x1, y1] of [
      [a, e, d, f],
      [a, g, d, h],
      [a, e, b, h],
      [c, e, d, h],
    ]) {
      for (let y = y0; y <= y1; y++) {
        cells.fill(1, y * SIZE.width + x0, y * SIZE.width + x1 + 1);
      }
    }
  }
}
const grid = {cols: SIZE.width, rows: SIZE.height, cell: 1, cells};
const walls = poolCells(grid, CELL);

function pageOn(planOn: PlanOn): PlanPage {
  const lines = pageLinesFor(walls, SIZE, [], new Set([0, -1]), [
    {layerId: 0, name: 'Main Layer'},
    {layerId: -1, name: 'Background Layer'},
  ]);
  const ink = (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE.width && y < SIZE.height && cells[y * SIZE.width + x] === 1;
  return {walls: lines.without(new Set()), lines, ink: {width: SIZE.width, height: SIZE.height, ink}, size: SIZE, margin: sameMargins(85), planOn};
}

/** Drags a grip of the line held as one over the three rows, found at `x` in the top row, to `to` across. */
function drag(plan: Plan, x: number, grip: 'from' | 'to' | 'middle', to: number): Plan {
  const line = heldLineAt(plan, {x, y: 400}, 12, [])!;
  const [first, last] = wholeLine(plan, line.ref, [])!.ends;
  const y = grip === 'from' ? first.y : grip === 'to' ? last.y : (first.y + last.y) / 2;
  const got = changeLine(plan, {line: line.ref, grip, to: {x: to, y}, snap: false, together: []});
  expect(got.message).toBe('');
  return got.plan!;
}

/** The new lines that run up and down and do not end where they should, and how many there are in all. */
function ends(plan: Plan): {wrong: string[]; count: number} {
  const up = plannedLines(planChanges(plan)).filter(l => !l.white && Math.abs(l.b.y - l.a.y) > 100);
  const wrong = up.filter(l => !ENDS.some(([from, to]) => Math.abs(Math.min(l.a.y, l.b.y) - from) <= 1 && Math.abs(Math.max(l.a.y, l.b.y) - to) <= 1));
  return {wrong: wrong.map(l => [l.a.x, l.a.y, l.b.x, l.b.y].join(',')), count: up.length};
}

for (const planOn of ['cells', 'outlines'] as const) {
  describe('planned on ' + planOn, () => {
    const right = drag(emptyPlan(pageOn(planOn)), 1280, 'from', 1615);

    it('slanting the right line ends every new line on the border it meets', () => {
      expect(ends(right)).toEqual({wrong: [], count: 6});
    });

    it('then slanting the left line does too', () => {
      expect(ends(drag(right, 710, 'from', 360))).toEqual({wrong: [], count: 12});
    });

    it('and so does moving the slanted line', () => {
      const moved = drag(right, 1570, 'middle', 1520);
      expect(ends(moved).wrong).toEqual([]);
    });
  });
}
