/**
 * A line that snapped shows it while the pen is down (TASK-0118): the grey dashed line turns solid black and a thin line
 * across the page shows what it lines up with. The place shown is the place the release plans.
 */
import React, {createRef} from 'react';
import {StyleSheet} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {changeHeld, heldAgain, heldAt, type HeldBorder} from '../src/outlineHeld';
import {addLine, emptyPlan, panelAt, type OutlinePlan} from '../src/outlinePlan';
import {heldSnapTargets, lineAtPen} from '../src/outlineAsk';
import {readOutlines, type PageToRead} from '../src/outlineRead';
import {heldShown} from '../src/pagePlan';
import {SNAP_REACH_PX} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import {LineGrips, PenDashes, penPaints, type PenHandle} from '../src/LineGrips';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {gripAtPen, penShown, type PenLine, type PenShown} from '../src/lineAtPen';

const SIZE = {width: 1404, height: 1872};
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
function pageOf(boxes: Rect[]): PageToRead {
  const lines = pageLinesFor(null, SIZE, boxes.flatMap(sidesOf).map((s, i) => element(i, s)), new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(60)};
}
const GAP = 48;
const OPTIONS = {gaps: sameGaps(GAP), units: 576};

// A left column of two panels with a gap (borders on y 500 and 548) and a right column to cut.
const COLUMNS: Rect[] = [{left: 100, top: 100, right: 680, bottom: 500}, {left: 100, top: 548, right: 680, bottom: 1772}, {left: 728, top: 100, right: 1304, bottom: 1772}];
// Two rows of two panels; the upper gap is moved, the lower one has its borders on x 556 and 604.
const ROWS: Rect[] = [{left: 100, top: 100, right: 376, bottom: 500}, {left: 424, top: 100, right: 700, bottom: 500}, {left: 100, top: 548, right: 556, bottom: 900}, {left: 604, top: 548, right: 700, bottom: 900}];

const open = (page: PageToRead): OutlinePlan => emptyPlan(readOutlines(page));
const border = (plan: OutlinePlan, at: Point, reach = 40): HeldBorder => heldAt(plan, at, [], reach)!;
const releaseAt = (plan: OutlinePlan, held: HeldBorder, to: Point) => changeHeld(plan, held, {grip: 'middle', to, snap: true});
/** The held line where it lies now. */
const now = (done: {plan: OutlinePlan}, held: HeldBorder) => heldAgain(done.plan, held)!;

describe('the reach (TASK-0118)', () => {
  it('is 40 page pixels, about 2 mm on the glass', () => {
    expect(SNAP_REACH_PX).toBe(40);
  });
});

describe('a new line', () => {
  const plan = open(pageOf(COLUMNS));
  const at = (y: number, snap = true) => lineAtPen(plan, [], {x: 1000, y}, 'stacked', GAP, snap);

  it('snapped is solid black, with a thin line across the page where it lines up', () => {
    const line: PenLine = {direction: 'stacked', at: 524, spans: [[728, 1304]], snapped: 'gap', guide: 524, known: true};
    expect(penShown(line, SIZE)).toEqual({
      segments: [[{x: 728, y: 524}, {x: 1304, y: 524}]],
      black: true,
      guide: [{x: 0, y: 524}, {x: SIZE.width, y: 524}],
      numbers: expect.anything(),
    });
  });

  it('for the middle of a panel the thin line lies where the line does', () => {
    // With the right panel selected, only its own middle and thirds count.
    const line = lineAtPen(plan, [panelAt(plan, {x: 1000, y: 900})!.id], {x: 1000, y: 956}, 'stacked', GAP, true);
    expect(line.snapped).toBe('middle');
    expect(Math.abs(line.guide! - line.at)).toBeLessThanOrEqual(0.5);
  });

  it('with Snap off is the grey dashed line with no thin line', () => {
    const line = at(491, false);
    expect(line.snapped).toBeNull();
    expect(penShown(line, SIZE)).toMatchObject({black: false, guide: null});
  });

  it('shows the place the release plans', () => {
    for (let y = 440; y <= 600; y += 3) {
      const shown = at(y);
      const done = addLine(plan, [], {at: {x: 1000, y}, direction: 'stacked', options: OPTIONS, snap: true});
      // The panel of the right column above the new line ends half a gap above it.
      const above = panelAt(done.plan, {x: 1000, y: 110})!.corners[2].y + GAP / 2;
      expect([y, shown.snapped, Math.abs(above - shown.at) <= 1]).toEqual([y, done.snapped ?? null, true]);
    }
  });
});

describe('a place the line is refused at', () => {
  // With none selected a line at 752 would leave each right panel 0 px wide: its border would lie on their left border.
  const FOUR: Rect[] = [{left: 100, top: 100, right: 680, bottom: 900}, {left: 728, top: 100, right: 1304, bottom: 900}, {left: 100, top: 948, right: 680, bottom: 1772}, {left: 728, top: 948, right: 1304, bottom: 1772}];
  const pen = {x: 777, y: 295};

  it('is not shown as snapped: the line shows at the pen, where the release plans it', () => {
    const plan = open(pageOf(FOUR));
    const shown = lineAtPen(plan, [], pen, 'sideBySide', GAP, true);
    const done = addLine(plan, [], {at: pen, direction: 'sideBySide', options: OPTIONS, snap: true});
    expect([shown.snapped, shown.at, shown.guide]).toEqual([null, 777, undefined]);
    expect([done.snapped ?? null, border(done.plan, {x: 777, y: 295}, 4).ends[0].x]).toEqual([null, 777]);
  });

  it('is not shown as snapped for a border on the page that would leave a panel too narrow', () => {
    // The lower gap has a border on x 148, so the upper gap could line up 0 px from its own panel's left border.
    const rows: Rect[] = [{left: 100, top: 100, right: 376, bottom: 500}, {left: 424, top: 100, right: 700, bottom: 500}, {left: 100, top: 548, right: 148, bottom: 900}, {left: 196, top: 548, right: 700, bottom: 900}];
    const plan = open(pageOf(rows));
    const held = border(plan, {x: 400, y: 300});
    const targets = heldSnapTargets(plan, held);
    for (let x = 100; x <= 240; x += 2) {
      const s = gripAtPen(held, 'middle', {x, y: 300}, true, targets);
      const done = releaseAt(plan, held, {x, y: 300});
      expect([x, s.snapped]).toEqual([x, done.plan !== plan ? done.snapped ?? null : null]);
    }
  });
});

describe('a moved planned line', () => {
  const before = open(pageOf(COLUMNS));
  const plan = addLine(before, [panelAt(before, {x: 1000, y: 900})!.id], {at: {x: 1000, y: 900}, direction: 'stacked', options: OPTIONS, snap: false}).plan;
  const held = border(plan, {x: 1000, y: 900}, 4);
  const targets = heldSnapTargets(plan, held);

  it('shows the snapped place and its guide inside the reach, and nothing of it outside', () => {
    const targets = () => [{kind: 'gap' as const, at: 524, reach: 64}];
    expect(gripAtPen(held, 'middle', {x: 1000, y: 491}, true, targets)).toMatchObject({snapped: 'gap', guide: 524, line: {a: {y: 524}}});
    const plain = gripAtPen(held, 'middle', {x: 1000, y: 589}, true, targets);
    expect([plain.snapped, plain.guide, plain.line.a.y]).toEqual([null, undefined, 589]);
  });

  it('shows the place the release plans', () => {
    for (let y = 440; y <= 600; y += 3) {
      const shown = gripAtPen(held, 'middle', {x: 1000, y}, true, targets);
      const done = releaseAt(plan, held, {x: 1000, y});
      expect([y, shown.snapped, shown.line.a.y]).toEqual([y, done.snapped ?? null, now(done, held).ends[0].y]);
    }
  });
});

describe('a border that is on the page', () => {
  const plan = open(pageOf(ROWS));
  const held = border(plan, {x: 400, y: 300});
  const targets = heldSnapTargets(plan, held);
  const shown = (x: number, snap = true) => gripAtPen(held, 'middle', {x, y: 300}, snap, targets);

  it('gets places while it is dragged', () => {
    expect(targets).not.toBeNull();
    // The gap between the lower panels has its middle on x 580; read from the outlines it lies on 581.
    expect(shown(562)).toMatchObject({snapped: 'gap', guide: 581, line: {a: {x: 581}, b: {x: 581}}});
    const plain = shown(430);
    expect([plain.snapped, plain.guide, plain.line.a.x]).toEqual([null, undefined, 430]);
    expect(shown(562, false).snapped).toBeNull();
  });

  it('shows the place the release plans, at every pen place', () => {
    let snapped = 0;
    for (let x = 300; x <= 640; x += 1.7) {
      const s = shown(x);
      const done = releaseAt(plan, held, {x, y: 300});
      const moved = now(done, held);
      // A release that leaves the line where it is says nothing about Snap.
      expect([x, done.plan === plan ? null : s.snapped, Math.round(s.line.a.x)]).toEqual([x, done.snapped ?? null, Math.round(moved.ends[0].x)]);
      snapped += s.snapped ? 1 : 0;
    }
    expect(snapped).toBeGreaterThan(40);
  });

  it('once moved, gets the same places again', () => {
    const done = releaseAt(plan, held, {x: 455, y: 300});
    const after = done.plan;
    const again = now(done, held);
    const s = gripAtPen(again, 'middle', {x: 562, y: 300}, true, heldSnapTargets(after, again));
    const next = releaseAt(after, again, {x: 562, y: 300});
    expect([s.snapped, s.line.a.x]).toEqual(['gap', 581]);
    expect([next.snapped, now(next, again).ends[0].x]).toEqual(['gap', 581]);
  });

  it('an outer border has no place to snap to', () => {
    const outer = border(plan, {x: 100, y: 300});
    expect(gripAtPen(outer, 'middle', {x: 150, y: 300}, true, heldSnapTargets(plan, outer)).snapped).toBeNull();
  });
});

describe('a side at the page edge (TASK-0116)', () => {
  const start = open(pageOf(ROWS));
  const outer = border(start, {x: 100, y: 300});
  const out = changeHeld(start, outer, {grip: 'middle', to: {x: 3, y: 300}, snap: false}).plan;

  it('shows the place the release plans, on the margin', () => {
    const held = border(out, {x: 6, y: 300});
    expect(held.atEdge).toBe(true);
    const targets = heldSnapTargets(out, held);
    const kinds = new Set<string | null>();
    for (let x = 30; x <= 240; x += 1.7) {
      const s = gripAtPen(held, 'middle', {x, y: 300}, true, targets);
      const done = releaseAt(out, held, {x, y: 300});
      const moved = border(done.plan, {x: s.line.a.x, y: 300}, 4);
      expect([x, s.snapped, moved && Math.round(moved.ends[0].x)]).toEqual([x, done.snapped ?? null, Math.round(s.line.a.x)]);
      kinds.add(s.snapped);
    }
    expect(kinds.has('margin') && kinds.has(null)).toBe(true);
    expect(gripAtPen(held, 'middle', {x: 62, y: 300}, true, targets)).toMatchObject({snapped: 'margin', guide: 60});
  });

  it('shows it plain where the panel would get too narrow', () => {
    const narrow = open(pageOf([{left: 100, top: 100, right: 376, bottom: 500}, {left: 360, top: 548, right: 700, bottom: 900}]));
    const plan = changeHeld(narrow, border(narrow, {x: 100, y: 300}), {grip: 'middle', to: {x: 3, y: 300}, snap: false}).plan;
    const held = border(plan, {x: 6, y: 300});
    // The border of the other panel at x 360 is in reach, but the panel ends at x 376.
    const s = gripAtPen(held, 'middle', {x: 335, y: 300}, true, heldSnapTargets(plan, held));
    const done = releaseAt(plan, held, {x: 335, y: 300});
    expect([s.snapped, s.line.a.x]).toEqual([null, 335]);
    expect(done.snapped ?? null).toBeNull();
    expect(now(done, held).ends[0].x).toBe(335);
  });
});

/** What the pen layer draws, with the styles of each view. */
const views = (tree: ReactTestRenderer, id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type === 'string').map(n => StyleSheet.flatten(n.props.style) as {left: number; top: number; width: number; height: number; backgroundColor: string});

describe('an end grip and the grey line on the screen', () => {
  const plan = addLine(open(pageOf([{left: 100, top: 100, right: 1304, bottom: 1772}])), [], {at: {x: 700, y: 900}, direction: 'sideBySide', options: OPTIONS, snap: false}).plan;
  const held = heldShown(border(plan, {x: 700, y: 900}, 4));

  it('turns solid black at a round angle, with no thin line, and is grey and dashed away from one', () => {
    jest.useFakeTimers();
    let tree!: ReactTestRenderer;
    const scale = 0.5;
    act(() => {
      tree = create(<LineGrips held={held} page={SIZE} scale={scale} slants working={false} snap onMoved={() => true} />);
    });
    const grip = tree.root.findAll(n => n.props.testID === 'line-grip' && typeof n.type === 'string')[1];
    const event = (x: number) => ({nativeEvent: {pageX: x, pageY: 0, locationX: 28, locationY: 28}});
    const move = (x: number) =>
      act(() => {
        grip.props.onResponderMove(event(x));
        jest.runAllTimers();
      });
    act(() => grip.props.onResponderGrant(event(0)));
    move(12);
    expect(views(tree, 'pen-solid')).toHaveLength(1);
    expect(views(tree, 'pen-solid')[0].backgroundColor).toBe('#000000');
    expect(views(tree, 'pen-dash')).toHaveLength(0);
    expect(views(tree, 'pen-guide')).toHaveLength(0);
    move(90);
    expect(views(tree, 'pen-solid')).toHaveLength(0);
    expect(views(tree, 'pen-dash').length).toBeGreaterThan(1);
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  it('paints again only when the place on the screen changes, and takes the black line and the thin line away after the lift', () => {
    const ref = createRef<PenHandle>();
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<PenDashes ref={ref} scale={0.5} working={false} />);
    });
    const black: PenShown = {segments: [[{x: 728, y: 524}, {x: 1304, y: 524}]], black: true, guide: [{x: 0, y: 524}, {x: 1404, y: 524}]};
    const before = penPaints();
    act(() => ref.current!.follow(() => black, true));
    act(() => ref.current!.follow(() => ({...black}), true));
    expect(penPaints() - before).toBe(1);
    const [solid] = views(tree, 'pen-solid');
    const [guide] = views(tree, 'pen-guide');
    expect([solid.left, solid.width, guide.left, guide.width]).toEqual([364, 288, 0, 702]);
    expect(guide.top + guide.height / 2).toBe(262);
    expect(guide.height).toBeLessThan(solid.height / 2);
    // The same place, no longer snapped, is another look.
    act(() => ref.current!.follow(() => ({...black, black: false, guide: null}), true));
    expect(penPaints() - before).toBe(2);
    expect([views(tree, 'pen-solid').length, views(tree, 'pen-guide').length]).toEqual([0, 0]);
    act(() => ref.current!.follow(() => black, true));
    act(() => ref.current!.lifted());
    expect([views(tree, 'pen-solid').length, views(tree, 'pen-guide').length]).toEqual([0, 0]);
    act(() => tree.unmount());
  });
});
