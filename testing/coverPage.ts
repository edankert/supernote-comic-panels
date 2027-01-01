/**
 * The page for TASK-0126: a template page, the lines Draw with "Layer on top" adds over its borders, and the same page as
 * the next opening reads it, with those lines on the panel layer. Pixels are asked with `coversPixel`. No device calls.
 */
import {coverLines, ownBlackLines, userLinesOf, type CoverLine} from '../src/coverLines';
import type {Point} from '../src/geometry';
import {poolCells} from '../src/inkPixels';
import {CELL} from '../src/pixels';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag, type Layer} from '../src/plan';
import {borderSides, emptyPlan, type Plan, type PlanPage} from '../src/requests';
import {hits} from './coverFast';
import {SIZE, templatePage, type TemplateKind} from './templatePage';

export const PANEL_LAYER = 1;
export const COVER_LAYERS: Layer[] = [
  {layerId: PANEL_LAYER, name: 'Panels'},
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
];

/** A line of this plugin or of the user's as the page's read gives it. */
export const readElement = (a: Point, b: Point, units: number, o: {tag?: string; layer?: number; ref: number; white?: boolean; penColor?: number}): ReadElement => ({
  ref: o.ref,
  el: {layerNum: o.layer ?? PANEL_LAYER, numInPage: o.ref, userData: o.tag ?? '', geometry: {points: [a, b], penColor: o.penColor ?? (o.white ? 254 : 0), penWidth: units}} as never,
  points: [a, b],
  white: !!o.white,
  order: o.ref,
  straight: true,
  widthPx: units / 96,
});

/** The covering lines of a page with nothing planned, as the first Draw works them out. */
export function coversOf(page: PlanPage, items: ReadElement[] = []): CoverLine[] {
  const elements = items.map(e => e.el as never);
  return coverLines(borderSides(emptyPlan(page)), ownBlackLines(elements, PANEL_LAYER, new Set()), userLinesOf(elements), page.ink);
}

/** The page as the next opening reads it: the template again and these lines on the panel layer, ticked. */
export function readBack(page: PlanPage, lines: {a: Point; b: Point; units: number; penColor?: number; white?: boolean}[], others: ReadElement[] = [], template = page.lines): PlanPage & {items: ReadElement[]} {
  const own: ReadElement[] = lines.map((l, i) => readElement(l.a, l.b, l.units, {tag: writeTag('aaaaaa', (l.white ? 'w' : 'b') + (i + 1)), ref: 500 + i, white: l.white, penColor: l.penColor}));
  const paint = template!.paint!();
  const pageLines = pageLinesFor(paint.base, SIZE, [...others, ...own], new Set([PANEL_LAYER, 0]), COVER_LAYERS);
  return {...page, walls: pageLines.without(new Set()), lines: pageLines, items: [...others, ...own]};
}

export const planOf = (page: PlanPage): Plan => emptyPlan(page);

/**
 * A template page of `testing/templatePage.ts` whose walls are the cells of its own ink, as on the Supernote. (`templatePage`
 * paints its walls as strokes, which lie a pixel off the ink.)
 */
export function templateKindPage(kind: TemplateKind): PlanPage {
  const page = templatePage(kind, 0);
  const ink = page.ink!;
  const cells = new Uint8Array(SIZE.width * SIZE.height);
  for (let y = 0; y < SIZE.height; y++) {
    for (let x = 0; x < SIZE.width; x++) {
      if (ink.ink(x, y)) {
        cells[y * SIZE.width + x] = 1;
      }
    }
  }
  const template = poolCells({cols: SIZE.width, rows: SIZE.height, cell: 1, cells}, CELL);
  const lines = pageLinesFor(template, SIZE, [], new Set([PANEL_LAYER, 0]), COVER_LAYERS);
  return {...page, walls: lines.without(new Set()), lines};
}

/** The pixels of the template's ink in a window that no drawn black line covers and no white mark hides. */
export function showingInk(ink: (x: number, y: number) => boolean, lines: {a: Point; b: Point; widthPx: number; white?: boolean}[], win: {left: number; top: number; right: number; bottom: number}): string[] {
  const out: string[] = [];
  const near = lines.filter(l => Math.max(l.a.x, l.b.x) >= win.left - 100 && Math.min(l.a.x, l.b.x) <= win.right + 100 && Math.max(l.a.y, l.b.y) >= win.top - 100 && Math.min(l.a.y, l.b.y) <= win.bottom + 100).map(l => ({a: l.a, b: l.b, widthPx: l.widthPx, white: !!l.white}));
  for (let y = win.top; y <= win.bottom; y++) {
    for (let x = win.left; x <= win.right; x++) {
      if (ink(x, y) && !near.some(l => hits(l, x, y))) {
        out.push(x + ',' + y);
        if (out.length > 8) {
          return out;
        }
      }
    }
  }
  return out;
}
