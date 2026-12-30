/**
 * Pages like the one the owner worked on with version 0.0.17 (TASK-0085): 1920 by 2560 pixels with a page template whose ink
 * is known pixel by pixel, as the native decoder gives it. 'ruled' has thin template lines only, which are no panel
 * borders, so the page counts as new (no closed panel); 'panels' has a template of six panels with 8 px borders; 'slanted'
 * is the owner's own page (a photo of the tablet, 2026-12-23): two columns cut across both by one slanted gap, two strips at
 * the foot, a thin straight line of his in the left column and a circle with a cross in the top right. A few of the user's
 * pen strokes lie on the page. Nothing here calls the device.
 */
import type {Point, Rect, Size} from '../src/geometry';
import type {InkPixels} from '../src/inkPixels';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {CELL, applyPageStrokes, emptyGrid, templateWalls, type CellGrid, type PageStroke} from '../src/pixels';
import type {PageLines} from '../src/edits';
import {everyOwnLine, pageLinesFor, type Layer} from '../src/plan';
import type {PlanPage} from '../src/requests';

export const SIZE: Size = {width: 1920, height: 2560};
export const MARGIN = sameMargins(120);
export const OPTIONS = {gaps: sameGaps(48), units: 576, penColor: 0};
const LAYERS: Layer[] = [
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
];
const TICKED = new Set([0, -1]);

export type TemplateKind = 'ruled' | 'panels' | 'slanted';

/** The panels of the 'slanted' template, each by its corners: top left, top right, bottom right, bottom left. */
export const SLANTED_PANELS: Point[][] = [
  [{x: 117, y: 117}, {x: 937, y: 117}, {x: 937, y: 1601}, {x: 117, y: 2144}],
  [{x: 983, y: 117}, {x: 1802, y: 117}, {x: 1802, y: 1026}, {x: 983, y: 1570}],
  [{x: 117, y: 2196}, {x: 937, y: 1648}, {x: 937, y: 2244}, {x: 117, y: 2244}],
  [{x: 983, y: 1616}, {x: 1802, y: 1072}, {x: 1802, y: 2244}, {x: 983, y: 2244}],
  [{x: 117, y: 2293}, {x: 937, y: 2293}, {x: 937, y: 2446}, {x: 117, y: 2446}],
  [{x: 983, y: 2293}, {x: 1802, y: 2293}, {x: 1802, y: 2446}, {x: 983, y: 2446}],
];

/** A straight template line from a to b, `width` px wide. */
type InkLine = {a: Point; b: Point; width: number};

/** The six panels of the 'panels' template, two side by side in each of three rows, in reading order. */
export function templatePanels(): Rect[] {
  const area = {left: 120, top: 120, right: 1800, bottom: 2440};
  const gap = 48;
  const w = (area.right - area.left - gap) / 2;
  const h = (area.bottom - area.top - 2 * gap) / 3;
  return Array.from({length: 6}, (_x, i) => {
    const left = area.left + (i % 2) * (w + gap);
    const top = Math.round(area.top + Math.floor(i / 2) * (h + gap));
    return {left, top, right: left + w, bottom: Math.round(top + h)};
  });
}

function templateLines(kind: TemplateKind): InkLine[] {
  if (kind === 'ruled') {
    // A ruled page: a thin line every 64 px across the page, and a thin upright line at the left.
    const out: InkLine[] = [];
    for (let y = 200; y < SIZE.height - 100; y += 64) {
      out.push({a: {x: 0, y}, b: {x: SIZE.width, y}, width: 2});
    }
    out.push({a: {x: 180, y: 0}, b: {x: 180, y: SIZE.height}, width: 2});
    return out;
  }
  if (kind === 'slanted') {
    return SLANTED_PANELS.flatMap(c => c.map((p, i) => ({a: p, b: c[(i + 1) % 4], width: 8})));
  }
  return templatePanels().flatMap(r => {
    const c = [
      {x: r.left, y: r.top},
      {x: r.right, y: r.top},
      {x: r.right, y: r.bottom},
      {x: r.left, y: r.bottom},
    ];
    return c.map((p, i) => ({a: p, b: c[(i + 1) % 4], width: 8}));
  });
}

/** The ink of each kind of template, painted once for all the pages a test file asks for; nothing writes to it. */
const inkCells = new Map<TemplateKind, Uint8Array>();

/** The template's ink, one byte per pixel. */
function inkOf(kind: TemplateKind): InkPixels {
  const {width, height} = SIZE;
  const cells = inkCells.get(kind) ?? paintedInk(templateLines(kind));
  inkCells.set(kind, cells);
  return {width, height, ink: (x, y) => x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] === 1};
}

/** The pixels of each line, `width` px wide. */
function paintedInk(lines: InkLine[]): Uint8Array {
  const {width, height} = SIZE;
  const cells = new Uint8Array(width * height);
  for (const l of lines.filter(s => s.a.x !== s.b.x && s.a.y !== s.b.y)) {
    // A slanted line: the pixels whose middle lies within half its width of it.
    const half = l.width / 2;
    const [dx, dy] = [l.b.x - l.a.x, l.b.y - l.a.y];
    const len2 = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.floor(Math.min(l.a.y, l.b.y) - half)); y <= Math.min(height - 1, Math.ceil(Math.max(l.a.y, l.b.y) + half)); y++) {
      // Only the columns near the line on this row: a pixel within half the width of it lies no further along the row.
      const middle = l.a.x + (dx * (y + 0.5 - l.a.y)) / dy - 0.5;
      const reach = (half * Math.sqrt(len2)) / Math.abs(dy) + 1;
      for (let x = Math.max(0, Math.floor(Math.max(Math.min(l.a.x, l.b.x) - half, middle - reach))); x <= Math.min(width - 1, Math.ceil(Math.min(Math.max(l.a.x, l.b.x) + half, middle + reach))); x++) {
        const t = Math.max(0, Math.min(1, ((x + 0.5 - l.a.x) * dx + (y + 0.5 - l.a.y) * dy) / len2));
        if (Math.hypot(x + 0.5 - l.a.x - t * dx, y + 0.5 - l.a.y - t * dy) <= half) {
          cells[y * width + x] = 1;
        }
      }
    }
  }
  for (const l of lines.filter(s => s.a.x === s.b.x || s.a.y === s.b.y)) {
    const half = l.width / 2;
    const x0 = Math.max(0, Math.round(Math.min(l.a.x, l.b.x) - (l.a.x === l.b.x ? half : 0)));
    const x1 = Math.min(width, Math.round(Math.max(l.a.x, l.b.x) + (l.a.x === l.b.x ? half : 0)));
    const y0 = Math.max(0, Math.round(Math.min(l.a.y, l.b.y) - (l.a.y === l.b.y ? half : 0)));
    const y1 = Math.min(height, Math.round(Math.max(l.a.y, l.b.y) + (l.a.y === l.b.y ? half : 0)));
    for (let y = y0; y < Math.max(y1, y0 + 1); y++) {
      cells.fill(1, y * width + x0, y * width + Math.max(x1, x0 + 1));
    }
  }
  return cells;
}

/** The user's freehand pen strokes, which are never walls: `count` of them spread over the page. */
function penStrokes(count: number): ReadElement[] {
  return Array.from({length: count}, (_x, k) => {
    const start = {x: 300 + ((k * 397) % 1300), y: 300 + ((k * 631) % 1900)};
    const points = Array.from({length: 24}, (_y, j) => ({x: start.x + j * 4, y: start.y + Math.sin(j / 3) * 30}));
    return {ref: k, el: {type: 0, numInPage: k, layerNum: 0, stroke: {penColor: 0}}, points, white: false, order: k, straight: false} as ReadElement;
  });
}

/** The owner's own drawing on the 'slanted' page: a thin straight line in the left column, a circle and a cross in the top right. */
function ownersDrawing(from: number): ReadElement[] {
  const straight = (ref: number, a: Point, b: Point): ReadElement =>
    ({ref, el: {type: 0, numInPage: ref, layerNum: 0, stroke: {penColor: 0}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 3}) as ReadElement;
  const pen = (ref: number, points: Point[]): ReadElement => ({ref, el: {type: 0, numInPage: ref, layerNum: 0, stroke: {penColor: 0}}, points, white: false, order: ref, straight: false}) as ReadElement;
  const circle = Array.from({length: 60}, (_x, k) => ({x: 1379 + 255 * Math.cos((k / 59) * 2 * Math.PI), y: 659 + 260 * Math.sin((k / 59) * 2 * Math.PI)}));
  return [
    straight(from, {x: 503, y: 498}, {x: 503, y: 1795}),
    pen(from + 1, circle),
    pen(from + 2, [{x: 1350, y: 900}, {x: 1490, y: 700}]),
    pen(from + 3, [{x: 1420, y: 720}, {x: 1550, y: 820}]),
  ];
}

/**
 * What Start again works out on, as the main page hands it over: the page without the template and with nothing ticked
 * under Panel layers, and this plugin's lines on every layer (`everyOwnLine`).
 */
export function startAgainPage(kind: TemplateKind, strokes = 4): {page: PlanPage; lines: PageLines} {
  const elements = kind === 'slanted' ? ownersDrawing(0) : penStrokes(strokes);
  const bare = pageLinesFor(null, SIZE, elements, new Set(), LAYERS);
  return {page: {walls: bare.without(new Set()), lines: bare, size: SIZE, margin: MARGIN, planOn: 'outlines'}, lines: everyOwnLine(SIZE, elements, LAYERS)};
}

/** The walls of the lines of 4 px and more, painted straight into the cells, without the template reader. */
function paintedWalls(kind: TemplateKind): CellGrid {
  const thick = templateLines(kind).filter(l => l.width >= 4);
  return applyPageStrokes(
    emptyGrid(SIZE),
    thick.map((l, order): PageStroke => ({points: [l.a, l.b], white: false, order, straight: true, widthPx: l.width})),
  ).walls;
}

/** The walls the template reader finds in the template's ink, as the plugin reads a page (TASK-0138). */
function readWalls(kind: TemplateKind): CellGrid {
  const {ink} = inkOf(kind);
  const cells = new Uint8Array(SIZE.width * SIZE.height);
  for (let y = 0; y < SIZE.height; y++) {
    for (let x = 0; x < SIZE.width; x++) {
      cells[y * SIZE.width + x] = ink(x, y) ? 1 : 0;
    }
  }
  return templateWalls({cols: SIZE.width, rows: SIZE.height, cell: 1, cells}, CELL);
}

/**
 * The page as the main page hands it to the plan, planned on outlines. The template's walls hold only its lines of 4 px
 * and more, as the template read leaves thin lines out (TASK-0032); its ink holds every line. With `read` the walls come
 * from the template reader, so that what it leaves out is left out here too.
 */
export function templatePage(kind: TemplateKind, strokes = 4, read = false): PlanPage {
  const template = read ? readWalls(kind) : paintedWalls(kind);
  const elements = kind === 'slanted' ? ownersDrawing(0) : penStrokes(strokes);
  const page = pageLinesFor(template, SIZE, elements, TICKED, LAYERS);
  return {walls: page.without(new Set()), lines: page, ink: inkOf(kind), size: SIZE, margin: MARGIN, planOn: 'outlines'};
}
