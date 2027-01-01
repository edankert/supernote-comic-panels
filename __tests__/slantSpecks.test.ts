/**
 * No speck of the old side stays when a border with one panel on each side is slanted (TASK-0174): the page's lines and
 * then the planned ones are painted with round ends. A speck is a dark pixel off the new borders that no new line paints.
 * The template's page has its ink pixel by pixel, as on the device.
 */
import {plannedLines} from '../src/edits';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import {pageLinesFor} from '../src/plan';
import {CELL} from '../src/pixels';
import {
  changeLine,
  emptyPlan,
  planChanges,
  type PlanPage,
} from '../src/requests';
import type {Rect} from '../src/geometry';
import {pageOn} from '../testing/bothWays';
import {hits} from '../testing/coverFast';
import {
  MARGIN,
  SIZE,
  WIDTH,
  box,
  done,
  hold,
  pageOf,
  sidesOf,
  turned,
} from '../testing/runPages';
import {picture} from '../testing/runPicture';

/** Two panels narrow enough for a steep slant: the old corners were seen to keep pixels there. */
const ABOVE = [box(100, 100, 400, 376)];
const BELOW = [box(100, 424, 400, 700)];
/** How far the dragged end goes from where the border stood, in px. */
const BY = [-180, -135, 135, 180];

function templatePage(rects: Rect[]): PlanPage {
  const cells = new Uint8Array(SIZE.width * SIZE.height);
  for (const [a, b] of rects.flatMap(sidesOf)) {
    const line = {a, b, widthPx: WIDTH, white: false};
    for (
      let y = Math.min(a.y, b.y) - WIDTH;
      y <= Math.max(a.y, b.y) + WIDTH;
      y++
    ) {
      for (
        let x = Math.min(a.x, b.x) - WIDTH;
        x <= Math.max(a.x, b.x) + WIDTH;
        x++
      ) {
        if (hits(line, x, y)) {
          cells[y * SIZE.width + x] = 1;
        }
      }
    }
  }
  const grid = {cols: SIZE.width, rows: SIZE.height, cell: 1, cells};
  const lines = pageLinesFor(poolCells(grid, CELL), SIZE, [], new Set([1]), [
    {layerId: 1, name: 'Panels'},
  ]);
  return {
    walls: lines.without(new Set()),
    lines,
    ink: inkPixelsFromGrid(grid),
    size: SIZE,
    margin: MARGIN,
  };
}

for (const upright of [false, true]) {
  for (const kind of ['user', 'template'] as const) {
    it(
      (upright ? 'upright' : 'level') +
        ', ' +
        kind +
        ': no speck of the old side, and no hole',
      () => {
        const [above, below] = upright
          ? [ABOVE.map(turned), BELOW.map(turned)]
          : [ABOVE, BELOW];
        const at = (along: number, across: number) =>
          upright ? {x: across, y: along} : {x: along, y: across};
        const page =
          kind === 'user'
            ? pageOf([...above, ...below], kind)
            : templatePage([...above, ...below]);
        const plan = emptyPlan(pageOn(page, 'cells'));
        const line = hold(plan, at(200, 400), []).ref;
        const left: string[] = [];
        for (const grip of ['from', 'to'] as const) {
          for (const by of BY) {
            const a = done(
              changeLine(plan, {
                line,
                grip,
                to: at(grip === 'to' ? 400 : 100, 400 + by),
                snap: false,
              }),
            );
            const [first, last] =
              grip === 'to' ? [400, 400 + by] : [400 + by, 400];
            const {specks, holes} = picture(
              a,
              above,
              below,
              v => first + ((last - first) * (v - 100)) / 300,
              1,
              upright,
            );
            // The objects are made once, as `hits` works out a line's answer function once for each object.
            const blacks = plannedLines(planChanges(a))
              .filter(l => !l.white)
              .map(l => ({...l, white: false}));
            const old = specks.filter(p => {
              const [x, y] = p.split(',').map(Number);
              return !blacks.some(l => hits(l, x, y));
            });
            if (old.length + holes.length > 0) {
              left.push(
                grip +
                  ' ' +
                  by +
                  ' specks ' +
                  old.slice(0, 8).join(' ') +
                  ' holes ' +
                  holes.slice(0, 8).join(' '),
              );
            }
          }
        }
        expect(left).toEqual([]);
      },
    );
  }
}
