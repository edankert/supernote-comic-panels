/**
 * A slanted line lines up with the slanted lines beside it (TASK-0207): a landscape page of three rows, each cut by one
 * line of about 13.6 degrees, on which the middle piece is moved.
 * @format
 */
import React from 'react';
import {PixelRatio} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {LineGrip} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {gripAtPen} from '../src/lineAtPen';
import {MainPagePicture} from '../src/MainPagePicture';
import {heldSnapTargets} from '../src/outlineAsk';
import {changeHeld, heldAt, type HeldBorder} from '../src/outlineHeld';
import {addLine, emptyPlan, planNow, type OutlinePlan} from '../src/outlinePlan';
import {shadeRects} from '../src/pagePlan';
import {box} from '../testing/outlinePanels';
import {DENSITY, paintScreen} from '../testing/screenPixels';

const options = {gaps: {sideBySide: 37, stacked: 37}, units: 0.7 * 96, penColor: 0};
const SIZE = {width: 2560, height: 1920};
const empty = () =>
  emptyPlan({size: SIZE, margin: {top: 89, left: 159, bottom: 90, right: 90}, loose: [], panels: [box('r1', 159, 89, 2470, 495), box('r2', 159, 531, 2470, 937), box('r3', 159, 978, 2470, 1830)]});

/** An upright line at `x` through the panels that hold it at these heights. */
function cut(plan: OutlinePlan, x: number, ys: number[]) {
  const ids = planNow(plan)
    .panels.filter(o => ys.some(y => o.corners[0].x <= x && o.corners[1].x >= x && o.corners[0].y <= y && o.corners[2].y >= y))
    .map(o => o.id);
  return addLine(plan, ids, {at: {x, y: ys[0]}, direction: 'sideBySide', options, snap: false}).plan;
}

/** Where the slanted line lies at a height. */
const lineX = (y: number) => 1625 + ((y - 89) * 424) / 1739;

function page(): OutlinePlan {
  const cuts = cut(cut(cut(empty(), 760, [200, 700]), 1030, [1200]), 1800, [200, 700, 1200]);
  const held = heldAt(cuts, {x: 1800, y: 200})!;
  return changeHeld(cuts, held, {place: {a: {x: 1625, y: 89}, b: {x: 2049, y: 1828}, direction: 'sideBySide'}}).plan;
}

/** The rightmost panel of the middle row: selected, the tap beside it holds the middle piece alone. */
const beside = (plan: OutlinePlan) => [
  planNow(plan)
    .panels.filter(o => o.corners[0].y > 500 && o.corners[0].y < 600)
    .sort((a, b) => b.corners[0].x - a.corners[0].x)[0].id,
];
const middlePiece = (plan: OutlinePlan, by = 0) => heldAt(plan, {x: lineX(700) + by, y: 700}, beside(plan))!;
const tapTop = (plan: OutlinePlan) => heldAt(plan, {x: lineX(200), y: 200})!;

/** The middle piece 18 px to the right of the line, as it stood. */
function shifted(): OutlinePlan {
  const plan = page();
  const held = middlePiece(plan);
  return changeHeld(plan, held, {grip: 'middle', to: {x: lineX(734) + 18, y: 734}, snap: false}).plan;
}

const off = (ends: Point[]) => ends.map(e => Math.abs(e.x - lineX(e.y)));
/** Where a grip goes when the pen has moved it `dx` across. */
const penAt = (h: HeldBorder, grip: LineGrip, dx: number): Point => {
  const [a, b] = h.ends;
  const p = grip === 'from' ? a : grip === 'to' ? b : {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
  return {x: p.x + dx, y: p.y};
};

it('holds the three pieces as one, and the top piece alone when the middle one is out of line', () => {
  const plan = page();
  expect(tapTop(plan).pieces).toHaveLength(3);
  expect(tapTop(shifted()).pieces).toHaveLength(1);
  expect(heldAt(shifted(), {x: lineX(1400), y: 1400})!.pieces).toHaveLength(1);
});

it('puts the middle piece moved by its middle in line from 50 px on either side, at one place, and never onto a corner', () => {
  const plan = shifted();
  const held = middlePiece(plan, 18);
  const targets = heldSnapTargets(plan, held);
  const places = new Set<string>();
  // The pen starts 18 px off the line, so dx + 18 is how far it is from it. The gap pulls from 64 px; the part two thirds
  // along, 72 px off, pulls from 24 px, so it wins only past 52 px.
  for (let dx = -18 - 64; dx <= -18 + 64; dx++) {
    const pen = gripAtPen(held, 'middle', penAt(held, 'middle', dx), true, targets);
    expect([dx, pen.snapped]).not.toEqual([dx, 'corner']);
    if (Math.abs(dx + 18) <= 50) {
      expect([dx, pen.snapped]).toEqual([dx, 'gap']);
      places.add(pen.line.a.x + ' ' + pen.line.b.x);
      expect(Math.max(...off([pen.line.a, pen.line.b]))).toBeLessThanOrEqual(1);
    } else if (pen.snapped !== 'gap') {
      expect([dx, pen.snapped]).toEqual([dx, 'two-thirds']);
    }
  }
  expect(places.size).toBe(1);
  const done = changeHeld(plan, held, {grip: 'middle', to: penAt(held, 'middle', -10), snap: true});
  expect(tapTop(done.plan).pieces).toHaveLength(3);
});

it('puts each end in line with its neighbour, and the three are then held as one', () => {
  let plan = shifted();
  for (const grip of ['from', 'to'] as const) {
    const held = middlePiece(plan, grip === 'from' ? 18 : 9);
    const i = grip === 'from' ? 0 : 1;
    const targets = heldSnapTargets(plan, held);
    const places = new Set<number>();
    for (let dx = -23; dx <= 23; dx++) {
      const to = penAt(held, grip, lineX(held.ends[i].y) - held.ends[i].x + dx);
      const pen = gripAtPen(held, grip, to, true, targets);
      const end = [pen.line.a, pen.line.b][i];
      expect([grip, dx, pen.snapped]).toEqual([grip, dx, 'corner']);
      places.add(end.x);
      expect(off([end])[0]).toBeLessThanOrEqual(1);
    }
    expect([grip, places.size]).toEqual([grip, 1]);
    plan = changeHeld(plan, held, {grip, to: penAt(held, grip, lineX(held.ends[i].y) - held.ends[i].x + 6), snap: true}).plan;
  }
  expect(tapTop(plan).pieces).toHaveLength(3);
});

/** One panel cut by a slanted line, with nothing beside it. */
function onePanel(): OutlinePlan {
  const cuts = cut(emptyPlan({size: SIZE, margin: {top: 89, left: 159, bottom: 90, right: 90}, loose: [], panels: [box('p', 159, 89, 2470, 1830)]}), 1200, [500]);
  return changeHeld(cuts, heldAt(cuts, {x: 1200, y: 500})!, {grip: 'to', to: {x: 1500, y: 1830}, snap: false}).plan;
}

describe.each([
  ['in one panel', onePanel, {x: 1350, y: 960}],
  ['over three rows', page, {x: lineX(200), y: 200}],
] as const)('a slanted line %s', (_name, make, tap) => {
  const plan = make();
  const held = heldAt(plan, tap, [], 80)!;
  const targets = heldSnapTargets(plan, held);

  it.each(['middle', 'from', 'to'] as const)('takes every mark of the %s grip, and snaps to no part of a side without one', grip => {
    const marks = targets.marks!(grip).map(m => m.at);
    expect(marks.length).toBeGreaterThan(0);
    const near = (p: Point, q: Point) => Math.abs(p.x - q.x) <= 1 && Math.abs(p.y - q.y) <= 1;
    for (const m of marks) {
      const e = Math.abs(m.y - held.ends[0].y) < Math.abs(m.y - held.ends[1].y) ? 0 : 1;
      const pen = gripAtPen(held, grip, penAt(held, grip, m.x - held.ends[e].x), true, targets);
      expect([m, near([pen.line.a, pen.line.b][e], m)]).toEqual([m, true]);
    }
    for (let dx = -600; dx <= 600; dx += 3) {
      const pen = gripAtPen(held, grip, penAt(held, grip, dx), true, targets);
      if (pen.snapped && pen.snapped !== 'corner' && pen.snapped !== 'gap') {
        expect(pen.ring!.every(r => marks.some(m => near(r, m)))).toBe(true);
      }
    }
  });
});

it('shades a slanted panel with no line in the grey, on the screen of a Manta', () => {
  const ratio = jest.spyOn(PixelRatio, 'get').mockReturnValue(DENSITY);
  const panel = planNow(page()).panels.filter(o => o.corners[0].y > 500 && o.corners[0].y < 600).sort((a, b) => b.corners[0].x - a.corners[0].x)[0];
  const shades: Rect[] = shadeRects(panel);
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<MainPagePicture page={SIZE} pictureUri={null} shades={shades} outlines={[]} onTap={() => {}} onPictureShown={() => {}} />);
  });
  const area = tree.root.findAll(n => n.props.testID === 'main-picture-area' && typeof n.type === 'string')[0];
  act(() => area.props.onLayout({nativeEvent: {layout: {width: 998, height: 749}}}));
  const scale = 998 / SIZE.width;
  const views = tree.root.findAll(n => typeof n.type === 'string' && String([n.props.style].flat().map(s => s?.backgroundColor)).includes('rgba'));
  expect(views.length).toBeGreaterThan(10);
  const styles = views.map(v => Object.assign({}, ...[v.props.style].flat()));
  // Every edge on a whole pixel, and each strip ending where the next begins: rounding can open or close nothing.
  for (const [i, s] of styles.entries()) {
    for (const value of [s.left, s.top, s.width, s.height]) {
      expect(Math.abs(value * DENSITY - Math.round(value * DENSITY))).toBeLessThan(1e-6);
    }
    if (i) {
      expect(s.top).toBeCloseTo(styles[i - 1].top + styles[i - 1].height, 6);
    }
  }
  const picture = tree.root.findAll(n => typeof n.type === 'string' && n.props.style?.width === 998)[0];
  const screen = paintScreen(tree.toJSON() as never, {width: 998, height: 749}, () => 255);
  expect(picture).toBeDefined();
  // A column of pixels down the middle of the panel is one grey.
  const xPx = Math.round(2200 * scale * DENSITY);
  const greys = new Set<number>();
  for (let y = Math.ceil(560 * scale * DENSITY); y < Math.floor(910 * scale * DENSITY); y++) {
    greys.add(Math.round(screen.grey[y * screen.width + xPx]));
  }
  expect([...greys]).toEqual([179]);
  ratio.mockRestore();
  act(() => tree.unmount());
});
