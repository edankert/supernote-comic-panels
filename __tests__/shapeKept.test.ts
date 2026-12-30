/**
 * The shape of a panel without a border after a Draw and after the plugin is opened again (TASK-0117, part 2): the page's
 * mark gives it back to the plan, and no other reader of the page takes the mark for a border or a white mark.
 */
import type {KeptShape} from '../src/edits';
import type {Point} from '../src/geometry';
import type {ReadElement} from '../src/panels';
import {everyOwnLine, ownWhiteMarks, pageLinesFor, wallsForTicks, writeTag} from '../src/plan';
import {addRequest, borderOffDraft, emptyPlan, keptOutlinesShown, planChanges, selectionAfter, selectionOf, shapesToMark, toggleAt, withPage, type Plan, type PlanOn} from '../src/requests';
import {readShapeMark, shapeMarkSettings} from '../src/shapeMark';
import {pageOn} from '../testing/bothWays';
import {LAYERS, OPTIONS, SIZE, TICKED, planPageOf} from '../testing/tapPage';

const line = (ref: number, a: Point, b: Point, userData: string, units = 576, penColor = 0, layerNum = 2): ReadElement =>
  ({
    ref,
    el: {layerNum, numInPage: ref, userData, geometry: {points: [a, b], penColor, penWidth: units}},
    points: [a, b],
    white: false,
    order: ref,
    straight: true,
    widthPx: units / 96,
  } as ReadElement);
const boxes = (shapes: Point[][]) => shapes.flatMap((c, k) => c.map((p, i) => line(10 * k + i, p, c[(i + 1) % 4], writeTag('aaaaaa', 'b' + (10 * k + i + 1)))));
const corners = (left: number, top: number, right: number, bottom: number): Point[] => [
  {x: left, y: top},
  {x: right, y: top},
  {x: right, y: bottom},
  {x: left, y: bottom},
];

/** Left upright, right upright, and one with a slanted right side. */
const A = corners(120, 120, 900, 1200);
const B = corners(948, 120, 1800, 1200);
const SLANTED: Point[] = [
  {x: 120, y: 1248},
  {x: 900, y: 1248},
  {x: 780, y: 2440},
  {x: 120, y: 2440},
];
const WIDTHS = {top: 6, right: 6, bottom: 6, left: 6};
const shapeOf = (c: Point[]): KeptShape => ({corners: [c[0], c[1], c[2], c[3]], widths: WIDTHS});
const centre = (c: Point[]) => ({x: (c[0].x + c[2].x) / 2, y: (c[0].y + c[2].y) / 2});
const markLine = (shapes: KeptShape[], counter = 1) => line(90, {x: 2, y: 2}, {x: 10, y: 10}, writeTag('dddddd', 's1') + '|' + shapeMarkSettings(counter, SIZE, shapes), 100, 254);

/** The page as the plugin reads it after it was closed and opened again. */
function reopen(elements: ReadElement[], way: PlanOn): Plan {
  const shapes = readShapeMark(elements.map(e => e.el as {userData?: unknown}), SIZE)?.shapes ?? [];
  return emptyPlan({...pageOn(planPageOf(elements), way), shapes});
}

describe('the other readers of the page', () => {
  const mark = markLine([shapeOf(A)]);
  const lines = boxes([B]);

  it('see no border and no white mark in the mark', () => {
    const walls = (els: ReadElement[]) => wallsForTicks(null, SIZE, els, TICKED, LAYERS).cells;
    expect(walls([...lines, mark])).toEqual(walls(lines));
    expect(ownWhiteMarks([...lines, mark], TICKED)).toEqual([]);
    const page = pageLinesFor(null, SIZE, [...lines, mark], TICKED, LAYERS);
    expect([page.lines.length, page.whites?.length ?? 0]).toEqual([4, 0]);
  });

  it('but Start again takes it away with the other lines, on any layer', () => {
    const all = everyOwnLine(SIZE, [...lines, {...mark, el: {...(mark.el as object), layerNum: 0}} as ReadElement], LAYERS);
    expect(all.whites).toHaveLength(1);
    expect(all.whites![0]).toMatchObject({a: {x: 2, y: 2}, b: {x: 10, y: 10}, white: true, units: 100});
  });
});

describe.each(['cells', 'outlines'] as PlanOn[])('after the plugin is opened again, planned on %s', way => {
  it.each([
    ['an upright panel', A],
    ['a slanted panel', SLANTED],
  ])('Border off brings %s back on its exact corners', (_name, shape) => {
    // What the page holds after the Draw: the other panel's borders and the mark.
    const plan = reopen([...boxes([B]), markLine([shapeOf(shape)])], way);
    expect(keptOutlinesShown(plan)).toEqual([shapeOf(shape).corners]);
    const selected = selectionOf(plan, [centre(shape)]).panels;
    const draft = borderOffDraft(selected, OPTIONS)!;
    const back = addRequest(plan, draft).plan!;
    const lines = (planChanges(back)[0] as {lines: {a: Point; b: Point; white: boolean}[]}).lines;
    expect(lines.filter(l => !l.white)).toHaveLength(4);
    // Every border lies along a side of the shape: its two ends are within a border's width of that side's line.
    for (const {a, b} of lines.filter(l => !l.white)) {
      const onSide = shape.some((p, i) => {
        const q = shape[(i + 1) % 4];
        const off = (r: Point) => Math.abs((q.x - p.x) * (p.y - r.y) - (p.x - r.x) * (q.y - p.y)) / Math.hypot(q.x - p.x, q.y - p.y);
        return off(a) <= 4 && off(b) <= 4;
      });
      expect([a, b, onSide]).toEqual([a, b, true]);
    }
    expect(selectionAfter(back)).toBeDefined();
    expect(shapesToMark(back)).toEqual([]);
  });

  it('keeps the shape for the next mark while the panel stays without a border', () => {
    const plan = reopen([...boxes([B]), markLine([shapeOf(A)])], way);
    expect(shapesToMark(plan)).toEqual([shapeOf(A)]);
  });

  it('adds the shape of a panel turned off now to those of the mark', () => {
    const plan = reopen([...boxes([B]), markLine([shapeOf(A)])], way);
    const r = toggleAt(plan, [], centre(B));
    expect(r.outcome).toBe('added');
    const off = addRequest(plan, {kind: 'remove', panels: [centre(B)]}).plan!;
    expect(shapesToMark(off)).toHaveLength(2);
  });

  it('drops a shape a closed panel now covers', () => {
    const plan = reopen([...boxes([A]), markLine([shapeOf(A)])], way);
    expect(shapesToMark(plan)).toEqual([]);
  });

  it('drops every shape at Start again, also when the mark has no points to take away', () => {
    const plan = reopen([...boxes([B]), markLine([shapeOf(A)])], way);
    const start = addRequest(plan, {kind: 'start', lines: everyOwnLine(SIZE, boxes([B]), LAYERS), panels: []}).plan!;
    expect(shapesToMark(start)).toEqual([]);
    const bare = reopen([markLine([shapeOf(A)])], way);
    const again = addRequest(bare, {kind: 'start', lines: everyOwnLine(SIZE, [], LAYERS), panels: []}).plan!;
    expect(planChanges(again)).toHaveLength(1);
    expect(shapesToMark(withPage(again, again.page))).toEqual([]);
  });
});
