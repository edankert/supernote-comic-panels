/**
 * A border with several panels on a side slants, and they all follow (TASK-0173): each panel gets a slanted side, and each
 * border that ends at the slanted one ends at its own height on it. The pages are made up: this plugin's lines, the user's
 * straight lines and template borders, level and upright.
 */
import type {Point, Rect} from '../src/geometry';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import type {ReadElement} from '../src/panels';
import {CELL} from '../src/pixels';
import {hits} from '../testing/coverFast';
import {panelAtPoint, plannedLines, removedPageLines} from '../src/edits';
import {MOVE_INTO_PANEL_MESSAGE, OUTER_SLANT_SIDES_MESSAGE, moveTooNarrowLine, pageLinesFor, writeTag} from '../src/plan';
import {addLine, addRequest, changeLine, changeSetting, emptyPlan, heldSnapTargets, planChanges, planWalls, pressed, removeHeld, undoPress, wholeLine, whyNoSlant, type Plan, type PlanPage} from '../src/requests';
import {firstDifference, pageOn} from '../testing/bothWays';
import {KINDS, MARGIN, OPTIONS, SHAPES, SIZE, WAYS, WIDTH, box, done, hold, middle, pageOf, sidesOf, turned, type Kind} from '../testing/runPages';

/** The line across the run as a place across it at a place along it: level borders run along x, upright ones along y. */
type Across = (along: number) => number;
const lineThrough = (a: number, b: number): Across => v => a + ((b - a) * (v - 100)) / 600;

/** How far a panel's side may lie from the line asked for: its walls are cells of 4 px, and a template border is read 12 px wide. */
const NEAR_PX = 10;

const P = (upright: boolean, along: number, across: number): Point => (upright ? {x: across, y: along} : {x: along, y: across});

/** Drags an end grip of the held border: the low end (`from`) or the high end (`to`) to `across`. */
function slant(plan: Plan, at: Point, grip: 'from' | 'to', across: number, snap = false, selection: Point[] = []) {
  const line = hold(plan, at, selection);
  const whole = wholeLine(plan, line.ref, selection)!;
  const upright = line.direction === 'sideBySide';
  const end = whole.ends[grip === 'from' ? 0 : 1];
  return changeLine(plan, {line: line.ref, grip, to: upright ? {x: across, y: end.y} : {x: end.x, y: across}, snap, together: selection});
}

/**
 * Checks the page with the border along `line`: every panel closed, the near ones ending half a gap before the line and the
 * far ones starting half a gap past it, each at its own place along it, and nothing left standing in the gap.
 */
function expectBorder(plan: Plan, upright: boolean, near: Rect[], far: Rect[], line: Across, start: Plan) {
  const walls = planWalls(plan);
  const boundsIn = (of: Plan, r: Rect) => {
    const p = middle(upright ? turned(r) : r);
    const found = panelAtPoint(planWalls(of), SIZE, MARGIN, p);
    if ('kind' in found) {
      throw new Error('no panel at ' + p.x + ',' + p.y);
    }
    const b = found.bounds;
    return upright ? {left: b.top, top: b.left, right: b.bottom, bottom: b.right} : b;
  };
  for (const [rects, isNear] of [
    [near, true],
    [far, false],
  ] as const) {
    for (const r of rects) {
      const [was, now] = [boundsIn(start, r), boundsIn(plan, r)];
      const moved = [r.left, r.right].map(v => line(v) - 500);
      if (isNear) {
        expect(Math.abs(now.bottom - was.bottom - Math.max(...moved))).toBeLessThanOrEqual(NEAR_PX);
        expect(Math.abs(now.top - was.top)).toBeLessThanOrEqual(4);
      } else {
        expect(Math.abs(now.top - was.top - Math.min(...moved))).toBeLessThanOrEqual(NEAR_PX);
        expect(Math.abs(now.bottom - was.bottom)).toBeLessThanOrEqual(4);
      }
      expect(Math.abs(now.left - was.left)).toBeLessThanOrEqual(4);
      expect(Math.abs(now.right - was.right)).toBeLessThanOrEqual(4);
    }
  }
  // The middle of the gap and 6 px to each side of it are free from one end of the run to the other: no stub of an old border.
  const stubs: string[] = [];
  for (let v = 112; v <= 688; v += 2) {
    for (const off of [-6, 0, 6]) {
      const p = P(upright, v, line(v) + off);
      if (walls.cells[Math.floor(p.y / walls.cell) * walls.cols + Math.floor(p.x / walls.cell)] === 1) {
        stubs.push(Math.round(p.x) + ',' + Math.round(p.y));
      }
    }
  }
  expect(stubs).toEqual([]);
}

const CASES = KINDS.flatMap(kind => [false, true].map(upright => [kind, upright ? 'upright' : 'level', upright] as const));

function start(above: Rect[], below: Rect[], kind: Kind, upright: boolean) {
  const flip = (r: Rect) => (upright ? turned(r) : r);
  const page = pageOf([...above, ...below].map(flip), kind);
  const held = P(upright, middle(above[0]).x, 500);
  return {page, held};
}

describe.each(SHAPES)('a level or upright border slants, %s (TASK-0173)', (_name, above, below) => {
  it.each(CASES)('%s lines, %s: every panel follows, on cells and outlines', (kind, _way, upright) => {
    const {page, held} = start(above, below, kind, upright);
    const plans = WAYS.map(way => {
      const plan = emptyPlan(pageOn(page, way));
      expect(whyNoSlant(plan, hold(plan, held, []).ref)).toBe('');
      const slanted = slant(plan, held, 'to', 560);
      expect(slanted.message).toBe('');
      return done(slanted);
    });
    expect(firstDifference(plans[0].steps.map(s => s.changes), plans[1].steps.map(s => s.changes))).toBeNull();
    const after = plans[1];
    expect(after.steps).toHaveLength(1);
    const line = lineThrough(500, 560);
    expectBorder(after, upright, above, below, line, emptyPlan(page));
    // The held line reaches across the whole run, and can be slanted again.
    const again = hold(after, P(upright, middle(above[0]).x, line(middle(above[0]).x)), []);
    const whole = wholeLine(after, again.ref, [])!;
    const ends = whole.ends.map(e => (upright ? [e.y, e.x] : [e.x, e.y]));
    ends.forEach(([along, across], i) => {
      expect(Math.abs(along - [100, 700][i])).toBeLessThanOrEqual(4);
      expect(Math.abs(across - line(along))).toBeLessThanOrEqual(3);
    });
    expect(whyNoSlant(after, again.ref)).toBe('');
    const store = pressed({plan: emptyPlan(page), undo: []}, after, {selection: [], ticks: undefined} as never);
    expect(undoPress(store)?.store.plan.steps).toHaveLength(0);
  });
});

describe.each(WAYS)('the other things a slanted border with a run can do (%s)', way => {
  const [, above, below] = SHAPES[0];
  const cases = KINDS.flatMap(kind => [false, true].map(upright => [kind, upright] as const));
  const at = (upright: boolean, line: Across, v = 238) => P(upright, v, line(v));

  it.each(cases)('%s, upright %s: moved, slanted further and made straight again', (kind, upright) => {
    const {page, held} = start(above, below, kind, upright);
    const plan = emptyPlan(pageOn(page, way));
    const first = done(slant(plan, held, 'to', 540));
    const l1 = lineThrough(500, 540);
    // The middle grip moves it whole.
    const ref = hold(first, at(upright, l1), []).ref;
    const whole = wholeLine(first, ref, [])!;
    const mid = {x: (whole.ends[0].x + whole.ends[1].x) / 2, y: (whole.ends[0].y + whole.ends[1].y) / 2};
    const movedTo = upright ? {x: mid.x + 40, y: mid.y} : {x: mid.x, y: mid.y + 40};
    const moved = changeLine(first, {line: ref, grip: 'middle', to: movedTo, snap: false});
    expect(moved.message).toBe('');
    const l2 = lineThrough(540, 580);
    expectBorder(done(moved), upright, above, below, l2, plan);
    const further = slant(done(moved), at(upright, l2), 'from', 480);
    expect(further.message).toBe('');
    const l3 = lineThrough(480, 580);
    expectBorder(done(further), upright, above, below, l3, plan);
    // Straight again, at the old place.
    const half = slant(done(further), at(upright, l3), 'from', 500);
    const straight = slant(done(half), at(upright, lineThrough(500, 580)), 'to', 500);
    expect(straight.message).toBe('');
    expectBorder(done(straight), upright, above, below, () => 500, plan);
    expect(done(straight).steps).toHaveLength(1);
  });

  it.each(cases)('%s, upright %s: a move and then a slant, and a slant and then a move', (kind, upright) => {
    const {page, held} = start(above, below, kind, upright);
    const plan = emptyPlan(pageOn(page, way));
    const line = hold(plan, held, []);
    const moved = done(changeLine(plan, {line: line.ref, grip: 'middle', to: P(upright, 400, 540), snap: false}));
    const slanted = slant(moved, P(upright, middle(above[0]).x, 540), 'to', 580);
    expect(slanted.message).toBe('');
    expectBorder(done(slanted), upright, above, below, lineThrough(540, 580), plan);
  });

  it.each(KINDS)('%s: Merge takes it off, a new gap, a later cut, and a width and colour pick', kind => {
    const {page, held} = start(above, below, kind, false);
    const plan = emptyPlan(pageOn(page, way));
    const after = done(slant(plan, held, 'to', 560));
    const l = lineThrough(500, 560);
    const {ref, direction} = hold(after, at(false, l), []);
    const merged = removeHeld(after, ref, OPTIONS, []);
    expect(merged.message).toBe('');
    const one = panelAtPoint(planWalls(done(merged)), SIZE, MARGIN, {x: 200, y: 300});
    const two = panelAtPoint(planWalls(done(merged)), SIZE, MARGIN, {x: 500, y: 700});
    expect('kind' in one ? null : one.bounds).toEqual('kind' in two ? null : two.bounds);
    const regapped = changeSetting(after, [], ref, {gap: direction, px: 24}, OPTIONS);
    expect(regapped.message).toBe('');
    const gap = (p: Plan) => {
      const [a, b] = [{x: 238, y: 300}, {x: 238, y: 700}].map(q => panelAtPoint(planWalls(p), SIZE, MARGIN, q));
      return 'kind' in a || 'kind' in b ? NaN : b.bounds.top - a.bounds.bottom;
    };
    expect(Math.abs(gap(after) - gap(done(regapped)) - 24)).toBeLessThanOrEqual(8);
    const inside = {x: 238, y: 300};
    const cut = done(addLine(after, [inside], {at: inside, direction: 'sideBySide', options: OPTIONS, snap: false}));
    const [left, right] = [160, 330].map(x => panelAtPoint(planWalls(cut), SIZE, MARGIN, {x, y: 300}));
    expect('kind' in left || 'kind' in right).toBe(false);
    for (const picked of [[inside], [{x: 400, y: 700}]]) {
      const styled = addRequest(after, {kind: 'style', style: {units: 960, penColor: 157}, panels: picked});
      expect(styled.message).toBe('');
      expectBorder(done(styled), false, above, below, l, plan);
    }
  });

  it.each(['plugin', 'user'] as Kind[])('%s: a page read again after Draw moves and straightens back', kind => {
    const {page, held} = start(above, below, kind, false);
    const changes = planChanges(done(slant(emptyPlan(page), held, 'to', 560)));
    const gone = new Set(removedPageLines(changes).map(r => r.ref));
    const kept = [...above, ...below].flatMap(sidesOf).filter((_, i) => !gone.has(i)).map(([a, b]) => ({a, b, white: false, widthPx: WIDTH, own: kind === 'plugin'}));
    const added = plannedLines(changes).map(l => ({a: l.a, b: l.b, white: l.white, widthPx: l.widthPx, own: true}));
    const elements = [...kept, ...added].map((l, ref): ReadElement => ({
      ref,
      el: {layerNum: 1, numInPage: ref, userData: l.own ? writeTag('aaaaaa', (l.white ? 'w' : 'b') + (ref + 1)) : '', geometry: {points: [l.a, l.b], penColor: l.white ? 254 : 0, penWidth: 576}},
      points: [l.a, l.b],
      white: l.white,
      order: ref,
      straight: true,
      widthPx: l.widthPx,
    }));
    const lines = pageLinesFor(null, SIZE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const read: PlanPage = {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN};
    const again = emptyPlan(pageOn(read, way));
    const l = lineThrough(500, 560);
    const ref = hold(again, at(false, l), []).ref;
    expect(whyNoSlant(again, ref)).toBe('');
    const half = slant(again, at(false, l), 'to', 500);
    expect(half.message).toBe('');
    expectBorder(done(half), false, above, below, () => 500, emptyPlan(page));
  });

  it.each(KINDS)('%s: Snap makes it straight, and takes 15 degrees', kind => {
    const {page, held} = start(above, below, kind, false);
    const plan = emptyPlan(pageOn(page, way));
    const nearly = slant(plan, held, 'to', 515, true);
    expect(nearly.degrees).toBe(0);
    const wanted = 500 + 600 * Math.tan((15 * Math.PI) / 180);
    const snapped = slant(plan, held, 'to', wanted - 12, true);
    expect(snapped.degrees).toBe(15);
    expectBorder(done(snapped), false, above, below, lineThrough(500, wanted), plan);
    const drag = heldSnapTargets(done(snapped), hold(done(snapped), at(false, lineThrough(500, wanted)), []).ref);
    expect(drag).not.toBeNull();
  });

  it.each(KINDS)('%s: a panel that would get too small is refused', kind => {
    const rects = [above[0], {...above[1], top: 400}];
    const {page, held} = start(rects, below, kind, false);
    const plan = emptyPlan(pageOn(page, way));
    expect(slant(plan, held, 'to', 300).message).toBe(moveTooNarrowLine(24));
  });
});

/** A page of the Nomad's and A5 X's size with a template whose borders are `w` px thick and have a soft edge: read as cells and as ink. */
function softPage(w: number, above: Rect[], below: Rect[]): PlanPage {
  const size = {width: 1404, height: 1872};
  const cells = new Uint8Array(size.width * size.height);
  for (const r of [...above, ...below]) {
    for (let y = r.top - w; y <= r.bottom + w; y++) {
      for (let x = r.left - w; x <= r.right + w; x++) {
        const inside = x > r.left + w / 2 && x < r.right - w / 2 && y > r.top + w / 2 && y < r.bottom - w / 2;
        const out = x < r.left - w / 2 || x >= r.right + w / 2 || y < r.top - w / 2 || y >= r.bottom + w / 2;
        if (!inside && !out) {
          cells[y * size.width + x] = 1;
        }
      }
    }
  }
  const grid = {cols: size.width, rows: size.height, cell: 1, cells};
  return {walls: poolCells(grid, CELL), ink: inkPixelsFromGrid(grid), lines: null, size, margin: MARGIN};
}

describe.each([8, 9])('a soft template border of %i px on a page of 1404 x 1872 slants (TASK-0173)', w => {
  const above = [box(100, 100, 676, 876), box(724, 100, 1300, 876)];
  const below = [box(100, 924, 1300, 1700)];

  it.each(WAYS)('no dark pixel of the old border stays beside the new one (%s)', way => {
    const page = softPage(w, above, below);
    const after = done(slant(emptyPlan(pageOn(page, way)), {x: 388, y: 900}, 'to', 1000));
    const lines = plannedLines(planChanges(after));
    const line = (x: number) => 900 + (100 * (x - 100)) / 1200;
    const left: string[] = [];
    // Away from the ends and from the upright borders, which end on the new border.
    for (let x = 130; x <= 1270; x++) {
      // The upright borders of the two panels above end here.
      if (x >= 660 && x <= 740) {
        continue;
      }
      for (let y = 876 - w; y <= 924 + w; y++) {
        const ink = Math.abs(y + 0.5 - 876) < w / 2 || Math.abs(y + 0.5 - 924) < w / 2;
        // Where the new borders run, ink may stay under them.
        if (ink && Math.abs(Math.abs(y - line(x)) - 24) > w && !lines.some(l => hits(l, x, y))) {
          left.push(x + ',' + y);
        }
      }
    }
    expect(left.slice(0, 8)).toEqual([]);
  });
});

it.each(WAYS)('an end grip of a border with a run takes the angle of another slanted border (%s)', way => {
  const rows = [box(100, 100, 376, 286), box(424, 100, 700, 286), box(100, 334, 700, 526), box(100, 574, 376, 800), box(424, 574, 700, 800)];
  const plan = emptyPlan(pageOn(pageOf(rows, 'plugin'), way));
  const first = done(slant(plan, {x: 238, y: 310}, 'to', 340));
  const degrees = (Math.atan2(30, 600) * 180) / Math.PI;
  // 8 px off the same lean, so the angle is what pulls.
  const second = slant(first, {x: 238, y: 550}, 'to', 588, true);
  expect(second.message).toBe('');
  expect(Math.abs(second.degrees! - degrees)).toBeLessThan(0.6);
  const whole = wholeLine(done(second), hold(done(second), {x: 238, y: 550 + (30 * 138) / 600}, []).ref, [])!;
  expect(Math.abs(whole.ends[1].y - whole.ends[0].y - 30)).toBeLessThanOrEqual(2);
});

it.each(WAYS)('an end grip of a border with a run goes to the end of a slanted gap beside it (%s)', way => {
  // At the left, two panels above one, with the gap at y 500; at the right, two panels whose gap is at y 560.
  const rects = [box(100, 100, 226, 476), box(274, 100, 400, 476), box(100, 524, 400, 800), box(448, 100, 700, 536), box(448, 584, 700, 800)];
  const plan = emptyPlan(pageOn(pageOf(rects, 'plugin'), way));
  const beside = done(slant(plan, {x: 574, y: 560}, 'to', 650));
  const snapped = slant(beside, {x: 160, y: 500}, 'to', 550, true);
  expect(snapped.message).toBe('');
  expect(snapped.snapped).not.toBeNull();
  const after = done(snapped);
  // Its right end lies on the middle of the slanted gap, where that gap starts.
  const whole = wholeLine(after, hold(after, {x: 250, y: 530}, []).ref, [])!;
  expect(Math.abs(whole.ends[1].y - 560)).toBeLessThanOrEqual(6);
});

// TASK-0177: the two refusals of a slant that had no test.
describe.each(WAYS)('a slant of a run is refused (TASK-0177, %s)', way => {
  const cases = KINDS.flatMap(kind => [false, true].map(upright => [kind, upright ? 'upright' : 'level', upright] as const));
  const flip = (upright: boolean) => (r: Rect) => (upright ? turned(r) : r);

  it.each(cases)('%s lines, %s: when it would run into a panel that stays', (kind, _u, upright) => {
    // The middle one of the three below starts lower, so it is no part of the run, and lies where the slant would go.
    const rects = [box(100, 100, 700, 476), box(100, 524, 276, 850), box(324, 560, 476, 850), box(524, 524, 700, 850)].map(flip(upright));
    for (const grip of ['from', 'to'] as const) {
      const moved = slant(emptyPlan(pageOn(pageOf(rects, kind), way)), P(upright, 180, 500), grip, 700);
      expect(moved.message).toBe(MOVE_INTO_PANEL_MESSAGE);
      expect(moved.plan).toBeFalsy();
    }
  });

  it.each(cases)('%s lines, %s: when a side at an end of the border is slanted', (kind, _u, upright) => {
    const rects = [box(100, 100, 376, 476), box(424, 100, 700, 476), box(100, 524, 700, 850)].map(flip(upright));
    // The outer side of the first panel above is slanted first.
    const first = done(slant(emptyPlan(pageOn(pageOf(rects, kind), way)), P(!upright, 300, 100), 'from', 130));
    const at = P(upright, 200, 500);
    expect(whyNoSlant(first, hold(first, at, []).ref)).toBe(OUTER_SLANT_SIDES_MESSAGE);
    const refused = slant(first, at, 'to', 530);
    expect(refused.message).toBe(OUTER_SLANT_SIDES_MESSAGE);
    expect(refused.plan).toBeFalsy();
  });
});
