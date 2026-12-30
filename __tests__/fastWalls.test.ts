/**
 * The quicker painting of the walls (fastWalls.ts, TASK-0076) gives the same cells as applyPageStrokes in pixels.ts, on many
 * random strokes: level, upright and slanted, of every width in use, white and dark, straight and freehand, with ends off
 * the page and of no length.
 */
import {pageStrokeWalls} from '../src/fastWalls';
import {WHITE_MARK_PAD_PX} from '../src/edits';
import {LINE_WIDTHS} from '../src/plan';
import {PEN_UNITS_PER_PX, applyPageStrokes, emptyGrid, type CellGrid, type PageStroke} from '../src/pixels';
import type {Point} from '../src/geometry';

/** A random number generator that gives the same numbers on every run. */
function randomFrom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const SIZE = {width: 401, height: 523};

/** The first cell where the two grids differ, or -1. Jest's own comparison of long arrays is slow. */
const firstDifference = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) {
    return 0;
  }
  // A plain loop: a call for each cell is slow over this many.
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return i;
    }
  }
  return -1;
};

describe('the walls painted the quick way are the walls of applyPageStrokes', () => {
  /** Every line width, the white marks over them (wider by WHITE_MARK_PAD_PX on each side), no width, and a few odd ones. */
  const lineWidths = LINE_WIDTHS.map(w => w.units / PEN_UNITS_PER_PX);
  const widths = [undefined, 0, ...lineWidths, ...lineWidths.map(w => w + 2 * WHITE_MARK_PAD_PX), 5.5, 13, 30];

  const strokeOf = (rnd: () => number): PageStroke => {
    const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
    const coord = (max: number) => (rnd() < 0.15 ? -60 + rnd() * 50 : rnd() < 0.15 ? max + rnd() * 60 : rnd() < 0.5 ? Math.round(rnd() * max) : rnd() * max);
    const a: Point = {x: coord(SIZE.width), y: coord(SIZE.height)};
    const kind = pick(['level', 'upright', 'slanted', 'zero', 'many']);
    let points: Point[];
    if (kind === 'level') {
      points = [a, {x: coord(SIZE.width), y: a.y}];
    } else if (kind === 'upright') {
      points = [a, {x: a.x, y: coord(SIZE.height)}];
    } else if (kind === 'slanted') {
      points = [a, {x: coord(SIZE.width), y: coord(SIZE.height)}];
    } else if (kind === 'zero') {
      points = rnd() < 0.5 ? [a, {...a}] : [a];
    } else {
      points = [a];
      for (let k = 0; k < 4; k++) {
        const last = points[points.length - 1];
        const turn = rnd();
        points.push(turn < 0.35 ? {x: coord(SIZE.width), y: last.y} : turn < 0.7 ? {x: last.x, y: coord(SIZE.height)} : {x: coord(SIZE.width), y: coord(SIZE.height)});
      }
    }
    return {points, white: rnd() < 0.3, straight: rnd() < 0.85, order: Math.floor(rnd() * 20), layer: rnd() < 0.5 ? 0 : Math.floor(rnd() * 3), widthPx: pick(widths)};
  };

  const startGrid = (rnd: () => number): CellGrid => {
    const g = emptyGrid(SIZE);
    for (let i = 0; i < g.cells.length; i++) {
      g.cells[i] = rnd() < 0.1 ? 1 : 0;
    }
    return g;
  };

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('seed %i: 300 pages of up to 12 strokes, cell by cell', seed => {
    const rnd = randomFrom(seed);
    for (let page = 0; page < 300; page++) {
      const template = startGrid(rnd);
      const before = new Uint8Array(template.cells);
      const strokes = Array.from({length: 1 + Math.floor(rnd() * 12)}, () => strokeOf(rnd));
      const grow = rnd() < 0.8 ? undefined : {dark: Math.floor(rnd() * 3), white: Math.floor(rnd() * 3)};
      const slow = applyPageStrokes(template, strokes, grow).walls;
      const fast = pageStrokeWalls(template, strokes, grow);
      expect([fast.cols, fast.rows, fast.cell]).toEqual([slow.cols, slow.rows, slow.cell]);
      const differ = firstDifference(slow.cells, fast.cells);
      if (differ >= 0) {
        throw new Error(`page ${page}: cell ${differ} differs for ${JSON.stringify(strokes)}`);
      }
      expect(firstDifference(template.cells, before)).toBe(-1);
    }
  });

  it('lines that end exactly on a cell edge, or run along the edge of the page, give the same cells', () => {
    const template = emptyGrid(SIZE);
    const strokes: PageStroke[] = [];
    let order = 0;
    for (const at of [0, 3.999, 4, 7.5, 8, 396, 399.9, 400, 401, 404, 520, 523]) {
      for (const widthPx of [undefined, 2, 6, 10]) {
        strokes.push({points: [{x: at, y: 0}, {x: at, y: SIZE.height}], white: false, straight: true, order: order++, widthPx});
        strokes.push({points: [{x: 0, y: at}, {x: at, y: at}], white: order % 3 === 0, straight: true, order: order++, widthPx});
        strokes.push({points: [{x: at, y: at}, {x: -at, y: at}], white: false, straight: true, order: order++, widthPx});
      }
    }
    expect(firstDifference(pageStrokeWalls(template, strokes).cells, applyPageStrokes(template, strokes).walls.cells)).toBe(-1);
  });

  it('a page of 10 panels and 400 pen strokes gives the same cells', () => {
    const rnd = randomFrom(99);
    const big = {width: 1920, height: 2560};
    const strokes: PageStroke[] = [];
    for (let i = 0; i < 40; i++) {
      const y = 120 + i * 55;
      strokes.push({points: [{x: 120, y}, {x: 1800, y}], white: i % 7 === 0, straight: true, order: i, widthPx: 6});
      strokes.push({points: [{x: 120 + i * 40, y: 120}, {x: 120 + i * 40, y: 2440}], white: false, straight: true, order: i, widthPx: 6});
    }
    for (let i = 0; i < 400; i++) {
      const pts = Array.from({length: 24}, () => ({x: rnd() * big.width, y: rnd() * big.height}));
      strokes.push({points: pts, white: false, straight: false, order: 100 + i, widthPx: 2});
    }
    const template = emptyGrid(big);
    expect(firstDifference(pageStrokeWalls(template, strokes).cells, applyPageStrokes(template, strokes).walls.cells)).toBe(-1);
  });
});
