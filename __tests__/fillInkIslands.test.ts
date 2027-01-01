import {emptyGrid, fillInkIslands, floodFill, type CellGrid} from '../src/pixels';
import {firstDifference} from '../testing/firstDifference';
import {sortPage, toItem, type ClearPanel, type RawElement} from '../src/clear';

/** A 400 x 400 page (100 x 100 cells of 4 px) with a wall box around cells 10..90. */
function boxWalls(): CellGrid {
  const g = emptyGrid({width: 400, height: 400});
  for (let i = 10; i <= 90; i++) {
    for (const [c, r] of [[i, 10], [i, 90], [10, i], [90, i]]) {
      g.cells[r * g.cols + c] = 1;
    }
  }
  return g;
}

/** A closed square ring of wall cells, from (c0, r0) to (c1, r1) inclusive. */
function ring(g: CellGrid, c0: number, r0: number, c1: number, r1: number): void {
  for (let c = c0; c <= c1; c++) {
    g.cells[r0 * g.cols + c] = 1;
    g.cells[r1 * g.cols + c] = 1;
  }
  for (let r = r0; r <= r1; r++) {
    g.cells[r * g.cols + c0] = 1;
    g.cells[r * g.cols + c1] = 1;
  }
}

/** A dark straight line on a layer, as an Item, at one point (a 2 px stroke of samples around it). */
function strokeAt(num: number, layerId: number, x: number, y: number) {
  return toItem({type: 0, numInPage: num, layerNum: layerId, stroke: {penColor: 0}} as RawElement, [{x: x - 2, y}, {x: x + 2, y}], new Set());
}

const regionPanel = (g: CellGrid): ClearPanel => ({kind: 'region', region: g, edgeLayers: []});

describe('fillInkIslands and what Clear sorts as inside', () => {
  it('a pocket of 4 empty cells enclosed by ink joins the panel, so an item in it is inside', () => {
    const walls = boxWalls();
    ring(walls, 40, 40, 43, 43); // a 4 x 4 ring around a 2 x 2 pocket
    const flooded = floodFill(walls, {col: 20, row: 20});
    const filled = fillInkIslands(flooded, walls);
    const pocket = {col: 41, row: 41};
    expect(flooded.cells[pocket.row * flooded.cols + pocket.col]).toBe(0);
    expect(filled.cells[pocket.row * filled.cols + pocket.col]).toBe(1);
    const item = strokeAt(7, 0, 42 * 4, 42 * 4);
    expect(sortPage([item], regionPanel(flooded)).entries).toEqual([]);
    expect(sortPage([item], regionPanel(filled)).entries.map(e => [e.num, e.where])).toEqual([[7, 'inside']]);
  });

  it('a pocket of 9 empty cells is not filled, so an item in it stays outside', () => {
    const walls = boxWalls();
    ring(walls, 40, 40, 44, 44); // a 5 x 5 ring around a 3 x 3 pocket
    const flooded = floodFill(walls, {col: 20, row: 20});
    const filled = fillInkIslands(flooded, walls);
    expect(filled.cells[42 * filled.cols + 42]).toBe(0);
    const item = strokeAt(8, 0, 42 * 4, 42 * 4);
    expect(sortPage([item], regionPanel(filled)).entries).toEqual([]);
  });

  it('an ink island touching the panel border is not filled, so nothing changes at the border', () => {
    const walls = boxWalls();
    ring(walls, 10, 40, 13, 43); // a ring that sits on the panel's left border
    const flooded = floodFill(walls, {col: 20, row: 20});
    const filled = fillInkIslands(flooded, walls);
    expect(firstDifference(filled.cells, flooded.cells)).toBeNull();
  });

  it('a line of this plugin inside a filled pocket is counted as kept, not as an entry', () => {
    const walls = boxWalls();
    ring(walls, 40, 40, 43, 43);
    const filled = fillInkIslands(floodFill(walls, {col: 20, row: 20}), walls);
    const own = toItem({type: 700, numInPage: 9, layerNum: 2, userData: 'cp1|aaaaaa|p1', geometry: {type: 'GEO_line', points: [{x: 164, y: 168}, {x: 172, y: 168}]}} as RawElement, null, new Set());
    const sorted = sortPage([own], regionPanel(filled));
    expect(sorted.entries).toEqual([]);
    expect(sorted.kept.panel).toBe(1);
  });
});
