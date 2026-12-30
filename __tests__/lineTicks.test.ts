/**
 * TASK-0125: a page split by straight lines the user drew opens with those panels. The numbers are those of a page with a
 * template of four rows, two of them split by six upright lines of the user's on Main Layer.
 */
import {CELL, type CellGrid} from '../src/pixels';
import {poolCells} from '../src/inkPixels';
import {borderLineLayers} from '../src/plan';
import type {PanelChoice, ReadElement} from '../src/panels';
import type {Point} from '../src/geometry';

const PAGE = {width: 1920, height: 2560};
const ROWS: [number, number][] = [
  [131, 620],
  [668, 1280],
  [1328, 1900],
  [1948, 2430],
];
const LAYERS = [
  {layerId: 0, name: 'Main Layer'},
  {layerId: 1, name: 'Panels'},
  {layerId: -1, name: 'Background Layer'},
];
const CHOICES: PanelChoice[] = [
  {kind: 'template'},
  {kind: 'layer', name: 'Panels', layerId: 1},
  {kind: 'layer', name: 'Main Layer', layerId: 0},
];

/** The four rows of the template, each framed by an 8 px border from x 131 to 1789. */
function template(): CellGrid {
  const cells = new Uint8Array(PAGE.width * PAGE.height);
  const rect = (l: number, t: number, r: number, b: number) => {
    for (let y = t; y <= b; y++) {
      cells.fill(1, y * PAGE.width + l, y * PAGE.width + r + 1);
    }
  };
  for (const [top, bottom] of ROWS) {
    rect(131, top, 1788, top + 7);
    rect(131, bottom - 7, 1788, bottom);
    rect(131, top, 138, bottom);
    rect(1781, top, 1788, bottom);
  }
  return poolCells({cols: PAGE.width, rows: PAGE.height, cell: 1, cells}, CELL);
}
const TEMPLATE = template();

let next = 0;
const line = (
  a: Point,
  b: Point,
  width = 10,
  userData = '',
  more: Partial<ReadElement> = {},
  layerNum = 0,
): ReadElement => {
  const ref = next++;
  return {
    ref,
    el: {
      layerNum,
      numInPage: ref,
      userData,
      thickness: width * 96,
      geometry: {points: [a, b], penColor: 0, penWidth: width * 96},
    } as never,
    points: [a, b],
    white: false,
    order: ref,
    straight: true,
    widthPx: width,
    ...more,
  };
};
const up = (x: number, row: number, width = 10, userData = '') =>
  line({x, y: ROWS[row][0] + 4}, {x, y: ROWS[row][1] - 4}, width, userData);
const OWNER = () => [
  up(779, 1),
  up(809, 1),
  up(1308, 1),
  up(1340, 1),
  up(596, 2),
  up(632, 2),
];
const found = (els: ReadElement[], skip: string[] = []) =>
  borderLineLayers(
    TEMPLATE,
    PAGE,
    els,
    new Set([1]),
    LAYERS,
    CHOICES,
    new Set(skip),
  ).map(l => l.name);

describe('which layers start ticked for the straight lines of the user', () => {
  it('the six lines of the page tick Main Layer', () => {
    expect(found(OWNER())).toEqual(['Main Layer']);
  });

  it('a line that runs a little past the borders, or stops a little short of them, counts', () => {
    expect(found([line({x: 900, y: 640}, {x: 900, y: 1310})])).toEqual([
      'Main Layer',
    ]);
    expect(found([line({x: 900, y: 682}, {x: 900, y: 1266})])).toEqual([
      'Main Layer',
    ]);
  });

  it('a slanted line from border to border counts', () => {
    expect(found([line({x: 800, y: 672}, {x: 1000, y: 1276})])).toEqual([
      'Main Layer',
    ]);
  });

  it('a line that ends on another line of the user that counts, counts too', () => {
    expect(
      found([line({x: 900, y: 976}, {x: 1784, y: 976}), up(900, 1)]),
    ).toEqual(['Main Layer']);
  });

  it.each([
    ['thin guide lines of 2 px', [up(779, 1, 2), up(809, 1, 2)]],
    [
      'a line that stops inside a panel',
      [line({x: 900, y: 672}, {x: 900, y: 1000})],
    ],
    ['an underline', [line({x: 600, y: 900}, {x: 1100, y: 900})]],
    [
      'a line traced along a border of the template',
      [line({x: 134, y: 135}, {x: 1784, y: 135})],
    ],
    [
      'a short line across the gap between two rows',
      [line({x: 900, y: 616}, {x: 900, y: 672})],
    ],
    [
      "another plugin's lines",
      [up(779, 1, 10, 'fg1|aaaaaa|p1'), up(809, 1, 10, 'tone-fill')],
    ],
    [
      'freehand strokes',
      [up(779, 1), up(809, 1)].map(e => ({
        ...e,
        straight: false,
        points: null,
      })),
    ],
    ['white lines', [up(779, 1)].map(e => ({...e, white: true}))],
    [
      'a box of the user on open page, which splits no panel',
      [
        line({x: 300, y: 150}, {x: 600, y: 150}),
        line({x: 600, y: 150}, {x: 600, y: 400}),
        line({x: 600, y: 400}, {x: 300, y: 400}),
      ],
    ],
  ])('%s tick nothing', (_name, els) => {
    expect(found(els as ReadElement[])).toEqual([]);
  });

  it('a layer the user unticked stays unticked', () => {
    expect(found(OWNER(), ['Main Layer'])).toEqual([]);
  });

  it('a layer that is ticked already is not asked about', () => {
    expect(
      borderLineLayers(
        TEMPLATE,
        PAGE,
        OWNER(),
        new Set([0, 1]),
        LAYERS,
        CHOICES,
        new Set(),
      ),
    ).toEqual([]);
  });
});
