/**
 * Clear in a panel this plugin did not draw: which lines are its edges, and what is never removed. The page is made here,
 * and the walls, the flood fill and the sorting are the plugin's own.
 */
import {sortPage, toItem, type RawElement} from '../src/clear';
import {applyPageStrokes, cellOf, floodFill, nearestEmptyCell, touchesAllEdges, type CellGrid} from '../src/pixels';
import {wallKind} from '../src/panels';
import type {PanelElement} from '../src/panels';

const [W, H, CELL] = [1404, 1872, 4];
type Pt = {x: number; y: number};
let next = 1;
const line = (a: Pt, b: Pt, layerNum: number, userData?: string, penWidth = 576) => ({
  type: 700,
  numInPage: next++,
  layerNum,
  userData,
  geometry: {type: 'straightLine', points: [a, b], penColor: 0, penWidth},
});
const box = (l: number, t: number, r: number, b: number, layerNum: number, tag?: string) => {
  const c = [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}];
  return c.map((p, i) => line(p, c[(i + 1) % 4], layerNum, tag));
};
const ink = (x: number, y: number) => ({el: {type: 0, numInPage: next++, layerNum: 1, stroke: {penColor: 0}}, points: [{x, y}, {x: x + 60, y: y + 40}]});

/** A template that is one frame around the page. */
function frame(): CellGrid {
  const g: CellGrid = {cols: W / CELL, rows: H / CELL, cell: CELL, cells: new Uint8Array((W / CELL) * (H / CELL))};
  const lines = box(40, 40, W - 40, H - 40, 0).map((e, i) => ({points: e.geometry.points, white: false, order: i, straight: true, widthPx: 6}));
  return applyPageStrokes(g, lines).walls;
}

function clearAt(at: Pt, ruled: ReturnType<typeof line>[], drawn: ReturnType<typeof ink>[], edgeLayers: number[]) {
  const ticked = new Set(edgeLayers);
  const strokes = ruled
    .filter(e => wallKind(e as PanelElement, ticked, null) === 'line')
    .map(e => ({points: e.geometry.points, white: false, order: e.numInPage, straight: true, widthPx: e.geometry.penWidth / 96}));
  const {walls} = applyPageStrokes(frame(), strokes);
  const region = floodFill(walls, nearestEmptyCell(walls, cellOf(walls, at)!)!);
  const items = [...ruled.map(e => toItem(e as RawElement, null, new Set())), ...drawn.map(d => toItem(d.el as RawElement, d.points, new Set()))];
  return {...sortPage(items, {kind: 'region', region, edgeLayers}), region};
}

describe('Clear in a panel found on the page', () => {
  it('keeps slanted borders ruled on the edges layer, at every slant and width', () => {
    for (let s = -120; s <= 120; s += 15) {
      for (const width of [192, 288, 576, 1152]) {
        const q = [{x: 200, y: 300}, {x: 1100, y: 300 + s}, {x: 1100 - s / 2, y: 1200}, {x: 200 + s / 3, y: 1200 - s}];
        const borders = q.map((p, i) => line(p, q[(i + 1) % 4], 0, undefined, width));
        const art = ink(600, 700);
        const got = clearAt({x: 500, y: 800}, borders, [art], [0]);
        expect(touchesAllEdges(got.region)).toBe(false);
        expect(got.entries.map(e => e.num)).toEqual([art.el.numInPage]);
        expect(got.kept.edge).toBe(4);
      }
    }
  });

  it('counts a ruled line inside the panel as kept, so the screen says it stays', () => {
    const got = clearAt({x: 300, y: 400}, [...box(200, 300, 1100, 1200, 0), line({x: 500, y: 600}, {x: 800, y: 900}, 0)], [], [0]);
    expect(got.entries).toEqual([]);
    expect(got.kept.edge).toBe(5);
  });

  it('a lasso between two panels this plugin drew does not reach the drawing in them', () => {
    const panels = [...box(100, 100, 1300, 900, 2, 'cp1|abc123|p1'), ...box(100, 948, 1300, 1770, 2, 'cp1|abc123|p2')];
    for (const edges of [[0, 2], [2]]) {
      expect(clearAt({x: 700, y: 924}, panels, [ink(600, 500), ink(600, 1300)], edges).entries).toEqual([]);
    }
  });

  it('a panel that lost a line does not reach the drawing in the next panel', () => {
    const panels = [...box(100, 100, 1300, 900, 2, 'cp1|abc123|p1').slice(0, 3), ...box(100, 948, 1300, 1770, 2, 'cp1|abc123|p2')];
    const [near, far] = [ink(600, 500), ink(600, 1300)];
    expect(clearAt({x: 700, y: 700}, panels, [near, far], [2]).entries.map(e => e.num)).toEqual([near.el.numInPage]);
  });
});
