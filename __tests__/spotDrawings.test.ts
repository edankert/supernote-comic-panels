/**
 * A drawing with straight stretches is no border (TASK-0109). The long straight runs of wall cells that find a template
 * panel's sides must not let a drawing inside a panel cut down the empty place left when its border is taken off, or what
 * is left of the panel when one side is off. Ruled and squared paper still counts as a new page.
 *
 * The rectangles after Border off are the ones the version before this task found for the same pages.
 */
import type {Point} from '../src/geometry';
import type {ReadElement} from '../src/panels';
import type {Side} from '../src/edits';
import {applyPageStrokes, emptyGrid, type PageStroke} from '../src/pixels';
import {pageLinesFor, writeTag, type Layer} from '../src/plan';
import {addRequest, emptyPlan, selectionOf, toggleAt, type Plan, type PlanPage} from '../src/requests';
import {MARGIN, SIZE} from '../testing/tapPage';

const LAYERS: Layer[] = [
  {layerId: 2, name: 'Panels'},
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
];
const RECTS = [[120, 120, 936, 1256], [984, 120, 1800, 1256], [120, 1304, 936, 2440], [984, 1304, 1800, 2440]];
type Line = [Point, Point];
const at = (x: number, y: number): Point => ({x, y});
const box = (l: number, t: number, r: number, b: number): Line[] => [[at(l, t), at(r, t)], [at(r, t), at(r, b)], [at(r, b), at(l, b)], [at(l, b), at(l, t)]];

const own = (ref: number, [a, b]: Line) =>
  ({ref, el: {layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 6}) as ReadElement;
const user = (ref: number, [a, b]: Line) =>
  ({ref, el: {type: 700, layerNum: 2, numInPage: ref, userData: '', geometry: {points: [a, b], penColor: 0, penWidth: 800}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 8}) as ReadElement;

/** Four panels of this plugin, with a drawing on a ticked layer or in the page template. */
function page(drawing: Line[], where: 'layer' | 'template'): PlanPage {
  const elements = RECTS.flatMap(([l, t, r, b]) => box(l, t, r, b)).map((line, i) => own(i, line));
  if (where === 'layer') {
    drawing.forEach(line => elements.push(user(elements.length, line)));
  }
  const template =
    where === 'template'
      ? applyPageStrokes(emptyGrid(SIZE), drawing.map(([a, b], order): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx: 8}))).walls
      : null;
  const lines = pageLinesFor(template, SIZE, elements, new Set([2, 0, -1]), LAYERS);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN, planOn: 'outlines'};
}

/** A level and an upright stretch of `len` px, from (x, y). */
const corner = (x: number, y: number, len: number): Line[] => [[at(x, y), at(x + len, y)], [at(x, y), at(x, y + len)]];

function select(plan: Plan, p: Point): Point[] {
  const r = toggleAt(plan, [], p);
  if (r.outcome !== 'added') {
    throw new Error('no panel at ' + p.x + ',' + p.y + ': ' + r.outcome);
  }
  return r.points;
}

const boundsAt = (plan: Plan, p: Point) => {
  const {left, top, right, bottom} = selectionOf(plan, select(plan, p)).panels[0].bounds;
  return [left, top, right, bottom];
};

function borderOff(plan: Plan): Plan {
  return addRequest(plan, {kind: 'remove', panels: select(plan, at(150, 150))}).plan!;
}

const PANEL = [120, 120, 936, 1256];

describe.each([100, 250, 400])('a drawing with straight stretches of %i px in the first panel', len => {
  const drawings = [corner(270, 270, len), corner(520, 520, len), box(270, 270, 270 + len, 270 + len).slice(0, 3)];

  it.each(drawings)('in the template leaves the empty place after Border off as the panel was (%#)', (...drawing) => {
    const plan = borderOff(emptyPlan(page(drawing, 'template')));
    expect(boundsAt(plan, at(880, 1200))).toEqual(PANEL);
  });

  it.each(drawings)('leaves a panel with one side off its own rectangle, and the panel says which side is off (%#)', (...drawing) => {
    for (const where of ['layer', 'template'] as const) {
      const start = emptyPlan(page(drawing, where));
      const points = select(start, at(880, 1200));
      const off = addRequest(start, {kind: 'remove', side: 'top', panels: points}).plan!;
      expect(boundsAt(off, at(880, 1200))).toEqual(PANEL);
      const [{has}] = selectionOf(off, select(off, at(880, 1200))).panels;
      expect((['top', 'right', 'bottom', 'left'] as Side[]).map(s => has?.[s])).toEqual([false, true, true, true]);
    }
  });
});

it('a drawing line on a ticked layer does not change the shape Border off keeps (TASK-0117)', () => {
  const plan = borderOff(emptyPlan(page(corner(270, 270, 250), 'layer')));
  expect(boundsAt(plan, at(850, 1200))).toEqual(PANEL);
});

const INSIDE = [120, 120, 1800, 2440];
describe.each([
  ['ruled paper', 90, 4, [] as number[], [[0, 1196, 1920, 1276], [0, 0, 1920, 196], [0, 928, 1920, 1004]]],
  ['ruled paper with a margin line', 90, 4, [200], [[208, 1196, 1920, 1276], [0, 0, 196, 196], [0, 928, 196, 1004]]],
  ['5 mm squared paper', 59, 2, null, [INSIDE, INSIDE, INSIDE]],
])('a new page on %s', (_name, step, width, upright, before) => {
  const lines: Line[] = [];
  for (let y = 200; y < SIZE.height - 100; y += step) {
    lines.push([at(0, y), at(SIZE.width, y)]);
  }
  (upright ?? Array.from({length: Math.floor(SIZE.width / step) - 1}, (_x, i) => (i + 1) * step)).forEach(x => lines.push([at(x, 0), at(x, SIZE.height)]));
  // The template read leaves lines under 4 px out of the walls.
  const thick = width >= 4 ? lines : [];
  const template = applyPageStrokes(emptyGrid(SIZE), thick.map(([a, b], order): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx: width}))).walls;
  const elements = pageLinesFor(template, SIZE, [], new Set([0, -1]), LAYERS);
  const plan = emptyPlan({walls: elements.without(new Set()), lines: elements, size: SIZE, margin: MARGIN, planOn: 'outlines'});

  it('means what it meant before when tapped', () => {
    const found = [at(960, 1280), at(130, 130), at(150, 1000)].map(p => toggleAt(plan, [], p)).map(r => (r.outcome === 'added' ? boundsAt(plan, r.points[0]) : r.outcome));
    expect(found).toEqual(before);
  });
});
