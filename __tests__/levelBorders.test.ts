/**
 * TASK-0196: no step in a level border where a new piece joins. The page is three rows of three panels, all ink of the
 * template, as in `slantedCorners.test.ts`. After the right and then the left upright line are slanted on the plan on
 * outlines, every level side is still straight and at the height it was read at, and "Layer" lays it as one line.
 * @format
 */
import {panelLines} from '../src/panel-lines';
import {toDrawPanels} from '../src/outlineDraw';
import {changeHeld, heldAt} from '../src/outlineHeld';
import {emptyPlan, type OutlinePlan} from '../src/outlinePlan';
import {readOutlines} from '../src/outlineRead';
import {poolCells} from '../src/inkPixels';
import {sameMargins} from '../src/layouts';
import {CELL} from '../src/pixels';
import {pageLinesFor} from '../src/plan';

const SIZE = {width: 1920, height: 2560};
const COLUMNS = [[155, 164, 687, 695], [725, 733, 1257, 1265], [1295, 1303, 1826, 1834]];
const ROWS = [[85, 94, 854, 862], [892, 900, 1660, 1668], [1698, 1706, 2466, 2474]];

const cells = new Uint8Array(SIZE.width * SIZE.height);
for (const [a, b, c, d] of COLUMNS) {
  for (const [e, f, g, h] of ROWS) {
    for (const [x0, y0, x1, y1] of [[a, e, d, f], [a, g, d, h], [a, e, b, h], [c, e, d, h]]) {
      for (let y = y0; y <= y1; y++) {
        cells.fill(1, y * SIZE.width + x0, y * SIZE.width + x1 + 1);
      }
    }
  }
}
const walls = poolCells({cols: SIZE.width, rows: SIZE.height, cell: 1, cells}, CELL);
const lines = pageLinesFor(walls, SIZE, [], new Set([0, -1]), [
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
]);
const ink = {width: SIZE.width, height: SIZE.height, ink: (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE.width && y < SIZE.height && cells[y * SIZE.width + x] === 1};
const start = emptyPlan(readOutlines({walls: lines.without(new Set()), lines, ink, size: SIZE, margin: sameMargins(85)}));

function slant(plan: OutlinePlan, x: number, to: number): OutlinePlan {
  const held = heldAt(plan, {x, y: 400})!;
  const got = changeHeld(plan, held, {grip: 'from', to: {x: to, y: held.ends[0].y}, snap: false});
  expect(got.message).toBe('');
  return got.plan;
}

/** The heights of the level sides of all panels, and the level lines "Layer" lays. */
function level(plan: OutlinePlan) {
  const panels = toDrawPanels(plan);
  const sides = panels.panels.flatMap(p => (p.kind === 'sides' ? p.corners.map((a, i) => [a, p.corners[(i + 1) % p.corners.length]]) : []));
  const flat = sides.filter(([a, b]) => Math.abs(b.x - a.x) > Math.abs(b.y - a.y));
  const laid = panelLines(panels).filter(l => Math.abs(l.b.x - l.a.x) > Math.abs(l.b.y - l.a.y));
  return {flat, heights: [...new Set(flat.map(([a]) => a.y))].sort((a, b) => a - b), laid};
}

it('keeps every level side straight, at its height, and lays it as one line, after two slants', () => {
  const before = level(start);
  const after = level(slant(slant(start, 1280, 1615), 710, 360));
  expect(before.flat).toHaveLength(18);
  expect(after.flat).toHaveLength(18);
  for (const [a, b] of after.flat) {
    expect(b.y).toBe(a.y);
  }
  expect(after.heights).toEqual(before.heights);
  // One line for each side: none is made of an old piece and a new one.
  expect(after.laid).toHaveLength(18);
  for (const l of after.laid) {
    expect(l.b.y).toBe(l.a.y);
  }
});
