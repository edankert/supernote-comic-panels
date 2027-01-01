/**
 * For the tests of the panels saved in the background picture (TASK-0216): a picture painted as Draw paints it, read again
 * as the next opening reads it, with the template reader's own walls. No device calls.
 * @format
 */
import type {DrawPanels} from '../src/draw-panels';
import type {Size} from '../src/geometry';
import type {InkPixels} from '../src/inkPixels';
import {sameGaps, type Margins} from '../src/layouts';
import {readOutlines, outlinesFromSaved} from '../src/outlineRead';
import {type Outline, type OutlinePage, widthOf} from '../src/outlineShape';
import {panelPicture, rasterise} from '../src/panel-picture';
import {CELL, templateWalls} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {panelsBlockText, readPanelsBlock} from '../src/savedPanels';
import type {KeptShape} from '../src/edits';
import {COVER_LAYERS, PANEL_LAYER} from './coverPage';

export type Opening = {size: Size; margin: Margins; gaps?: number; shapes?: KeptShape[]};

/** The picture of these panels as a reading finds it. */
export function reread(draw: DrawPanels, {size, margin, gaps = 48, shapes}: Opening): OutlinePage {
  const picture = rasterise(panelPicture(draw, true));
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < size.width && y < size.height ? picture[y * size.width + x] : -1);
  const ink: InkPixels = {...size, ink: (x, y) => at(x, y) >= 0, grey: (x, y) => Math.max(0, at(x, y))};
  const cells = Uint8Array.from(picture, v => (v >= 0 ? 1 : 0));
  const template = templateWalls({cols: size.width, rows: size.height, cell: 1, cells}, CELL);
  const lines = pageLinesFor(template, size, [], new Set([PANEL_LAYER, 0]), COVER_LAYERS);
  return readOutlines({walls: lines.without(new Set()), lines, ink, size, margin, shapes, gaps: sameGaps(gaps)});
}

/** The same panels as the next opening takes them from the text Draw saves; the reason when it does not. */
export function fromText(draw: DrawPanels, {size, margin, gaps = 48, shapes}: Opening): {page: OutlinePage} | {why: string} {
  const made = panelsBlockText(draw);
  if ('why' in made) {
    return made;
  }
  const read = readPanelsBlock(made.text, size);
  return 'why' in read ? read : outlinesFromSaved(read.panels, {size, margin, shapes, gaps: sameGaps(gaps)});
}

/** What each panel is: its sides' states, widths and colours, and whether it was found open. */
export const looks = (o: Outline) => ({open: !!o.open, ink: !!o.ink, sides: o.sides.map(s => [s.state, s.state === 'drawn' ? widthOf(s) : 0, s.state === 'drawn' ? s.penColor : 0].join(' '))});

/** The furthest a corner of one lies from the same corner of the other, in page pixels. */
export const furthest = (a: Outline, b: Outline): number => Math.max(...a.corners.map((c, i) => Math.hypot(c.x - b.corners[i].x, c.y - b.corners[i].y)));
