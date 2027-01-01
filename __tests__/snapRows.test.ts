/**
 * A line over several rows snaps while it is moved, also when the rows lie half a pixel or a pixel apart (TASK-0202).
 * @format
 */
import {changeHeld, heldAt, type HeldBorder} from '../src/outlineHeld';
import {heldSnapTargets} from '../src/outlineAsk';
import {toDrawPanels} from '../src/outlineDraw';
import {emptyPlan, planNow, type OutlinePlan} from '../src/outlinePlan';
import {readOutlines} from '../src/outlineRead';
import {acrossOf, type Outline} from '../src/outlineShape';
import {poolCells} from '../src/inkPixels';
import {gripAtPen} from '../src/lineAtPen';
import {panelPicture, rasterise} from '../src/panel-picture';
import {CELL} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {COVER_LAYERS, PANEL_LAYER} from '../testing/coverPage';
import {border, box, pageWith, panel} from '../testing/outlinePanels';

/** Where the line lies, between the two columns (upright) or the two rows (level). */
const X = 350;

/** Two or three rows of two panels, each row's gap `off[row]` further right: 0.5 makes only the gap a pixel wider. */
function rows(off: number[]): Outline[] {
  const height = 780 / off.length;
  return off.flatMap((by, i) => {
    const [top, bottom] = [60 + i * height, 40 + (i + 1) * height];
    return [box('a' + i, 60, top, X - 10 + (by === 0.5 ? 0 : by), bottom), box('b' + i, X + 10 + Math.ceil(by), top, 640, bottom)];
  });
}

/** The same panels with x and y changed about, so that the line is level. */
const turned = (panels: Outline[]) =>
  panels.map(o => {
    const [a, b, c, d] = o.corners.map(p => ({x: p.y, y: p.x}));
    return {...o, corners: [a, d, c, b]};
  });

/** The page painted as a Draw with "Template" paints it, and read again. */
function reread(panels: Outline[], level: boolean): OutlinePlan {
  const size = level ? {width: 900, height: 700} : {width: 700, height: 900};
  const margin = pageWith([]).margin;
  const painted = rasterise(panelPicture(toDrawPanels(emptyPlan({size, margin, panels, loose: []})), true));
  const cells = Uint8Array.from(painted, v => (v >= 0 ? 1 : 0));
  const ink = {...size, ink: (x: number, y: number) => x >= 0 && y >= 0 && x < size.width && y < size.height && cells[y * size.width + x] === 1};
  const lines = pageLinesFor(poolCells({cols: size.width, rows: size.height, cell: 1, cells}, CELL), size, [], new Set([PANEL_LAYER, 0]), COVER_LAYERS);
  return emptyPlan(readOutlines({walls: lines.without(new Set()), lines, ink, size, margin}));
}

const across = (h: HeldBorder, p: {x: number; y: number}) => acrossOf(h.direction, p);
const places = (h: HeldBorder) => h.pieces.map(q => q.line.map(p => across(h, p)));
const heldOn = (plan: OutlinePlan, level: boolean, selected: string[] = []) => heldAt(plan, level ? {x: 200, y: X} : {x: X, y: 200}, selected)!;
const along = (h: HeldBorder, v: number) => {
  // A quarter of the way along, clear of the lines that cross it.
  const mid = h.direction === 'sideBySide' ? (3 * h.ends[0].y + h.ends[1].y) / 4 : (3 * h.ends[0].x + h.ends[1].x) / 4;
  return h.direction === 'sideBySide' ? {x: v, y: mid} : {x: mid, y: v};
};

/** A drag of the middle grip to every few pixels: what the pen showed and what letting go planned. */
function sweep(plan: OutlinePlan, held: HeldBorder, from = 100) {
  const targets = heldSnapTargets(plan, held);
  return Array.from({length: 120}, (_, i) => {
    const to = along(held, from + i * 4);
    const pen = gripAtPen(held, 'middle', to, true, targets);
    const let_go = changeHeld(plan, held, {grip: 'middle', to, snap: true});
    return {pen, let_go};
  });
}

/** Every snap the pen shows is what letting go plans, with all pieces on that one place. Returns how many snapped. */
function agree(plan: OutlinePlan, held: HeldBorder, from?: number): number {
  let snaps = 0;
  for (const {pen, let_go} of sweep(plan, held, from)) {
    if (let_go.plan === plan) {
      continue;
    }
    expect(let_go.snapped ?? null).toBe(pen.snapped);
    if (pen.snapped) {
      snaps++;
      const at = across(held, pen.line.a);
      const after = heldAt(let_go.plan, along(held, at), [], 30)!;
      // One place for all pieces, and it is where the pen showed it, to the pixel the borders are written on.
      const found = places(after).flat();
      expect(Math.max(...found) - Math.min(...found)).toBeLessThan(1e-6);
      expect(Math.abs(found[0] - at)).toBeLessThanOrEqual(1);
      expect(after.pieces).toHaveLength(held.pieces.length);
    }
  }
  return snaps;
}

test.each([
  ['upright', 0.5],
  ['upright', 1],
  ['level', 0.5],
  ['level', 1],
])('a %s line over two rows %s px apart, read from a painted picture, snaps', (way, off) => {
  const level = way === 'level';
  const panels = rows([0, off]);
  const plan = reread(level ? turned(panels) : panels, level);
  const held = heldOn(plan, level);
  expect(held.pieces).toHaveLength(2);
  // The rows do lie apart, and the line shown is one straight line between them.
  expect(Math.abs(places(held)[1][0] - places(held)[0][0])).toBeCloseTo(off);
  expect(across(held, held.ends[0])).toBe(across(held, held.ends[1]));
  expect(heldSnapTargets(plan, held)({} as never).length).toBeGreaterThan(0);
  expect(agree(plan, held)).toBeGreaterThan(20);
});

test('three rows, and only the pieces beside selected panels', () => {
  const plan = emptyPlan(pageWith(rows([0, 1, 0.5])));
  const whole = heldOn(plan, false);
  expect(whole.pieces).toHaveLength(3);
  expect(agree(plan, whole)).toBeGreaterThan(20);
  const part = heldOn(plan, false, ['a0', 'a1']);
  expect(part.pieces).toHaveLength(2);
  expect(across(part, part.ends[0])).toBe(across(part, part.ends[1]));
  expect(heldSnapTargets(plan, part)({} as never).length).toBeGreaterThan(0);
});

test('an outer border over rows that lie apart snaps', () => {
  const plan = emptyPlan(pageWith([box('p0', 70, 80, 340, 300), box('p1', 70.5, 320, 340, 600)]));
  const held = heldAt(plan, {x: 72, y: 200})!;
  expect([held.outer, held.pieces.length]).toEqual([true, 2]);
  expect(agree(plan, held, 40)).toBeGreaterThan(0);
});

test('let go without Snap, each piece moves as far as the line did and keeps its place among the others', () => {
  const plan = emptyPlan(pageWith(rows([0, 1])));
  const held = heldOn(plan, false);
  const out = changeHeld(plan, held, {grip: 'middle', to: along(held, held.ends[0].x + 30), snap: false});
  expect(places(heldAt(out.plan, {x: held.ends[0].x + 30, y: 200}, [], 30)!)).toEqual(places(held).map(p => p.map(v => v + 30)));
});

test('a side read a pixel off straight counts as straight, and a move makes it level', () => {
  const lean = (x: number) => panel('a', [{x: 60, y: 80}, {x, y: 80}, {x: x + 1, y: 600}, {x: 60, y: 600}], border(8, 'template'));
  const other = panel('b', [{x: 359, y: 80}, {x: 640, y: 80}, {x: 640, y: 600}, {x: 360, y: 600}], border(8, 'template'));
  const plan = emptyPlan(pageWith([lean(339), other]));
  const held = heldAt(plan, {x: 350, y: 300})!;
  expect(held.ends[0].x).toBe(held.ends[1].x);
  expect(agree(plan, held)).toBeGreaterThan(20);
});

test('a slanted border is held as it lies and has no straight places', () => {
  const plan = emptyPlan(pageWith([panel('a', [{x: 60, y: 80}, {x: 320, y: 80}, {x: 360, y: 600}, {x: 60, y: 600}]), panel('b', [{x: 340, y: 80}, {x: 640, y: 80}, {x: 640, y: 600}, {x: 380, y: 600}])]));
  const held = heldAt(plan, {x: 350, y: 340})!;
  expect(held.ends.map(e => e.x)).toEqual([330, 370]);
  expect(heldSnapTargets(plan, held)({} as never)).toEqual([]);
});

test('a line this plan slanted by a pixel stays slanted', () => {
  const plan = emptyPlan(pageWith(rows([0])));
  const out = changeHeld(plan, heldOn(plan, false), {place: {a: {x: X, y: 60}, b: {x: X + 1, y: 820}, direction: 'sideBySide'}});
  expect(planNow(out.plan).panels).toHaveLength(2);
  expect(heldAt(out.plan, {x: X, y: 300})!.ends.map(e => e.x)).toEqual([X, X + 1]);
});
