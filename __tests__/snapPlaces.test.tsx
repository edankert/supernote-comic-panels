/**
 * A selected line fits the panels as they are now (TASK-0139), snaps first to the whole gap of a panel beside it and to the
 * other places of TASK-0140, and the column shows its X and Y and moves the whole line (TASK-0141).
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import {snapLine, type PageLine, type SnapTarget} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import {gripAtPen, lineAtPen, penReadout, warmLinePreview} from '../src/lineAtPen';
import {LineGrips} from '../src/LineGrips';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, placeReadout, snapName, writeTag} from '../src/plan';
import {addLine, alongWith, changeLine, emptyPlan, heldLine, heldLineAt, heldSnapTargets, outlinesOf, type HeldRef, type Plan, type PlanPage} from '../src/requests';
import {Tools} from '../src/Tools';
import {templatePage} from '../testing/templatePage';

const SIZE = {width: 1404, height: 1872};
const box = (left: number, top: number, right: number, bottom: number): Rect => ({left, top, right, bottom});
const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
function pageOf(boxes: Rect[], extra: [Point, Point][] = []): PlanPage {
  const elements = [...boxes.flatMap(sidesOf), ...extra].map(
    ([a, b], ref): ReadElement => ({ref, el: {layerNum: 1, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 6}),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(60), planOn: 'outlines'};
}
const OPTIONS = {gaps: sameGaps(48), units: 576};
/** One wide panel on top, two under it with their gap's middle at x 702, one wide panel at the bottom. */
const ROWS = () => pageOf([box(100, 100, 1304, 600), box(100, 648, 678, 1200), box(726, 648, 1304, 1200), box(100, 1248, 1304, 1772)]);
/** A tall panel on the left, two on the right with their gap's middle at y 524. */
const COLUMNS = () => pageOf([box(100, 100, 600, 900), box(648, 100, 1304, 500), box(648, 548, 1304, 900)]);
/** Two rows of two panels, the gap of the upper row's middle at x 500 and of the lower one at 702. */
const TWO_GAPS = () => pageOf([box(100, 100, 476, 600), box(524, 100, 1304, 600), box(100, 648, 678, 1200), box(726, 648, 1304, 1200)]);

const done = (a: {plan: Plan | null; message: string}): Plan => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  outlinesOf(a.plan);
  return a.plan;
};
const start = (page: PlanPage) => {
  const plan = emptyPlan(page);
  outlinesOf(plan);
  return plan;
};
const lineRef = (plan: Plan, x: number, y: number): HeldRef => heldLineAt(plan, {x, y}, 16)!.ref;
const mid = (plan: Plan, ref: HeldRef): Point => {
  const h = heldLine(plan, ref)!;
  return {x: (h.ends[0].x + h.ends[1].x) / 2, y: (h.ends[0].y + h.ends[1].y) / 2};
};
const add = (plan: Plan, at: Point, direction: 'sideBySide' | 'stacked', snap = false, on: Point[] = [at]) => addLine(plan, on, {at, direction, options: OPTIONS, snap});
/** The held line's middle let go at this place across it. */
function let_go(plan: Plan, ref: HeldRef, at: number, snap = true) {
  const h = heldLine(plan, ref)!;
  const m = mid(plan, ref);
  return changeLine(plan, {line: ref, grip: 'middle', to: h.direction === 'sideBySide' ? {x: at, y: m.y} : {x: m.x, y: at}, snap, together: []});
}
const acrossAfter = (a: ReturnType<typeof changeLine>) => {
  const p = mid(done(a), a.line);
  return heldLine(a.plan!, a.line)!.direction === 'sideBySide' ? p.x : p.y;
};
const targetsOf = (plan: Plan, ref: HeldRef): SnapTarget[] => {
  const h = heldLine(plan, ref)!;
  return heldSnapTargets(plan, ref)!({a: h.ends[0], b: h.ends[1], direction: h.direction});
};

describe('a selected line fits the panels as they are now (TASK-0139)', () => {
  const withLevel = () => {
    const a = add(start(ROWS()), {x: 700, y: 350}, 'stacked');
    return {plan: done(a), line: a.line};
  };
  const moveSide = (plan: Plan, x: number, y: number, to: number) => done(let_go(plan, lineRef(plan, x, y), to, false));

  it('a level line ends where the moved left border is now, inward and outward', () => {
    const {plan, line} = withLevel();
    expect(heldLine(plan, line)!.ends[0].x).toBeCloseTo(100, 0);
    for (const to of [160, 70]) {
      const moved = moveSide(plan, 100, 200, to);
      expect(Math.abs(heldLine(moved, line)!.ends[0].x - to)).toBeLessThanOrEqual(1);
      expect(Math.abs(heldLine(moved, line)!.ends[1].x - 1304)).toBeLessThanOrEqual(1);
    }
  });

  it('a tap on the longer part holds the line', () => {
    const {plan, line} = withLevel();
    const moved = moveSide(plan, 100, 200, 60);
    expect(heldLineAt(moved, {x: 75, y: 350}, 16)?.ref).toEqual(line);
  });

  it('an upright line ends where the moved top border is now', () => {
    const a = add(start(ROWS()), {x: 400, y: 350}, 'sideBySide');
    const moved = moveSide(done(a), 800, 100, 60);
    expect(Math.abs(heldLine(moved, a.line)!.ends[0].y - 60)).toBeLessThanOrEqual(1);
  });

  it('snaps to the middle of the panel as it is after a border moved', () => {
    const a = add(start(ROWS()), {x: 400, y: 350}, 'sideBySide');
    const moved = moveSide(done(a), 100, 200, 300);
    // Inside borders 303 and 1301.
    const answer = let_go(moved, a.line, 795);
    expect(answer.snapped).toBe('middle');
    expect(Math.abs(acrossAfter(answer) - 802)).toBeLessThanOrEqual(1);
    // It cuts the same panel, and lands where it was let go.
    const free = let_go(moved, a.line, 900, false);
    expect(acrossAfter(free)).toBeCloseTo(900, 0);
    expect(free.plan!.steps[0].request).toMatchObject({kind: 'line', panels: done(a).steps[0].request.panels});
  });

  it('the old place is out of sight while the line is dragged and until the new picture', () => {
    const {plan, line} = withLevel();
    const held = heldLine(plan, line)!;
    let tree!: TestRenderer.ReactTestRenderer;
    const view = (working: boolean) => <LineGrips held={held} page={SIZE} scale={0.5} slants working={working} snap={false} onMoved={() => true} />;
    act(() => {
      tree = TestRenderer.create(view(false));
    });
    const count = (id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type === 'string').length;
    const grip = () => tree.root.findAll(n => n.props.accessibilityLabel === 'Middle of the line' && typeof n.props.onResponderGrant === 'function')[0].props;
    const at = (y: number) => ({nativeEvent: {pageX: 100, pageY: y, locationX: 28, locationY: 28}});
    expect([count('line-dash') > 0, count('old-place')]).toEqual([true, 0]);
    act(() => grip().onResponderGrant(at(100)));
    act(() => grip().onResponderMove(at(160)));
    expect([count('line-dash'), count('old-place')]).toEqual([0, 1]);
    act(() => {
      grip().onResponderRelease(at(160));
      tree.update(view(true));
    });
    expect([count('line-dash'), count('old-place')]).toEqual([0, 1]);
    act(() => tree.update(view(false)));
    expect([count('line-dash') > 0, count('old-place')]).toEqual([true, 0]);
    act(() => tree.unmount());
  });
});

describe('Snap takes the whole gap first and knows more places (TASK-0140)', () => {
  it('a new upright line takes the gap below from 60 px, and names it', () => {
    const plan = start(ROWS());
    const a = add(plan, {x: 762, y: 350}, 'sideBySide', true);
    expect(a.snapped).toBe('gap');
    expect(mid(done(a), a.line).x).toBeCloseTo(702, 0);
    warmLinePreview(plan);
    const pen = lineAtPen(plan, [], {x: 762, y: 350}, 'sideBySide', 48, true);
    expect([pen.name, pen.at]).toEqual(['gap below', 702]);
  });

  it('a new level line takes the gap beside it', () => {
    const plan = start(COLUMNS());
    // 54 px above the gap, and in reach of no fraction.
    const a = add(plan, {x: 350, y: 470}, 'stacked', true);
    expect(a.snapped).toBe('gap');
    expect(mid(done(a), a.line).y).toBeCloseTo(524, 0);
    warmLinePreview(plan);
    expect(lineAtPen(plan, [{x: 350, y: 300}], {x: 350, y: 470}, 'stacked', 48, true).name).toBe('gap right');
  });

  it('a moved planned line and a moved border on the page take it too, and the pen shows that place', () => {
    const planned = add(start(ROWS()), {x: 400, y: 350}, 'sideBySide');
    for (const [plan, ref, want] of [
      [done(planned), planned.line, 702],
      [start(TWO_GAPS()), null, 702],
    ] as const) {
      const line = ref ?? lineRef(plan, 500, 350);
      const answer = let_go(plan, line, 755);
      expect(answer.snapped).toBe('gap');
      expect(Math.abs(acrossAfter(answer) - want)).toBeLessThanOrEqual(1);
      const h = heldLine(plan, line)!;
      const shown = gripAtPen(h, 'middle', {x: 755, y: mid(plan, line).y}, true, heldSnapTargets(plan, line));
      expect(shown.name).toBe('gap below');
      expect(Math.abs(shown.line.a.x - want)).toBeLessThanOrEqual(1);
    }
  });

  it('a level planned line and a level border take the gap beside them', () => {
    const planned = add(start(COLUMNS()), {x: 350, y: 300}, 'stacked');
    const answer = let_go(done(planned), planned.line, 470);
    expect(answer.snapped).toBe('gap');
    expect(Math.abs(acrossAfter(answer) - 524)).toBeLessThanOrEqual(1);
  });

  it('knows no single border of a gap, only the whole gap', () => {
    const a = add(start(ROWS()), {x: 400, y: 350}, 'sideBySide');
    const kinds = targetsOf(done(a), a.line).map(t => t.kind);
    expect(kinds).toContain('gap');
    expect(kinds).not.toContain('border');
  });

  it('an outer border takes the margin', () => {
    const plan = start(ROWS());
    const ref = lineRef(plan, 100, 350);
    const answer = let_go(plan, ref, 80);
    expect(answer.snapped).toBe('margin');
    expect(Math.abs(acrossAfter(answer) - 60)).toBeLessThanOrEqual(1);
  });

  it('an outer border takes the outer border of another panel, and a gap', () => {
    const plan = start(pageOf([box(100, 100, 1304, 600), box(240, 648, 678, 1200), box(726, 648, 1304, 1200)]));
    const ref = lineRef(plan, 100, 350);
    const other = let_go(plan, ref, 210);
    expect(other.snapped).toBe('border');
    expect(Math.abs(acrossAfter(other) - 240)).toBeLessThanOrEqual(1);
    expect(let_go(plan, ref, 670).snapped).toBe('gap');
  });

  it('takes quarters and fifths from close by, and no tenths', () => {
    const plan = start(pageOf([box(100, 100, 1304, 600)]));
    // Inside borders 103 and 1301.
    for (const [at, kind, want] of [
      [410, 'quarter', 402.5],
      [350, 'fifth', 342.6],
    ] as const) {
      const a = add(plan, {x: at, y: 350}, 'sideBySide', true);
      expect(a.snapped).toBe(kind);
      expect(Math.abs(mid(done(a), a.line).x - want)).toBeLessThanOrEqual(1);
    }
    expect(add(plan, {x: 103 + 1198 / 10, y: 350}, 'sideBySide', true).snapped).toBeNull();
  });

  it('a fraction pulls from no more than a third of the way to the next', () => {
    const plan = start(pageOf([box(100, 100, 400, 600)]));
    const a = add(plan, {x: 250, y: 350}, 'sideBySide');
    for (const t of targetsOf(done(a), a.line).filter(x => x.kind === 'fifth' || x.kind === 'quarter')) {
      expect(t.reach).toBeLessThanOrEqual((294 * 0.05) / 3 + 0.01);
    }
  });

  it('of two places in reach wins the one the line is nearest to, measured against its reach', () => {
    const line: PageLine = {direction: 'sideBySide', a: {x: 116, y: 0}, b: {x: 116, y: 100}};
    expect(snapLine(line, [{kind: 'middle', at: 100, reach: 24}, {kind: 'gap', at: 140, reach: 64}])?.snapped).toBe('gap');
    expect(snapLine(line, [{kind: 'middle', at: 112, reach: 24}, {kind: 'gap', at: 140, reach: 64}])?.snapped).toBe('middle');
    expect(snapLine(line, [{kind: 'quarter', at: 100, reach: 8}])).toBeNull();
  });

  it('names every place', () => {
    expect([snapName({kind: 'gap', where: 'above'}), snapName({kind: 'margin'}), snapName({kind: 'quarter'}), snapName({kind: 'three-fifths'})]).toEqual(['gap above', 'margin', '1/4', '3/5']);
  });

  it('an end grip takes the angle of another slanted border', () => {
    const slanted = pageOf([box(100, 100, 1304, 600)], [[{x: 200, y: 700}, {x: 326, y: 1200}]]);
    const a = add(start(slanted), {x: 700, y: 350}, 'sideBySide');
    const plan = done(a);
    const h = heldLine(plan, a.line)!;
    // The other border leans 14.1 degrees; 14 degrees and no other of 0, 15, 30 or 45 is near 12.
    const to = {x: h.ends[0].x + Math.tan((12 * Math.PI) / 180) * 500, y: h.ends[1].y};
    const shown = gripAtPen(h, 'to', to, true, heldSnapTargets(plan, a.line));
    expect([shown.name, Math.round((shown.degrees ?? 0) * 10) / 10]).toEqual(['same angle', 14.1]);
    const answer = changeLine(plan, {line: a.line, grip: 'to', to, snap: true, together: []});
    expect(Math.round((answer.degrees ?? 0) * 10) / 10).toBe(14.1);
  });

  it('lines in line move together also when their gaps are not equally wide', () => {
    const plan = start(pageOf([box(100, 100, 687, 600), box(717, 100, 1304, 600), box(100, 648, 678, 1200), box(726, 648, 1304, 1200)]));
    const ref = lineRef(plan, 702, 900);
    expect(alongWith(plan, ref, [])).toHaveLength(1);
  });
});

describe('the numbers show X and Y and move the whole line (TASK-0141)', () => {
  const upright = () => {
    const a = add(start(ROWS()), {x: 400, y: 350}, 'sideBySide');
    return {plan: done(a), line: a.line};
  };
  const tools = (held: ReturnType<typeof heldLine>, onStep: (part: string, by: number) => void = () => {}) => {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<Tools on grid={null} onNumbers={() => {}} outer={false} held={held} slants onStep={onStep} />);
    });
    return tree;
  };
  const rows = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(n => n.props.testID === 'tool-row' && typeof n.type === 'string').map(r => r.findAllByType(Text).map(t => t.props.children).join(' '));
  const off = (tree: TestRenderer.ReactTestRenderer, label: string) => tree.root.findAll(n => n.props.accessibilityLabel === label && n.props.accessibilityState !== undefined)[0].props.accessibilityState.disabled;

  it('shows the middle of an upright, a level and a slanted line, with buttons on the way it crosses', () => {
    const {plan, line} = upright();
    const h = heldLine(plan, line)!;
    expect(placeReadout(h).map(r => [r.name, r.value, r.moves])).toEqual([
      ['X', '400 px', true],
      ['Y', '350 px', false],
    ]);
    const level = {...h, direction: 'stacked' as const, ends: [{x: 100, y: 300}, {x: 300, y: 300}] as [Point, Point]};
    expect(placeReadout(level).map(r => [r.value, r.moves])).toEqual([['200 px', false], ['300 px', true]]);
    const slanted = {...h, ends: [{x: 390, y: 100}, {x: 430, y: 600}] as [Point, Point]};
    expect(placeReadout(slanted).map(r => [r.value, r.moves])).toEqual([['410 px', true], ['350 px', false]]);
    const pressed: unknown[] = [];
    const tree = tools(h, (part, by) => pressed.push([part, by]));
    expect(rows(tree).slice(0, 2)).toEqual(['X − 400 px +', 'Y − 350 px +']);
    expect([off(tree, 'X +'), off(tree, 'X −')]).toEqual([false, false]);
    expect(rows(tree)).toHaveLength(5);
  });

  it('− and + move the whole line, and lines in line as with the grip', () => {
    const {plan, line} = upright();
    const answer = changeLine(plan, {line, nudge: 'across', by: 1, together: []});
    const h = heldLine(done(answer), answer.line)!;
    expect(h.ends.map(e => e.x)).toEqual([404, 404]);
    const two = start(pageOf([box(100, 100, 678, 600), box(726, 100, 1304, 600), box(100, 648, 678, 1200), box(726, 648, 1304, 1200)]));
    const ref = lineRef(two, 702, 900);
    const moved = changeLine(two, {line: ref, nudge: 'across', by: -1, together: []});
    expect(moved.together).toBe(true);
    expect(Math.round(mid(done(moved), lineRef(moved.plan!, 698, 350)).x)).toBe(698);
  });

  it('the numbers and the place name follow the pen', () => {
    const {plan, line} = upright();
    const held = heldLine(plan, line)!;
    const view = tools(held);
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<LineGrips held={held} page={SIZE} scale={0.5} slants working={false} snap targets={heldSnapTargets(plan, line)} onMoved={() => true} />);
    });
    const grip = tree.root.findAll(n => n.props.accessibilityLabel === 'Middle of the line' && typeof n.props.onResponderGrant === 'function')[0].props;
    const at = (x: number) => ({nativeEvent: {pageX: x, pageY: 100, locationX: 28, locationY: 28}});
    act(() => grip.onResponderGrant(at(100)));
    act(() => grip.onResponderMove(at(100 + (755 - 400) / 2)));
    // The gap below: X moves to it, and the row that cannot move names the place.
    expect(rows(view).slice(0, 2)).toEqual(['X − 702 px +', 'gap below']);
    act(() => penReadout.set(null));
    expect(rows(view).slice(0, 2)).toEqual(['X − 400 px +', 'Y − 350 px +']);
    act(() => {
      tree.unmount();
      view.unmount();
    });
  });
});

describe('a small drag leaves the place the line stood at', () => {
  const planned = () => {
    const first = done(add(start(ROWS()), {x: 702, y: 300}, 'sideBySide'));
    return {plan: first, ref: lineRef(first, 702, 300)};
  };
  const pageBorder = () => {
    const plan = start(ROWS());
    return {plan, ref: lineRef(plan, 702, 900)};
  };

  it.each([['a planned line', planned], ['a border on the page', pageBorder]])('%s lands 20 and 40 px away, and returns from 10', (_name, made) => {
    const {plan, ref} = made();
    for (const at of [722, 742, 662]) {
      expect(acrossAfter(let_go(plan, ref, at))).toBeCloseTo(at, 0);
    }
    expect(acrossAfter(let_go(plan, ref, 712))).toBeCloseTo(702, 0);
  });

  it('the grey line under the pen does the same', () => {
    const {plan, ref} = planned();
    const held = heldLine(plan, ref)!;
    const targets = heldSnapTargets(plan, ref)!;
    const at = (x: number) => gripAtPen(held, 'middle', {x, y: mid(plan, ref).y}, true, targets);
    expect(at(742).snapped).toBeNull();
    expect(at(722).snapped).toBeNull();
    expect(at(712).line.a.x).toBeCloseTo(702, 0);
  });

  it('an outer border in line with the others moves by 20 px', () => {
    const plan = start(ROWS());
    const ref = lineRef(plan, 100, 300);
    const alone = (at: number) => acrossAfter(changeLine(plan, {line: ref, grip: 'middle', to: {x: at, y: mid(plan, ref).y}, snap: true}));
    expect(alone(120)).toBeCloseTo(120, 0);
    expect(alone(108)).toBeCloseTo(100, 0);
  });
});

describe('a slanted line fits the panels as they are now', () => {
  const PAIR = () => pageOf([box(100, 100, 600, 900), box(648, 100, 1304, 900)]);
  const slanted = () => {
    const first = done(add(start(PAIR()), {x: 976, y: 500}, 'stacked'));
    const ref = lineRef(first, 976, 500);
    const plan = done(changeLine(first, {line: ref, grip: 'to', to: {x: 1304, y: 640}, snap: false, together: []}));
    return {plan, ref};
  };
  const moved = (plan: Plan) => done(let_go(plan, lineRef(plan, 1304, 300), 1204, false));

  it('shows its ends where the picture draws them', () => {
    const {plan, ref} = slanted();
    const was = heldLine(plan, ref)!.ends;
    const now = heldLine(moved(plan), ref)!.ends;
    expect(now[0].x).toBeCloseTo(was[0].x, 0);
    expect(now[1].x).toBeCloseTo(was[1].x - 100, 0);
    // On the same line as before: the slant is the line's own.
    const slope = (e: readonly Point[]) => (e[1].y - e[0].y) / (e[1].x - e[0].x);
    expect(slope(now)).toBeCloseTo(slope(was), 2);
  });

  it('an end grip lets the line go where the grey line showed it', () => {
    const {plan, ref} = slanted();
    const after = moved(plan);
    const to = {x: 1204, y: 700};
    const shown = gripAtPen(heldLine(after, ref)!, 'to', to, false).line;
    const a = changeLine(after, {line: ref, grip: 'to', to, snap: false, together: []});
    const ends = heldLine(done(a), ref)!.ends;
    expect(ends[0].y).toBeCloseTo(shown.a.y, -0.5);
    expect(ends[1].y).toBeCloseTo(shown.b.y, -0.5);
  });

  it('beside a slanted side, the places are those of the panel as it is now', () => {
    const quad = (p: Point[]): [Point, Point][] => p.map((a, i) => [a, p[(i + 1) % p.length]]);
    const page = pageOf([], quad([{x: 648, y: 100}, {x: 1304, y: 100}, {x: 1304, y: 1200}, {x: 548, y: 1200}]));
    const first = done(add(start(page), {x: 1000, y: 600}, 'sideBySide'));
    const ref = lineRef(first, 1000, 600);
    const after = done(let_go(first, lineRef(first, 1304, 600), 1104, false));
    const middles = targetsOf(after, ref).filter(t => t.kind === 'middle').map(t => t.at);
    expect(middles.length).toBe(1);
    expect(Math.abs(middles[0] - 851)).toBeLessThan(8);
  });
});

describe('a border of the template that was moved once still has places', () => {
  it('beside slanted panels too', () => {
    const plan = start(templatePage('slanted'));
    const ref = lineRef(plan, 527, 2268);
    const after = done(let_go(plan, ref, 2228));
    const moved = changeLine(plan, {line: ref, grip: 'middle', to: {x: 527, y: 2228}, snap: true}).line;
    expect(targetsOf(after, moved).length).toBeGreaterThan(0);
  });
});
