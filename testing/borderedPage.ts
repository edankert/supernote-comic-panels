/**
 * A page like the one of the fault found on 0.0.42 (TASK-0126): a template of four framed rows, this plugin's lines
 * already on the panel layer over every border, 1 to 2 px beside the template's, white marks under them, upright lines of
 * the user's on Main Layer (also 4 px beside one of this plugin's) and two thin guide lines. No device calls.
 */
import type {Point} from '../src/geometry';
import {poolCells} from '../src/inkPixels';
import {CELL} from '../src/pixels';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag, type Layer} from '../src/plan';
import type {PlanPage} from '../src/requests';
import {COVER_LAYERS, PANEL_LAYER, readElement} from './coverPage';
import {MARGIN, SIZE} from './templatePage';

export const GUIDES_LAYER = 2;
const LAYERS: Layer[] = [...COVER_LAYERS.slice(0, 2), {layerId: GUIDES_LAYER, name: 'Guides'}, COVER_LAYERS[2]];

/** The rows of the template's frames, by the middles of their borders: top and bottom of each. */
const ROWS = [
  [135, 668],
  [710, 1251],
  [1293, 1837],
  [1880, 2424],
];
/** This plugin's upright lines inside each row. */
const SPLITS = [[888, 937], [1305, 1353], [721, 769], []];
/** The user's upright lines: x and the row they cross. */
export const USER_UPRIGHTS: [number, number, number][] = [
  [595, 1296, 1834],
  [631, 1296, 1834],
  [778, 713, 1251],
  [808, 713, 1251],
  [1307, 713, 1251],
  [1339, 713, 1251],
];

function templateInk(): Uint8Array {
  const cells = new Uint8Array(SIZE.width * SIZE.height);
  const fill = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      cells.fill(1, y * SIZE.width + x0, y * SIZE.width + x1 + 1);
    }
  };
  for (const [top, bottom] of ROWS) {
    fill(131, top - 4, 1789, top + 4);
    fill(131, bottom - 4, 1789, bottom + 4);
    fill(131, top - 4, 139, bottom + 4);
    fill(1781, top - 4, 1789, bottom + 4);
  }
  return cells;
}

export function ownersPage(options: {own?: boolean; users?: boolean; guides?: boolean} = {}): {page: PlanPage; items: ReadElement[]} {
  const {own = true, users = true, guides = true} = options;
  const cells = templateInk();
  const ink = {width: SIZE.width, height: SIZE.height, ink: (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE.width && y < SIZE.height && cells[y * SIZE.width + x] === 1};
  const items: ReadElement[] = [];
  let ref = 0;
  const add = (a: Point, b: Point, units: number, o: {tag?: string; layer?: number; white?: boolean; penColor?: number}) => {
    items.push(readElement(a, b, units, {...o, ref: ref++}));
  };
  const tag = (part: string) => writeTag('aaaaaa', part + (ref + 1));
  if (own) {
    const level = (y: number, width: number, white: boolean) => add({x: white ? 135 : 134, y}, {x: white ? 1785 : 1786, y}, width, {tag: tag(white ? 'w' : 'b'), white});
    const upright = (x: number, top: number, bottom: number, width: number, white: boolean) => add({x, y: top}, {x, y: bottom}, width, {tag: tag(white ? 'w' : 'b'), white});
    for (const [top, bottom] of ROWS) {
      level(top, 1536, true);
      level(bottom, 1536, true);
      upright(135, top, bottom, 1536, true);
      upright(1785, top, bottom, 1536, true);
    }
    [[134, 667], [710, 1251], [1293, 1838], [1880, 2424]].forEach(([top, bottom], i) => {
      level(top, 960, false);
      level(bottom, 960, false);
      for (const x of [134, 1786, ...SPLITS[i]]) {
        upright(x, top, bottom, 960, false);
      }
    });
  }
  if (users) {
    for (const [x, top, bottom] of USER_UPRIGHTS) {
      add({x, y: top}, {x, y: bottom}, 1000, {layer: 0});
    }
  }
  if (guides) {
    for (const x of [931, 951]) {
      add({x, y: 135}, {x, y: 2424}, 192, {layer: GUIDES_LAYER, penColor: 157});
    }
  }
  const template = poolCells({cols: SIZE.width, rows: SIZE.height, cell: 1, cells}, CELL);
  const lines = pageLinesFor(template, SIZE, items, new Set([PANEL_LAYER, 0]), LAYERS);
  return {page: {walls: lines.without(new Set()), lines, ink, size: SIZE, margin: MARGIN, planOn: 'outlines'}, items};
}
