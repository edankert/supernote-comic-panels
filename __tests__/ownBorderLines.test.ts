/**
 * TASK-0130: which straight lines of the user's own are panel borders, so go into the new template, and what a page read
 * from that template then holds. The coordinates are made up.
 */
import {CELL, cellIn, type CellGrid} from '../src/pixels';
import {poolCells} from '../src/inkPixels';
import {userBorderLines, wallsForTicks, type Layer} from '../src/plan';
import type {ReadElement} from '../src/panels';
import type {Point} from '../src/geometry';

const PAGE = {width: 1000, height: 1400};
const LAYERS: Layer[] = [
  {layerId: 0, name: 'Main Layer', isVisible: true, isCurrentLayer: true},
  {layerId: 1, name: 'Panels', isVisible: true, isCurrentLayer: false},
  {layerId: -1, name: 'Background Layer', isVisible: true, isCurrentLayer: false},
];
const TICKED = new Set([0, 1]);
const WHITE = 254;

/** A template with one 8 px frame from (100, 100) to (900, 1300). */
function template(): CellGrid {
  const cells = new Uint8Array(PAGE.width * PAGE.height);
  const rect = (l: number, t: number, r: number, b: number) => {
    for (let y = t; y <= b; y++) {
      cells.fill(1, y * PAGE.width + l, y * PAGE.width + r + 1);
    }
  };
  rect(100, 100, 899, 107);
  rect(100, 1292, 899, 1299);
  rect(100, 100, 107, 1299);
  rect(892, 100, 899, 1299);
  return poolCells({cols: PAGE.width, rows: PAGE.height, cell: 1, cells}, CELL);
}

let next = 0;
const line = (x1: number, y1: number, x2: number, y2: number, {layerNum = 0, userData = '', color = 0, width = 10} = {}): ReadElement => {
  const ref = next++;
  const points: Point[] = [{x: x1, y: y1}, {x: x2, y: y2}];
  return {
    ref,
    el: {type: 700, layerNum, numInPage: ref, userData, thickness: width * 96, geometry: {type: 'straightLine', points, penColor: color, penWidth: width * 96}} as never,
    points,
    white: color === WHITE,
    order: ref,
    straight: true,
    widthPx: width,
  };
};
const own = (part: string, x1: number, y1: number, x2: number, y2: number, more: {color?: number; width?: number} = {}) =>
  line(x1, y1, x2, y2, {layerNum: 1, userData: 'cp1|abc123|' + part, ...more});

const chosen = (els: ReadElement[], tpl: CellGrid | null = template(), ticked = TICKED) =>
  userBorderLines(tpl, PAGE, els, ticked, LAYERS).map(l => [l.a.x, l.a.y, l.b.x, l.b.y]);

describe('TASK-0130 which lines of the user are panel borders', () => {
  it('a line that splits a panel is one; a line of a sketch inside a panel is not', () => {
    const split = line(104, 700, 896, 700);
    const sketch = [line(300, 300, 500, 300), line(500, 300, 500, 500), line(500, 500, 300, 500), line(300, 500, 300, 300)];
    expect(chosen([split, ...sketch])).toEqual([[104, 700, 896, 700]]);
  });

  it('a line on a side of a panel is one', () => {
    expect(chosen([line(104, 104, 896, 104)])).toEqual([[104, 104, 896, 104]]);
  });

  it('a border that was moved earlier, white over the old place, still is one, also where only a stretch is covered', () => {
    const old = line(104, 700, 896, 700);
    const moved = own('b1', 104, 900, 896, 900);
    expect(chosen([old, own('w2', 104, 700, 896, 700, {color: WHITE, width: 12}), moved])).toEqual([[104, 700, 896, 700]]);
    expect(chosen([old, own('w2', 500, 700, 896, 700, {color: WHITE, width: 12}), moved])).toEqual([[104, 700, 896, 700]]);
    // A white mark across a sketch line says nothing about it.
    expect(chosen([line(300, 300, 500, 300), own('w3', 400, 250, 400, 350, {color: WHITE, width: 12})])).toEqual([]);
  });

  it('a frame drawn on open page and the lines that split it are borders', () => {
    const frame = [line(100, 100, 900, 100), line(900, 100, 900, 1300), line(900, 1300, 100, 1300), line(100, 1300, 100, 100)];
    expect(chosen([...frame, line(100, 700, 900, 700)], null)).toHaveLength(5);
    // Three sides close nothing off.
    expect(chosen(frame.slice(0, 3), null)).toEqual([]);
  });

  it('a thin, white or unticked line, or a line with a plugin tag, is never one', () => {
    const at = [104, 700, 896, 700] as const;
    expect(chosen([line(...at, {width: 2})])).toEqual([]);
    expect(chosen([line(...at, {color: WHITE})])).toEqual([]);
    expect(chosen([line(...at, {userData: 'pg1|abc123|x1'})])).toEqual([]);
    expect(chosen([line(...at)], template(), new Set([1]))).toEqual([]);
    expect(chosen([own('b1', ...at)])).toEqual([]);
  });
});

/** The panels of a grid: regions of empty cells at least 48 px each way that do not reach the page edge. */
function panels(walls: CellGrid): number {
  const seen = new Uint8Array(walls.cols * walls.rows);
  let count = 0;
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || walls.cells[start]) {
      continue;
    }
    const todo = [start];
    seen[start] = 1;
    let [left, right, top, bottom] = [walls.cols, 0, walls.rows, 0];
    while (todo.length > 0) {
      const i = todo.pop()!;
      const [c, r] = [i % walls.cols, Math.floor(i / walls.cols)];
      [left, right, top, bottom] = [Math.min(left, c), Math.max(right, c), Math.min(top, r), Math.max(bottom, r)];
      for (const j of [c > 0 ? i - 1 : -1, c < walls.cols - 1 ? i + 1 : -1, i - walls.cols, i + walls.cols]) {
        if (j >= 0 && j < seen.length && !seen[j] && !walls.cells[j]) {
          seen[j] = 1;
          todo.push(j);
        }
      }
    }
    const inside = left > 0 && top > 0 && right < walls.cols - 1 && bottom < walls.rows - 1;
    count += inside && right - left >= 11 && bottom - top >= 11 ? 1 : 0;
  }
  return count;
}

describe('TASK-0130 the picture and a page read from it', () => {
  /** The picture: the background, then the user's lines, the white marks and this plugin's lines, painted in that order. */
  const picture = (...inOrder: ReadElement[]) =>
    wallsForTicks(template(), PAGE, inOrder.map((e, i) => ({...e, ref: i, order: i, el: {...e.el, layerNum: 0, numInPage: i} as never})), new Set([0]), LAYERS);

  it('a moved border of the user shows only at its new place', () => {
    const user = line(104, 700, 896, 700);
    const white = own('w1', 104, 700, 896, 700, {color: WHITE, width: 12});
    const moved = own('b2', 104, 900, 896, 900);
    const shown = picture(user, white, moved);
    expect([cellIn(shown, {x: 500, y: 700}), cellIn(shown, {x: 500, y: 900})]).toEqual([false, true]);
    // Painted the other way, as the page lies with the panel layer under Main Layer, the old border would show.
    expect(cellIn(picture(white, moved, user), {x: 500, y: 700})).toBe(true);
  });

  it('a page read from the new template has every panel the plan showed', () => {
    const users = [line(104, 700, 896, 700), line(500, 104, 500, 700)];
    // The white mark stops short of the frame, since a line's round end reaches half its width further.
    const white = own('w1', 116, 700, 884, 700, {color: WHITE, width: 12});
    const moved = own('b2', 104, 900, 896, 900);
    // The plan: the lower border moved down, and the upright line drawn on down to it.
    const longer = own('b3', 500, 684, 500, 900);
    expect(chosen([...users, white, moved, longer])).toHaveLength(2);
    const read = picture(...users, white, moved, longer);
    expect(panels(read)).toBe(3);
    expect(panels(picture(white, moved, longer))).toBe(2);
  });
});
