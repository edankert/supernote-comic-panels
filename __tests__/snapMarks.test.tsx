/**
 * What Snap takes is what the picture marks, every end of a slanted line over several rows snaps, a dragged end takes the
 * parts of its side, and the label beside the pen says the place and the angle (TASK-0204).
 * @format
 */
import {moveGrip, snapSlanted, type LineGrip} from '../src/edits';
import type {Point} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import {gripAtPen, labelPlace, labelText, type Mark} from '../src/lineAtPen';
import {heldSnapTargets, lineAtPen} from '../src/outlineAsk';
import {changeHeld, heldAt, type HeldBorder} from '../src/outlineHeld';
import {emptyPlan, type OutlinePlan} from '../src/outlinePlan';
import {acrossOf, type Outline} from '../src/outlineShape';
import {slantPlaces} from '../src/outlineSnap';
import {box} from '../testing/outlinePanels';

/** x and y changed about, so that an upright line becomes a level one. */
const turn = (p: Point): Point => ({x: p.y, y: p.x});
const turned = (panels: Outline[]) =>
  panels.map(o => {
    const [a, b, c, d] = o.corners.map(turn);
    return {...o, corners: [a, d, c, b]};
  });

/**
 * A page of rows cut by one line at 450, a panel on each side of it in every row, with a strip above and one below that are
 * cut at 300. With `narrow` that row has a third panel, whose gap (560 to 580) lies inside the room of the other rows.
 */
function page(rows: number, level: boolean, narrow: 'first' | 'last' | 'none' = 'none'): OutlinePlan {
  const height = 1200 / rows;
  const panels = Array.from({length: rows}, (_x, i) => {
    const [top, bottom] = [100 + i * height, 100 + (i + 1) * height - 40];
    const third = narrow !== 'none' && i === (narrow === 'first' ? 0 : rows - 1);
    return [box('a' + i, 100, top, 440, bottom), box('b' + i, 460, top, third ? 560 : 900, bottom), ...(third ? [box('c' + i, 580, top, 900, bottom)] : [])];
  }).flat();
  for (const [id, top, bottom] of [['over', 10, 60], ['under', 1300, 1380]] as const) {
    panels.push(box(id + 'l', 100, top, 290, bottom), box(id + 'r', 310, top, 900, bottom));
  }
  const size = level ? {width: 1400, height: 1000} : {width: 1000, height: 1400};
  return emptyPlan({size, margin: sameMargins(10), panels: level ? turned(panels) : panels, loose: []});
}
const put = (level: boolean, p: Point) => (level ? turn(p) : p);
const holdOn = (plan: OutlinePlan, level: boolean) => heldAt(plan, put(level, {x: 450, y: 200}), [])!;
const across = (h: HeldBorder, p: Point) => acrossOf(h.direction, p);
const along = (h: HeldBorder, p: Point) => (h.direction === 'sideBySide' ? p.y : p.x);
/** The end grip's place at `x` across the line. */
const endTo = (h: HeldBorder, grip: 'from' | 'to', x: number) => {
  const p = h.ends[grip === 'from' ? 0 : 1];
  return h.direction === 'sideBySide' ? {x, y: p.y} : {x: p.x, y: x};
};
const slantOf = (h: HeldBorder, plan: OutlinePlan) => slantPlaces(plan.page.panels, h.pieces, h.ends, h.borders, h.gap);
/** Where a line lies across, at the place along it where a piece's end lies. */
const onLine = (h: HeldBorder, l: {a: Point; b: Point}, at: number) => across(h, l.a) + ((across(h, l.b) - across(h, l.a)) * (at - along(h, l.a))) / (along(h, l.b) - along(h, l.a));
/** Where the end `i` of a held line lies along it. */
const endAlong = (h: HeldBorder, i: number) => along(h, h.pieces[Math.floor(i / 2)].line[i % 2]);

describe.each([false, true])('a line over several rows, level %s', level => {
  it.each([2, 3])('over %i rows: each end of the line can be put on a gap end with its own grip and with the middle one', rows => {
    const plan = page(rows, level);
    const h = holdOn(plan, level);
    const places = slantOf(h, plan);
    expect(places.ends).toHaveLength(2 * rows);
    for (const [i, grip] of [[0, 'from'], [2 * rows - 1, 'to']] as const) {
      // The end of the gap of the strip, at 300.
      const p = places.points.find(q => across(h, q) === 300 && Math.abs(along(h, q) - endAlong(h, i)) <= 128)!;
      expect(p).toBeDefined();
      for (const g of [grip, 'middle'] as LineGrip[]) {
        const to = g === 'middle' ? put(level, {x: 292, y: 700}) : endTo(h, grip, 292);
        const next = moveGrip(h, g, to);
        const snap = snapSlanted(h, g, next, places, plan.page.size)!;
        expect([g, snap.snapped, onLine(h, snap.line, endAlong(h, i))]).toEqual([g, 'corner', expect.closeTo(300, 0)]);
        // A corner on that line; with the middle grip it may be the one at the other end.
        expect(across(h, snap.ring[0])).toBe(300);
      }
    }
  });

  it.each([
    ['to', 'first', 2, 2],
    ['from', 'last', 1, 2],
    ['to', 'first', 2, 3],
    ['from', 'last', 3, 3],
  ] as const)('with the %s grip puts the end of a piece between rows on the end of a gap of another row', (grip, narrow, i, n) => {
    const plan = page(n, level, narrow);
    const h = holdOn(plan, level);
    const places = slantOf(h, plan);
    const gapEnd = places.points.find(q => across(h, q) === 570 && Math.abs(along(h, q) - endAlong(h, i)) <= 128)!;
    expect(gapEnd).toBeDefined();
    let found = 0;
    for (let x = 450; x <= 900; x++) {
      const snap = snapSlanted(h, grip, moveGrip(h, grip, endTo(h, grip, x)), {...places, points: [gapEnd]}, plan.page.size);
      if (snap && snap.snapped === 'corner' && Math.abs(onLine(h, snap.line, endAlong(h, i)) - 570) < 1) {
        found++;
        // The end that stays stays.
        expect(across(h, grip === 'to' ? snap.line.a : snap.line.b)).toBeCloseTo(450);
      }
    }
    expect([i, n, found > 0]).toEqual([i, n, true]);
  });

  it('with the middle grip puts the end of a piece between rows on a gap end too, and the line keeps its slant', () => {
    const plan = page(2, level, 'first');
    const slanted = changeHeld(page(2, level, 'first'), holdOn(plan, level), {grip: 'to', to: endTo(holdOn(plan, level), 'to', 600), snap: false}).plan;
    const h = heldAt(slanted, put(level, {x: 465, y: 200}), [], 60)!;
    const places = slantOf(h, slanted);
    const gapEnd = places.points.find(q => across(h, q) === 570 && Math.abs(along(h, q) - 680) <= 40)!;
    const next = moveGrip(h, 'middle', put(level, {x: 567, y: 680}));
    const snap = snapSlanted(h, 'middle', next, {...places, points: [gapEnd]}, slanted.page.size)!;
    expect(snap.snapped).toBe('corner');
    expect(across(h, snap.line.b) - across(h, snap.line.a)).toBeCloseTo(across(h, h.ends[1]) - across(h, h.ends[0]));
    expect([2, 1].map(i => Math.abs(onLine(h, snap.line, endAlong(h, i)) - 570) < 1)).toContain(true);
  });

  it.each(['from', 'to'] as const)('gives the dragged %s end the parts of its side, from 24 px, and the release agrees', grip => {
    const plan = page(2, level);
    const h = holdOn(plan, level);
    const targets = heldSnapTargets(plan, h);
    const end = slantOf(h, plan).ends!.find(e => e.end === grip)!;
    // The room at the top end is 104 to 596, at the bottom end 104 to 896.
    const [lo, hi] = end.room;
    expect(end.fractions.map(t => t.kind)).toEqual(['quarter', 'third', 'middle', 'two-thirds', 'three-quarters']);
    for (const t of end.fractions) {
      expect(Math.abs(t.at - (lo + (hi - lo) * {quarter: 0.25, third: 1 / 3, middle: 0.5, 'two-thirds': 2 / 3, 'three-quarters': 0.75}[t.kind as 'quarter']))).toBeLessThanOrEqual(0.5);
      const to = endTo(h, grip, t.at + 3);
      const pen = gripAtPen(h, grip, to, true, targets);
      expect([t.kind, pen.snapped, across(h, grip === 'from' ? pen.line.a : pen.line.b)]).toEqual([t.kind, t.kind, t.at]);
      const done = changeHeld(plan, h, {grip, to, snap: true});
      expect(done.snapped).toBe(t.kind);
    }
    const far = gripAtPen(h, grip, endTo(h, grip, end.fractions[0].at - 30), true, targets);
    expect(far.snapped).toBeNull();
  });
});

describe('the marks are the places Snap takes', () => {
  const plan = page(2, false);
  const h = holdOn(plan, false);
  const targets = heldSnapTargets(plan, h);
  const sweep = (grip: LineGrip) => {
    const taken: {kind: string; at: Point[]}[] = [];
    for (let x = 100; x <= 900; x++) {
      const pen = gripAtPen(h, grip, grip === 'middle' ? {x, y: 700} : endTo(h, grip, x), true, targets);
      if (pen.snapped) {
        taken.push({kind: pen.snapped, at: pen.ring!});
      }
    }
    return taken;
  };
  const key = (p: Point) => Math.round(p.x) + ',' + Math.round(p.y);
  const keys = (list: Point[]) => [...new Set(list.map(key))].sort();

  it('for a straight line, at both of its ends, and there is no fifth among them', () => {
    const marks = targets.marks!('middle');
    expect(targets.marks!(null)).toEqual(marks);
    const taken = sweep('middle');
    expect(keys(marks.map(m => m.at))).toEqual(keys(taken.flatMap(t => t.at)));
    expect(taken.every(t => !t.kind.includes('fifth'))).toBe(true);
    expect(marks.length).toBeGreaterThanOrEqual(10);
  });

  it.each(['from', 'to'] as const)('for the %s grip: a mark for every part, and none for a corner or the end of a gap', grip => {
    const marks = targets.marks!(grip);
    const taken = sweep(grip);
    // Corners and gap ends take the line all the same: the border there shows it.
    expect(taken.some(t => t.kind === 'corner')).toBe(true);
    expect(keys(taken.filter(t => t.kind !== 'corner').flatMap(t => t.at))).toEqual(keys(marks.map(m => m.at)));
    expect(marks).toHaveLength(5);
  });

  it.each(['from', 'to', 'middle', null] as const)('of a slanted line, %s grip: the parts of the sides it takes, and no mark on a corner', grip => {
    const slanted = changeHeld(plan, h, {grip: 'to', to: endTo(h, 'to', 520), snap: false}).plan;
    const held = heldAt(slanted, {x: 450, y: 100 + 5}, [], 80)!;
    const marks: Mark[] = heldSnapTargets(slanted, held).marks!(grip);
    const places = slantPlaces(slanted.page.panels, held.pieces, held.ends, held.borders, held.gap);
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.length).toBeLessThanOrEqual(10);
    for (const m of marks) {
      expect(places.points.some(p => Math.hypot(p.x - m.at.x, p.y - m.at.y) < 1)).toBe(false);
    }
  });

  it('a new line carries its marks when Snap is on, and none when it is off', () => {
    const on = lineAtPen(plan, [], {x: 270, y: 300}, 'sideBySide', 20, true);
    expect(on.marks!.length).toBeGreaterThan(0);
    for (let x = 100; x <= 440; x += 1) {
      const line = lineAtPen(plan, [], {x, y: 300}, 'sideBySide', 20, true);
      if (line.snapped) {
        expect(line.marks!.filter(m => Math.abs(m.at.x - line.at) < 1)).not.toHaveLength(0);
      }
    }
    expect(lineAtPen(plan, [], {x: 270, y: 300}, 'sideBySide', 20, false).marks).toBeUndefined();
  });
});

describe('the label', () => {
  const ends: [Point, Point] = [{x: 1553, y: 100}, {x: 1700, y: 800}];
  it('says the place of the dragged end or of the middle, and the angle in tenths', () => {
    expect(labelText({direction: 'sideBySide', ends, degrees: 11.86, grip: 'from'})).toBe('1553 px   11.9°');
    expect(labelText({direction: 'sideBySide', ends, degrees: 11.86, grip: 'to'})).toBe('1700 px   11.9°');
    expect(labelText({direction: 'stacked', ends: [{x: 0, y: 960}, {x: 500, y: 960}], degrees: 0, grip: 'middle'})).toBe('960 px   0°');
  });

  it('stands left of the line and above the pen, else to the right or lower, on the picture and clear of the pen', () => {
    // An upright Nomad's picture, and one sideways.
    for (const picture of [{width: 311, height: 415}, {width: 500, height: 667}]) {
      for (const direction of ['sideBySide', 'stacked'] as const) {
        for (let v = 0; v <= 1; v += 0.05) {
          for (const w of [0, 0.02, 0.5, 0.98, 1]) {
            const p = {x: v * picture.width, y: w * picture.height};
            const line: [Point, Point] = direction === 'sideBySide' ? [{x: p.x, y: 0}, {x: p.x, y: picture.height}] : [{x: 0, y: p.y}, {x: picture.width, y: p.y}];
            const at = labelPlace('1404 px   −44.7°', direction, line, p, picture);
            expect(at.left).toBeGreaterThanOrEqual(0);
            expect(at.top).toBeGreaterThanOrEqual(0);
            expect(at.left + at.width).toBeLessThanOrEqual(picture.width);
            expect(at.top + at.height).toBeLessThanOrEqual(picture.height);
            expect(p.x > at.left && p.x < at.left + at.width && p.y > at.top && p.y < at.top + at.height).toBe(false);
          }
        }
      }
    }
    const mid = labelPlace('2177 px   0°', 'sideBySide', [{x: 400, y: 0}, {x: 400, y: 600}], {x: 400, y: 300}, {width: 800, height: 600});
    expect([mid.left + mid.width < 400, mid.top + mid.height < 300]).toEqual([true, true]);
  });
});

describe('a straight line moved whole', () => {
  it('takes the straight places alone, as its release does, also near a corner', () => {
    const plan = emptyPlan({size: {width: 1000, height: 1400}, margin: sameMargins(10), panels: [box('a', 100, 100, 400, 500), box('b', 424, 100, 800, 500)], loose: []});
    const held = heldAt(plan, {x: 412, y: 300}, [])!;
    const slanted = jest.fn(() => null);
    const targets = Object.assign(heldSnapTargets(plan, held), {slanted});
    const pen = gripAtPen(held, 'middle', {x: 430, y: 130}, true, targets);
    expect(slanted).not.toHaveBeenCalled();
    expect(pen.line.a.x).toBe(pen.line.b.x);
  });
});
