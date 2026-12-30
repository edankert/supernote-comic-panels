/**
 * TASK-0172: no thin line of an old border stays in an opening. The old borders of a template are soft: a dark grey pixel
 * line lies on each side of the ink. On the Supernote a level white mark planned at y, w wide, was seen to reach down to
 * y + floor((w - 1) / 2) and no further, which for an even width is a pixel less than the pixel model (`coversPixel`).
 * A border of 8 px gives a 10 px mark, and the grey line under the border stayed.
 */

import {sameGaps} from '../src/layouts';
import {sameMargins} from '../src/layouts';
import {CELL, type CellGrid} from '../src/pixels';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import {panelAtPoint, planPageLine, type LineChange, type PageLine, type PlannedLine, type SelectedPanel} from '../src/edits';
import type {Point, Rect, Size} from '../src/geometry';
import {whiteKeeper} from '../src/drawWhite';
import type {GapPanel} from '../src/whiteGaps';

const PAGES: Size[] = [
  {width: 1920, height: 2560},
  {width: 1404, height: 1872},
];

/**
 * What the Supernote was seen to paint of a level or upright white mark, across it, at the least: from the screenshot of
 * 2026-12-29, 20:32. A 10 px mark planned at y 1295 and 1899 reached y + 4, an 11 px mark at 1862 reached y + 5.
 */
function seenAcross(mark: PlannedLine, level: boolean): [number, number] {
  const at = level ? mark.a.y : mark.a.x;
  return [at - Math.floor(mark.widthPx / 2), at + Math.floor((mark.widthPx - 1) / 2)];
}

/** Two template panels, one after the other across the page, with borders `t` px thick and a gap between them. */
function twoPanels(size: Size, t: number, level: boolean) {
  const long = level ? size.height : size.width;
  const short = level ? size.width : size.height;
  // The first and last pixel line of the two borders that face each other across the gap.
  const first = Math.round(long / 2) - 21 - t + 1;
  const second = Math.round(long / 2) + 21;
  const spans: [number, number][] = [
    [120, first + t - 1],
    [second, long - 120],
  ];
  const grid: CellGrid = {cols: size.width, rows: size.height, cell: 1, cells: new Uint8Array(size.width * size.height)};
  const fill = (b: Rect) => {
    for (let y = b.top; y <= b.bottom; y++) {
      grid.cells.fill(1, y * size.width + b.left, y * size.width + b.right + 1);
    }
  };
  const box = (a: number, b: number, c: number, d: number): Rect => (level ? {left: c, right: d, top: a, bottom: b} : {left: a, right: b, top: c, bottom: d});
  for (const [from, to] of spans) {
    fill(box(from, from + t - 1, 120, short - 120));
    fill(box(to - t + 1, to, 120, short - 120));
    fill(box(from, to, 120, 120 + t - 1));
    fill(box(from, to, short - 120 - t + 1, short - 120));
  }
  return {ink: inkPixelsFromGrid(grid), walls: poolCells(grid, CELL), borders: [120, first, second, long - 120 - t + 1], short, long};
}

/** The level or upright white marks planned over the two facing borders when a slanted line cuts both panels. */
function marksOfCut(size: Size, t: number, level: boolean) {
  const p = twoPanels(size, t, level);
  const pt = (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const panels = [p.long / 4, (p.long * 3) / 4].map(v => panelAtPoint(p.walls, size, sameMargins(120), pt(p.short / 2, v)) as SelectedPanel);
  const mid = p.short / 2;
  const line: PageLine = {a: pt(mid - 60, 0), b: pt(mid + 60, p.long - 1), direction: level ? 'sideBySide' : 'stacked'};
  const r = planPageLine(p.walls, panels, line, {gaps: sameGaps(48), units: 864}, {walls: p.walls, changes: [], page: null, ink: p.ink});
  const marks = (r.change as LineChange).lines.filter(l => l.white && (level ? l.a.y === l.b.y : l.a.x === l.b.x));
  marks.sort((a, b) => (level ? a.a.y - b.a.y : a.a.x - b.a.x));
  // The four panels the cut leaves, corners on the middle of the borders, for the rule of "Layer" (TASK-0131).
  const lines = (r.change as LineChange).lines;
  const at = (along: number) => mid - 60 + (120 * along) / (p.long - 1);
  const half = t / 2;
  const panelsLeft: GapPanel[] = [p.borders.slice(0, 2), p.borders.slice(2)].flatMap(([from, to]) => {
    const [n, f] = [from + half, to + half];
    return [-1, 1].map(side => {
      const edge = side < 0 ? 120 + half : p.short - 120 - half;
      const corners = [pt(edge, n), pt(edge, f), pt(at(f) + side * 28.5, f), pt(at(n) + side * 28.5, n)];
      return {corners: (side < 0) === level ? corners : corners.reverse(), widths: [t, t, 9, t]};
    });
  });
  const keeps = whiteKeeper(panelsLeft, lines.filter(l => !l.white));
  return {marks, borders: p.borders, kept: marks.filter(keeps)};
}

describe('an opening cut through a soft template border is clean (TASK-0172)', () => {
  for (const size of PAGES) {
    for (const level of [true, false]) {
      // 8 px is the width that left the line; 9 px was clean.
      for (const t of [8, 9]) {
        it('covers the ink and the grey pixel line on each side: ' + (level ? 'level' : 'upright') + ' borders of ' + t + ' px on ' + size.width + ' x ' + size.height, () => {
          const {marks, borders, kept} = marksOfCut(size, t, level);
          // One mark over each of the four borders the cut opens, and "Layer" draws all of them.
          expect(marks).toHaveLength(4);
          expect(kept).toHaveLength(4);
          marks.forEach((mark, i) => {
            const [from, to] = seenAcross(mark, level);
            expect(from).toBeLessThanOrEqual(borders[i] - 1);
            expect(to).toBeGreaterThanOrEqual(borders[i] + t - 1 + 1);
            // No further than 3 px past the ink on either side, far inside the 42 px gap.
            expect(from).toBeGreaterThanOrEqual(borders[i] - 3);
            expect(to).toBeLessThanOrEqual(borders[i] + t - 1 + 3);
          });
        });
      }
    }
  }
});
