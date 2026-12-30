/**
 * TASK-0172: no grey line of a soft template border stays where Draw takes it away: after a moved border, a Merge,
 * Border off, a Border width pick, and on slanted borders. The borders of the template this was seen on fade over 2 px
 * (242, 170, 53, 6, 0, ..., 29, 145, 233), while this plugin's own lines are sharp. So a white mark must reach 1 px past
 * the dark ink on both sides, also where the Supernote paints an even-width mark a pixel short of the pixel model.
 */
import {hits} from '../testing/coverFast';
import {sameGaps, sameMargins} from '../src/layouts';
import {CELL, type CellGrid} from '../src/pixels';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import {panelAtPoint, planMerge, planMoveBorder, planRemove, planStyle, type LineChange, type PlannedLine, type SelectedPanel} from '../src/edits';
import type {Point, Size} from '../src/geometry';

const PAGES: Size[] = [
  {width: 1920, height: 2560},
  {width: 1404, height: 1872},
];

/**
 * What the Supernote surely paints of a mark. An odd width lies where the pixel model says. An even width was seen to lie
 * up to 1 px off it (screenshot of 2026-12-29, 20:32), so only what both places cover counts.
 */
const surely = (l: PlannedLine, x: number, y: number) => hits(l, x, y) && (Math.round(l.widthPx) % 2 === 1 || hits(l, x + 1, y + 1));

type Scene = {walls: CellGrid; ink: ReturnType<typeof inkPixelsFromGrid>; size: Size};

function scene(size: Size, inked: (x: number, y: number) => boolean): Scene {
  const cells = new Uint8Array(size.width * size.height);
  for (let y = 0; y < size.height; y++) {
    for (let x = 0; x < size.width; x++) {
      cells[y * size.width + x] = inked(x, y) ? 1 : 0;
    }
  }
  const grid = {cols: size.width, rows: size.height, cell: 1, cells};
  return {walls: poolCells(grid, CELL), ink: inkPixelsFromGrid(grid), size};
}

const ctx = (s: Scene) => ({walls: s.walls, changes: [], page: null, ink: s.ink});
function select(s: Scene, at: Point): SelectedPanel {
  const found = panelAtPoint(s.walls, s.size, sameMargins(120), at);
  if ('kind' in found) {
    throw new Error('no panel');
  }
  return found;
}

/** The pixels of `goes` that the change neither covers in white for sure nor paints black again. */
function grey(change: object, goes: [number, number][]): string[] {
  const lines = (change as {change: LineChange}).change.lines;
  const whites = lines.filter(l => l.white);
  const blacks = lines.filter(l => !l.white);
  return goes.filter(([x, y]) => !whites.some(l => surely(l, x, y)) && !blacks.some(l => hits(l, x, y))).map(([x, y]) => x + ',' + y).slice(0, 8);
}

describe('a soft template border that goes leaves no grey pixel (TASK-0172)', () => {
  for (const size of PAGES) {
    // 8 px gave an even mark width, which left the line.
    for (const t of [8, 9]) {
      describe(t + ' px on ' + size.width + ' x ' + size.height, () => {
        // Two panels side by side, each with its own border t px thick: ink from 131, and from 448.
        const inBox = (x: number, y: number, l: number, r: number) => x >= l && x <= r && y >= 131 && y <= 500 && (x < l + t || x > r - t || y < 131 + t || y > 500 - t);
        const two = scene(size, (x, y) => inBox(x, y, 131, 400) || inBox(x, y, 448, 717));
        const first = () => select(two, {x: 260, y: 300});
        /** The rows or columns from one before the ink to one after it, over a stretch away from the corners. */
        const level = (y0: number) => Array.from({length: 200}, (_v, i) => Array.from({length: t + 2}, (_w, k): [number, number] => [170 + i, y0 - 1 + k])).flat();
        const upright = (x0: number) => Array.from({length: 300}, (_v, i) => Array.from({length: t + 2}, (_w, k): [number, number] => [x0 - 1 + k, 170 + i])).flat();
        const sides = () => [level(131), level(501 - t), upright(131), upright(401 - t)];

        it('Border off', () => {
          const change = planRemove(two.walls, [first()], 'selected', ctx(two));
          sides().forEach(side => expect(grey(change, side)).toEqual([]));
        });
        it('a Border width pick', () => {
          const change = planStyle(two.walls, [first()], {units: 384, penColor: 0}, ctx(two));
          sides().forEach(side => expect(grey(change, side)).toEqual([]));
        });
        it('a moved border', () => {
          const change = planMoveBorder(two.walls, [first()], 'bottom', -40, ctx(two), size);
          expect(grey(change, level(501 - t))).toEqual([]);
        });
        it('Merge', () => {
          const change = planMerge(two.walls, [first(), select(two, {x: 580, y: 300})], {gaps: sameGaps(48), units: 960, penColor: 0}, ctx(two));
          expect(grey(change, upright(401 - t))).toEqual([]);
          expect(grey(change, upright(448))).toEqual([]);
        });
      });

      // The left side of one panel slants, from x 135 at the top; its other sides are level and upright.
      it.each([2, 5, 10, 20, 35])('a slanted border at %i degrees, ' + t + ' px on ' + size.width + ' x ' + size.height, degrees => {
        const lean = Math.tan((degrees * Math.PI) / 180);
        const away = (x: number, y: number) => (x + 0.5 - 135 - lean * (y + 0.5 - 135)) / Math.hypot(1, lean);
        const s = scene(size, (x, y) => {
          if (y < 131 || y > 499 || x > 600) {
            return false;
          }
          const d = away(x, y);
          return Math.abs(d) < t / 2 || (d > 0 && (y < 131 + t || y > 499 - t || x > 600 - t));
        });
        const at = {x: 450, y: 300};
        const goes: [number, number][] = [];
        for (let y = 170; y <= 460; y++) {
          for (let x = 100; x <= 420; x++) {
            if (Math.abs(away(x, y)) < t / 2 + 1) {
              goes.push([x, y]);
            }
          }
        }
        for (const change of [planRemove(s.walls, [select(s, at)], 'selected', ctx(s)), planStyle(s.walls, [select(s, at)], {units: 384, penColor: 0}, ctx(s))]) {
          // A mark's ends are whole pixels, so one far pixel of the soft edge may stay; a pixel is no line.
          expect(grey(change, goes).length).toBeLessThanOrEqual(1);
        }
      });
    }
  }
});
