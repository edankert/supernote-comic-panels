/**
 * Where a line shows while the pen is down (TASK-0086): the line to add follows the pen across the panels it would cut, at
 * the place Snap puts it, and the line planned when the pen lifts lies where it showed. A dragged grip shows its line the
 * same way. Nothing is planned, no walls are painted and no panel is filled while the pen is down.
 */
import {changeLine, addLine, emptyPlan, heldLine, heldSnapTargets, measureOneMore, outlinesOf, selectionAfter, type LineRef, type Plan, type PlanPage} from '../src/requests';
import {moveGrip} from '../src/edits';
import * as requests from '../src/requests';
import * as fastWalls from '../src/fastWalls';
import * as pixels from '../src/pixels';
import type {Point, Rect} from '../src/geometry';
import type {SplitDirection} from '../src/layouts';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {gripAtPen, lineAtPen, penLineSegments, samePenLine, warmLinePreview} from '../src/lineAtPen';

const SIZE = {width: 1404, height: 1872};
const BOX: Rect = {left: 100, top: 100, right: 1304, bottom: 1772};
const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
const element = (ref: number, [a, b]: [Point, Point]): ReadElement => ({
  ref,
  el: {layerNum: 1, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}},
  points: [a, b],
  white: false,
  order: ref,
  straight: true,
  widthPx: 6,
});
/** A page of panels of this plugin's own lines, planned on outlines as the working page plans it. */
function pageOf(boxes: Rect[], planOn: 'cells' | 'outlines' = 'outlines'): PlanPage {
  const lines = pageLinesFor(null, SIZE, boxes.flatMap(sidesOf).map((s, i) => element(i, s)), new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(60), planOn};
}
const GAP = 48;
const OPTIONS = {gaps: sameGaps(GAP), units: 576};
const along = (d: SplitDirection, p: Point) => (d === 'sideBySide' ? p.x : p.y);

/** A plan as the working page holds it after a press: its outlines measured, as the page does right after the press shows. */
function kept(plan: Plan): Plan {
  outlinesOf(plan);
  return plan;
}
/** The plan with a line added at a place, as the lift adds it. */
function added(plan: Plan, points: Point[], at: Point, direction: SplitDirection, snap: boolean) {
  return addLine(plan, points, {at, direction, options: OPTIONS, snap});
}
/** Where the planned line's gap lies along the page. */
function plannedAt(plan: Plan, done: ReturnType<typeof addLine>): number {
  const held = heldLine(done.plan!, done.line);
  expect(held).not.toBeNull();
  return along(held!.direction, held!.ends[0]);
}

/** How many times walls were painted, panels filled and the plan worked out while `run` ran. */
function work(run: () => void): {paint: number; fill: number; planned: number} {
  const spies = [jest.spyOn(fastWalls, 'paintStrokes'), jest.spyOn(fastWalls, 'pageStrokeWalls'), jest.spyOn(pixels, 'applyPageStrokes'), jest.spyOn(pixels, 'floodFill')];
  const plans = [jest.spyOn(requests, 'addRequest'), jest.spyOn(requests, 'addLine'), jest.spyOn(requests, 'changeLine'), jest.spyOn(requests, 'changeRequest'), jest.spyOn(requests, 'planWalls')];
  const builds = fastWalls.wallBuilds();
  run();
  const [a, b, c, fill] = spies.map(s => s.mock.calls.length);
  const planned = plans.reduce((n, s) => n + s.mock.calls.length, 0);
  [...spies, ...plans].forEach(s => s.mockRestore());
  return {paint: a + b + c + fastWalls.wallBuilds() - builds, fill, planned};
}

/** A small random number maker, so a failing case can be run again. */
function randomOf(seed: number): () => number {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

describe('the line to add while the pen is down (TASK-0086)', () => {
  it('runs across the whole picture at the pen while the kept panels are not known, and the lift decides', () => {
    const plan = emptyPlan(pageOf([BOX]));
    const shown = lineAtPen(plan, [], {x: 500, y: 900}, 'sideBySide', GAP, true);
    expect(shown).toEqual({direction: 'sideBySide', at: 500, spans: [[0, SIZE.height]], snapped: null, known: false});
    expect(penLineSegments(shown)).toEqual([[{x: 500, y: 0}, {x: 500, y: SIZE.height}]]);
    // A page planned on the cells keeps no panels for the pen.
    const cells = emptyPlan(pageOf([BOX], 'cells'));
    warmLinePreview(cells);
    expect(lineAtPen(cells, [], {x: 500, y: 900}, 'stacked', GAP, false).known).toBe(false);
  });

  it('runs across the panel under the pen, upright for a vertical line and level for a horizontal one', () => {
    const plan = emptyPlan(pageOf([BOX]));
    warmLinePreview(plan);
    const upright = lineAtPen(plan, [], {x: 500, y: 900}, 'sideBySide', GAP, false);
    expect(upright.known).toBe(true);
    expect(upright.at).toBe(500);
    expect(upright.spans).toHaveLength(1);
    const [top, bottom] = upright.spans[0];
    expect(top).toBeGreaterThanOrEqual(BOX.top - 8);
    expect(bottom).toBeLessThanOrEqual(BOX.bottom + 8);
    expect(bottom - top).toBeGreaterThan(BOX.bottom - BOX.top - 32);
    const level = lineAtPen(plan, [], {x: 500, y: 901}, 'stacked', GAP, false);
    expect(level.at).toBe(901);
    expect(level.spans[0][0]).toBeGreaterThanOrEqual(BOX.left - 8);
    expect(level.spans[0][1]).toBeLessThanOrEqual(BOX.right + 8);
  });

  it('with Snap on, shows at the middle or a third of the panel when the pen is near one', () => {
    const plan = emptyPlan(pageOf([BOX]));
    warmLinePreview(plan);
    const middle = (BOX.left + BOX.right) / 2;
    const shown = lineAtPen(plan, [], {x: middle + 10, y: 900}, 'sideBySide', GAP, true);
    expect(shown.snapped).toBe('middle');
    expect(Math.abs(shown.at - middle)).toBeLessThanOrEqual(4);
    const off = lineAtPen(plan, [], {x: middle + 10, y: 900}, 'sideBySide', GAP, false);
    expect(off.snapped).toBeNull();
    expect(off.at).toBe(middle + 10);
  });

  it('with nothing selected runs across every panel it crosses, wherever the pen is along the line (TASK-0106), and across the selected ones only when some are selected', () => {
    const left: Rect = {left: 100, top: 100, right: 680, bottom: 1772};
    const right: Rect = {left: 728, top: 100, right: 1304, bottom: 1772};
    const plan = emptyPlan(pageOf([left, right]));
    warmLinePreview(plan);
    for (const x of [400, 1000, 704, 30]) {
      const level = lineAtPen(plan, [], {x, y: 900}, 'stacked', GAP, false);
      expect([x, level.known]).toEqual([x, true]);
      expect(level.spans).toHaveLength(2);
      expect(level.spans[0][1]).toBeLessThan(700);
      expect(level.spans[1][0]).toBeGreaterThan(700);
    }
    // An upright line crosses the panel it lies in only.
    expect(lineAtPen(plan, [], {x: 400, y: 30}, 'sideBySide', GAP, false).spans).toHaveLength(1);
    expect(lineAtPen(plan, [], {x: 1000, y: 1000}, 'sideBySide', GAP, false).spans[0][0]).toBeLessThan(150);
    // One panel selected: only it.
    expect(lineAtPen(plan, [{x: 400, y: 500}], {x: 1000, y: 900}, 'stacked', GAP, false).spans).toHaveLength(1);
    const both = lineAtPen(plan, [{x: 400, y: 500}, {x: 1000, y: 500}], {x: 1000, y: 900}, 'stacked', GAP, false);
    expect(both.spans).toHaveLength(2);
    // An upright line crosses only the selected panel it lies in.
    expect(lineAtPen(plan, [{x: 400, y: 500}, {x: 1000, y: 500}], {x: 400, y: 900}, 'sideBySide', GAP, false).spans).toHaveLength(1);
  });

  it('with nothing selected on a page with no closed panel, runs across the area inside the margins (TASK-0106)', () => {
    const plan = emptyPlan(pageOf([]));
    warmLinePreview(plan);
    const shown = lineAtPen(plan, [], {x: 400, y: 900}, 'stacked', GAP, false);
    expect([shown.known, shown.spans]).toEqual([true, [[60, SIZE.width - 60]]]);
    // In the margin it crosses nothing: it shows across the picture, and the lift refuses it.
    expect(lineAtPen(plan, [], {x: 400, y: 20}, 'stacked', GAP, false).spans).toEqual([[0, SIZE.width]]);
    expect(added(plan, [], {x: 400, y: 20}, 'stacked', false).plan).toBeNull();
  });

  it('in the margin, outside every panel, shows across the picture; the lift there finds no panel', () => {
    const plan = emptyPlan(pageOf([BOX]));
    warmLinePreview(plan);
    const shown = lineAtPen(plan, [], {x: 50, y: 900}, 'sideBySide', GAP, true);
    expect(shown.spans).toEqual([[0, SIZE.height]]);
    expect(added(plan, [], {x: 50, y: 900}, 'sideBySide', true).plan).toBeNull();
  });

  it('lies where the line planned at the lift lies, on random pen places, with and without Snap and a selection', () => {
    const random = randomOf(86);
    const first = kept(added(emptyPlan(pageOf([BOX])), [], {x: 700, y: 900}, 'sideBySide', false).plan!);
    const pieces = selectionAfter(first);
    const four = emptyPlan(pageOf([{left: 100, top: 100, right: 680, bottom: 900}, {left: 728, top: 100, right: 1304, bottom: 900}, {left: 100, top: 948, right: 680, bottom: 1772}, {left: 728, top: 948, right: 1304, bottom: 1772}]));
    let compared = 0;
    for (const [name, plan, points] of [
      ['four panels, nothing selected', four, []],
      ['four panels, one selected', four, [{x: 400, y: 500}]],
      ['an empty plan', emptyPlan(pageOf([BOX])), []],
      ['after a line, nothing selected', first, []],
      ['after a line, its two pieces selected', first, pieces],
    ] as [string, Plan, Point[]][]) {
      warmLinePreview(plan);
      for (let i = 0; i < 24; i++) {
        const pen = {x: 160 + random() * 1080, y: 160 + random() * 1550};
        const direction: SplitDirection = random() < 0.5 ? 'sideBySide' : 'stacked';
        const snap = random() < 0.6;
        const shown = lineAtPen(plan, points, pen, direction, GAP, snap);
        expect([name, shown.known]).toEqual([name, true]);
        const done = added(plan, points, pen, direction, snap);
        if (!done.plan) {
          continue;
        }
        expect([name, i, shown.at]).toEqual([name, i, plannedAt(plan, done)]);
        expect([name, i, shown.snapped]).toEqual([name, i, done.snapped]);
        // The pen line covers the panels the planned line cuts: one stretch for each.
        const change = done.plan.steps[done.plan.steps.length - 1].changes[0];
        expect([name, i, shown.spans.length]).toEqual([name, i, change.kind === 'split' ? change.points.length : -1]);
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(40);
  });

  it('plans nothing, paints no walls and fills no panel while the pen moves', () => {
    const plan = kept(added(emptyPlan(pageOf([BOX])), [], {x: 700, y: 900}, 'sideBySide', false).plan!);
    const empty = emptyPlan(pageOf([BOX]));
    warmLinePreview(empty);
    const four = emptyPlan(pageOf([{left: 100, top: 100, right: 680, bottom: 900}, {left: 728, top: 100, right: 1304, bottom: 900}, {left: 100, top: 948, right: 680, bottom: 1772}, {left: 728, top: 948, right: 1304, bottom: 1772}]));
    warmLinePreview(four);
    // The page measures each panel's sides while it waits for a tap; a pen on several panels reads those, and paints nothing.
    for (let n = 0; measureOneMore(four) && n < 20; n++) {}
    for (const p of [plan, empty, four]) {
      const counted = work(() => {
        for (let x = 150; x < 1250; x += 7) {
          lineAtPen(p, [], {x, y: 400 + x / 3}, 'sideBySide', GAP, true);
          lineAtPen(p, [], {x, y: 400 + x / 3}, 'stacked', GAP, true);
        }
      });
      expect([p === plan ? 'plan' : p === empty ? 'empty' : 'four', counted]).toEqual([p === plan ? 'plan' : p === empty ? 'empty' : 'four', {paint: 0, fill: 0, planned: 0}]);
    }
    // The count sees planning: the lift's own call is counted.
    expect(work(() => added(empty, [], {x: 500, y: 900}, 'sideBySide', true)).planned).toBeGreaterThan(0);
  });

  it('two pen lines are the same on the screen when they differ by less than a screen unit', () => {
    const a = {direction: 'sideBySide' as const, at: 500, spans: [[100, 900]] as [number, number][], snapped: null, known: true};
    expect(samePenLine(a, {...a, at: 500.4}, 0.5)).toBe(true);
    expect(samePenLine(a, {...a, at: 503}, 0.5)).toBe(false);
    expect(samePenLine(a, {...a, spans: [[100, 900], [950, 1200]]}, 0.5)).toBe(false);
    expect(samePenLine(null, null, 0.5)).toBe(true);
    expect(samePenLine(a, null, 0.5)).toBe(false);
  });
});

describe('the line of a dragged grip (TASK-0086)', () => {
  const plan = kept(added(emptyPlan(pageOf([BOX])), [], {x: 700, y: 900}, 'sideBySide', false).plan!);
  const ref = {request: plan.steps[0].request.id, line: 0};
  const held = heldLine(plan, ref)!;

  it('the middle grip moves the line to the pen, as the release moves it', () => {
    const shown = gripAtPen(held, 'middle', {x: 640, y: 900}, false);
    const done = changeLine(plan, {line: ref, grip: 'middle', to: {x: 640, y: 900}, snap: false});
    expect(done.plan).not.toBeNull();
    const moved = heldLine(done.plan!, ref)!;
    expect(shown.line.a.x).toBe(moved.ends[0].x);
    expect(shown.line.b.x).toBe(moved.ends[1].x);
  });

  it('an end grip let go near straight shows the line straight with Snap on, as the release plans it', () => {
    const [top, bottom] = held.ends;
    const to = {x: bottom.x + 30, y: bottom.y};
    const shown = gripAtPen(held, 'to', to, true);
    expect(shown.degrees).toBe(0);
    expect(shown.line.b.x).toBe(top.x);
    expect(gripAtPen(held, 'to', to, false).degrees).toBeNull();
    const done = changeLine(plan, {line: ref, grip: 'to', to, snap: true});
    expect(done.degrees).toBe(0);
  });

  it('the middle grip shows the place Snap puts the line on with Snap on, as the release plans it (TASK-0085)', () => {
    const targets = heldSnapTargets(plan, ref);
    expect(targets).not.toBeNull();
    const found = targets!(moveGrip(held, 'middle', {x: 640, y: 900}));
    expect(found.length).toBeGreaterThan(0);
    const to = {x: found[0].at + 10, y: 900};
    const shown = gripAtPen(held, 'middle', to, true, targets);
    expect(shown.snapped).toBe(found[0].kind);
    const done = changeLine(plan, {line: ref, grip: 'middle', to, snap: true});
    expect(done.plan).not.toBeNull();
    expect(done.snapped).toBe(shown.snapped);
    const moved = heldLine(done.plan!, ref)!;
    expect(shown.line.a.x).toBe(moved.ends[0].x);
    expect(shown.line.b.x).toBe(moved.ends[1].x);
  });

  it('works out nothing while the pen drags', () => {
    const targets = heldSnapTargets(plan, ref);
    const counted = work(() => {
      for (let x = 300; x < 1100; x += 5) {
        gripAtPen(held, 'middle', {x, y: 900}, true);
        gripAtPen(held, 'middle', {x, y: 900}, true, targets);
        gripAtPen(held, 'from', {x, y: 100}, true);
      }
    });
    expect(counted).toEqual({paint: 0, fill: 0, planned: 0});
  });
});

describe('Snap puts a line in line with the gap beside it, in the preview, at the lift and on a move (TASK-0140)', () => {
  // A left column of two panels with a gap (borders on y 500 and 548) and a right column to cut.
  const COLUMN: Rect[] = [{left: 100, top: 100, right: 680, bottom: 500}, {left: 100, top: 548, right: 680, bottom: 1772}];
  const RIGHT: Rect = {left: 728, top: 100, right: 1304, bottom: 1772};
  const page = () => emptyPlan(pageOf([...COLUMN, RIGHT]));
  const PEN = (y: number): Point => ({x: 1000, y});

  it('the grey line shows on the gap place, and the line planned at the lift lies there', () => {
    const plan = page();
    warmLinePreview(plan);
    // The new gap is 48 px wide: a border of it on y 500 puts its middle on y 476, one on y 548 on y 572 (524 is the gap beside it).
    for (const [y, want] of [[491, 524], [552, 524], [470, 524]] as const) {
      const shown = lineAtPen(plan, [], PEN(y), 'stacked', GAP, true);
      expect([y, shown.snapped, shown.at]).toEqual([y, 'gap', want]);
      const done = added(plan, [], PEN(y), 'stacked', true);
      expect([done.snapped, plannedAt(plan, done)]).toEqual(['gap', want]);
    }
    // 41 px from the border place there is nothing to snap to; with Snap off nothing changes.
    expect(lineAtPen(plan, [], PEN(524 + 65), 'stacked', GAP, true)).toMatchObject({snapped: null, at: 589});
    expect(lineAtPen(plan, [], PEN(491), 'stacked', GAP, false)).toMatchObject({snapped: null, at: 491});
  });

  it('where the line would be refused at the border place, it goes where the pen was', () => {
    const plan = page();
    warmLinePreview(plan);
    // The border on y 100 puts a place on y 124, which would leave the upper panel 0 px high; the pen at 148 is 24 px from it.
    const done = added(plan, [], PEN(148), 'stacked', true);
    expect([done.snapped, plannedAt(plan, done)]).toEqual([null, 148]);
    expect(done.plan).not.toBeNull();
  });

  it('a planned line moved with its middle grip, and its grey line, snap to the gap place', () => {
    // The panel is tapped first, so the line cuts that one: with none selected it would cut every panel it crosses (TASK-0106).
    const first = added(page(), [PEN(900)], PEN(900), 'stacked', false);
    const plan = first.plan!;
    const ref = first.line as LineRef;
    const moved = changeLine(plan, {line: ref, grip: 'middle', to: PEN(491), snap: true});
    expect([moved.snapped, heldLine(moved.plan!, ref)!.ends[0].y]).toEqual(['gap', 524]);
    const held = heldLine(plan, ref)!;
    const shown = gripAtPen(held, 'middle', PEN(491), true, heldSnapTargets(plan, ref));
    expect([shown.snapped, shown.line.a.y]).toEqual(['gap', 524]);
    expect(changeLine(plan, {line: ref, grip: 'middle', to: PEN(589), snap: true}).snapped).toBeNull();
    expect(changeLine(plan, {line: ref, grip: 'middle', to: PEN(491), snap: false}).snapped).toBeNull();
  });
});
