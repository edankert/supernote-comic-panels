/**
 * Several Draws in a row with "Template", the way the app does them (TASK-0197, TASK-0199): the painted picture is read again
 * as panels, and those are painted again. Nothing may drift, whatever the colour, the width or the slant.
 * @format
 */
import type {InkPixels} from '../src/inkPixels';
import {poolCells} from '../src/inkPixels';
import type {Point} from '../src/geometry';
import {toDrawPanels} from '../src/outlineDraw';
import {changeHeld, heldAt} from '../src/outlineHeld';
import {emptyPlan, planNow, type OutlinePlan} from '../src/outlinePlan';
import {readOutlines} from '../src/outlineRead';
import {widthOf, type Outline, type OutlinePage} from '../src/outlineShape';
import {takeFromOutlines} from '../src/pageNumbers';
import {panelPicture, rasterise} from '../src/panel-picture';
import {CELL} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {COVER_LAYERS, PANEL_LAYER} from '../testing/coverPage';
import {border, box, panel} from '../testing/outlinePanels';
import {MARGIN, SIZE, SLANTED_PANELS} from '../testing/templatePage';

const paint = (plan: OutlinePlan): Int16Array => {
  const spec = panelPicture(toDrawPanels(plan), true);
  // Straight sides only, so not one pixel of the old picture is taken over.
  expect(spec.old).toBeNull();
  return rasterise(spec);
};

/** The page as the next opening reads it: black, dark grey and light grey count as ink, and a grey is kept (TASK-0201). */
function reread(picture: Int16Array): OutlinePlan {
  const cells = Uint8Array.from(picture, v => (v >= 0 ? 1 : 0));
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < SIZE.width && y < SIZE.height ? picture[y * SIZE.width + x] : -1);
  const ink: InkPixels = {width: SIZE.width, height: SIZE.height, ink: (x, y) => at(x, y) >= 0, grey: (x, y) => Math.max(0, at(x, y))};
  const template = poolCells({cols: SIZE.width, rows: SIZE.height, cell: 1, cells}, CELL);
  const lines = pageLinesFor(template, SIZE, [], new Set([PANEL_LAYER, 0]), COVER_LAYERS);
  return emptyPlan(readOutlines({walls: lines.without(new Set()), lines, ink, size: SIZE, margin: MARGIN}));
}

const pageOf = (panels: Outline[]): OutlinePlan => emptyPlan({size: SIZE, margin: MARGIN, panels, loose: []} as OutlinePage);
const real = (plan: OutlinePlan) => planNow(plan).panels.filter(o => !o.open && !o.area);
const looks = (plan: OutlinePlan) => real(plan).map(o => o.sides.map(s => [s.state, Math.round(widthOf(s)), s.penColor]));
const differ = (a: Int16Array, b: Int16Array) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
const numbers = (plan: OutlinePlan) => takeFromOutlines(real(plan), SIZE, {margins: MARGIN, gaps: {sideBySide: 48, stacked: 48}});

/** Every corner of `a` lies within `px` of a corner of the panel of `b` that stands in the same place. */
function expectNear(a: OutlinePlan, b: OutlinePlan, px: number) {
  const [was, now] = [real(a), real(b)];
  expect(now).toHaveLength(was.length);
  was.forEach((o, i) => o.corners.forEach((c: Point) => expect(Math.min(...now[i].corners.map(q => Math.hypot(q.x - c.x, q.y - c.y)))).toBeLessThanOrEqual(px)));
}

test('four Draws of straight panels in three colours and widths keep every panel, width, colour, gap and margin', () => {
  let plan = pageOf([
    box('p0', 120, 120, 900, 900, border(8, 'own', 0)),
    box('p1', 948, 120, 1800, 900, border(8, 'own', 157)),
    box('p2', 120, 948, 900, 1700, border(6, 'own', 201)),
    box('p3', 948, 948, 1800, 1700, border(12, 'own', 157)),
    box('p4', 120, 1748, 1800, 2440, border(8, 'own', 201)),
  ]);
  const [first, wanted] = [plan, looks(plan)];
  const pictures: Int16Array[] = [];
  const taken = [];
  for (let round = 0; round < 4; round++) {
    pictures.push(paint(plan));
    plan = reread(pictures[round]);
    expect(looks(plan)).toEqual(wanted);
    taken.push(numbers(plan));
  }
  expectNear(first, plan, 1);
  expect(taken.slice(1)).toEqual([taken[0], taken[0], taken[0]]);
  expect(pictures.slice(1).map((p, i) => differ(p, pictures[i]))).toEqual([0, 0, 0]);
});

test.each([0, 157, 201])('slanted panels in colour %i: two rounds of slanting, then two Draws that change nothing', colour => {
  let plan = pageOf(SLANTED_PANELS.map((c, i) => panel('p' + i, c, border(8, 'own', colour))));
  const count = real(plan).length;
  plan = reread(paint(plan));
  for (const by of [90, -140]) {
    // The first border between two panels side by side that can be held.
    const all = real(plan);
    const held = all.flatMap(o => {
      const xs = o.corners.map(c => c.x);
      const ys = o.corners.map(c => c.y);
      return [heldAt(plan, {x: Math.max(...xs) + 20, y: (Math.min(...ys) + Math.max(...ys)) / 2}, [], 60)];
    }).find(h => h && !h.blocked && !h.outer && h.direction === 'sideBySide')!;
    expect(held).toBeTruthy();
    const end = held.ends[1];
    const next = changeHeld(plan, held, {grip: 'to', to: {x: end.x + by, y: end.y}, snap: false});
    expect(next.plan).not.toBe(plan);
    const again = reread(paint(next.plan));
    // Where the plan put the panels is where they are read: no line runs past a corner, none is lost.
    expectNear(next.plan, again, 2);
    expect(looks(again)).toEqual(looks(next.plan).map(o => o.map(s => [s[0], 8, colour])));
    plan = again;
  }
  expect(real(plan)).toHaveLength(count);
  const third = paint(plan);
  const fourth = paint(reread(third));
  const fifth = paint(reread(fourth));
  expect([differ(third, fourth), differ(fourth, fifth)]).toEqual([0, 0]);
});
